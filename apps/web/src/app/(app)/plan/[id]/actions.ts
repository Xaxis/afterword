"use server";

/**
 * What a person does to a plan from the site. Every action opens the plan through pagePlan()
 * (openPlan, the one door) and leaves the deciding to items.ts and circle.ts.
 */
import { type Finding, findSecretsIn, kindOf } from "@afterword/core";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AppError } from "@/server/http";
import { setHomeState } from "@/server/plan/access";
import {
  approveMember,
  changeMember,
  changeTakeOverEmail,
  invite,
  inviteToTakeOver,
  removeMember,
  resendInvite,
} from "@/server/plan/circle";
import { erasePlan } from "@/server/plan/erase";
import {
  addItem,
  checkItem,
  markReviewed,
  removeItem,
  restoreItem,
  setSkipped,
  shareSection,
  updateItem,
} from "@/server/plan/items";
import { isNextSignal, messageFor, pagePlan } from "@/server/plan/page";

export interface EntryState {
  problem?: string;
  errors?: Record<string, string>;
  secrets?: Finding[];
  values?: Record<string, string>;
  /** Bumped on every answer, so the form remounts with what was typed. */
  turn: number;
}

function formValues(form: FormData, kindKey: string): Record<string, string> {
  const kind = kindOf(kindKey);
  const out: Record<string, string> = {};
  if (!kind) return out;
  for (const f of kind.fields) {
    const v = form.get(f.key);
    out[f.key] = typeof v === "string" ? v : "";
  }
  return out;
}

const str = (form: FormData, key: string) => {
  const v = form.get(key);
  return typeof v === "string" ? v : "";
};

export async function saveEntry(prev: EntryState, form: FormData): Promise<EntryState> {
  const planId = str(form, "plan");
  const kindKey = str(form, "kind");
  const itemId = str(form, "item");
  const then = str(form, "then");
  const values = formValues(form, kindKey);
  const turn = prev.turn + 1;
  let savedId: string;
  try {
    const { p } = await pagePlan(planId);
    // Secrets are named before anything is saved; "Save it as it is" sends secret_ok, which items.ts
    // still refuses for what is never kept (a full SSN, card number or recovery phrase).
    if (str(form, "secret_ok") !== "1") {
      const secrets = findSecretsIn(values);
      if (secrets.length) return { secrets, values, turn };
    }
    if (itemId) {
      const rev = Number(str(form, "rev"));
      const item = await updateItem(p, itemId, {
        values,
        rev: Number.isFinite(rev) ? rev : undefined,
      });
      savedId = item.id;
    } else {
      const { item } = await addItem(p, { kind: kindKey, values, source: "site" });
      savedId = item.id;
    }
  } catch (e) {
    if (isNextSignal(e)) throw e;
    const message = messageFor(e);
    const field = message.includes(":")
      ? kindOf(kindKey)?.fields.find((f) => message.startsWith(`${f.label}:`))
      : undefined;
    if (field) {
      return {
        errors: { [field.key]: message.slice(field.label.length + 1).trim() },
        values,
        turn,
      };
    }
    return { problem: message, values, turn };
  }
  revalidatePath(`/plan/${planId}`, "layout");
  if (then === "next") redirect(`/plan/${planId}/next?after=${kindKey}&saved=${savedId}`);
  redirect(`/plan/${planId}/e/${savedId}?saved=1`);
}

export async function removeEntry(form: FormData): Promise<void> {
  const planId = str(form, "plan");
  const itemId = str(form, "item");
  const { p } = await pagePlan(planId);
  const kind = kindOf(str(form, "kind"));
  await removeItem(p, itemId);
  revalidatePath(`/plan/${planId}`, "layout");
  redirect(`/plan/${planId}/s/${kind?.section ?? ""}?removed=${itemId}`);
}

export async function checkEntry(form: FormData): Promise<void> {
  const planId = str(form, "plan");
  const itemId = str(form, "item");
  const { p } = await pagePlan(planId);
  try {
    await checkItem(p, itemId, Number(str(form, "rev")));
  } catch (e) {
    if (isNextSignal(e)) throw e;
    redirect(`/plan/${planId}/e/${itemId}?problem=${encodeURIComponent(messageFor(e))}`);
  }
  revalidatePath(`/plan/${planId}`, "layout");
  redirect(`/plan/${planId}/e/${itemId}?checked=1`);
}

