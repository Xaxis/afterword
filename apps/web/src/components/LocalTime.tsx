"use client";

import { useEffect, useState } from "react";

/** A time in the reader's own time zone, said plainly: "3:41 p.m." or "September 4, 2026". */
export function LocalTime({ iso, as = "time" }: { iso: string; as?: "time" | "date" | "both" }) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    const d = new Date(iso);
    const date = d.toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    const time = d
      .toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
      .replace("AM", "a.m.")
      .replace("PM", "p.m.");
    setText(as === "time" ? time : as === "date" ? date : `${date} at ${time}`);
  }, [iso, as]);
  return <time dateTime={iso}>{text ?? new Date(iso).toISOString().slice(0, 10)}</time>;
}
