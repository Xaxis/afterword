"use server";

import { redirect } from "next/navigation";
import { setName } from "@/server/auth/users";
import { requireViewer } from "@/server/auth/viewer";
import { createPlan } from "@/server/plan/access";
import { acceptWaiting } from "@/server/plan/circle";
import { isNextSignal, messageFor } from "@/server/plan/page";

export interface StartState {
  problem?: string;
  error?: string;
  name?: string;
  turn: number;
}

export async function startPlan(prev: StartState, form: FormData): Promise<StartState> {
  const viewer = await requireViewer("/plans/new");
  const name = String(form.get("name") ?? "").trim();
  const turn = prev.turn + 1;
  if (name.length < 2) return { error: "Please write your full name.", name, turn };
  if (name.length > 120) return { error: "Please keep your name under 120 letters.", name, turn };
  let id: string;
  try {
    if (!viewer.user.name) await setName(viewer.user.id, name);
    id = await createPlan(viewer.actor, viewer.user, { name });
  } catch (e) {
    if (isNextSignal(e)) throw e;
    return { problem: messageFor(e), name, turn };
  }
  redirect(`/plan/${id}/welcome`);
}

export async function acceptFromList(form: FormData): Promise<void> {
  const viewer = await requireViewer("/plans");
  const planId = await acceptWaiting(String(form.get("member") ?? ""), viewer.user);
  redirect(`/plan/${planId}?joined=1`);
}
