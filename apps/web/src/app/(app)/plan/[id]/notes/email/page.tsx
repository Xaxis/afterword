import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { Page } from "@/components/Page";
import { Problem } from "@/components/Problem";
import { Submit } from "@/components/Submit";
import { notesAddressFor } from "@/server/plan/notes-email";
import { pagePlan } from "@/server/plan/page";
import { saveNotesEmail } from "../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Notes by email" };

const CHOICES = [
  { value: "off", label: "Off", hint: "Nobody can email notes to this plan." },
  {
    value: "planner",
    label: "Only me",
    hint: "Notes are read only when they come from your own email address.",
  },
  {
    value: "helpers",
    label: "Me and my helpers",
    hint: "Your helpers can email notes too, from the addresses they use for Afterword. You'll see who sent each one.",
  },
] as const;

export default async function NotesEmail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const here = `/plan/${id}/notes/email`;
  const { p, viewer } = await pagePlan(id, here);
  if (!p.isPlanner) redirect(`/plan/${id}/notes`);
  const a = await notesAddressFor(p);

  return (
    <Page>
      <BackLink href={`/plan/${id}/notes`}>Notes and photos</BackLink>
      {sp.problem ? <Problem items={[{ message: sp.problem }]} /> : null}
      {sp.saved ? (
        <p role="status" className="inset mb-10 font-sans text-[1.1875rem]">
          Saved.
        </p>
      ) : null}
      <h1 className="text-h1 mb-4">Notes by email</h1>
      <hr className="chapter-rule mb-6" />
      <p className="text-lead mb-8 font-serif">
        Your plan can have its own email address. Send it a photo, a document or a few lines, from
        your phone or computer, and Afterword reads it the same way: it suggests what to add, and
        nothing is saved until it's checked.
      </p>
      {!a.on ? (
        <p className="inset mb-10">
          Notes by email aren't switched on for Afterword yet. You can choose who may send now, and
          the address will start working soon.
        </p>
      ) : null}

      {a.address ? (
        <section aria-labelledby="h-address" className="mb-12">
          <h2 id="h-address" className="text-h2 mb-3">
            Your plan's address
          </h2>
          <p className="code mb-4 break-all text-[1.25rem]">{a.address}</p>
          <p className="mb-2">
            Mail from anyone else, or that we can't confirm really came from the address it says, is
            held for you to look at. We never reply to it.
          </p>
        </section>
      ) : null}

      {viewer.fresh ? (
        <form action={saveNotesEmail} className="mb-12">
          <input type="hidden" name="plan" value={id} />
          <fieldset className="mb-8">
            <legend className="label">Who may email notes to your plan?</legend>
            {CHOICES.map((c) => (
              <label key={c.value} className="choice">
                <input
                  type="radio"
                  name="from"
                  value={c.value}
                  defaultChecked={a.from === c.value}
                />
                <span>
                  {c.label}
                  <span className="hint mt-1 block">{c.hint}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <Submit kind="secondary">Save</Submit>
        </form>
      ) : (
        <div className="mb-12">
          <p className="mb-5">
            Now: <strong>{CHOICES.find((c) => c.value === a.from)?.label}</strong>.
          </p>
          <Link
            href={`/signin?again=1&next=${encodeURIComponent(here)}`}
            className="button button-secondary"
          >
            Confirm it's me to change it
          </Link>
        </div>
      )}

      {a.address && viewer.fresh ? (
        <form action={saveNotesEmail} className="border-t border-rule pt-6">
          <input type="hidden" name="plan" value={id} />
          <input type="hidden" name="from" value={a.from} />
          <input type="hidden" name="renew" value="1" />
          <h2 className="text-h3 mb-2">A new address</h2>
          <p className="mb-4">
            If the address has got out, a new one stops mail to the old one. Anyone who sends notes
            will need the new one.
          </p>
          <Submit kind="link-warning">Give my plan a new address</Submit>
        </form>
      ) : null}
    </Page>
  );
}
