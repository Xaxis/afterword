"use client";

import { useFormStatus } from "react-dom";

/** A form's button that can't be pressed twice, and says what it's doing while it works. */
export function Submit({
  children,
  busy = "Saving…",
  kind = "primary",
  name,
  value,
}: {
  children: React.ReactNode;
  busy?: string;
  kind?: "primary" | "secondary" | "warning" | "link" | "link-warning" | "quiet" | "quiet-warning";
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();
  const cls =
    kind === "primary"
      ? "button"
      : kind === "secondary"
        ? "button button-secondary"
        : kind === "warning"
          ? "button button-warning"
          : kind === "link"
            ? "link-button"
            : kind === "quiet"
              ? "button-quiet"
              : kind === "quiet-warning"
                ? "button-quiet button-quiet-warning px-3"
                : "link-button link-button-warning";
  return (
    <button
      type="submit"
      className={cls}
      aria-disabled={pending}
      name={name}
      value={value}
      onClick={(e) => {
        if (pending) e.preventDefault();
      }}
    >
      {pending ? busy : children}
    </button>
  );
}
