// Admission's product API (https://admission.sh/v1/openapi.json) in memory, behind a fetch, for
// Afterword's tests: the real client (src/server/admission-client.ts) talks to it as it would to
// admission.sh. Afterword's plans as Admission holds them: Free (the default) and Keeper; a test
// can shrink Free (`free`). Track follows Admission's rules: over the limit nothing is counted,
// giving back always fits, and a repeated idempotency key returns its first answer.
// Adapted from Bookwright's service/dev/fake-admission.ts (UPSTREAM.md).
import { createHmac } from "node:crypto";

export const FAKE_KEY = "adm_test_00000000000000000000000000000000";

type Includes = Record<string, number | null>;

const FEATURES = [
  { key: "circle", name: "People in the circle", kind: "cap", reset: null, unit: "people" },
  { key: "letters", name: "Letters", kind: "cap", reset: null, unit: "letters" },
  { key: "storage_mb", name: "Papers and photos kept", kind: "cap", reset: null, unit: "MB" },
  { key: "note_pages", name: "Note pages read", kind: "allowance", reset: "month", unit: "pages" },
] as const;

const FREE: Includes = { circle: 3, letters: 3, storage_mb: 100, note_pages: 20 };
const KEEPER: Includes = { circle: null, letters: null, storage_mb: 10240, note_pages: null };

export interface FakeSubscription {
  plan: "keeper";
  interval: "month" | "year";
  currentPeriodEnd: string;
  /** When access ends: set once cancelled, as Stripe's portal does, by date (cancelAt) with
   * cancelAtPeriodEnd left false. */
  endsAt: string | null;
  status?: string;
}

export interface FakeAdmission {
  fetch: typeof fetch;
  /** Every request, as "METHOD /path". */
  calls: string[];
  /** Whether Admission is unreachable: every request fails as a network error would. */
  down: boolean;
  /** Keeper's status: a draft sells in test mode only, as live mode's would not. */
  keeperStatus: "draft" | "live";
  /** Keeper's yearly price in cents, or null while none is set (checkout then refuses). */
  keeperPrice: number | null;
  /** Whether checkout sells Keeper; false answers as live mode does for a draft. */
  selling: boolean;
  /** Subscribes [customerId], and tells [notify] once it has heard. */
  subscribe(customerId: string, sub?: Partial<FakeSubscription>): Promise<void>;
  /** Give a plan by hand, as the admin's override does, until [until] (or for good). */
  comp(customerId: string, plan: string, until?: string): Promise<void>;
  /** The customers marked as owners (Admission ADR-0009): the best plan, everything unlimited. */
  owners: Set<string>;
  /** The customers erased, with whether a subscription was ended for it. */
  erased: Array<{ customerId: string; canceled: boolean }>;
  used(customerId: string, feature: string): number;
  /** The checkouts and portals asked for, with their bodies. */
  sessions: Array<{ kind: "checkout" | "portal"; body: Record<string, unknown> }>;
}

/** Admission's webhook as it is sent: the body, and its Admission-Signature under [secret]. */
export function signedEvent(
  secret: string,
  event: { id: string; type: string; data: unknown },
  at: number,
): { body: string; signature: string } {
  const body = JSON.stringify({
    ...event,
    createdAt: new Date(at).toISOString(),
    mode: "test",
    seq: 1,
  });
  const t = Math.floor(at / 1000);
  const v1 = createHmac("sha256", secret).update(`${t}.${body}`).digest("hex");
  return { body, signature: `t=${t},v1=${v1}` };
}

/** [base]: where its Checkout and portal links lead; the local server answers them there (serve.ts),
 * so a browser can subscribe and cancel without Stripe. [notify]: where a change is told, as
 * Admission's customer.updated webhook (nothing when not given). */
