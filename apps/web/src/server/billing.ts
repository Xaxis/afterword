/**
 * Paying for Afterword, through Admission (the owner's billing service, docs/research/06-business.md).
 * The essentials, release, the connectors and export are free for good. Free keeps a circle of 3,
 * 3 letters, 100 MB of papers and photos, and 20 note pages read a month; Keeper lifts them.
 *
 * The planner pays: a plan's limits follow its planner's account (Admission's customer id is the
 * planner's user id), whoever is adding to it. A limit only stops adding past it. It never hides,
 * deletes or holds back anything already there, and never touches a release (06, section 2.2).
 *
 * Without ADMISSION_KEY nothing is limited: production runs that way until the owner approves the
 * prices. When Admission can't be reached the client answers from its last snapshot, and if it
 * can't answer at all, the person is let through: a billing outage must not stop a family.
 */
import { Admission, AdmissionError, AdmissionUnavailable } from "./admission-client";
import { env } from "./env";
import { AppError } from "./http";

let client: Admission | null | undefined;

export function admission(): Admission | null {
  if (client !== undefined) return client;
  const { ADMISSION_KEY, ADMISSION_URL } = env();
  client = ADMISSION_KEY
    ? new Admission({
        key: ADMISSION_KEY,
        baseUrl: ADMISSION_URL,
        namespace: "afterword",
        onFallback: (what, error) =>
          console.warn("admission fallback", { what, error: (error as Error)?.name }),
      })
    : null;
  return client;
}

/** Tests use a fake Admission (test/fake-admission.ts), or none. */
export function swapAdmission(a: Admission | null | undefined): void {
  client = a;
}

/** The limits a plan can reach, as Admission names its features. */
export type Capped = "circle" | "letters" | "storage_mb";

/**
 * Whether the plan's planner may have `total` of a capped feature (the count after this change),
 * or an AppError saying what Keeper would allow. Nothing when billing isn't set up.
 */
export async function requireWithin(
  plannerUserId: string | null,
  feature: Capped,
  total: number,
  refused: (limit: number) => string,
): Promise<void> {
  const a = admission();
  if (!a || !plannerUserId) return;
  try {
    const r = await a.check({ customerId: plannerUserId, feature, amount: total });
    // A no from Admission, or from the customer's own last snapshot, stands. A no guessed from
    // the default plan with nothing known (Admission down from the start) doesn't.
    const known = r.freshness !== "default" && r.freshness !== "unavailable";
    if (!r.allowed && known) throw new AppError(402, "limit", refused(r.limit ?? 0));
  } catch (e) {
    if (e instanceof AppError) throw e;
    // Admission unreachable with nothing to answer from: let them through.
    if (e instanceof AdmissionUnavailable) return;
    throw e;
  }
}

/**
 * Counts note pages read on Afterword's own key, once per note (`key` makes a retry count once).
 * Returns false when this month's pages are used up.
 */
export async function takeNotePages(
  plannerUserId: string | null,
  pages: number,
  key: string,
): Promise<boolean> {
  const a = admission();
  if (!a || !plannerUserId) return true;
  try {
    const r = await a.track({
      customerId: plannerUserId,
      feature: "note_pages",
      amount: Math.max(1, pages),
      idempotencyKey: key,
    });
    // Offline, it was decided from a snapshot that may know nothing: read it, as with check.
    return r.allowed || r.offline;
  } catch (e) {
    if (e instanceof AdmissionUnavailable) return true;
    throw e;
  }
}

export interface Usage {
  feature: string;
  limit: number | null;
  used: number | null;
}

export interface PlanSummary {
  /** "Free" or "Keeper". */
  name: string;
  keeper: boolean;
  /** The renewal date while it renews; null otherwise. */
  renews: string | null;
  /** When Keeper ends, once cancelled. */
  ends: string | null;
  /** A payment failed and Stripe is retrying. */
  pastDue: boolean;
  /** Has ever paid: the portal has something to show. */
  paying: boolean;
  limits: Record<string, Usage>;
}

