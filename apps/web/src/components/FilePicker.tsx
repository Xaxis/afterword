"use client";

import { Camera } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/**
 * Choosing photos or PDFs in our own words: a real button, "Take a photo or choose a file", and
 * what was chosen beneath it, instead of the browser's "Choose Files" and "No file chosen". The
 * native input stays (visually hidden, still focusable), so the form posts without JavaScript and
 * a phone offers its camera. Its name comes from the label above it, by id.
 */
export function FilePicker({
  id,
  name,
  labelId,
  hintId,
  onChosen,
}: {
  id: string;
  name: string;
  labelId: string;
  hintId: string;
  onChosen?: (names: string[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [chosen, setChosen] = useState<string[]>([]);
  useEffect(() => {
    const form = input.current?.form;
    const clear = () => {
      setChosen([]);
      onChosen?.([]);
    };
    form?.addEventListener("reset", clear);
    return () => form?.removeEventListener("reset", clear);
  }, [onChosen]);
  return (
    <div>
      <input
        ref={input}
        id={id}
        name={name}
        type="file"
        multiple
        accept="image/*,application/pdf"
        aria-labelledby={labelId}
        aria-describedby={hintId}
        className="peer sr-only"
        onChange={(e) => {
          const names = Array.from(e.currentTarget.files ?? [], (f) => f.name);
          setChosen(names);
          onChosen?.(names);
        }}
      />
      <label
        htmlFor={id}
        aria-hidden="true"
        className="button button-secondary button-phone-block cursor-pointer peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-[3px] peer-focus-visible:outline-press peer-focus-visible:outline-solid"
      >
        <Camera className="size-5" strokeWidth={2.25} />
        {chosen.length ? "Choose again" : "Take a photo or choose a file"}
      </label>
      <p className="note mt-2" aria-live="polite">
        {chosen.length === 0
          ? "Nothing chosen yet."
          : chosen.length === 1
            ? `Chosen: ${chosen[0]}`
            : `${chosen.length} chosen: ${chosen.join(", ")}`}
      </p>
    </div>
  );
}
