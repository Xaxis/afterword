"use client";

import type { Sharing } from "@afterword/core";
import Link from "next/link";
import { useActionState, useState } from "react";
import { type FormState, saveSectionSharing, saveSharing } from "@/app/(app)/plan/[id]/actions";
import { Problem } from "./Problem";
import { Submit } from "./Submit";

const NOW = [
  { v: "me", label: "Only me" },
  { v: "helpers", label: "Me and my helpers" },
  { v: "circle", label: "Everyone in my circle, trusted contacts too" },
] as const;

const AFTER = [
  { v: "circle", label: "Everyone in my circle" },
  { v: "executor", label: "Only my executor" },
  { v: "people", label: "Only the people I choose" },
  { v: "none", label: "No one. It stays private." },
] as const;

/** Who sees one entry, or (with `section`) every entry of a chapter at once. */
export function SharingForm({
  planId,
  itemId,
  section,
  sharing,
  people,
}: {
  planId: string;
  itemId?: string;
  section?: string;
  sharing: Sharing;
  people: { id: string; name: string; role: string; executor: boolean }[];
}) {
  const [state, action] = useActionState<FormState, FormData>(
    section ? saveSectionSharing : saveSharing,
    { turn: 0 },
  );
  const [after, setAfter] = useState<string>(sharing.after);
  const back = section ? `/plan/${planId}/s/${section}` : `/plan/${planId}/e/${itemId}`;
  return (
    <form action={action} key={state.turn}>
      <input type="hidden" name="plan" value={planId} />
      {section ? (
        <input type="hidden" name="section" value={section} />
      ) : (
        <input type="hidden" name="item" value={itemId} />
      )}
      {state.problem ? <Problem items={[{ message: state.problem }]} /> : null}

      <fieldset className="mb-10">
        <legend className="label">Who can see it now?</legend>
        {NOW.map((o) => (
          <label key={o.v} className="choice">
            <input type="radio" name="now" value={o.v} defaultChecked={sharing.now === o.v} />
            <span>{o.label}</span>
          </label>
        ))}
      </fieldset>

      <fieldset className="mb-10">
        <legend className="label">Who receives it when you die?</legend>
        <span className="hint">
          Nobody receives anything until Afterword has been told, and the wait you set has passed.
        </span>
        {AFTER.map((o) => (
          <label key={o.v} className="choice">
            <input
              type="radio"
              name="after"
              value={o.v}
              defaultChecked={sharing.after === o.v}
              onChange={() => setAfter(o.v)}
            />
            <span>{o.label}</span>
          </label>
        ))}
        {after === "people" ? (
          <fieldset className="mt-4 ml-11">
            <legend className="label">Who should receive it?</legend>
            {people.length ? (
              people.map((m) => (
                <label key={m.id} className="choice">
                  <input
                    type="checkbox"
                    name="people"
                    value={m.id}
                    defaultChecked={sharing.people.includes(m.id)}
                  />
                  <span>{m.name}</span>
                </label>
              ))
            ) : (
              <p className="hint">
                There's nobody in your circle yet.{" "}
                <Link href={`/plan/${planId}/circle/invite`}>Invite someone</Link> first.
              </p>
            )}
          </fieldset>
        ) : null}
      </fieldset>

      <fieldset className="mb-10">
        <legend className="label">If you can no longer manage your own affairs</legend>
        <label className="choice">
          <input
            type="checkbox"
            name="incapacity"
            value="yes"
            defaultChecked={sharing.incapacity}
          />
          <span>Let my helpers and executor see it, so they can look after things for me</span>
        </label>
      </fieldset>

      <div className="flex flex-wrap items-center gap-3 border-t border-rule pt-6">
        <Submit>{section ? "Save for the whole chapter" : "Save who sees this"}</Submit>
        <Link href={back} className="button-quiet">
          Cancel
        </Link>
      </div>
    </form>
  );
}
