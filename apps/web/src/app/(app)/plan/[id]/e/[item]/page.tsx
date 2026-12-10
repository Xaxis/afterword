import { describeChosen, describeSharing, forOthers, pathwayOf, SECTIONS } from "@afterword/core";
import {
  Check,
  CircleCheck,
  Download,
  Eye,
  FileText,
  HeartPulse,
  Mail,
  Paperclip,
  Pencil,
  Plus,
  Send,
  Trash2,
  Undo2,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BackLink } from "@/components/BackLink";
import { KindNotes } from "@/components/KindNotes";
import { LocalTime } from "@/components/LocalTime";
import { MakeItCount } from "@/components/MakeItCount";
import { Page } from "@/components/Page";
import { Problem } from "@/components/Problem";
import { Submit } from "@/components/Submit";
import { ChapterIcon } from "@/components/ui";
import { firstName, homeState } from "@/server/plan/access";
import { noteViewed } from "@/server/plan/activity";
import { actorNames, memberNames } from "@/server/plan/circle";
import { listEntryFiles } from "@/server/plan/entry-files";
import { getItem } from "@/server/plan/items";
import { listOutside, OUTSIDE_DELAY_DAYS } from "@/server/plan/letters";
import { orNotFound, pagePlan } from "@/server/plan/page";
import { stepsOf } from "@/server/plan/steps";
import { checkEntry, removeEntry, stillRight } from "../../actions";
import { AddPapers } from "./AddPapers";
import { bringBackEntryFile, dropEntryFile } from "./file-actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Entry" };

function listNames(ids: string[], names: Map<string, string>): string {
  const n = ids.map((i) => names.get(i)).filter((x): x is string => !!x);
  if (n.length <= 1) return n[0] ?? "nobody yet";
  return `${n.slice(0, -1).join(", ")} and ${n.at(-1)}`;
}

