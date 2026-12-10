"use client";

import { Printer } from "lucide-react";

/** The browser's own print, which also saves a PDF. */
export function PrintButton({
  children = "Print, or save as a PDF",
  secondary = false,
}: {
  children?: React.ReactNode;
  secondary?: boolean;
}) {
  return (
    <button
      type="button"
      className={secondary ? "button button-secondary" : "button"}
      onClick={() => window.print()}
    >
      <Printer aria-hidden="true" className="size-5" strokeWidth={2.25} />
      {children}
    </button>
  );
}