/** "It's still right": the entry was looked at today and kept as it is. */
export async function stillRight(form: FormData): Promise<void> {
  const planId = str(form, "plan");
  const itemId = str(form, "item");
  const { p } = await pagePlan(planId);
  try {
    await markReviewed(p, itemId);
  } catch (e) {
    if (isNextSignal(e)) throw e;
    redirect(`/plan/${planId}/e/${itemId}?problem=${encodeURIComponent(messageFor(e))}`);
  }
  revalidatePath(`/plan/${planId}`, "layout");
  redirect(`/plan/${planId}/e/${itemId}?looked=1`);
}

export async function restoreEntry(form: FormData): Promise<void> {
  const planId = str(form, "plan");
  const itemId = str(form, "item");
  const { p } = await pagePlan(planId);
  await restoreItem(p, itemId);
  revalidatePath(`/plan/${planId}`, "layout");
  redirect(`/plan/${planId}/e/${itemId}?restored=1`);
}

export async function skipKind(form: FormData): Promise<void> {
  const planId = str(form, "plan");
  const kindKey = str(form, "kind");
  const back = str(form, "back");
  const { p } = await pagePlan(planId);
  await setSkipped(
    p,
    kindKey,
    str(form, "undo") === "1"
      ? "undo"
      : str(form, "answer") === "not_sure"
        ? "not_sure"
        : "doesnt_apply",
  );
  revalidatePath(`/plan/${planId}`, "layout");
  if (back === "next") redirect(`/plan/${planId}/next?after=${kindKey}`);
  redirect(`/plan/${planId}/s/${kindOf(kindKey)?.section ?? ""}#k-${kindKey}`);
}

export interface FormState {
  problem?: string;
  errors?: Record<string, string>;
  values?: Record<string, string>;
  done?: string;
  turn: number;
}

export async function saveSharing(prev: FormState, form: FormData): Promise<FormState> {
  const planId = str(form, "plan");
  const itemId = str(form, "item");
  const turn = prev.turn + 1;
  try {
    const { p } = await pagePlan(planId);
    const after = str(form, "after");
    await updateItem(p, itemId, {
      sharing: {
        now: str(form, "now"),
        after,
        people:
          after === "people" ? form.getAll("people").filter((x) => typeof x === "string") : [],
        incapacity: str(form, "incapacity") === "yes",
      },
    });
  } catch (e) {
    if (isNextSignal(e)) throw e;
    return { problem: messageFor(e), turn };
  }
  revalidatePath(`/plan/${planId}`, "layout");
  redirect(`/plan/${planId}/e/${itemId}?shared=1`);
}

/** Who sees every entry of a chapter at once (planner only; items.ts decides). */
export async function saveSectionSharing(prev: FormState, form: FormData): Promise<FormState> {
  const planId = str(form, "plan");
  const section = str(form, "section");
  const turn = prev.turn + 1;
  let changed = 0;
  try {
    const { p } = await pagePlan(planId);
    const after = str(form, "after");
    changed = await shareSection(p, section, {
      now: str(form, "now"),
      after,
      people: after === "people" ? form.getAll("people").filter((x) => typeof x === "string") : [],
      incapacity: str(form, "incapacity") === "yes",
    });
  } catch (e) {
    if (isNextSignal(e)) throw e;
    return { problem: messageFor(e), turn };
  }
  revalidatePath(`/plan/${planId}`, "layout");
  redirect(`/plan/${planId}/s/${encodeURIComponent(section)}?shared=${changed}`);
}

/**
 * Which state the planner lives in, chosen where a step differs by state. Goes back to the page it
 * came from, which must be inside this plan.
 */
export async function saveHomeState(form: FormData): Promise<void> {
  const planId = str(form, "plan");
  const raw = str(form, "state");
  const wanted = str(form, "back");
  const back =
    wanted.startsWith(`/plan/${planId}/`) || wanted === `/plan/${planId}`
      ? wanted
      : `/plan/${planId}`;
  const [path, hash = ""] = back.split("#");
  try {
    const { p } = await pagePlan(planId);
    await setHomeState(p, raw === "" ? null : raw);
  } catch (e) {
    if (isNextSignal(e)) throw e;
    redirect(`${path}?problem=${encodeURIComponent(messageFor(e))}${hash ? `#${hash}` : ""}`);
  }
  revalidatePath(`/plan/${planId}`, "layout");
  redirect(back);
}

export async function inviteSomeone(prev: FormState, form: FormData): Promise<FormState> {
  const planId = str(form, "plan");
  const values = {
    name: str(form, "name"),
    email: str(form, "email"),
    relationship: str(form, "relationship"),
    role: str(form, "role"),
    executor: str(form, "executor"),
  };
  const turn = prev.turn + 1;
  const errors: Record<string, string> = {};
  if (!values.name.trim()) errors.name = "Give their name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = "Give their email address, like name@example.com.";
  }
  if (values.role !== "helper" && values.role !== "trusted")
    errors.role = "Choose what they'll do.";
  if (Object.keys(errors).length) return { errors, values, turn };
  try {
    const { p, viewer } = await pagePlan(planId);
    await invite(p, viewer.fresh, {
      name: values.name,
      email: values.email,
      relationship: values.relationship,
      role: values.role as "helper" | "trusted",
      executor: values.executor === "yes",
    });
  } catch (e) {
    if (isNextSignal(e)) throw e;
    return { problem: messageFor(e), values, turn };
  }
  revalidatePath(`/plan/${planId}/circle`);
  redirect(`/plan/${planId}/circle?invited=1`);
}