/** "240 KB", "1.8 MB". */
function sizeWords(bytes: number): string {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** One entry: what's written, the papers kept with it, and who sees it. */
export default async function Entry({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; item: string }>;
  searchParams: Promise<{
    saved?: string;
    shared?: string;
    restored?: string;
    checked?: string;
    looked?: string;
    problem?: string;
    filed?: string;
    fileRemoved?: string;
    fileBack?: string;
  }>;
}) {
  const { id, item: itemId } = await params;
  const sp = await searchParams;
  const { p } = await pagePlan(id, `/plan/${id}/e/${itemId}`);
  const item = await orNotFound(getItem(p, itemId));
  const pathway = pathwayOf(item.kind.key);
  const [names, actors, files, sends, stored] = await Promise.all([
    noteViewed(p, itemId).then(() => memberNames(p)),
    actorNames(p),
    listEntryFiles(p, itemId),
    item.kind.key === "letter" ? listOutside(p, itemId) : Promise.resolve([]),
    pathway ? stepsOf(p, itemId) : Promise.resolve({}),
  ]);
  const canChange = item.canEdit && p.state !== "death";
  const fileUrl = (f: { id: string }) => `/plan/${id}/e/${item.id}/file/${f.id}`;
  const section = SECTIONS.find((s) => s.key === item.kind.section)!;
  const sharing = describeSharing(
    item.sharing,
    (ids) => listNames(ids, names),
    p.isPlanner ? undefined : firstName(p.name),
  );
  // A letter opened after a death reads as a letter: from her, for them, not a record.
  const letterAfter = item.kind.key === "letter" && p.state === "death" && !p.isPlanner;
  const filled = item.kind.fields.filter(
    (f) => item.values[f.key] && !(letterAfter && f.key === "to"),
  );
  const empty = item.kind.fields.filter((f) => !item.values[f.key]);
  const writing =
    item.kind.key === "letter" || item.kind.key === "values" || item.kind.key === "story";
  const updatedBy = item.updatedBy ? (actors.get(item.updatedBy) ?? null) : null;
  const draftBy = item.updatedBy ? (actors.get(item.updatedBy) ?? null) : null;
  const addedBy =
    item.createdBy && item.createdBy !== item.updatedBy
      ? (actors.get(item.createdBy) ?? null)
      : null;

  const canSaveOrChange = item.canEdit && p.state !== "death";
  return (
    <Page wide>
      <BackLink href={`/plan/${id}/s/${section.key}#k-${item.kind.key}`}>{section.title}</BackLink>
      {sp.problem ? <Problem items={[{ message: sp.problem }]} /> : null}
      {sp.saved || sp.shared || sp.restored || sp.checked || sp.looked ? (
        <p
          role="status"
          className="inset inset-ok mb-8 flex items-center gap-3 font-sans text-[1.1875rem]"
        >
          <CircleCheck
            aria-hidden="true"
            className="size-6 shrink-0 text-sage"
            strokeWidth={2.25}
          />
          <span>
            {sp.shared
              ? "Who sees this is changed."
              : sp.restored
                ? "It's back."
                : sp.checked
                  ? "Thank you. It's checked."
                  : sp.looked
                    ? "Thank you. We'll remember you looked at it today."
                    : "Saved."}{" "}
            <span className="text-ink-soft">
              <LocalTime iso={new Date().toISOString()} />
            </span>
          </span>
        </p>
      ) : null}
      <header className="mb-8 flex items-start gap-4">
        <ChapterIcon section={section.key} large />
        <div className="min-w-0">
          <p className="font-sans text-[1.0625rem] font-semibold text-ink-soft">
            {letterAfter
              ? `A letter from ${firstName(p.name)}`
              : p.isPlanner
                ? item.kind.label
                : forOthers(item.kind.label, firstName(p.name))}
          </p>
          <h1 className="text-h1 [overflow-wrap:anywhere]">
            {letterAfter ? `For ${item.title}` : item.title}
          </h1>
        </div>
      </header>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="min-w-0 space-y-6">
          {item.status === "draft" ? (
            <div className="inset inset-press font-sans">
              <h2 className="text-h3 mb-2 font-serif">This needs checking</h2>
              <p className="mb-4">
                {draftBy
                  ? `${draftBy === "you" ? "You" : draftBy} ${item.createdBy === item.updatedBy ? "added" : "changed"} this, and nobody has checked it yet.`
                  : "It was read from a note, and nobody has checked it yet."}{" "}
                Read it below. If it's right, say so; if not, change it.
              </p>
              {canSaveOrChange ? (
                <form action={checkEntry} className="flex flex-wrap items-center gap-4">
                  <input type="hidden" name="plan" value={id} />
                  <input type="hidden" name="item" value={item.id} />
                  <input type="hidden" name="rev" value={item.rev} />
                  <Submit busy="Saving…">
                    <Check aria-hidden="true" className="size-5" strokeWidth={2.75} />
                    It's right
                  </Submit>
                  <Link href={`/plan/${id}/e/${item.id}/edit`} className="button-quiet">
                    Change something
                  </Link>
                </form>
              ) : null}
            </div>
          ) : null}

          <section aria-label="What's written" className="card card-pad">
            {writing && item.values.body ? (
              <>
                {filled
                  .filter((f) => f.key !== "body")
                  .map((f) => (
                    <p key={f.key} className="mb-2 font-sans text-[1.125rem]">
                      <span className="font-bold">{f.label}: </span>
                      {item.values[f.key]}
                    </p>
                  ))}
                <div
                  className={
                    filled.some((f) => f.key !== "body")
                      ? "writing mt-5 border-t border-rule pt-6"
                      : "writing"
                  }
                >
                  {item.values.body}
                </div>
              </>
            ) : (
              <dl className="rows">
                {filled.map((f) => (
                  <div
                    key={f.key}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 border-b border-rule py-4 first:pt-0 last:border-b-0"
                  >
                    <div className="min-w-0">
                      <dt className="text-[1rem] font-semibold text-ink-soft">{f.label}</dt>
                      <dd
                        className={`mt-0.5 text-[1.1875rem] [overflow-wrap:anywhere] ${f.type === "long" ? "writing" : ""}`}
                      >
                        {f.type === "last4" ? (
                          <>
                            ending <span className="code">{item.values[f.key]}</span>
                          </>
                        ) : (
                          item.values[f.key]
                        )}
                      </dd>
                    </div>
                    {canSaveOrChange ? (
                      <dd className="no-print -mr-2">
                        <Link
                          href={`/plan/${id}/e/${item.id}/edit#f-${f.key}`}
                          className="button-quiet"
                        >
                          <Pencil aria-hidden="true" className="size-4" strokeWidth={2.25} />
                          Change<span className="sr-only"> {f.label.toLowerCase()}</span>
                        </Link>
                      </dd>
                    ) : null}
                  </div>
                ))}
                {filled.length === 0 ? (
                  <p className="text-ink-soft">Nothing written here yet.</p>
                ) : null}
              </dl>
            )}
            {canSaveOrChange ? (
              <p className="mt-6 border-t border-rule pt-6">
                <Link href={`/plan/${id}/e/${item.id}/edit`} className="button button-secondary">
                  {empty.length && !writing ? (
                    <Plus aria-hidden="true" className="size-5" strokeWidth={2.5} />
                  ) : (
                    <Pencil aria-hidden="true" className="size-5" strokeWidth={2.25} />
                  )}
                  {empty.length && !writing ? "Add more details" : "Change this"}
                </Link>
              </p>
            ) : null}
          </section>

          {pathway ? (
            <MakeItCount
              planId={id}
              itemId={item.id}
              pathway={pathway}
              stored={stored}
              canMark={canSaveOrChange}
              owner={p.isPlanner ? undefined : firstName(p.name)}
              state={homeState(p)}
              canSetState={p.isPlanner && p.state !== "death"}
              today={new Date().toISOString().slice(0, 10)}
            />
          ) : null}

          {files.length || canChange || sp.fileRemoved ? (
            <section id="papers" aria-labelledby="h-papers" className="card card-pad scroll-mt-6">
              <h2 id="h-papers" className="mb-3 flex items-center gap-3 text-h3">
                <span className="icon-chip" aria-hidden="true">
                  <Paperclip className="size-6" strokeWidth={1.75} />
                </span>
                Papers and photos
              </h2>
              {sp.filed || sp.fileBack ? (
                <p role="status" className="inset inset-ok mb-5 font-sans">
                  {sp.fileBack
                    ? "It's back."
                    : Number(sp.filed) > 1
                      ? "Kept, all of them."
                      : "Kept."}
                </p>
              ) : null}
              {sp.fileRemoved && canChange ? (
                <form
                  action={bringBackEntryFile}
                  className="inset mb-5 flex flex-wrap items-center gap-4 font-sans"
                >
                  <input type="hidden" name="plan" value={id} />
                  <input type="hidden" name="item" value={item.id} />
                  <input type="hidden" name="file" value={sp.fileRemoved} />
                  <span role="status">Removed. You can bring it back for 30 days.</span>
                  <Submit kind="link" busy="Bringing it back…">
                    <Undo2 aria-hidden="true" className="size-5" />
                    Bring it back
                  </Submit>
                </form>
              ) : null}
              {files.length ? (
                <ul className="mb-6 grid list-none gap-4 p-0 sm:grid-cols-2">
                  {files.map((f) => (
                    <li key={f.id} className="rounded-xl border border-rule p-3">
                      {f.mime.startsWith("image/") ? (
                        <a href={fileUrl(f)} className="mb-3 block">
                          {/* biome-ignore lint/performance/noImgElement: a private, decrypted photo; next/image would cache it */}
                          <img src={fileUrl(f)} alt={f.name} className="entry-thumb" />
                        </a>
                      ) : (
                        <a
                          href={fileUrl(f)}
                          className="mb-3 grid h-40 place-items-center rounded-lg bg-paper text-ink-soft"
                        >
                          <FileText aria-hidden="true" className="size-10" strokeWidth={1.5} />
                          <span className="sr-only">Open {f.name}</span>
                        </a>
                      )}
                      <p className="mb-2 px-1 text-[1.0625rem] leading-snug">
                        <strong className="block font-semibold [overflow-wrap:anywhere]">
                          {f.name}
                        </strong>
                        <span className="text-ink-soft">
                          {f.mime === "application/pdf" ? "PDF" : "Photo"}, {sizeWords(f.size)},{" "}
                          <LocalTime iso={f.createdAt.toISOString()} />
                        </span>
                      </p>
                      <div className="flex flex-wrap items-center gap-1">
                        <a href={fileUrl(f)} className="button-quiet px-3">
                          <Eye aria-hidden="true" className="size-5" />
                          Open<span className="sr-only"> {f.name}</span>
                        </a>
                        <a href={`${fileUrl(f)}?download=1`} className="button-quiet px-3">
                          <Download aria-hidden="true" className="size-5" />
                          Save<span className="sr-only"> a copy of {f.name}</span>
                        </a>
                        {canChange ? (
                          <form action={dropEntryFile}>
                            <input type="hidden" name="plan" value={id} />
                            <input type="hidden" name="item" value={item.id} />
                            <input type="hidden" name="file" value={f.id} />
                            <Submit kind="quiet-warning" busy="Removing…">
                              <Trash2 aria-hidden="true" className="size-5" />
                              Remove<span className="sr-only"> {f.name}</span>
                            </Submit>
                          </form>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="note mb-5">
                  {canChange
                    ? "Nothing is kept with this yet. A photo or scan of the real thing helps your family find it and trust it."
                    : "Nothing is kept with this."}
                </p>
              )}
              {canChange ? <AddPapers planId={id} itemId={item.id} /> : null}
            </section>
          ) : null}
        </div>

        <aside className="space-y-6" aria-label="About this entry">
          <section aria-labelledby="who" className="card card-pad">
            <h2 id="who" className="mb-4 text-h3">
              Who sees this
            </h2>
            {p.state === "death" && !p.isPlanner ? (
              <p className="flex gap-3 font-sans text-[1.125rem] leading-snug">
                <Send aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-press" />
                <span>
                  {describeChosen(item.sharing, (ids) => listNames(ids, names), firstName(p.name))}
                </span>
              </p>
            ) : (
              <ul className="mb-2 list-none space-y-4 p-0 font-sans text-[1.125rem] leading-snug">
                <li className="flex gap-3">
                  <Eye aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-press" />
                  <span>{sharing.now}</span>
                </li>
                <li className="flex gap-3">
                  <Send aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-press" />
                  <span>{sharing.after}</span>
                </li>
                {sharing.incapacity ? (
                  <li className="flex gap-3">
                    <HeartPulse aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-press" />
                    <span>{sharing.incapacity}</span>
                  </li>
                ) : null}
                {sends.length ? (
                  <li className="flex gap-3">
                    <Mail aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-press" />
                    <span className="[overflow-wrap:anywhere]">
                      We also email it to {sends.map((s) => s.email).join(", ")},{" "}
                      {OUTSIDE_DELAY_DAYS} days after your plan is passed on.
                    </span>
                  </li>
                ) : null}
              </ul>
            )}
            {p.isPlanner && p.state !== "death" ? (
              <Link
                href={`/plan/${id}/e/${item.id}/share`}
                className="button button-secondary button-block mt-4"
              >
                Change who sees this
              </Link>
            ) : null}
          </section>

          <KindNotes kind={item.kind} />

          <section aria-label="History" className="card card-pad">
            {letterAfter ? (
              <p className="note">
                {firstName(p.name)} wrote this on{" "}
                <LocalTime iso={item.updatedAt.toISOString()} as="date" />.
              </p>
            ) : (
              <p className="note">
                Last changed <LocalTime iso={item.updatedAt.toISOString()} as="both" />
                {updatedBy ? ` by ${updatedBy}` : ""}
                {addedBy ? `, first added by ${addedBy}` : ""}.
              </p>
            )}
            {item.reviewedAt && item.reviewedAt > item.updatedAt ? (
              <p className="note mt-2">
                Last looked at <LocalTime iso={item.reviewedAt.toISOString()} as="date" />, and
                still right.
              </p>
            ) : null}
            {canSaveOrChange && item.status === "done" ? (
              <form action={stillRight} className="no-print mt-3">
                <input type="hidden" name="plan" value={id} />
                <input type="hidden" name="item" value={item.id} />
                <Submit kind="secondary" busy="Saving…">
                  <CircleCheck aria-hidden="true" className="size-5" />
                  It's still right
                </Submit>
              </form>
            ) : null}
            {canSaveOrChange ? (
              <form action={removeEntry} className="no-print mt-4">
                <input type="hidden" name="plan" value={id} />
                <input type="hidden" name="item" value={item.id} />
                <input type="hidden" name="kind" value={item.kind.key} />
                <Submit kind="link-warning" busy="Removing…">
                  <Trash2 aria-hidden="true" className="size-5" />
                  Remove this entry
                </Submit>
              </form>
            ) : null}
          </section>
        </aside>
      </div>
    </Page>
  );
}
