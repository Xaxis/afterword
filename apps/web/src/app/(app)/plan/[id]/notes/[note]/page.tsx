import { CHECK_AT_ONCE, kindOf, numbersToCheck, type Suggestion } from "@afterword/core";
import type { Metadata } from "next";
import Link from "next/link";
import { BackLink } from "@/components/BackLink";
import { FieldInput } from "@/components/FieldInput";
import { LocalTime } from "@/components/LocalTime";
import { Page } from "@/components/Page";
import { Problem } from "@/components/Problem";
import { Submit } from "@/components/Submit";
import { memberNames } from "@/server/plan/circle";
import { getNote, type Note } from "@/server/plan/notes";
import { orNotFound, pagePlan } from "@/server/plan/page";
import { noteAnswer } from "../actions";

export const dynamic = "force-dynamic";
export const maxDuration = 300;
export const metadata: Metadata = { title: "Check your note" };

function Original({ planId, note }: { planId: string; note: Note }) {
  return (
    <section aria-labelledby="h-original" className="mb-12 lg:mb-0">
      <h2 id="h-original" className="text-h3 mb-3">
        {note.source === "email" ? "The email" : "Your note"}
      </h2>
      {note.source === "email" ? (
        <p className="note mb-3">
          From {note.from}
          {note.subject ? `, "${note.subject}"` : ""}
        </p>
      ) : null}
      {note.files.map((f, i) =>
        f.mime === "application/pdf" ? (
          <p key={f.id} className="mb-4">
            <a
              href={`/plan/${planId}/notes/${note.id}/file/${f.id}`}
              target="_blank"
              rel="noopener"
            >
              Open {f.name} (PDF)
            </a>
          </p>
        ) : (
          <a
            key={f.id}
            href={`/plan/${planId}/notes/${note.id}/file/${f.id}`}
            target="_blank"
            rel="noopener"
            className="mb-4 block"
          >
            {/* biome-ignore lint/performance/noImgElement: a private, decrypted photo; next/image would cache it */}
            <img
              src={`/plan/${planId}/notes/${note.id}/file/${f.id}`}
              alt={note.files.length > 1 ? `Photo ${i + 1} of your note` : "The photo of your note"}
              className="note-photo"
            />
          </a>
        ),
      )}
      {note.text ? <div className="writing inset">{note.text}</div> : null}
    </section>
  );
}

