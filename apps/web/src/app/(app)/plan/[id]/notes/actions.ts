"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import {
  addNoteFile,
  finishNote,
  keepSuggestion,
  readHeldNote,
  readNote,
  removeNote,
  setAsideSuggestion,
  startNote,
} from "@/server/plan/notes";
import { isNextSignal, messageFor, pagePlan } from "@/server/plan/page";

const str = (f: FormData, k: string) => {
  const v = f.get(k);
  return typeof v === "string" ? v : "";
};

type Answer = { ok: true; note: string } | { ok: false; message: string };

/** Reading happens after the page has answered; the note's page refreshes until it's done. */
function readSoon(noteId: string) {
  after(async () => {
    await readNote(noteId);
  });
}

/** Called from the note form with JavaScript: the text first, then each photo on its own. */
export async function beginNote(planId: string, text: string): Promise<Answer> {
  try {
    const { p } = await pagePlan(planId);
    return { ok: true, note: await startNote(p, { text }) };
  } catch (e) {
    return { ok: false, message: messageFor(e) };
  }
}

export async function sendNoteFile(
  planId: string,
  noteId: string,
  form: FormData,
): Promise<Answer> {
  try {
    const { p } = await pagePlan(planId);
    const file = form.get("file");
    if (!(file instanceof File))
      return { ok: false, message: "That file didn't arrive. Try again." };
    await addNoteFile(p, noteId, { name: file.name, bytes: Buffer.from(await file.arrayBuffer()) });
    return { ok: true, note: noteId };
  } catch (e) {
    return { ok: false, message: messageFor(e) };
  }
}

export async function endNote(planId: string, noteId: string): Promise<Answer> {
  try {
    const { p } = await pagePlan(planId);
    if (!(await finishNote(p, noteId))) {
      return { ok: false, message: "Take a photo, choose a file, or type something first." };
    }
    readSoon(noteId);
    return { ok: true, note: noteId };
  } catch (e) {
    return { ok: false, message: messageFor(e) };
  }
}

/** The same, in one go, for a browser without JavaScript. */
export async function sendNoteForm(form: FormData): Promise<void> {
  const planId = str(form, "plan");
  const back = `/plan/${planId}/notes`;
  let noteId = "";
  try {
    const { p } = await pagePlan(planId, back);
    noteId = await startNote(p, { text: str(form, "text") });
    for (const f of form.getAll("files")) {
      if (f instanceof File && f.size > 0) {
        await addNoteFile(p, noteId, { name: f.name, bytes: Buffer.from(await f.arrayBuffer()) });
      }
    }
    if (!(await finishNote(p, noteId))) {
      redirect(
        `${back}?problem=${encodeURIComponent("Take a photo, choose a file, or type something first.")}`,
      );
    }
  } catch (e) {
    if (isNextSignal(e)) throw e;
    redirect(`${back}?problem=${encodeURIComponent(messageFor(e))}`);
  }
  readSoon(noteId);
  redirect(`${back}/${noteId}`);
}

export async function noteAnswer(form: FormData): Promise<void> {
  const planId = str(form, "plan");
  const noteId = str(form, "note");
  const back = `/plan/${planId}/notes/${noteId}`;
  const what = str(form, "what");
  let to = back;
  try {
    const { p } = await pagePlan(planId, back);
    if (what === "keep") {
      const values: Record<string, string> = {};
      const checked = new Set<string>();
      for (const [k, v] of form.entries()) {
        if (k.startsWith("v.") && typeof v === "string") values[k.slice(2)] = v;
        if (k.startsWith("checked.") && v === "yes") checked.add(k.slice(8));
      }
      await keepSuggestion(p, noteId, str(form, "suggestion"), values, checked);
      to = `${back}#${str(form, "suggestion")}`;
    } else if (what === "aside") {
      await setAsideSuggestion(p, noteId, str(form, "suggestion"));
      to = `${back}#${str(form, "suggestion")}`;
    } else if (what === "letin") {
      await readHeldNote(p, noteId);
      readSoon(noteId);
    } else if (what === "delete") {
      await removeNote(p, noteId);
      to = `/plan/${planId}/notes?deleted=1`;
    }
  } catch (e) {
    if (isNextSignal(e)) throw e;
    const at = what === "keep" ? `#${str(form, "suggestion")}` : "";
    redirect(`${back}?problem=${encodeURIComponent(messageFor(e))}${at}`);
  }
  revalidatePath(`/plan/${planId}`, "layout");
  redirect(to);
}

export async function saveNotesEmail(form: FormData): Promise<void> {
  const planId = str(form, "plan");
  const back = `/plan/${planId}/notes/email`;
  try {
    const { p, viewer } = await pagePlan(planId, back);
    const { setNotesFrom } = await import("@/server/plan/notes-email");
    await setNotesFrom(p, viewer.fresh, str(form, "from"), str(form, "renew") === "1");
  } catch (e) {
    if (isNextSignal(e)) throw e;
    redirect(`${back}?problem=${encodeURIComponent(messageFor(e))}`);
  }
  redirect(`${back}?saved=1`);
}
