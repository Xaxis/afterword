"use client";

import { useActionState } from "react";
import { changePerson, type FormState } from "@/app/(app)/plan/[id]/actions";
import { Problem } from "./Problem";
import { Submit } from "./Submit";

export function ChangePersonForm({
  planId,
  member,
}: {
  planId: string;
  member: { id: string; role: "helper" | "trusted"; executor: boolean; relationship: string };
}) {
  const [state, action] = useActionState<FormState, FormData>(changePerson, { turn: 0 });
  return (
    <form action={action} key={state.turn}>
      <input type="hidden" name="plan" value={planId} />
      <input type="hidden" name="member" value={member.id} />
      {state.problem ? <Problem items={[{ message: state.problem }]} /> : null}
      <div className="mb-8">
        <label htmlFor="f-relationship" className="label">
          Who they are to you
        </label>
        <input
          id="f-relationship"
          name="relationship"
          className="input"
          defaultValue={member.relationship}
        />
      </div>
      <fieldset className="mb-8">
        <legend className="label">What they do</legend>
        <label className="choice">
          <input
            type="radio"
            name="role"
            value="helper"
            defaultChecked={member.role === "helper"}
          />
          <span>
            <strong>Helper.</strong> Can see and add to the plan now.
          </span>
        </label>
        <label className="choice">
          <input
            type="radio"
            name="role"
            value="trusted"
            defaultChecked={member.role === "trusted"}
          />
          <span>
            <strong>Trusted contact.</strong> Sees only what's shared with everyone, until the time
            comes.
          </span>
        </label>
      </fieldset>
      <fieldset className="mb-10">
        <legend className="label">Executor</legend>
        <label className="choice">
          <input type="checkbox" name="executor" value="yes" defaultChecked={member.executor} />
          <span>They are my executor</span>
        </label>
      </fieldset>
      <Submit>Save</Submit>
    </form>
  );
}
