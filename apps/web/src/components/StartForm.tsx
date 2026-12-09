"use client";

import { useActionState } from "react";
import { type StartState, startPlan } from "@/app/(app)/plans/actions";
import { Problem } from "./Problem";
import { Submit } from "./Submit";

export function StartForm({ name }: { name: string }) {
  const [state, action] = useActionState<StartState, FormData>(startPlan, { turn: 0 });
  return (
    <form action={action} key={state.turn} noValidate>
      {state.problem ? <Problem items={[{ message: state.problem }]} /> : null}
      {state.error ? <Problem items={[{ field: "name", message: state.error }]} /> : null}
      <div className="mb-8">
        <label htmlFor="f-name" className="label">
          Your full name
        </label>
        <span id="f-name-hint" className="hint">
          As your family would write it, like "Margaret Ann Ellis".
        </span>
        {state.error ? (
          <span id="f-name-error" className="field-error">
            {state.error}
          </span>
        ) : null}
        <input
          id="f-name"
          name="name"
          className="input"
          defaultValue={state.name ?? name}
          autoComplete="name"
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "f-name-hint f-name-error" : "f-name-hint"}
        />
      </div>
      <Submit busy="Starting…">Start my plan</Submit>
    </form>
  );
}
