"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Problem } from "@/components/Problem";
import { beginNote, endNote, sendNoteFile, sendNoteForm } from "./actions";

/** As large as the reader can use; a phone's photo shrinks to well under a megabyte. */
const LONGEST_SIDE = 2000;

async function shrink(file: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type)) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, LONGEST_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.85));
    if (!blob || (blob.size >= file.size && file.type !== "image/heic")) return file;
    return new File([blob], `${file.name.replace(/\.[A-Za-z0-9]+$/, "")}.jpg`, {
      type: "image/jpeg",
    });
  } catch {
    return file;
  }
}

/**
 * A photo, a file or typed text. With JavaScript, photos are shrunk on the device and sent one at
 * a time, with progress in words; without it, the form posts everything at once.
 */
export function NoteForm({ planId }: { planId: string }) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [chosen, setChosen] = useState<string[]>([]);

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setProblem(null);
    const data = new FormData(e.currentTarget);
    const files = data.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
    const text = String(data.get("text") ?? "");
    if (!files.length && !text.trim()) {
      setProblem("Please take a photo, choose a file, or type something first.");
      return;
    }
    setBusy("Getting ready…");
    const begun = await beginNote(planId, text);
    if (!begun.ok) {
      setBusy(null);
      setProblem(begun.message);
      return;
    }
    for (const [i, raw] of files.entries()) {
      setBusy(files.length > 1 ? `Sending photo ${i + 1} of ${files.length}…` : "Sending…");
      const one = new FormData();
      one.set("file", await shrink(raw));
      const sent = await sendNoteFile(planId, begun.note, one);
      if (!sent.ok) {
        setBusy(null);
        setProblem(`${raw.name}: ${sent.message}`);
        return;
      }
    }
    const done = await endNote(planId, begun.note);
    if (!done.ok) {
      setBusy(null);
      setProblem(done.message);
      return;
    }
    router.push(`/plan/${planId}/notes/${begun.note}`);
  }

  return (
    <form ref={form} action={sendNoteForm} onSubmit={send}>
      {problem ? <Problem items={[{ message: problem }]} /> : null}
      <input type="hidden" name="plan" value={planId} />
      <div className="mb-8">
        <label htmlFor="f-files" className="label">
          A photo of your notes, or a document
        </label>
        <span id="f-files-hint" className="hint">
          On a phone this lets you take a photo. You can choose up to 10 photos, or a PDF.
        </span>
        <input
          id="f-files"
          name="files"
          type="file"
          multiple
          accept="image/*,application/pdf"
          aria-describedby="f-files-hint"
          className="file-input"
          onChange={(e) => setChosen(Array.from(e.currentTarget.files ?? [], (f) => f.name))}
        />
        {chosen.length ? (
          <p className="note mt-2">
            {chosen.length === 1 ? "Chosen: " : `${chosen.length} chosen: `}
            {chosen.join(", ")}
          </p>
        ) : null}
      </div>
      <div className="mb-8">
        <label htmlFor="f-text" className="label">
          Or type or paste your notes
        </label>
        <span id="f-text-hint" className="hint">
          As much or as little as you like, in any order.
        </span>
        <textarea
          id="f-text"
          name="text"
          rows={6}
          className="input writing"
          aria-describedby="f-text-hint"
        />
      </div>
      <button type="submit" className="button" disabled={!!busy} aria-busy={!!busy}>
        {busy ?? "Read my note"}
      </button>
      <p className="note mt-3" aria-live="polite">
        {busy ? "Please keep this page open." : "Nothing is added to your plan until you check it."}
      </p>
    </form>
  );
}
