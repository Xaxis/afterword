"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revokeGrant } from "@/server/auth/oauth";
import { removePasskey } from "@/server/auth/passkeys";
import { endSession, endSessionsExcept, listSessions } from "@/server/auth/sessions";
import { setName } from "@/server/auth/users";
import { requireViewer } from "@/server/auth/viewer";
import { logEvent } from "@/server/events";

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
