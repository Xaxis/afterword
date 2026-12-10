import type { Metadata } from "next";
import Link from "next/link";
import { BackLink } from "@/components/BackLink";
import { LocalTime } from "@/components/LocalTime";
import { Page } from "@/components/Page";
import { Problem } from "@/components/Problem";
import { memberNames } from "@/server/plan/circle";
import { listNotes, type Note } from "@/server/plan/notes";
import { notesAddressFor } from "@/server/plan/notes-email";
import { pagePlan } from "@/server/plan/page";
import { NoteForm } from "./NoteForm";

export const dynamic = "force-dynamic";
export const maxDuration = 300;
export const metadata: Metadata = { title: "Notes and photos" };

function where(n: Note): string {
  if (n.source === "email") return n.subject ? `Email: ${n.subject}` : "An email";
  if (n.files.length) {
    const pdf = n.files.some((f) => f.mime === "application/pdf");
    return n.files.length === 1 ? (pdf ? "A document" : "A photo") : `${n.files.length} photos`;
  }
  return "A typed note";
}

function noteStatus(n: Note): string {
  if (n.status === "held") return "Waiting for you to let it in";
  if (n.status === "reading" || n.status === "open") return "Reading…";
  if (n.status === "failed") return "Couldn't be read";
  const waiting = n.reading?.suggestions.filter((s) => s.state === "waiting").length ?? 0;
  if (n.status === "done" || waiting === 0) return "Checked ✓";
  return `${waiting} ${waiting === 1 ? "thing" : "things"} to check`;
}

export default async function Notes({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const { p } = await pagePlan(id, `/plan/${id}/notes`);
  const canWrite = p.role !== "trusted" && p.state !== "death";
  const notes = await listNotes(p, await memberNames(p));
  const email = await notesAddressFor(p);

  return (
    <Page>
      <BackLink href={`/plan/${id}`}>Contents</BackLink>
      {sp.problem ? <Problem items={[{ message: sp.problem }]} /> : null}
      {sp.deleted ? (
        <p role="status" className="inset mb-10 font-sans text-[1.1875rem]">
          The note and its photos are deleted.
        </p>
      ) : null}
      <h1 className="text-h1 mb-4">Notes and photos</h1>
      <hr className="chapter-rule mb-6" />
      <p className="text-lead mb-10 font-serif">
        Have something written down already? Take a photo of it, or type it here. Afterword reads it
        and suggests what to add to the plan. Nothing is saved until you check it.
      </p>

      {canWrite ? (
        <section aria-label="Add a note" className="card card-pad mb-6">
          <NoteForm planId={id} />
        </section>
      ) : (
        <p className="mb-14">You can read this plan, but not add notes to it.</p>
      )}

      {canWrite ? (
        <section aria-labelledby="h-email" className="card card-pad mb-6">
          <h2 id="h-email" className="text-h2 mb-3">
            Or send notes by email
          </h2>
          {email.address && email.mayUse ? (
            <>
              <p className="mb-4">
                Email a photo, a document or a few lines to this address, from {email.yourAddress}:
              </p>
              <p className="code mb-4 break-all text-[1.25rem]">{email.address}</p>
              <p className="mb-6">
                <a href={`/plan/${id}/notes/contact`} download>
                  Save this address as a contact
                </a>
                , so it's there next time.
              </p>
            </>
          ) : email.address && !email.mayUse ? (
            <p className="mb-4">{email.whyNot}</p>
          ) : (
            <p className="mb-4">
              {p.isPlanner
                ? "You can give this plan its own email address, so notes and photos you email are read the same way."
                : `${email.ownerName} hasn't turned on notes by email.`}
            </p>
          )}
          {p.isPlanner ? (
            <Link href={`/plan/${id}/notes/email`} className="button button-secondary">
              {email.address ? "Change who can email notes" : "Set up notes by email"}
            </Link>
          ) : null}
        </section>
      ) : null}

      <section aria-labelledby="h-notes" className="card card-pad">
        <h2 id="h-notes" className="text-h2 mb-3">
          {p.isPlanner ? "Notes so far" : "Your notes so far"}
        </h2>
        <p className="note mb-4">
          Notes and their photos are deleted after 30 days. What you save stays in the plan.
        </p>
        {notes.length === 0 ? <p className="text-ink-soft">None yet.</p> : null}
        <ul className="list-none p-0">
          {notes.map((n) => (
            <li key={n.id} className="border-b border-rule py-4 last:border-b-0">
              <Link
                href={`/plan/${id}/notes/${n.id}`}
                className="font-sans text-[1.1875rem] font-semibold"
              >
                {where(n)}
              </Link>
              <p className="font-sans text-[1.0625rem] text-ink-soft">
                <LocalTime iso={n.createdAt.toISOString()} as="date" />
                {n.addedBy && p.isPlanner ? `, from ${n.addedBy}` : ""}. {noteStatus(n)}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </Page>
  );
}
