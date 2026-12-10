"use server";

/**
 * "Make it count" steps on an entry page: a person marks a step done (today), not needed, or not
 * done after all. Opens the plan through pagePlan() (openPlan, the one door); steps.ts decides.
 */
import type { StepStatus } from "@afterword/core";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isNextSignal, messageFor, pagePlan } from "@/server/plan/page";
import { setStep } from "@/server/plan/steps";

export async function markStep(form: FormData): Promise<void> {
  const planId = String(form.get("plan") ?? "");
  const itemId = String(form.get("item") ?? "");
  const step = String(form.get("step") ?? "");
  const to = String(form.get("to") ?? "");
  const back = `/plan/${planId}/e/${itemId}`;
  const status: StepStatus =
    to === "done"
      ? { status: "done", on: new Date().toISOString().slice(0, 10) }
      : to === "not_needed"
        ? { status: "not_needed" }
        : { status: "not_started" };
  try {
    const { p } = await pagePlan(planId);
    await setStep(p, itemId, step, status);
  } catch (e) {
    if (isNextSignal(e)) throw e;
    redirect(`${back}?problem=${encodeURIComponent(messageFor(e))}#count`);
  }
  revalidatePath(back);
  redirect(`${back}#step-${step}`);
}
