import { Mail } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { Page } from "@/components/Page";
import { Problem } from "@/components/Problem";
import { SharingForm } from "@/components/SharingForm";
import { Submit } from "@/components/Submit";
import { listMembers } from "@/server/plan/circle";
import { getItem } from "@/server/plan/items";
import { listOutside, OUTSIDE_DELAY_DAYS, OUTSIDE_MAX } from "@/server/plan/letters";
import { orNotFound, pagePlan } from "@/server/plan/page";
import { addOutsideAction, removeOutsideAction } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Who sees this" };

export default async function Share({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; item: string }>;
  searchParams: Promise<{ problem?: string; added?: string; stopped?: string }>;
}) {
  const { id, item: itemId } = await params;
  const sp = await searchParams;
  const { p } = await pagePlan(id, `/plan/${id}/e/${itemId}/share`);
  if (!p.isPlanner || p.state === "death") redirect(`/plan/${id}/e/${itemId}`);
  const item = await orNotFound(getItem(p, itemId));
  const isLetter = item.kind.key === "letter";
  const [members, sends] = await Promise.all([
    listMembers(p),
    isLetter ? listOutside(p, itemId) : Promise.resolve([]),
  ]);
  const people = members.filter((m) => !m.isYou && m.status !== "waiting");
  return (
    <Page>
      <BackLink href={`/plan/${id}/e/${itemId}`}>{item.title}</BackLink>
      <p className="running mb-1">{item.kind.label}</p>
      <h1 className="text-h1 mb-10">
        Who sees{" "}
        {item.kind.many ? item.title : `your ${item.kind.label.toLowerCase().replace(/^my /, "")}`}?
      </h1>
      <div className="card card-pad">
        <SharingForm
          planId={id}
          itemId={item.id}
          sharing={item.sharing}
          people={people.map((m) => ({
            id: m.id,
            name: m.name,
            role: m.role,
            executor: m.executor,
          }))}
        />
      </div>

      {isLetter ? (
        <section
          id="outside"
          aria-labelledby="h-outside"
          className="card card-pad mt-6 scroll-mt-6"
        >
          <h2 id="h-outside" className="text-h2 mb-3 flex items-center gap-3">
            <span className="icon-chip" aria-hidden="true">
              <Mail className="size-6" strokeWidth={1.75} />
            </span>
            Someone outside your circle
          </h2>
          <p className="mb-6">
            If this letter is for someone who isn't in your circle, like a grandchild without an
            account, we can email it to them. We send it {OUTSIDE_DELAY_DAYS} days after your plan
            is passed on, so your family has time to tell them the news first. They get a link to a
            page with this letter and its photos, and nothing else.
          </p>
          {sp.problem ? <Problem items={[{ message: sp.problem, field: "email" }]} /> : null}
          {sp.added || sp.stopped ? (
            <p role="status" className="inset mb-6 font-sans">
              {sp.added ? "Added. It goes to them after you die." : "Done. It won't go to them."}
            </p>
          ) : null}
          {sends.length ? (
            <ul className="rows mb-6 list-none p-0">
              {sends.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <span className="font-sans text-[1.125rem] font-semibold [overflow-wrap:anywhere]">
                    {s.email}
                  </span>
                  <form action={removeOutsideAction}>
                    <input type="hidden" name="plan" value={id} />
                    <input type="hidden" name="item" value={item.id} />
                    <input type="hidden" name="send" value={s.id} />
                    <Submit kind="link-warning" busy="Stopping…">
                      Don't send it<span className="sr-only"> to {s.email}</span>
                    </Submit>
                  </form>
                </li>
              ))}
            </ul>
          ) : null}
          {sends.length < OUTSIDE_MAX ? (
            <form action={addOutsideAction}>
              <input type="hidden" name="plan" value={id} />
              <input type="hidden" name="item" value={item.id} />
              <label htmlFor="f-email" className="label">
                {sends.length ? "Another email address" : "Their email address"}
              </label>
              <input
                id="f-email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="off"
                spellCheck={false}
                className="input mb-5"
                aria-invalid={sp.problem ? true : undefined}
              />
              <Submit kind="secondary" busy="Adding…">
                Send it to them after I die
              </Submit>
            </form>
          ) : (
            <p className="note">
              That's {OUTSIDE_MAX}, the most for one letter. For more, write another letter.
            </p>
          )}
        </section>
      ) : null}
    </Page>
  );
}
