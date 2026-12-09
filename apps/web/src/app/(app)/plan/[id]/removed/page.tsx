import type { Metadata } from "next";
import { BackLink } from "@/components/BackLink";
import { LocalTime } from "@/components/LocalTime";
import { Page } from "@/components/Page";
import { Submit } from "@/components/Submit";
import { removedItems } from "@/server/plan/items";
import { pagePlan } from "@/server/plan/page";
import { restoreEntry } from "../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Removed" };

export default async function Removed({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { p } = await pagePlan(id, `/plan/${id}/removed`);
  const items = await removedItems(p);
  return (
    <Page>
      <BackLink href={`/plan/${id}`}>Contents</BackLink>
      <h1 className="text-h1 mb-4">Removed in the last 30 days</h1>
      <p className="text-lead mb-10 font-serif">
        Anything removed stays here for 30 days, then it's deleted for good.
      </p>
      {items.length ? (
        <ul className="list-none border-t border-rule p-0">
          {items.map((i) => (
            <li
              key={i.id}
              className="flex flex-wrap items-center justify-between gap-4 border-b border-rule py-4"
            >
              <span>
                <span className="font-serif text-[1.25rem]">{i.title}</span>
                <span className="block font-sans text-[1.0625rem] text-ink-soft">
                  {i.kind.label}, removed <LocalTime iso={i.deletedAt.toISOString()} as="date" />
                </span>
              </span>
              <form action={restoreEntry}>
                <input type="hidden" name="plan" value={id} />
                <input type="hidden" name="item" value={i.id} />
                <Submit kind="secondary" busy="Bringing it back…">
                  Bring it back
                </Submit>
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <p>Nothing has been removed.</p>
      )}
    </Page>
  );
}
