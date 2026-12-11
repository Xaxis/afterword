"use client";

import { useActionState } from "react";
import { type FormState, inviteSomeone } from "@/app/(app)/plan/[id]/actions";
import { Problem } from "./Problem";
import { Submit } from "./Submit";

const LABELS: Record<string, string> = {
  name: "Their name",
  email: "Their email address",
  role: "What they'll do",
};

export function InviteForm({
  planId,
  isPlanner,
  settingUp = false,
  means,
}: {
  planId: string;
  isPlanner: boolean;
  /** A plan being set up for someone: a helper's invitations go out at once. */
  settingUp?: boolean;
  /** What a helper and a trusted contact do, in the words the circle page uses. */
  means: { helper: string; trusted: string };
}) {
  const [state, action] = useActionState<FormState, FormData>(inviteSomeone, { turn: 0 });
  const v = state.values ?? {};
  const e = state.errors ?? {};
  return (
    <form action={action} key={state.turn} noValidate>
      <input type="hidden" name="plan" value={planId} />
      {state.problem ? <Problem items={[{ message: state.problem }]} /> : null}
      {Object.keys(e).length ? (
        <Problem
          items={Object.entries(e).map(([field, message]) => ({
            field,
            message: `${LABELS[field]}: ${message}`,
          }))}
        />
      ) : null}

      <div className="mb-8">
        <label htmlFor="f-name" className="label">
          Their name
        </label>
        {e.name ? (
          <span id="f-name-error" className="field-error">
            {e.name}
          </span>
        ) : null}
        <input
          id="f-name"
          name="name"
          className="input"
          defaultValue={v.name}
          autoComplete="off"
          aria-invalid={e.name ? true : undefined}
          aria-describedby={e.name ? "f-name-error" : undefined}
        />
      </div>
      <div className="mb-8">
        <label htmlFor="f-email" className="label">
          Their email address
        </label>
        {e.email ? (
          <span id="f-email-error" className="field-error">
            {e.email}
          </span>
        ) : null}
        <input
          id="f-email"
          name="email"
          type="email"
          className="input max-w-[28rem]"
          defaultValue={v.email}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={e.email ? true : undefined}
          aria-describedby={e.email ? "f-email-error" : undefined}
        />
      </div>
      <div className="mb-8">
        <label htmlFor="f-relationship" className="label">
          Who they are to you
        </label>
        <span className="hint">Like "my daughter" or "my neighbor". Optional.</span>
        <input
          id="f-relationship"
          name="relationship"
          className="input"
          defaultValue={v.relationship}
          autoComplete="off"
        />
      </div>
      <fieldset id="f-role" className="mb-8">
        <legend className="label">What they'll do</legend>
        {e.role ? <span className="field-error">{e.role}</span> : null}
        <label className="choice">
          <input type="radio" name="role" value="helper" defaultChecked={v.role === "helper"} />
          <span>
            <strong>Helper.</strong> {means.helper}
          </span>
        </label>
        <label className="choice">
          <input type="radio" name="role" value="trusted" defaultChecked={v.role === "trusted"} />
          <span>
            <strong>Trusted contact.</strong> {means.trusted}
          </span>
        </label>
      </fieldset>
      {isPlanner ? (
        <fieldset className="mb-10">
          <legend className="label">Executor</legend>
          <span className="hint">
            The person who will settle your affairs, usually the one named in your will.
          </span>
          <label className="choice">
            <input
              type="checkbox"
              name="executor"
              value="yes"
              defaultChecked={v.executor === "yes"}
            />
            <span>They are my executor</span>
          </label>
        </fieldset>
      ) : null}
      <Submit busy="Sending…">
        {isPlanner || settingUp ? "Send the invitation" : "Ask for a yes"}
      </Submit>
    </form>
  );
}
