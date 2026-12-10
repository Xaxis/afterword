"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isNextSignal, messageFor, pagePlan } from "@/server/plan/page";
import { endPause, pauseChanges } from "@/server/plan/safeguards";

const str = (f: FormData, k: string) => {
  const v = f.get(k);
  return typeof v === "string" ? v : "";
};

/** A trusted contact's "I'm worried": pause widening changes, or end a pause. */
export async function worried(form: FormData): Promise<void> {
  const planId = str(form, "plan");
  const back = `/plan/${planId}/worried`;
  const what = str(form, "what");
  try {
    const { p } = await pagePlan(planId, back);
    if (what === "end") await endPause(p);
    else {
      if (str(form, "understood") !== "yes") {
        redirect(`${back}?problem=${encodeURIComponent("Tick the box to say you understand.")}`);
      }
      await pauseChanges(p);
    }
  } catch (e) {
    if (isNextSignal(e)) throw e;
    redirect(`${back}?problem=${encodeURIComponent(messageFor(e))}`);
  }
  revalidatePath(`/plan/${planId}`, "layout");
  redirect(`${back}?${what === "end" ? "ended" : "paused"}=1`);
}
