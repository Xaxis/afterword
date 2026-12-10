"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revokeGrant } from "@/server/auth/oauth";
import { removePasskey } from "@/server/auth/passkeys";
import { groupRecoveryCode, makeRecoveryCode } from "@/server/auth/recovery";
import { endSession, endSessionsExcept, listSessions } from "@/server/auth/sessions";
import { setName } from "@/server/auth/users";
import { requireViewer } from "@/server/auth/viewer";
import { billingPortal, keeperCheckout } from "@/server/billing";
import { env } from "@/server/env";
import { logEvent } from "@/server/events";
import { AppError } from "@/server/http";
import { openPlan } from "@/server/plan/access";
import { removeOwnKey, setOwnKey } from "@/server/plan/own-key";
import { isNextSignal, messageFor } from "@/server/plan/page";
import { setNudge } from "@/server/plan/touch";
import { dateWords } from "@/server/plan/words";

const back = (note: string) => redirect(`/settings?${note}#${note.split("=")[0]}`);

export async function saveName(form: FormData): Promise<void> {
  const v = await requireViewer("/settings");
  const name = String(form.get("name") ?? "")
    .trim()
    .slice(0, 120);
  if (name.length >= 2) await setName(v.user.id, name);
  back("named=1");
}

export async function savePages(form: FormData): Promise<void> {
  await requireViewer("/settings");
  const choice = String(form.get("pages") ?? "");
  const jar = await cookies();
  if (choice === "light" || choice === "dark") {
    jar.set("aw_pages", choice, {
      path: "/",
      maxAge: 400 * 86_400,
      sameSite: "lax",
      secure: true,
      httpOnly: true,
    });
  } else {
    jar.delete("aw_pages");
  }
  const text = String(form.get("text") ?? "");
  if (text === "larger" || text === "largest") {
    jar.set("aw_text", text, {
      path: "/",
      maxAge: 400 * 86_400,
      sameSite: "lax",
      secure: true,
      httpOnly: true,
    });
  } else {
    jar.delete("aw_text");
  }
  back("pages=1");
}

export async function dropPasskey(form: FormData): Promise<void> {
  const v = await requireViewer("/settings");
  const r = await removePasskey(v.actor, v.user, v.session, String(form.get("passkey") ?? ""));
  if (r.kind === "not_fresh")
    redirect(`/signin?again=1&next=${encodeURIComponent("/settings#devices")}`);
  if (r.kind !== "ok") back(`problem=${encodeURIComponent(r.message)}`);
  back("passkey=1");
}

export async function signOutOthers(): Promise<void> {
  const v = await requireViewer("/settings");
  const n = await endSessionsExcept(v.user.id, v.session.id);
  await logEvent(v.actor, { action: "auth.signed_out_others", detail: { sessions: n } });
  back("others=1");
}

export async function signOutOne(form: FormData): Promise<void> {
  const v = await requireViewer("/settings");
  const id = String(form.get("session") ?? "");
  const mine = (await listSessions(v.user.id)).some((s) => s.id === id);
  if (mine && id !== v.session.id) await endSession(id);
  back("others=1");
}

export async function disconnect(form: FormData): Promise<void> {
  const v = await requireViewer("/settings");
  await revokeGrant(v.actor, v.user.id, String(form.get("grant") ?? ""));
  back("assistant=1");
}

export async function saveOwnKey(form: FormData): Promise<void> {
  const v = await requireViewer("/settings");
  try {
    if (!v.fresh) throw new AppError(403, "not_fresh", "To change this, sign in again first.");
    await setOwnKey(v.actor, v.user.id, {
      provider: String(form.get("provider") ?? ""),
      apiKey: String(form.get("key") ?? ""),
      model: String(form.get("model") ?? "") || undefined,
    });
  } catch (e) {
    if (isNextSignal(e)) throw e;
    redirect(`/settings?keyproblem=${encodeURIComponent(messageFor(e))}#own-key`);
  }
  redirect("/settings?ownkey=1#own-key");
}

export async function dropOwnKey(): Promise<void> {
  const v = await requireViewer("/settings");
  await removeOwnKey(v.actor, v.user.id);
  redirect("/settings?ownkey=0#own-key");
}

/** "Get Keeper": off to Stripe Checkout (or the portal, for someone who already pays). */
export async function getKeeper(): Promise<void> {
  const v = await requireViewer("/settings");
  let url: string;
  try {
    url = await keeperCheckout(
      { id: v.user.id, email: v.user.email },
      `${env().PUBLIC_ORIGIN}/settings?billing=done#plan`,
    );
  } catch (e) {
    if (isNextSignal(e)) throw e;
    redirect(`/settings?problem=${encodeURIComponent(messageFor(e))}#plan`);
  }
  redirect(url);
}

/** "Manage billing": the card, invoices and cancelling, on Stripe's page. */
export async function manageBilling(): Promise<void> {
  const v = await requireViewer("/settings");
  let url: string;
  try {
    url = await billingPortal(v.user.id, `${env().PUBLIC_ORIGIN}/settings#plan`);
  } catch (e) {
    if (isNextSignal(e)) throw e;
    redirect(`/settings?problem=${encodeURIComponent(messageFor(e))}#plan`);
  }
  redirect(url);
}

/** "Emails about your plan": every 3, 6 or 12 months, or never. */
export async function saveNudge(form: FormData): Promise<void> {
  const v = await requireViewer("/settings");
  const months = String(form.get("months") ?? "");
  try {
    const p = await openPlan(v.actor, v.user.id, String(form.get("plan") ?? ""));
    await setNudge(p, months === "never" ? null : Number(months));
  } catch (e) {
    if (isNextSignal(e)) throw e;
    redirect(`/settings?problem=${encodeURIComponent(messageFor(e))}#emails`);
  }
  back("emails=1");
}

export interface SheetState {
  code?: string;
  name?: string;
  date?: string;
  error?: string;
}

/**
 * A new recovery sheet's code, shown once. It needs a sign-in from the last few minutes: whoever
 * holds the sheet can get into the account.
 */
export async function makeSheet(_prev: SheetState, _form: FormData): Promise<SheetState> {
  const v = await requireViewer("/settings");
  if (!v.fresh) {
    return { error: "To make a recovery sheet, sign in again first. It keeps your account safe." };
  }
  const code = await makeRecoveryCode(v.user.id);
  return {
    code: groupRecoveryCode(code),
    name: v.user.name?.trim() || v.user.email,
    date: dateWords(new Date()),
  };
}
