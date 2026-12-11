"use client";

import { Check, Copy } from "lucide-react";
import { useId, useRef, useState } from "react";

/**
 * Something to paste somewhere else, such as the connector address: shown whole in a field that
 * selects all of it at a touch, with a button that copies it exactly. Text on a page is hard to
 * select on a phone, where a long press picks one piece of an address.
 */
export function CopyField({
  value,
  label,
  button = "Copy",
}: {
  value: string;
  label: string;
  button?: string;
}) {
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState<"yes" | "select" | null>(null);

  async function copy() {
    const el = field.current;
    el?.focus();
    el?.select();
    try {
      await navigator.clipboard.writeText(value);
      setCopied("yes");
    } catch {
      // Without clipboard access (an older browser, a page in a frame), the old way still works,
      // and failing that the whole address is selected, ready for the person to copy.
      setCopied(document.execCommand?.("copy") ? "yes" : "select");
    }
    window.setTimeout(() => setCopied(null), 4000);
  }

  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
        <input
          id={id}
          ref={field}
          className="input min-w-0 flex-1 font-mono text-[1.0625rem]"
          value={value}
          readOnly
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          onFocus={(e) => e.currentTarget.select()}
          onClick={(e) => e.currentTarget.select()}
        />
        <button type="button" className="button button-secondary self-start" onClick={copy}>
          {copied === "yes" ? (
            <Check aria-hidden="true" className="size-5" strokeWidth={2.25} />
          ) : (
            <Copy aria-hidden="true" className="size-5" strokeWidth={2.25} />
          )}
          {copied === "yes" ? "Copied" : button}
        </button>
      </div>
      <p role="status" className="hint mt-2 min-h-[1.5em]">
        {copied === "yes"
          ? "Copied. Now paste it where your assistant asks for it."
          : copied === "select"
            ? "It's selected: copy it with your browser's Copy."
            : ""}
      </p>
    </div>
  );
}
