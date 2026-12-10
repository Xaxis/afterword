/**
 * "Make it count": the steps a person reports done on an entry's pathway (@afterword/core/pathway).
 * Sealed with the plan's key like the rest of the entry, and shared exactly as the entry is. Only a
 * person who may change the entry sets a step, on the site: an assistant may suggest one, never set
 * it (the model reads; the person confirms). Never after a death: the plan is kept as it was.
 */
import { canSetStep, nextStep, pathwayOf, type StepStatus, writeStep } from "@afterword/core";
import { seal, unseal } from "../crypto";
import { pg } from "../db";
import { logEvent } from "../events";
import { AppError } from "../http";
import { type OpenPlan, requireNotReleased, touchPlan } from "./access";
import { getItem, listItems } from "./items";

const stepsAad = (id: string) => `item:${id}:steps`;

/** The step values the person has reported on an entry they can see. */
export async function stepsOf(p: OpenPlan, itemId: string): Promise<Record<string, string>> {
  await getItem(p, itemId);
  const [r] = await pg()<{ steps_sealed: string | null }[]>`
    select steps_sealed from afterword.items where id = ${itemId} and plan_id = ${p.plan.id}`;
  if (!r?.steps_sealed) return {};
  return JSON.parse(unseal(p.key, r.steps_sealed, stepsAad(itemId))) as Record<string, string>;
}

export async function setStep(
  p: OpenPlan,
  itemId: string,
  stepKey: string,
  status: StepStatus,
): Promise<void> {
  requireNotReleased(p);
  if (p.actor.via !== "site") {
    throw new AppError(403, "person_only", "Only a person can mark a step done.");
  }
  const item = await getItem(p, itemId);
  if (!item.canEdit) {
    throw new AppError(403, "read_only", "You can read this entry but not change it.");
  }
  const step = pathwayOf(item.kind.key)?.steps.find((s) => s.key === stepKey);
  if (!step) throw new AppError(404, "not_found", "That step isn't part of this entry.");
  if (!canSetStep(step, status)) {
    throw new AppError(400, "bad_step", "That step can't be marked that way.");
  }
  const now = await stepsOf(p, itemId);
  const value = writeStep(status);
  if (value) now[stepKey] = value;
  else delete now[stepKey];
  await pg().begin(async (tx) => {
    await tx`
      update afterword.items set steps_sealed = ${seal(p.key, JSON.stringify(now), stepsAad(itemId))},
        updated_by = ${p.actor.id}, updated_at = now()
      where id = ${itemId} and plan_id = ${p.plan.id}`;
    // Which entry, never which step or what it says: that is content.
    await logEvent(
      p.actor,
      { planId: p.plan.id, action: "item.steps_changed", target: itemId },
      tx,
    );
    await touchPlan(p.plan.id, tx);
  });
}

/**
 * The next step of every entry with a pathway that this person can see, for the front page:
 * "Will: sign in front of witnesses". Entries whose steps are all done or not needed are left out.
 */
export async function nextSteps(
  p: OpenPlan,
): Promise<{ itemId: string; title: string; kind: string; step: string }[]> {
  const items = (await listItems(p, { includeDrafts: true })).filter((i) => pathwayOf(i.kind.key));
  if (!items.length) return [];
  const rows = await pg()<{ id: string; steps_sealed: string | null }[]>`
    select id, steps_sealed from afterword.items
    where plan_id = ${p.plan.id} and id = any(${items.map((i) => i.id)})`;
  const stored = new Map(
    rows.map((r) => [
      r.id,
      r.steps_sealed
        ? (JSON.parse(unseal(p.key, r.steps_sealed, stepsAad(r.id))) as Record<string, string>)
        : {},
    ]),
  );
  return items.flatMap((i) => {
    const step = nextStep(pathwayOf(i.kind.key)!, stored.get(i.id) ?? {});
    return step ? [{ itemId: i.id, title: i.title, kind: i.kind.label, step: step.label }] : [];
  });
}
