"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { markTask } from "@/server/plan/after";
import { isNextSignal, messageFor, pagePlan } from "@/server/plan/page";

const WHAT = new Set(["claim", "unclaim", "done", "undone"]);

/** Takes on a task on "What to do now", says it's done, or takes either back. */
export async function markAfter(form: FormData): Promise<void> {
  const planId = String(form.get("plan") ?? "");
  const key = String(form.get("key") ?? "");
  const what = String(form.get("what") ?? "");
  if (!WHAT.has(what)) redirect(`/plan/${planId}/after`);
  const { p } = await pagePlan(planId);
  try {
    await markTask(p, key, what as "claim" | "unclaim" | "done" | "undone");
  } catch (e) {
    if (isNextSignal(e)) throw e;
    redirect(`/plan/${planId}/after?problem=${encodeURIComponent(messageFor(e))}`);
  }
  revalidatePath(`/plan/${planId}/after`);
  redirect(`/plan/${planId}/after#t-${key.replace(":", "-")}`);
}
