"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isNextSignal, messageFor, pagePlan } from "@/server/plan/page";
import {
  confirmReport,
  makeReport,
  managing,
  setWait,
  stopReport,
  takeBackPlan,
} from "@/server/plan/release";
import { setCheckOn } from "@/server/plan/touch";

const str = (f: FormData, k: string) => {
  const v = f.get(k);
  return typeof v === "string" ? v : "";
};

export async function tellAfterword(form: FormData): Promise<void> {
  const planId = str(form, "plan");
  const back = `/plan/${planId}/report`;
  try {
    const { p } = await pagePlan(planId, back);
    if (str(form, "understood") !== "yes") {
      redirect(
        `${back}?problem=${encodeURIComponent("Tick the box to say you understand what happens next.")}`,
      );
    }
    await makeReport(p, {
      kind: str(form, "kind"),
      note: str(form, "note"),
      obituary: str(form, "obituary"),
      funeralHome: str(form, "funeral_home"),
    });
  } catch (e) {
    if (isNextSignal(e)) throw e;
    redirect(`${back}?problem=${encodeURIComponent(messageFor(e))}`);
  }
  revalidatePath(`/plan/${planId}`, "layout");
  redirect(`${back}?told=1`);
}

export async function reportAnswer(form: FormData): Promise<void> {
  const planId = str(form, "plan");
  const back = `/plan/${planId}/report`;
  try {
    const { p } = await pagePlan(planId, back);
    if (str(form, "what") === "confirm") await confirmReport(p, str(form, "report"));
    else await stopReport(p, str(form, "report"), str(form, "why"));
  } catch (e) {
    if (isNextSignal(e)) throw e;
    redirect(`${back}?problem=${encodeURIComponent(messageFor(e))}`);
  }
  revalidatePath(`/plan/${planId}`, "layout");
  redirect(`${back}?${str(form, "what") === "confirm" ? "confirmed" : "stopped"}=1`);
}

export async function saveWait(form: FormData): Promise<void> {
  const planId = str(form, "plan");
  const back = `/plan/${planId}/release`;
  try {
    const { p, viewer } = await pagePlan(planId, back);
    await setWait(p, viewer.fresh, Number(str(form, "wait")));
  } catch (e) {
    if (isNextSignal(e)) throw e;
    redirect(`${back}?problem=${encodeURIComponent(messageFor(e))}`);
  }
  redirect(`${back}?saved=1`);
}

/** "Check on me": after how many months of silence, or off. */
export async function saveCheckOn(form: FormData): Promise<void> {
  const planId = str(form, "plan");
  const back = `/plan/${planId}/release`;
  const months = str(form, "months");
  try {
    const { p } = await pagePlan(planId, back);
    await setCheckOn(p, months === "off" ? null : Number(months));
  } catch (e) {
    if (isNextSignal(e)) throw e;
    redirect(`${back}?problem=${encodeURIComponent(messageFor(e))}#check-on-me`);
  }
  redirect(`${back}?checkon=${months === "off" ? "off" : "on"}#check-on-me`);
}

/** The planner, alive, after a death release: "It's me: take my plan back". */
export async function takeBack(form: FormData): Promise<void> {
  const planId = str(form, "plan");
  const back = `/plan/${planId}`;
  try {
    const { p, viewer } = await pagePlan(planId, back);
    if (!viewer.fresh) redirect(`/signin?again=1&next=${encodeURIComponent(`${back}?takeback=1`)}`);
    await takeBackPlan(p, viewer.fresh);
  } catch (e) {
    if (isNextSignal(e)) throw e;
    redirect(`${back}?problem=${encodeURIComponent(messageFor(e))}`);
  }
  revalidatePath(back, "layout");
  redirect(`${back}?takenback=1`);
}

/** The planner's own "I'm managing my affairs": stops a report that they can't, or ends a release. */
export async function managingNow(form: FormData): Promise<void> {
  const planId = str(form, "plan");
  const back = `/plan/${planId}`;
  let what: "report" | "release" | null = null;
  try {
    const { p } = await pagePlan(planId, back);
    what = await managing(p);
  } catch (e) {
    if (isNextSignal(e)) throw e;
    redirect(`${back}?problem=${encodeURIComponent(messageFor(e))}`);
  }
  revalidatePath(back, "layout");
  redirect(`${back}?managing=${what ?? "ended"}`);
}
