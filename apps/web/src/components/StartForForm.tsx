"use client";

import { useActionState } from "react";
import { type StartForState, startPlanFor } from "@/app/(app)/plans/actions";
import { Problem } from "./Problem";
import { Submit } from "./Submit";

const LABELS = { name: "Their full name", email: "Their email address", you: "Your name" };

/** Starting a plan for someone else: who it's for, and how to reach them when it's ready. */
export function StartForForm({ askName }: { askName: boolean }) {
  const [state, action] = useActionState<StartForState, FormData>(startPlanFor, { turn: 0 });
  const v = state.values ?? { name: "", email: "", relationship: "", you: "" };
  const e = state.errors ?? {};
  const field = (
    key: "name" | "email" | "relationship" | "you",
    label: string,
    hint: string | null,
    props: React.InputHTMLAttributes<HTMLInputElement> = {},
  ) => {
    const err = key === "relationship" ? undefined : e[key];
    return (
      <div className="mb-8">
        <label htmlFor={`f-${key}`} className="label">
          {label}
        </label>
        {hint ? (
          <span id={`f-${key}-hint`} className="hint">
            {hint}
          </span>
        ) : null}
        {err ? (
          <span id={`f-${key}-error`} className="field-error">
            {err}
          </span>
        ) : null}
        <input
          id={`f-${key}`}
          name={key}
          className="input"
          defaultValue={v[key]}
          aria-invalid={err ? true : undefined}
          aria-describedby={
            [hint ? `f-${key}-hint` : "", err ? `f-${key}-error` : ""].filter(Boolean).join(" ") ||
            undefined
          }
          {...props}
        />
      </div>
    );
  };
  return (
    <form action={action} key={state.turn} noValidate>
      {state.problem ? <Problem items={[{ message: state.problem }]} /> : null}
      {Object.keys(e).length ? (
        <Problem
          items={Object.entries(e).map(([f, message]) => ({
            field: f,
            message: `${LABELS[f as keyof typeof LABELS]}: ${message}`,
          }))}
        />
      ) : null}
      {field(
        "name",
        "Their full name",
        'As their family would write it, like "June Ellis Parker".',
        {
          autoComplete: "off",
        },
      )}
      {field(
        "email",
        "Their email address",
        "Their own, not one they share. We won't email them until you say so. It's how they'll take the plan over.",
        { type: "email", autoComplete: "off", spellCheck: false },
      )}
      {field("relationship", "Who they are to you", 'Like "my mother". Optional.', {
        autoComplete: "off",
      })}
      {askName
        ? field("you", "Your name", "So they know who started it.", { autoComplete: "name" })
        : null}
      <Submit busy="Starting…">Start their plan</Submit>
    </form>
  );
}
