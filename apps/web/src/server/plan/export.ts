/**
 * Getting a plan out: one ZIP with the plan as a page that opens in any browser, offline, for as
 * long as files last, and every paper and photo kept with its entries. It holds only what the
 * person downloading may see, opened through openPlan() like everything else, so a planner gets all
 * of it and someone in the circle gets what was shared with them. A plan should outlive any
 * subscription, and Afterword itself (docs/research/05-competitors.md).
 */
import { describeSharing, SECTIONS } from "@afterword/core";
import { logEvent } from "../events";
import { ZipWriter } from "../zip";
import { firstName, type OpenPlan, planTitle } from "./access";
import { memberNames } from "./circle";
import { entryFile, listEntryFiles } from "./entry-files";
import { type Item, listItems } from "./items";

const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => `&${{ "&": "amp", "<": "lt", ">": "gt", '"': "quot", "'": "#39" }[c]};`,
  );

/** A name that is safe as a file or folder on any computer. */
function safe(s: string, fallback: string): string {
  const t = [...s]
    .map((c) => (c.charCodeAt(0) < 32 || '\\/:*?"<>|'.includes(c) ? " " : c))
    .join("")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80)
    .replace(/[. ]+$/, "");
  return t || fallback;
}

function names(ids: string[], known: Map<string, string>): string {
  const n = ids.map((i) => known.get(i)).filter((x): x is string => !!x);
  if (n.length <= 1) return n[0] ?? "nobody yet";
  return `${n.slice(0, -1).join(", ")} and ${n.at(-1)}`;
}

const STYLE = `body{font:18px/1.6 Georgia,"Times New Roman",serif;color:#1d1b18;background:#faf6ee;margin:0}
main{max-width:42rem;margin:0 auto;padding:3rem 1.5rem 6rem}h1{font-size:2.4rem;line-height:1.2;margin:0 0 .5rem}
h2{font-size:1.6rem;margin:3rem 0 1rem;border-bottom:2px solid #1d1b18;padding-bottom:.25rem}
h3{font-size:1.25rem;margin:2rem 0 .25rem}.kind{font:600 .95rem/1.4 system-ui,sans-serif;color:#5b554c;margin:0}
dl{margin:.75rem 0;display:grid;grid-template-columns:minmax(8rem,14rem) 1fr;gap:.35rem 1rem}
dt{font:700 1rem/1.5 system-ui,sans-serif}dd{margin:0;white-space:pre-wrap}.note{font:1rem/1.5 system-ui,sans-serif;color:#5b554c}
.check{font:600 1rem/1.5 system-ui,sans-serif;color:#1f3a5f}a{color:#1f3a5f}
@media(max-width:36rem){dl{grid-template-columns:1fr}}@media print{body{background:#fff}h2{break-after:avoid}}`;

function page(
  p: OpenPlan,
  items: Item[],
  papers: Map<string, { name: string; path: string }[]>,
  known: Map<string, string>,
): string {
  const owner = p.isPlanner ? undefined : firstName(p.name);
  const today = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const chapters = SECTIONS.map((s) => ({
    s,
    entries: items.filter((i) => i.kind.section === s.key),
  })).filter((c) => c.entries.length);
  const body = chapters
    .map(({ s, entries }) => {
      const list = entries
        .map((i) => {
          const sharing = describeSharing(i.sharing, (ids) => names(ids, known), owner);
          const fields = i.kind.fields
            .filter((f) => i.values[f.key])
            .map(
              (f) =>
                `<dt>${esc(f.label)}</dt><dd>${esc(f.type === "last4" ? `ending ${i.values[f.key]}` : i.values[f.key]!)}</dd>`,
            )
            .join("");
          const kept = papers.get(i.id) ?? [];
          return `<section><h3>${esc(i.title)}</h3>${i.title === i.kind.label ? "" : `<p class="kind">${esc(i.kind.label)}</p>`}
${i.status === "draft" ? `<p class="check">Nobody has checked this yet.</p>` : ""}
${fields ? `<dl>${fields}</dl>` : ""}
${kept.length ? `<p class="note">Kept with it: ${kept.map((k) => `<a href="${k.path.split("/").map(encodeURIComponent).join("/")}">${esc(k.name)}</a>`).join(", ")}</p>` : ""}
<p class="note">${esc([sharing.now, sharing.after, sharing.incapacity].filter(Boolean).join(" "))}</p></section>`;
        })
        .join("\n");
      return `<h2>${esc(s.title)}</h2>\n${list}`;
    })
    .join("\n");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(planTitle(p.name))}</title><style>${STYLE}</style></head><body><main>
<h1>${esc(p.name)}</h1><p class="note">What ${owner ? `${esc(owner)} wanted` : "my family will need"} to know. Saved from Afterword on ${today}${owner ? `: what ${esc(owner)} shared with you` : ""}.</p>
${body || `<p>Nothing here yet.</p>`}
</main></body></html>`;
}

const README = (title: string, today: string) => `${title}

Saved from Afterword (afterword.diy) on ${today}.

Open "plan.html" in any web browser to read it. It works without the internet.
The "papers" folder holds the photos and documents kept with each entry; the page links to them.

These files are not locked. Keep them somewhere safe, like with your will, and delete copies you
no longer need.
`;

/** The archive's file name and its bytes as a stream, written as it's read. */
export async function planArchive(
  p: OpenPlan,
): Promise<{ fileName: string; stream: ReadableStream<Uint8Array> }> {
  const items = await listItems(p, { includeDrafts: true });
  const known = await memberNames(p);
  const papers = new Map<string, { id: string; name: string; path: string }[]>(
    items.map((i) => [i.id, []]),
  );
  const used = new Set<string>();
  let files = 0;
  for (const [n, item] of items.entries()) {
    const list = await listEntryFiles(p, item.id);
    const folder = `papers/${String(n + 1).padStart(3, "0")} ${safe(item.title, item.kind.label)}`;
    for (const f of list) {
      let path = `${folder}/${safe(f.name, "file")}`;
      for (let k = 2; used.has(path); k++) path = `${folder}/${k} ${safe(f.name, "file")}`;
      used.add(path);
      papers.get(item.id)!.push({ id: f.id, name: f.name, path });
      files++;
    }
  }
  const title = planTitle(p.name);
  const today = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const top = safe(`${title}, ${new Date().toISOString().slice(0, 10)}`, "Afterword plan");
  const html = page(p, items, papers, known);
  await logEvent(p.actor, {
    planId: p.plan.id,
    action: "plan.downloaded",
    detail: { entries: items.length, files },
  });

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        const zip = new ZipWriter((chunk) => controller.enqueue(chunk));
        zip.add(`${top}/README.txt`, Buffer.from(README(title, today), "utf8"));
        zip.add(`${top}/plan.html`, Buffer.from(html, "utf8"));
        for (const item of items) {
          for (const f of papers.get(item.id) ?? []) {
            const { bytes } = await entryFile(p, item.id, f.id);
            zip.add(`${top}/${f.path}`, bytes);
          }
        }
        zip.finish();
        controller.close();
      } catch (e) {
        controller.error(e);
      }
    },
  });
  return { fileName: `${top}.zip`, stream };
}
