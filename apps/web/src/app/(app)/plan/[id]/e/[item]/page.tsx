import { describeSharing, SECTIONS } from "@afterword/core";
import type { Metadata } from "next";
import Link from "next/link";
import { BackLink } from "@/components/BackLink";
import { KindNotes } from "@/components/KindNotes";
import { LocalTime } from "@/components/LocalTime";
import { Page } from "@/components/Page";
import { Problem } from "@/components/Problem";
import { Submit } from "@/components/Submit";
import { firstName } from "@/server/plan/access";
import { actorNames, memberNames } from "@/server/plan/circle";
import { listEntryFiles } from "@/server/plan/entry-files";
import { getItem } from "@/server/plan/items";
import { orNotFound, pagePlan } from "@/server/plan/page";
import { checkEntry, removeEntry } from "../../actions";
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

/** One entry, read like a ledger: each question on the left, the answer on the right. */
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
  const [names, actors, files] = await Promise.all([
    memberNames(p),
    actorNames(p),
    listEntryFiles(p, itemId),
  ]);
  const canChange = item.canEdit && p.state !== "death";
  const fileUrl = (f: { id: string }) => `/plan/${id}/e/${item.id}/file/${f.id}`;
  const section = SECTIONS.find((s) => s.key === item.kind.section)!;
  const sharing = describeSharing(
    item.sharing,
    (ids) => listNames(ids, names),
    p.isPlanner ? undefined : firstName(p.name),
  );
  const filled = item.kind.fields.filter((f) => item.values[f.key]);
  const empty = item.kind.fields.filter((f) => !item.values[f.key]);
  const writing =
    item.kind.key === "letter" || item.kind.key === "values" || item.kind.key === "story";
  const updatedBy = item.updatedBy ? (actors.get(item.updatedBy) ?? null) : null;
  const draftBy = item.updatedBy ? (actors.get(item.updatedBy) ?? null) : null;
  const addedBy =
    item.createdBy && item.createdBy !== item.updatedBy
      ? (actors.get(item.createdBy) ?? null)
      : null;

  return (
    <Page>
      <BackLink href={`/plan/${id}/s/${section.key}#k-${item.kind.key}`}>{section.title}</BackLink>
      {sp.problem ? <Problem items={[{ message: sp.problem }]} /> : null}
      {sp.saved || sp.shared || sp.restored || sp.checked ? (
        <p role="status" className="inset mb-10 font-sans text-[1.1875rem]">
          {sp.shared
            ? "Who sees this is changed."
            : sp.restored
              ? "It's back."
              : sp.checked
                ? "Thank you. It's checked."
                : "Saved."}{" "}
          <span className="text-ink-soft">
            <LocalTime iso={new Date().toISOString()} />
          </span>
        </p>
      ) : null}
      <p className="running mb-1">{item.kind.label}</p>
      <h1 className="text-h1 mb-4">{item.title}</h1>
      <hr className="chapter-rule mb-8" />

      {item.status === "draft" ? (
        <div className="inset mb-8 font-sans">
          <h2 className="text-h3 mb-2 font-serif">This needs checking</h2>
          <p className="mb-4">
            {draftBy
              ? `${draftBy === "you" ? "You" : draftBy} ${item.createdBy === item.updatedBy ? "added" : "changed"} this, and nobody has checked it yet.`
              : "It was read from a note, and nobody has checked it yet."}{" "}
            Please read it below. If it's right, say so; if not, change it.
          </p>
          {item.canEdit && p.state !== "death" ? (
            <form action={checkEntry} className="flex flex-wrap items-center gap-6">
              <input type="hidden" name="plan" value={id} />
              <input type="hidden" name="item" value={item.id} />
              <input type="hidden" name="rev" value={item.rev} />
              <Submit busy="Saving…">It's right</Submit>
              <Link href={`/plan/${id}/e/${item.id}/edit`} className="font-semibold">
                Change something
              </Link>
            </form>
          ) : null}
        </div>
      ) : null}

      {writing && item.values.body ? (
        <div className="mb-10">
          {item.kind.fields
            .filter((f) => f.key !== "body" && item.values[f.key])
            .map((f) => (
              <p key={f.key} className="mb-2 font-sans text-[1.125rem]">
                <span className="font-bold">{f.label}: </span>
                {item.values[f.key]}
              </p>
            ))}
          <div className="writing mt-6 border-t border-rule pt-6">{item.values.body}</div>
        </div>
      ) : (
        <dl className="mb-10 border-t border-rule">
          {filled.map((f) => (
            <div
              key={f.key}
              className="grid gap-x-6 gap-y-1 border-b border-rule py-4 sm:grid-cols-[14rem_1fr_auto]"
            >
              <dt className="font-sans text-[1.125rem] font-bold">{f.label}</dt>
              <dd className={f.type === "long" ? "writing" : f.type === "last4" ? "code" : ""}>
                {f.type === "last4" ? `ending ${item.values[f.key]}` : item.values[f.key]}
              </dd>
              {item.canEdit && p.state !== "death" ? (
                <dd className="no-print sm:text-right">
                  <Link
                    href={`/plan/${id}/e/${item.id}/edit#f-${f.key}`}
                    className="font-sans text-[1.0625rem] font-semibold"
                  >
                    Change<span className="sr-only"> {f.label.toLowerCase()}</span>
                  </Link>
                </dd>
              ) : null}
            </div>
          ))}
          {filled.length === 0 ? (
            <p className="py-4 text-ink-soft">Nothing written here yet.</p>
          ) : null}
        </dl>
      )}

      {item.canEdit && p.state !== "death" ? (
        <p className="mb-12">
          <Link href={`/plan/${id}/e/${item.id}/edit`} className="button button-secondary">
            {empty.length && !writing ? "Add more details" : "Change this"}
          </Link>
        </p>
      ) : null}

      <section id="papers" aria-labelledby="h-papers" className="mb-12 scroll-mt-8">
        <h2 id="h-papers" className="text-h3 mb-3">
          Papers and photos
        </h2>
        {sp.filed || sp.fileBack ? (
          <p role="status" className="inset mb-6 font-sans">
            {sp.fileBack ? "It's back." : Number(sp.filed) > 1 ? "Kept, all of them." : "Kept."}
          </p>
        ) : null}
        {sp.fileRemoved && canChange ? (
          <form
            action={bringBackEntryFile}
            className="inset mb-6 flex flex-wrap items-center gap-4 font-sans"
          >
            <input type="hidden" name="plan" value={id} />
            <input type="hidden" name="item" value={item.id} />
            <input type="hidden" name="file" value={sp.fileRemoved} />
            <span role="status">Removed. You can bring it back for 30 days.</span>
            <Submit kind="link" busy="Bringing it back…">
              Bring it back
            </Submit>
          </form>
        ) : null}
        {files.length ? (
          <ul className="mb-6 list-none border-t border-rule p-0">
            {files.map((f) => (
              <li key={f.id} className="border-b border-rule py-4">
                {f.mime.startsWith("image/") ? (
                  <a href={fileUrl(f)} className="mb-3 block">
                    {/* biome-ignore lint/performance/noImgElement: a private, decrypted photo; next/image would cache it */}
                    <img src={fileUrl(f)} alt={f.name} className="entry-photo" />
                  </a>
                ) : null}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <span className="font-sans text-[1.125rem]">
                    <strong className="[overflow-wrap:anywhere]">{f.name}</strong>
                    <span className="block text-ink-soft">
                      {f.mime === "application/pdf" ? "PDF" : "Photo"}, {sizeWords(f.size)}, added{" "}
                      <LocalTime iso={f.createdAt.toISOString()} />
                    </span>
                  </span>
                  <span className="flex flex-wrap items-center gap-6 font-sans font-semibold">
                    <a href={fileUrl(f)}>
                      Open<span className="sr-only"> {f.name}</span>
                    </a>
                    <a href={`${fileUrl(f)}?download=1`}>
                      Save a copy<span className="sr-only"> of {f.name}</span>
                    </a>
                    {canChange ? (
                      <form action={dropEntryFile}>
                        <input type="hidden" name="plan" value={id} />
                        <input type="hidden" name="item" value={item.id} />
                        <input type="hidden" name="file" value={f.id} />
                        <Submit kind="link-warning" busy="Removing…">
                          Remove<span className="sr-only"> {f.name}</span>
                        </Submit>
                      </form>
                    ) : null}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mb-6 text-ink-soft">
            {canChange
              ? "Nothing is kept with this yet. A photo or scan of the real thing helps your family find it and trust it."
              : "Nothing is kept with this."}
          </p>
        )}
        {canChange ? <AddPapers planId={id} itemId={item.id} /> : null}
      </section>

      <section aria-labelledby="who" className="mb-12">
        <h2 id="who" className="text-h3 mb-3">
          Who sees this
        </h2>
        <p className="mb-1">{sharing.now}</p>
        <p className="mb-1">{sharing.after}</p>
        {sharing.incapacity ? <p className="mb-1">{sharing.incapacity}</p> : null}
        {p.isPlanner && p.state !== "death" ? (
          <p className="mt-3">
            <Link
              href={`/plan/${id}/e/${item.id}/share`}
              className="font-sans text-[1.125rem] font-semibold"
            >
              Change who sees this
            </Link>
          </p>
        ) : null}
      </section>

      <KindNotes kind={item.kind} />

      <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-rule pt-6">
        <p className="note">
          Last changed <LocalTime iso={item.updatedAt.toISOString()} as="both" />
          {updatedBy ? ` by ${updatedBy}` : ""}
          {addedBy ? `, first added by ${addedBy}` : ""}.
        </p>
        {item.canEdit && p.state !== "death" ? (
          <form action={removeEntry} className="no-print">
            <input type="hidden" name="plan" value={id} />
            <input type="hidden" name="item" value={item.id} />
            <input type="hidden" name="kind" value={item.kind.key} />
            <Submit kind="link-warning" busy="Removing…">
              Remove this entry
            </Submit>
          </form>
        ) : null}
      </div>
    </Page>
  );
}