function SuggestionCard({ planId, noteId, s }: { planId: string; noteId: string; s: Suggestion }) {
  const kind = kindOf(s.kind);
  if (!kind) return null;
  if (s.state !== "waiting") {
    return (
      <li id={s.id} className="border-t border-rule py-5">
        <p className="font-sans text-[1.1875rem]">
          <strong>{kind.label}</strong>
          {s.state === "kept" ? (
            <>
              : saved ✓.{" "}
              {s.itemId ? <Link href={`/plan/${planId}/e/${s.itemId}`}>Open it</Link> : null}
            </>
          ) : (
            ": set aside."
          )}
        </p>
      </li>
    );
  }
  // Each number the reader found is checked on its own: a misread digit is easy to miss.
  const numbers = numbersToCheck(s.values);
  // The fields the note filled, then the rest of the kind's main fields, so a person can add more.
  const fields = [
    ...kind.fields.filter((f) => s.values[f.key]),
    ...kind.fields.filter((f) => !s.values[f.key] && !f.more),
  ];
  return (
    <li id={s.id} className="border-t border-rule pt-6 pb-8">
      <h3 className="text-h3 mb-2">{kind.label}</h3>
      {s.quote ? (
        <p className="note mb-6">
          From your note: <span className="writing">"{s.quote}"</span>
        </p>
      ) : null}
      <form action={noteAnswer}>
        <input type="hidden" name="plan" value={planId} />
        <input type="hidden" name="note" value={noteId} />
        <input type="hidden" name="suggestion" value={s.id} />
        {fields.map((f) => (
          <div key={f.key}>
            <FieldInput field={{ ...f, key: `v.${f.key}` }} value={s.values[f.key]} prefix={s.id} />
            {numbers.includes(f.key) ? (
              <label className="choice -mt-3 mb-6">
                <input type="checkbox" name={`checked.${f.key}`} value="yes" />
                <span>
                  I checked this number against my note
                  <span className="sr-only">: {f.label}</span>
                </span>
              </label>
            ) : null}
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
          <Submit name="what" value="keep" busy="Saving…">
            Save to the plan
          </Submit>
          <Submit name="what" value="aside" kind="link">
            Not this
          </Submit>
        </div>
      </form>
    </li>
  );
}

export default async function NotePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; note: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { id, note: noteId } = await params;
  const sp = await searchParams;
  const { p } = await pagePlan(id, `/plan/${id}/notes/${noteId}`);
  const note = await orNotFound(getNote(p, noteId, await memberNames(p)));
  const reading = note.reading;
  const waiting = reading?.suggestions.filter((s) => s.state === "waiting") ?? [];
  // A few at a time: a long list invites approving everything (research 02, section 5.3).
  const now = new Set(waiting.slice(0, CHECK_AT_ONCE).map((s) => s.id));
  const later = waiting.length - now.size;
  const busy = note.status === "reading" || note.status === "open";

  return (
    <Page wide>
      {busy ? <meta httpEquiv="refresh" content="4" /> : null}
      <div className="lg:grid lg:grid-cols-[minmax(0,36rem)_minmax(0,1fr)] lg:gap-14">
        <div className="max-w-[42rem]">
          <BackLink href={`/plan/${id}/notes`}>Notes and photos</BackLink>
          {sp.problem ? <Problem items={[{ message: sp.problem }]} /> : null}
          <p className="running mb-2">
            <LocalTime iso={note.createdAt.toISOString()} as="both" />
          </p>
          <h1 className="text-h1 mb-4">
            {busy
              ? "Reading your note…"
              : note.status === "held"
                ? "An email is waiting for you"
                : note.status === "failed"
                  ? "We couldn't read this note"
                  : waiting.length
                    ? `${waiting.length} ${waiting.length === 1 ? "thing" : "things"} to check`
                    : "All checked"}
          </h1>
          <hr className="chapter-rule mb-6" />

          {busy ? (
            <p role="status" className="text-lead mb-10 font-serif">
              This usually takes under a minute. This page will update by itself.
            </p>
          ) : null}
          {note.status === "held" ? (
            <div className="inset mb-10">
              <p className="mb-4">{note.heldReason} Nothing in it has been read.</p>
              {p.isPlanner ? (
                <form action={noteAnswer} className="flex flex-wrap items-center gap-x-6 gap-y-4">
                  <input type="hidden" name="plan" value={id} />
                  <input type="hidden" name="note" value={note.id} />
                  <Submit name="what" value="letin" kind="secondary">
                    Read it anyway
                  </Submit>
                  <Submit name="what" value="delete" kind="link-warning">
                    Delete it
                  </Submit>
                </form>
              ) : null}
            </div>
          ) : null}
          {note.status === "failed" ? <p className="mb-10">{note.error}</p> : null}
          {reading ? (
            <>
              {reading.summary ? (
                <p className="text-lead mb-6 font-serif">{reading.summary}</p>
              ) : null}
              {reading.secrets + note.secrets ? (
                <p className="inset mb-8">
                  Your note had what looks like a password, PIN or full number. We left it out and
                  didn't keep it: Afterword never stores those. You can write down where it's kept
                  instead.
                </p>
              ) : null}
              {reading.suggestions.length ? (
                <>
                  <p className="mb-6">
                    Check each one against your note, change anything that's wrong, then save it.
                    Nothing is added to the plan until you do.
                  </p>
                  <ol className="mb-12 list-none p-0">
                    {reading.suggestions
                      .filter((s) => s.state !== "waiting" || now.has(s.id))
                      .map((s) => (
                        <SuggestionCard key={s.id} planId={id} noteId={note.id} s={s} />
                      ))}
                  </ol>
                  {later ? (
                    <p className="inset -mt-8 mb-12">
                      And {later} more after these. They'll show here as you save or set these
                      aside.
                    </p>
                  ) : null}
                </>
              ) : (
                <p className="mb-12">
                  We didn't find anything for the plan in this note. If we missed something, you can{" "}
                  <Link href={`/plan/${id}`}>add it from the contents</Link>.
                </p>
              )}
            </>
          ) : null}
        </div>
        <aside
          aria-label={note.source === "email" ? "The email" : "Your note"}
          className="lg:sticky lg:top-8 lg:max-h-[calc(100vh-4rem)] lg:self-start lg:overflow-y-auto"
        >
          <Original planId={id} note={note} />
        </aside>
      </div>

      <form action={noteAnswer} className="max-w-[42rem] border-t border-rule pt-6">
        <input type="hidden" name="plan" value={id} />
        <input type="hidden" name="note" value={note.id} />
        <p className="note mb-3">
          This note and its photos are deleted 30 days after they arrived. What you saved stays in
          the plan.
        </p>
        <Submit name="what" value="delete" kind="link-warning">
          Delete this note now
        </Submit>
      </form>
    </Page>
  );
}