export function fakeAdmission(
  opts: { free?: Partial<Includes>; base?: string } = {},
  notify?: (event: { id: string; type: string; data: unknown }) => Promise<void>,
): FakeAdmission {
  const base = opts.base ?? "https://stripe.test";
  const PLANS: Record<string, { name: string; rank: number; includes: Includes }> = {
    free: { name: "Free", rank: 0, includes: { ...FREE, ...opts.free } as Includes },
    keeper: { name: "Keeper", rank: 10, includes: KEEPER },
  };
  let events = 0;
  const changed = async (customerId: string, reason: string): Promise<void> => {
    events++;
    await notify?.({
      id: `adm_evt_fake${events}`,
      type: "customer.updated",
      data: { customerId, reason, customer: state(customerId) },
    });
  };
  const usage = new Map<string, number>();
  const answers = new Map<string, unknown>();
  const subs = new Map<string, FakeSubscription>();
  const overrides = new Map<string, { plan: string; until: string | null }>();
  const calls: string[] = [];
  const sessions: FakeAdmission["sessions"] = [];
  const self: FakeAdmission = {
    calls,
    sessions,
    down: false,
    keeperStatus: "draft",
    keeperPrice: 5900,
    selling: true,
    async subscribe(customerId, sub = {}) {
      const before = subs.has(customerId);
      subs.set(customerId, {
        plan: "keeper",
        interval: "year",
        currentPeriodEnd: "2026-11-15T12:00:00.000Z",
        endsAt: null,
        ...sub,
      });
      await changed(customerId, before ? "subscription.changed" : "subscription.created");
    },
    async comp(customerId, plan, until) {
      overrides.set(customerId, { plan, until: until ?? null });
      await changed(customerId, "override.created");
    },
    owners: new Set(),
    erased: [],
    used: (customerId, feature) => usage.get(`${customerId}:${feature}`) ?? 0,
    fetch: (async (input: string | URL | Request, init?: RequestInit) => {
      const url = new URL(typeof input === "string" || input instanceof URL ? input : input.url);
      const method = (init?.method ?? "GET").toUpperCase();
      calls.push(`${method} ${url.pathname}`);
      if (self.down) throw new TypeError("fetch failed");
      const auth = new Headers(init?.headers).get("authorization");
      if (auth !== `Bearer ${FAKE_KEY}`) return reply(401, error("unauthorized", "Bad key."));
      const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {};
      return route(method, url.pathname, body, url.searchParams);
    }) as typeof fetch,
  };

  function planOf(customerId: string): { key: string; source: string; until?: string | null } {
    if (self.owners.has(customerId)) return { key: "keeper", source: "override", until: null };
    const o = overrides.get(customerId);
    if (o) return { key: o.plan, source: "override", until: o.until };
    const s = subs.get(customerId);
    if (s && s.status !== "canceled") return { key: s.plan, source: "subscription" };
    return { key: "free", source: "default" };
  }

  function state(customerId: string) {
    const { key, source, until } = planOf(customerId);
    const plan = PLANS[key] ?? (PLANS.free as (typeof PLANS)[string]);
    const features: Record<string, unknown> = {};
    const owner = self.owners.has(customerId);
    for (const f of FEATURES) {
      const included = owner || f.key in plan.includes;
      const limit = owner ? null : included ? (plan.includes[f.key] ?? null) : 0;
      const unlimited = included && limit === null;
      const enabled = included && (limit === null || limit > 0);
      // Afterword has no on/off features: caps and allowances only.
      if (f.kind === "cap") features[f.key] = { kind: "cap", enabled, limit, unlimited };
      else {
        const used = self.used(customerId, f.key);
        features[f.key] = {
          kind: "allowance",
          enabled,
          limit,
          unlimited,
          used,
          remaining: unlimited ? null : Math.max(0, (limit ?? 0) - used),
          reset: f.reset,
          resetsAt: null,
        };
      }
    }
    const s = subs.get(customerId);
    return {
      customerId,
      mode: "test",
      plan: { key, name: plan.name, version: 1, source, ...(until === undefined ? {} : { until }) },
      subscription: s
        ? {
            id: `sub_${customerId}`,
            status: s.status ?? "active",
            plan: s.plan,
            interval: s.interval,
            currentPeriodEnd: s.currentPeriodEnd,
            cancelAtPeriodEnd: false,
            cancelAt: s.endsAt,
            endsAt: s.endsAt,
          }
        : null,
      owner,
      features,
    };
  }

  function route(
    method: string,
    path: string,
    body: Record<string, unknown>,
    query: URLSearchParams,
  ): Response {
    if (method === "GET" && path === "/v1/plans") {
      return reply(200, {
        mode: "test",
        features: FEATURES,
        plans: Object.entries(PLANS).map(([key, p]) => ({
          key,
          name: p.name,
          status: key === "keeper" ? self.keeperStatus : "draft",
          rank: p.rank,
          isDefault: key === "free",
          version: 1,
          includes: p.includes,
          prices:
            key === "keeper" && self.keeperPrice !== null
              ? [{ interval: "year", amount: self.keeperPrice, currency: "usd" }]
              : [],
        })),
      });
    }
    const marked = /^\/v1\/customers\/([^/]+)\/owner$/.exec(path);
    if (method === "PUT" && marked) {
      const id = decodeURIComponent(marked[1] ?? "");
      if (typeof body.owner !== "boolean")
        return reply(400, error("bad_request", "owner: a boolean"));
      if (body.owner) self.owners.add(id);
      else self.owners.delete(id);
      return reply(200, state(id));
    }
    const customer = /^\/v1\/customers\/([^/]+)$/.exec(path);
    if (method === "GET" && customer) {
      return reply(200, state(decodeURIComponent(customer[1] ?? "")));
    }
    if (method === "DELETE" && customer) {
      const id = decodeURIComponent(customer[1] ?? "");
      const s = subs.get(id);
      const paying = s !== undefined && s.status !== "canceled";
      const cancel = query.get("cancelSubscription") === "true";
      if (paying && !cancel)
        return reply(409, error("active_subscription", "They pay for a subscription."));
      for (const k of [...usage.keys()]) if (k.startsWith(`${id}:`)) usage.delete(k);
      subs.delete(id);
      overrides.delete(id);
      self.owners.delete(id);
      self.erased.push({ customerId: id, canceled: paying });
      return reply(200, {
        customerId: id,
        mode: "test",
        found: true,
        canceled: paying ? [`sub_${id}`] : [],
        fingerprint: "fp",
      });
    }
    if (method === "POST" && path === "/v1/check") {
      const customerId = String(body.customerId);
      const feature = String(body.feature);
      const now = state(customerId);
      const e = (now.features as Record<string, Record<string, unknown>>)[feature];
      if (!e) return reply(404, error("unknown_feature", `There is no feature "${feature}".`));
      const amount = typeof body.amount === "number" ? body.amount : undefined;
      const enabled = e.enabled as boolean;
      const limit = (e.limit as number | null | undefined) ?? null;
      const unlimited = (e.unlimited as boolean | undefined) ?? false;
      const used = (e.used as number | undefined) ?? null;
      const allowed =
        e.kind === "flag"
          ? enabled
          : e.kind === "cap"
            ? enabled && (amount === undefined || unlimited || (limit !== null && amount <= limit))
            : enabled &&
              ((amount ?? 1) <= 0 ||
                unlimited ||
                (limit !== null && (used ?? 0) + (amount ?? 1) <= limit));
      return reply(200, {
        allowed,
        feature,
        kind: e.kind,
        limit: e.kind === "flag" ? null : limit,
        unlimited: e.kind === "flag" ? false : unlimited,
        used: e.kind === "allowance" ? used : null,
        remaining: e.kind === "allowance" ? (e.remaining as number | null) : null,
        plan: now.plan.key,
      });
    }
    if (method === "POST" && path === "/v1/track") {
      const customerId = String(body.customerId);
      const feature = String(body.feature);
      const amount = Number(body.amount ?? 1);
      const key = `${customerId}:${String(body.idempotencyKey)}`;
      const before = answers.get(key);
      if (before !== undefined) return reply(200, { ...(before as object), replayed: true });
      const e = (state(customerId).features as Record<string, Record<string, unknown>>)[feature];
      if (!e) return reply(404, error("unknown_feature", `There is no feature "${feature}".`));
      if (e.kind !== "allowance") {
        return reply(400, error("not_countable", `"${feature}" isn't an allowance.`));
      }
      const used = e.used as number;
      const limit = e.limit as number | null;
      const unlimited = e.unlimited as boolean;
      const allowed = amount <= 0 || unlimited || (limit !== null && used + amount <= limit);
      const now = allowed ? Math.max(0, used + amount) : used;
      if (allowed) usage.set(`${customerId}:${feature}`, now);
      const answer = {
        allowed,
        feature,
        used: now,
        limit,
        unlimited,
        remaining: unlimited ? null : Math.max(0, (limit ?? 0) - now),
        replayed: false,
      };
      answers.set(key, answer);
      return reply(200, answer);
    }
    if (method === "POST" && (path === "/v1/checkout" || path === "/v1/portal")) {
      const customerId = String(body.customerId);
      if (path === "/v1/checkout" && !self.selling) {
        return reply(409, error("plan_not_for_sale", "Keeper isn't for sale in this mode."));
      }
      const existing = subs.has(customerId);
      if (path === "/v1/portal" && !existing) {
        return reply(404, error("no_stripe_customer", "This customer has never paid."));
      }
      const flow = typeof body.flow === "string" ? body.flow : "";
      if (flow === "cancel" && subs.get(customerId)?.status === "canceled")
        return reply(404, error("no_subscription", "They pay for nothing."));
      const kind = path === "/v1/checkout" && !existing ? "checkout" : "portal";
      sessions.push({ kind: path === "/v1/checkout" ? "checkout" : "portal", body });
      const back = encodeURIComponent(String(body.returnUrl ?? ""));
      return reply(200, {
        url: `${base}/${kind}/${encodeURIComponent(customerId)}?interval=${String(body.interval ?? "month")}${flow === "" ? "" : `&flow=${flow}`}&return=${back}`,
        kind,
      });
    }
    return reply(404, error("not_found", "No such endpoint."));
  }
  return self;
}

function error(code: string, message: string) {
  return { error: { code, message } };
}

function reply(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}
