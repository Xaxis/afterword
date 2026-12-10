"use client";

import { Printer } from "lucide-react";
import { useActionState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Problem } from "@/components/Problem";
import { Submit } from "@/components/Submit";
import { makeSheet, type SheetState } from "./actions";

/**
 * Making the recovery sheet: its code is shown once, on a page that prints alone (globals.css,
 * .print-alone), and never again. Making another replaces it.
 */
export function RecoverySheet({ made, origin }: { made: string | null; origin: string }) {
  const [state, act] = useActionState<SheetState, FormData>(makeSheet, {});
  const host = new URL(origin).host;
  // The sheet covers the page, so nothing else scrolls behind it.
  useEffect(() => {
    if (!state.code) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = before;
    };
  }, [state.code]);
  if (state.code) {
    // Straight into the body: a card's styles would otherwise hold a fixed layer inside it.
    return createPortal(
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sheet-title"
        className="print-alone fixed inset-0 z-50 overflow-y-auto bg-paper px-5 py-8 sm:px-10"
      >
        <article className="mx-auto max-w-[40rem] rounded-xl border-2 border-ink bg-card p-6 sm:p-10">
          <p className="font-serif text-[1.375rem]">Afterword</p>
          <h1 id="sheet-title" className="text-h1 mb-2">
            Recovery sheet
          </h1>
          <p className="mb-6 font-sans text-[1.125rem]">
            For {state.name}, made on {state.date}.
          </p>
          <p className="mb-2 font-sans text-[1.125rem] font-semibold">Your recovery code</p>
          <p
            className="mb-8 rounded-lg border border-line bg-paper px-4 py-5 text-center font-mono text-[1.75rem] tracking-[0.12em] sm:text-[2rem]"
            data-testid="recovery-code"
          >
            {state.code}
          </p>
          <h2 className="text-h3 mb-3">If you lose your email address</h2>
          <ol className="mb-6 list-decimal space-y-2 pl-6 font-sans text-[1.125rem]">
            <li>
              Go to <strong>{host}/recover</strong>.
            </li>
            <li>Type this code, and a new email address that's yours.</li>
            <li>Type the six numbers we email to that new address.</li>
          </ol>
          <p className="mb-3 font-sans text-[1.125rem]">
            Your plan stays just as it is. The code works once.
          </p>
          <p className="mb-8 font-sans text-[1.125rem]">
            Keep this sheet with your will. Anyone who has it can get into your Afterword account,
            so keep it somewhere safe. If you make a new sheet, this one stops working.
          </p>
          <div className="no-print flex flex-wrap gap-3">
            <button type="button" className="button" onClick={() => window.print()}>
              <Printer aria-hidden="true" className="size-5" strokeWidth={2.25} />
              Print it
            </button>
            <a href="/settings?sheet=1#recovery" className="button button-secondary">
              I've printed it or written it down
            </a>
          </div>
          <p className="no-print note mt-6">
            We show this code only now. We keep no copy we could show you again.
          </p>
        </article>
      </div>,
      document.body,
    );
  }
  return (
    <form action={act}>
      {state.error ? <Problem items={[{ message: state.error }]} /> : null}
      <p className="mb-4">
        If you ever lose the email address you use here, a printed recovery sheet gets you back in
        with a new one. It has one code that works once. Keep it with your will.
      </p>
      <p className="note mb-5">
        {made
          ? `You made a recovery sheet on ${made}. Making a new one stops the old one working.`
          : "You haven't made one yet."}
      </p>
      <Submit kind={made ? "secondary" : "primary"} busy="Making it…">
        {made ? "Make a new recovery sheet" : "Make my recovery sheet"}
      </Submit>
    </form>
  );
}
