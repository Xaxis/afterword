"use client";

import { kindOf, neverKept } from "@afterword/core";
import { Plus, ShieldCheck } from "lucide-react";
import { useActionState } from "react";
import { type EntryState, saveEntry } from "@/app/(app)/plan/[id]/actions";
import { FieldInput } from "./FieldInput";
import { Problem } from "./Problem";
import { Submit } from "./Submit";

/**
 * Adding or changing an entry. The main fields show; the rest wait behind "More details". What
 * was typed survives every problem, and a secret is named before anything is saved.
 */
export function EntryForm({
  planId,
  kindKey,
  item,
  then,
  cancelHref,
  start,
}: {
  planId: string;
  kindKey: string;
  item?: { id: string; rev: number; values: Record<string, string> };
  then?: "next";
  cancelHref: string;
  /** What a new entry starts with, from something she already told us. */
  start?: Record<string, string>;
}) {
  const kind = kindOf(kindKey)!;
  const [state, action] = useActionState<EntryState, FormData>(saveEntry, { turn: 0 });
  const values = state.values ?? item?.values ?? start ?? {};
  const errors = state.errors ?? {};
  const main = kind.fields.filter((f) => !f.more);
  const more = kind.fields.filter((f) => f.more);
  const moreOpen = more.some((f) => values[f.key] || errors[f.key]);
  const letter = kind.key === "letter" || kind.key === "values" || kind.key === "story";
  const errorItems = Object.entries(errors).map(([field, message]) => ({
    field,
    message: `${kind.fields.find((f) => f.key === field)?.label}: ${message}`,
  }));

  return (
    <form key={state.turn} action={action} noValidate>
      <input type="hidden" name="plan" value={planId} />
      <input type="hidden" name="kind" value={kind.key} />
      {item ? (
        <>
          <input type="hidden" name="item" value={item.id} />
          <input type="hidden" name="rev" value={item.rev} />
        </>
      ) : null}
      {then ? <input type="hidden" name="then" value={then} /> : null}

      {state.secrets?.length ? (
        <Problem title="Before we save this">
          {state.secrets.map((s) => (
            <p key={s.kind} className="mb-3 font-sans">
              {s.message}
            </p>
          ))}
          {neverKept(state.secrets).length ? (
            <p className="font-sans">Change it below: Afterword can't keep this one.</p>
          ) : (
            <>
              <p className="mb-4 font-sans">
                You can change it below, or save it as it is if we've got it wrong.
              </p>
              <Submit kind="secondary" name="secret_ok" value="1">
                Save it as it is
              </Submit>
            </>
          )}
        </Problem>
      ) : null}
      {state.problem ? <Problem items={[{ message: state.problem }]} /> : null}
      {errorItems.length ? <Problem items={errorItems} /> : null}

      {kind.caution ? (
        <p className="inset mb-8 flex gap-3 font-sans text-[1.125rem]">
          <ShieldCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-press" />
          <span>{kind.caution}</span>
        </p>
      ) : null}

      {main.map((f) => (
        <FieldInput
          key={f.key}
          field={f}
          value={values[f.key]}
          error={errors[f.key]}
          letter={letter && f.type === "long"}
        />
      ))}

      {more.length ? (
        <details open={moreOpen} className="mb-8">
          <summary className="link-button mb-6 cursor-pointer list-none">
            <Plus aria-hidden="true" className="size-5" strokeWidth={2.5} />
            More details, if you know them
          </summary>
          {more.map((f) => (
            <FieldInput
              key={f.key}
              field={f}
              value={values[f.key]}
              error={errors[f.key]}
              letter={letter && f.type === "long"}
            />
          ))}
        </details>
      ) : null}

      <div className="flex flex-wrap items-center gap-x-3 gap-y-3 border-t border-rule pt-6">
        <Submit>
          {item
            ? "Save changes"
            : `Save ${kind.label.toLowerCase().startsWith("my ") ? kind.label.toLowerCase() : "this"}`}
        </Submit>
        <a href={cancelHref} className="button-quiet">
          Cancel
        </a>
      </div>
      <p className="note mt-4">You can come back and change anything later.</p>
    </form>
  );
}
