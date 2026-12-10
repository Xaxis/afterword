"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FilePicker } from "@/components/FilePicker";
import { Problem } from "@/components/Problem";
import { shrink } from "@/components/shrink";
import { sendEntryFile, sendEntryFilesForm } from "./file-actions";

/**
 * Adds photos or PDFs to an entry. With JavaScript, photos are shrunk on the device and sent one
 * at a time, with progress in words; without it, the form posts them all at once.
 */
export function AddPapers({ planId, itemId }: { planId: string; itemId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  // Once something is chosen, keeping it is the one thing left to do.
  const [ready, setReady] = useState(false);

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setProblem(null);
    const form = e.currentTarget;
    const files = new FormData(form)
      .getAll("files")
      .filter((f): f is File => f instanceof File && f.size > 0);
    if (!files.length) {
      setProblem("Take a photo or choose a file first.");
      return;
    }
    for (const [i, raw] of files.entries()) {
      setBusy(files.length > 1 ? `Keeping ${i + 1} of ${files.length}…` : "Keeping it…");
      const one = new FormData();
      one.set("file", await shrink(raw));
      const sent = await sendEntryFile(planId, itemId, one);
      if (!sent.ok) {
        setBusy(null);
        setProblem(`${raw.name}: ${sent.message}`);
        router.refresh();
        return;
      }
    }
    form.reset();
    setBusy(null);
    router.replace(`/plan/${planId}/e/${itemId}?filed=${files.length}#papers`, { scroll: false });
    router.refresh();
  }

  return (
    <form action={sendEntryFilesForm} onSubmit={send}>
      <input type="hidden" name="plan" value={planId} />
      <input type="hidden" name="item" value={itemId} />
      {problem ? <Problem items={[{ message: problem }]} /> : null}
      <div className="mb-6">
        <span id="f-papers-label" className="label">
          Add a photo or a PDF
        </span>
        <span id="f-papers-hint" className="hint">
          On a phone this lets you take a photo. A photo of the first page is often enough. Please
          don't add anything that shows a password or a full card or account number.
        </span>
        <FilePicker
          id="f-papers"
          name="files"
          labelId="f-papers-label"
          hintId="f-papers-hint"
          onChosen={(names) => setReady(names.length > 0)}
        />
      </div>
      <button
        type="submit"
        className={ready ? "button button-phone-block" : "button button-secondary"}
        disabled={!!busy}
      >
        {busy ?? "Keep it with this entry"}
      </button>
    </form>
  );
}
