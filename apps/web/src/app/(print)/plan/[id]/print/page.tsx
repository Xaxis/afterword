import { describeSharing, kindsIn, SECTIONS, type SectionKey } from "@afterword/core";
import type { Metadata } from "next";
import Link from "next/link";
import { Leaf } from "@/components/Wordmark";
import { firstName } from "@/server/plan/access";
import { memberNames } from "@/server/plan/circle";
import { entryFileNames } from "@/server/plan/entry-files";
import { listItems } from "@/server/plan/items";
import { pagePlan } from "@/server/plan/page";
import { dateWords } from "@/server/plan/words";
import { PrintButton } from "./PrintButton";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Printed plan" };

/** The binder: a title page, the contents, then each chapter on its own pages. */
export default async function PrintPlan({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ section?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const { p } = await pagePlan(id, `/plan/${id}/print`);
  const items = await listItems(p, { includeDrafts: true });
  const papers = await entryFileNames(
    p,
    items.map((i) => i.id),
  );
  const names = await memberNames(p);
  const owner = p.isPlanner ? undefined : firstName(p.name);
  const today = dateWords(new Date());
  const chapters = SECTIONS.filter((s) => !sp.section || s.key === sp.section).filter((s) =>
    items.some((i) => i.kind.section === s.key),
  );
  return (
    <main className="mx-auto max-w-[46rem] px-6 py-10 print:max-w-none print:p-0">
      <div className="no-print mb-12 flex flex-wrap items-center gap-6 border-b border-rule pb-8">
        <PrintButton />
        <Link href={`/plan/${id}`} className="font-sans text-[1.125rem] font-semibold">
          Back to the plan
        </Link>
        <p className="note w-full">
          This shows only what you can see. Printed pages aren't locked, so keep them somewhere
          safe, like with your will.
        </p>
      </div>

      <section className="flex min-h-[80vh] flex-col justify-center text-center print:min-h-[90vh]">
        <Leaf className="mx-auto mb-8 h-10 w-10" />
        <h1 className="mb-4 font-serif text-[2.75rem] font-medium leading-tight">{p.name}</h1>
        <p className="font-serif text-[1.375rem] italic">What my family will need to know</p>
        <p className="mt-16 font-sans text-[1.0625rem]">
          Printed on {today} from Afterword. Check Afterword for anything newer.
        </p>
      </section>

      <section className="print-break pt-8">
        <h2 className="mb-3 font-serif text-[1.75rem]">Contents</h2>
        <hr className="chapter-rule mb-2" />
        <ol className="list-none p-0">
          {chapters.map((s) => (
            <li key={s.key} className="flex items-baseline gap-3 border-b border-rule py-2">
              <span className="w-7 font-serif">{SECTIONS.indexOf(s) + 1}</span>
              <span className="font-serif">{s.title}</span>
            </li>
          ))}
        </ol>
        {chapters.length === 0 ? <p className="mt-6">Nothing has been written yet.</p> : null}
      </section>

      {chapters.map((s) => (
        <section key={s.key} className="print-break pt-8">
          <p className="running">Chapter {SECTIONS.indexOf(s) + 1}</p>
          <h2 className="mb-2 font-serif text-[2rem] font-medium">{s.title}</h2>
          <hr className="chapter-rule mb-6" />
          {kindsIn(s.key as SectionKey).map((k) => {
            const mine = items.filter((i) => i.kind.key === k.key);
            if (!mine.length) return null;
            return (
              <div key={k.key} className="mb-8">
                <h3 className="mb-3 font-serif text-[1.375rem] font-bold">{k.plural}</h3>
                {mine.map((i) => {
                  const shared = describeSharing(
                    i.sharing,
                    (ids) =>
                      ids
                        .map((x) => names.get(x) ?? "")
                        .filter(Boolean)
                        .join(", "),
                    owner,
                  );
                  return (
                    <div key={i.id} className="keep mb-6 border-t border-rule pt-3">
                      <p className="mb-2 font-serif text-[1.25rem] font-semibold">
                        {i.title}
                        {i.status === "draft" ? " (not yet checked)" : ""}
                      </p>
                      <dl>
                        {i.kind.fields
                          .filter((f) => i.values[f.key])
                          .map((f) => (
                            <div key={f.key} className="grid grid-cols-[13rem_1fr] gap-4 py-1">
                              <dt className="font-sans font-bold">{f.label}</dt>
                              <dd className={f.type === "long" ? "whitespace-pre-wrap" : ""}>
                                {f.type === "last4" ? `ending ${i.values[f.key]}` : i.values[f.key]}
                              </dd>
                            </div>
                          ))}
                      </dl>
                      {papers.get(i.id)?.length ? (
                        <p className="mt-2 font-sans text-[0.95em]">
                          Kept with it in Afterword: {papers.get(i.id)!.join(", ")}
                        </p>
                      ) : null}
                      <p className="mt-2 font-sans text-[0.95em] italic">{shared.after}</p>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </section>
      ))}
    </main>
  );
}
