"use server";

import { redirect } from "next/navigation";
import { parseEmail } from "@/server/auth/people";
import { setName } from "@/server/auth/users";
import { requireViewer } from "@/server/auth/viewer";
import { createPlan, createPlanFor } from "@/server/plan/access";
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
  if (name.length < 2) return { error: "Write your full name.", name, turn };
  if (name.length > 120) return { error: "Keep your name under 120 letters.", name, turn };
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
  redirect(`/plan/${planId}?${form.get("role") === "planner" ? "yours" : "joined"}=1`);
}

export interface StartForState {
  problem?: string;
  errors?: { name?: string; email?: string; you?: string };
  values?: { name: string; email: string; relationship: string; you: string };
  turn: number;
}

/**
 * A son or daughter starts a plan for someone else: the plan is theirs, in their name, and the
 * person starting it is its first helper until they take it over.
 */
export async function startPlanFor(prev: StartForState, form: FormData): Promise<StartForState> {
  const viewer = await requireViewer("/plans/new?for=someone");
  const values = {
    name: String(form.get("name") ?? "").trim(),
    email: String(form.get("email") ?? "").trim(),
    relationship: String(form.get("relationship") ?? "").trim(),
    you: String(form.get("you") ?? "").trim(),
  };
  const turn = prev.turn + 1;
  const errors: StartForState["errors"] = {};
  if (values.name.length < 2) errors.name = "Write their full name.";
  if (values.name.length > 120) errors.name = "Keep their name under 120 letters.";
  const email = parseEmail(values.email);
  if (!email) errors.email = "That doesn't look like an email address.";
  if (!viewer.user.name && values.you.length < 2)
    errors.you = "Write your name, so they know who started it.";
  if (Object.keys(errors).length) return { errors, values, turn };
  let id: string;
  try {
    if (!viewer.user.name) await setName(viewer.user.id, values.you);
    const label = viewer.user.name?.trim() || values.you;
    id = await createPlanFor({ ...viewer.actor, label }, viewer.user, {
      name: values.name,
      email: email!,
      relationship: values.relationship,
    });
  } catch (e) {
    if (isNextSignal(e)) throw e;
    return { problem: messageFor(e), values, turn };
  }
  redirect(`/plan/${id}/welcome`);
}
