"use server";

/**
 * Letters for people outside the circle, from a letter's "Who sees this" page. Each opens the plan
 * through pagePlan() (openPlan, the one door) and leaves the deciding to letters.ts.
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { addOutside, removeOutside } from "@/server/plan/letters";
import { isNextSignal, messageFor, pagePlan } from "@/server/plan/page";

function where(form: FormData) {
  const planId = String(form.get("plan") ?? "");
  const itemId = String(form.get("item") ?? "");
  return { planId, itemId, back: `/plan/${planId}/e/${itemId}/share` };
}

export async function addOutsideAction(form: FormData): Promise<void> {
  const { planId, itemId, back } = where(form);
  try {
    const { p } = await pagePlan(planId);
    await addOutside(p, itemId, form.get("email"));
  } catch (e) {
    if (isNextSignal(e)) throw e;
    redirect(`${back}?problem=${encodeURIComponent(messageFor(e))}#outside`);
  }
  revalidatePath(back);
  redirect(`${back}?added=1#outside`);
}

export async function removeOutsideAction(form: FormData): Promise<void> {
  const { planId, itemId, back } = where(form);
  try {
    const { p } = await pagePlan(planId);
    await removeOutside(p, itemId, String(form.get("send") ?? ""));
  } catch (e) {
    if (isNextSignal(e)) throw e;
    redirect(`${back}?problem=${encodeURIComponent(messageFor(e))}#outside`);
  }
  revalidatePath(back);
  redirect(`${back}?stopped=1#outside`);
}