/** What this person's account is on, for Settings. Null when billing isn't set up. */
export async function planSummary(userId: string): Promise<PlanSummary | null> {
  const a = admission();
  if (!a) return null;
  try {
    const c = await a.customer(userId);
    const limits: Record<string, Usage> = {};
    for (const [k, f] of Object.entries(c.features)) {
      const e = f as { limit?: number | null; unlimited?: boolean; used?: number | null };
      limits[k] = {
        feature: k,
        limit: e.unlimited ? null : (e.limit ?? null),
        used: e.used ?? null,
      };
    }
    const s = c.subscription;
    return {
      name: c.plan.name,
      keeper: c.plan.key !== "free",
      renews: s && !s.endsAt ? s.currentPeriodEnd : null,
      ends: s?.endsAt ?? null,
      pastDue: s?.status === "past_due",
      paying: !!s,
      limits,
    };
  } catch (e) {
    if (e instanceof AdmissionUnavailable) return null;
    throw e;
  }
}

/** Keeper's yearly price, once the owner has set one in Admission; null until then. */
export async function keeperPrice(): Promise<{ amount: number; currency: string } | null> {
  const a = admission();
  if (!a) return null;
  try {
    const keeper = (await a.plans()).plans.find((p) => p.key === "keeper");
    const year = keeper?.prices.find((x) => x.interval === "year");
    return year ? { amount: year.amount, currency: year.currency } : null;
  } catch (e) {
    if (e instanceof AdmissionUnavailable) return null;
    throw e;
  }
}

/** "$59", from minor units. */
export function money(p: { amount: number; currency: string }): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: p.currency.toUpperCase(),
    minimumFractionDigits: p.amount % 100 ? 2 : 0,
  }).format(p.amount / 100);
}

/** Where "Get Keeper" sends someone: Stripe Checkout, or the portal if they already pay. */
export async function keeperCheckout(
  user: { id: string; email: string },
  returnUrl: string,
): Promise<string> {
  const a = admission();
  if (!a) throw new AppError(404, "no_billing", "Paying isn't open yet.");
  try {
    const { url } = await a.checkout({
      customerId: user.id,
      email: user.email,
      plan: "keeper",
      interval: "year",
      returnUrl,
      cancelUrl: returnUrl,
    });
    return url;
  } catch (e) {
    throw billingProblem(e);
  }
}

/** "Manage billing": the card, invoices and cancelling, on Stripe's page. */
export async function billingPortal(userId: string, returnUrl: string): Promise<string> {
  const a = admission();
  if (!a) throw new AppError(404, "no_billing", "Paying isn't open yet.");
  try {
    return (await a.portal({ customerId: userId, returnUrl })).url;
  } catch (e) {
    throw billingProblem(e);
  }
}

/**
 * After a release on death, nothing more is charged: the planner's subscription ends now
 * (06, section 2.2: "Death stops billing"). Admission's only way to end one from here also clears
 * what it holds about them. Never blocks the release; a failure is reported, not thrown.
 */
export async function stopBillingAfterDeath(plannerUserId: string | null): Promise<boolean> {
  const a = admission();
  if (!a || !plannerUserId) return false;
  try {
    // Ask Admission afresh: a cached answer from before they subscribed would say there's nothing to stop.
    await a.forget(plannerUserId);
    const c = await a.customer(plannerUserId);
    if (!c.subscription || c.subscription.status === "canceled") return false;
    await a.eraseCustomer(plannerUserId, { cancelSubscription: true });
    return true;
  } catch (e) {
    console.error("billing.stop_after_death failed", { error: (e as Error).name });
    return false;
  }
}

function billingProblem(e: unknown): AppError {
  if (e instanceof AppError) return e;
  if (e instanceof AdmissionUnavailable) {
    return new AppError(503, "billing_down", "Paying is resting for a moment. Try again soon.");
  }
  if (e instanceof AdmissionError) {
    return new AppError(
      e.status >= 500 ? 503 : 409,
      "billing",
      "We couldn't open the payment page. Try again soon.",
    );
  }
  return new AppError(500, "billing", "We couldn't open the payment page. Try again soon.");
}