export async function circleAction(form: FormData): Promise<void> {
  const planId = str(form, "plan");
  const memberId = str(form, "member");
  const what = str(form, "what");
  const { p, viewer } = await pagePlan(planId);
  let note = "";
  try {
    if (what === "approve") {
      await approveMember(p, viewer.fresh, memberId);
      note = "approved";
    } else if (what === "remove" || what === "decline" || what === "remove_checked") {
      await removeMember(p, viewer.fresh, memberId, { checked: what === "remove_checked" });
      note = what === "decline" ? "declined" : "removed";
    } else if (what === "resend") {
      await resendInvite(p, viewer.fresh, memberId);
      note = "resent";
    } else if (what === "leave") {
      await removeMember(p, true, p.member.id);
      redirect("/plans?left=1");
    }
  } catch (e) {
    if (isNextSignal(e)) throw e;
    // The isolation check: one calm question, alone on its page, before the removal.
    if (e instanceof AppError && e.code === "check_first") {
      redirect(`/plan/${planId}/circle/${memberId}/remove`);
    }
    redirect(`/plan/${planId}/circle?problem=${encodeURIComponent(messageFor(e))}`);
  }
  revalidatePath(`/plan/${planId}/circle`);
  redirect(`/plan/${planId}/circle?${note}=1`);
}

export async function changePerson(prev: FormState, form: FormData): Promise<FormState> {
  const planId = str(form, "plan");
  const memberId = str(form, "member");
  const turn = prev.turn + 1;
  try {
    const { p, viewer } = await pagePlan(planId);
    const role = str(form, "role");
    await changeMember(p, viewer.fresh, memberId, {
      role: role === "helper" || role === "trusted" ? role : undefined,
      executor: str(form, "executor") === "yes",
      relationship: str(form, "relationship"),
    });
  } catch (e) {
    if (isNextSignal(e)) throw e;
    return { problem: messageFor(e), turn };
  }
  revalidatePath(`/plan/${planId}/circle`);
  redirect(`/plan/${planId}/circle?changed=1`);
}

/** The planner deletes their plan for good (plan/[id]/delete). */
export async function deletePlan(form: FormData): Promise<void> {
  const planId = str(form, "plan");
  const back = `/plan/${planId}/delete`;
  try {
    const { p, viewer } = await pagePlan(planId, back);
    if (str(form, "understood") !== "yes") {
      redirect(`${back}?problem=${encodeURIComponent("Tick the box first.")}`);
    }
    await erasePlan(p, viewer.fresh);
  } catch (e) {
    if (isNextSignal(e)) throw e;
    redirect(`${back}?problem=${encodeURIComponent(messageFor(e))}`);
  }
  revalidatePath("/plans");
  redirect("/plans?deleted=1");
}

/** A helper setting a plan up invites the person it's about to take it over, or again. */
export async function changeOfferEmail(form: FormData): Promise<void> {
  const planId = str(form, "plan");
  const { p } = await pagePlan(planId);
  try {
    await changeTakeOverEmail(p, str(form, "email"));
  } catch (e) {
    if (isNextSignal(e)) throw e;
    redirect(`/plan/${planId}?problem=${encodeURIComponent(messageFor(e))}#h-offer`);
  }
  revalidatePath(`/plan/${planId}`, "layout");
  redirect(`/plan/${planId}?readdressed=1#h-offer`);
}

export async function offerPlan(form: FormData): Promise<void> {
  const planId = str(form, "plan");
  const { p } = await pagePlan(planId);
  try {
    await inviteToTakeOver(p);
  } catch (e) {
    if (isNextSignal(e)) throw e;
    redirect(`/plan/${planId}?problem=${encodeURIComponent(messageFor(e))}`);
  }
  revalidatePath(`/plan/${planId}`, "layout");
  redirect(`/plan/${planId}?offered=1`);
}
