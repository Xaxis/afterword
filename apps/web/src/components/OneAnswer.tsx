"use client";

import { useEffect, useState } from "react";

/**
 * A question's answers, of which only one may be given. Once any is pressed (a form sent or a
 * link followed), the rest stop answering until the next page arrives: on a slow phone a second
 * press used to land on the same question as a different answer. Key it by the question, so
 * the next one starts fresh. If nothing arrives in 20 seconds, the answers work again.
 */
export function OneAnswer({ children }: { children: React.ReactNode }) {
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!busy) return;
    const t = setTimeout(() => setBusy(false), 20_000);
    return () => clearTimeout(t);
  }, [busy]);
  return (
    <>
      <div
        onSubmitCapture={() => setBusy(true)}
        onClickCapture={(e) => {
          const link = (e.target as HTMLElement).closest("a");
          if (link && !e.metaKey && !e.ctrlKey && !e.shiftKey) setBusy(true);
        }}
        inert={busy}
        aria-busy={busy}
        className={busy ? "answering" : undefined}
      >
        {children}
      </div>
      <p role="status" className="sr-only">
        {busy ? "Saving your answer…" : ""}
      </p>
    </>
  );
}
