"use server";

/**
 * Papers and photos on an entry, from the entry page. Each opens the plan through pagePlan()
 * (openPlan, the one door) and leaves the deciding to entry-files.ts.
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { addEntryFile, removeEntryFile, restoreEntryFile } from "@/server/plan/entry-files";
import { isNextSignal, messageFor, pagePlan } from "@/server/plan/page";

type Sent = { ok: true } | { ok: false; message: string };

/** One file per call, so each stays inside the request limit. */
export async function sendEntryFile(planId: string, itemId: string, form: FormData): Promise<Sent> {
  try {
    const { p } = await pagePlan(planId);
    const file = form.get("file");
    if (!(file instanceof File) || !file.size)
      return { ok: false, message: "Please choose a file." };
    await addEntryFile(p, itemId, {
      name: file.name,
      bytes: Buffer.from(await file.arrayBuffer()),
    });
    revalidatePath(`/plan/${planId}/e/${itemId}`);
    return { ok: true };
  } catch (e) {
    if (isNextSignal(e)) throw e;
    return { ok: false, message: messageFor(e) };
  }
}

/** Without JavaScript: every chosen file at once, as they are. */
export async function sendEntryFilesForm(form: FormData): Promise<void> {
  const planId = String(form.get("plan") ?? "");
  const itemId = String(form.get("item") ?? "");
  const back = `/plan/${planId}/e/${itemId}`;
  try {
    const { p } = await pagePlan(planId);
    for (const f of form.getAll("files")) {
      if (f instanceof File && f.size) {
        await addEntryFile(p, itemId, { name: f.name, bytes: Buffer.from(await f.arrayBuffer()) });
      }
    }
  } catch (e) {
    if (isNextSignal(e)) throw e;
    redirect(`${back}?problem=${encodeURIComponent(messageFor(e))}#papers`);
  }
  revalidatePath(back);
  redirect(`${back}?filed=1#papers`);
}

export async function dropEntryFile(form: FormData): Promise<void> {
  const planId = String(form.get("plan") ?? "");
  const itemId = String(form.get("item") ?? "");
  const fileId = String(form.get("file") ?? "");
  const back = `/plan/${planId}/e/${itemId}`;
  try {
    const { p } = await pagePlan(planId);
    await removeEntryFile(p, itemId, fileId);
  } catch (e) {
    if (isNextSignal(e)) throw e;
    redirect(`${back}?problem=${encodeURIComponent(messageFor(e))}#papers`);
  }
  revalidatePath(back);
  redirect(`${back}?fileRemoved=${fileId}#papers`);
}

export async function bringBackEntryFile(form: FormData): Promise<void> {
  const planId = String(form.get("plan") ?? "");
  const itemId = String(form.get("item") ?? "");
  const fileId = String(form.get("file") ?? "");
  const back = `/plan/${planId}/e/${itemId}`;
  try {
    const { p } = await pagePlan(planId);
    await restoreEntryFile(p, itemId, fileId);
  } catch (e) {
    if (isNextSignal(e)) throw e;
    redirect(`${back}?problem=${encodeURIComponent(messageFor(e))}#papers`);
  }
  revalidatePath(back);
  redirect(`${back}?fileBack=1#papers`);
}
