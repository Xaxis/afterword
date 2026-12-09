/**
 * Notes emailed to a plan (from Afterword's packages/core/src/email.ts, UPSTREAM.md), pure: the text a person would see in an email,
 * and whether the email passes the trust gate before anything in it is read. Everything in an
 * email is untrusted data: this only decides what is shown and what is dropped, never what to do.
 */
import { DomUtils, parseDocument } from "htmlparser2";

type Doc = ReturnType<typeof parseDocument>;
type Node = Doc["children"][number];
type El = Extract<Node, { attribs: Record<string, string> }>;

/** The most text one email keeps: a note is short, and the model reads a few pages of it. */
export const EMAIL_TEXT_MAX = 100_000;

/**
 * Characters that show nothing: control characters other than tab, newline and carriage
 * return, the soft hyphen, zero-width spaces and joiners, bidi controls, fillers, variation
 * selectors, and Unicode tag characters (U+E0000 to U+E007F). Each can carry words a reader
 * never sees.
 */
const INVISIBLE: [number, number][] = [
  [0x0000, 0x0008],
  [0x000b, 0x000c],
  [0x000e, 0x001f],
  [0x007f, 0x009f],
  [0x00ad, 0x00ad],
  [0x034f, 0x034f],
  [0x061c, 0x061c],
  [0x115f, 0x1160],
  [0x17b4, 0x17b5],
  [0x180b, 0x180f],
  [0x200b, 0x200f],
  [0x202a, 0x202e],
  [0x2060, 0x206f],
  [0x3164, 0x3164],
  [0xfe00, 0xfe0f],
  [0xfeff, 0xfeff],
  [0xffa0, 0xffa0],
  [0xfff0, 0xfff8],
  [0xe0000, 0xe007f],
  [0xe0100, 0xe01ef],
];

export const isInvisible = (cp: number) => INVISIBLE.some(([a, b]) => cp >= a && cp <= b);

/**
 * Removes invisible characters; returns the text and how many went. One pass is enough:
 * taking a code point out can't make another.
 */
export function stripInvisible(s: string): { text: string; removed: number } {
  let text = "";
  let removed = 0;
  for (const ch of s) {
    if (isInvisible(ch.codePointAt(0)!)) removed++;
    else text += ch;
  }
  return { text, removed };
}

/** Never shown in a mail reader, so never read: code, metadata, embedded documents, forms. */
const SKIP = new Set([
  "head",
  "script",
  "style",
  "template",
  "noscript",
  "title",
  "meta",
  "link",
  "object",
  "embed",
  "iframe",
  "frame",
  "frameset",
  "applet",
  "svg",
  "math",
  "canvas",
  "audio",
  "video",
  "select",
  "option",
  "textarea",
  "button",
  "input",
  "map",
]);
const BLOCK = new Set([
  "p",
  "div",
  "tr",
  "li",
  "ul",
  "ol",
  "dl",
  "dt",
  "dd",
  "table",
  "tbody",
  "thead",
  "tfoot",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "hr",
  "section",
  "article",
  "header",
  "footer",
  "blockquote",
  "pre",
  "address",
  "center",
  "main",
  "aside",
  "nav",
  "figure",
  "figcaption",
  "caption",
]);
const CELL = new Set(["td", "th"]);

/** Style declarations, lowercased, as a map: "display: none" becomes display -> none. */
function declarations(style: string): Map<string, string> {
  const m = new Map<string, string>();
  for (const part of style.toLowerCase().split(";")) {
    const at = part.indexOf(":");
    if (at < 0) continue;
    const k = part.slice(0, at).trim();
    const v = part
      .slice(at + 1)
      .replace(/!important/g, "")
      .trim();
    if (k) m.set(k, v);
  }
  return m;
}

const zero = (v: string | undefined) => v != null && /^-?0*\.?0*(px|pt|em|rem|%|)?$/.test(v);
const tiny = (v: string | undefined) => {
  if (v == null) return false;
  const n = /^(\d*\.?\d+)(px|pt)$/.exec(v);
  return zero(v) || (n != null && Number(n[1]) <= 1);
};
const far = (v: string | undefined) => {
  const n = v == null ? null : /^(-?\d*\.?\d+)(px|pt|em|rem)$/.exec(v);
  return n != null && Math.abs(Number(n[1])) >= 999;
};
const colour = (v: string | undefined) =>
  v?.replace(/\s+/g, "").replace(/^#(\w)(\w)(\w)$/, "#$1$1$2$2$3$3");

/** Whether these declarations hide what they apply to from a person reading the mail. */
function hides(d: Map<string, string>): boolean {
  if (d.get("display") === "none") return true;
  if (["hidden", "collapse"].includes(d.get("visibility") ?? "")) return true;
  if (zero(d.get("opacity"))) return true;
  if (d.get("mso-hide") === "all") return true;
  if (tiny(d.get("font-size"))) return true;
  const clipped = (d.get("overflow") ?? "").includes("hidden");
  if (clipped && (zero(d.get("max-height")) || zero(d.get("height")))) return true;
  if (clipped && (zero(d.get("max-width")) || zero(d.get("width")))) return true;
  if (zero(d.get("width")) && zero(d.get("height"))) return true;
  if (far(d.get("text-indent"))) return true;
  if (/absolute|fixed/.test(d.get("position") ?? "")) {
    if (far(d.get("left")) || far(d.get("top")) || far(d.get("right"))) return true;
  }
  if (/rect\(\s*0/.test(d.get("clip") ?? "") || d.get("clip-path") === "inset(50%)") return true;
  const fg = colour(d.get("color"));
  const bg = colour(d.get("background-color") ?? d.get("background"));
  if (fg && bg && fg === bg) return true;
  if (zero(d.get("line-height")) && clipped) return true;
  return false;
}

/** Classes and ids a style sheet in the mail hides, from rules simple enough to read surely. */
function hiddenBySheets(doc: Doc): { classes: Set<string>; ids: Set<string> } {
  const classes = new Set<string>();
  const ids = new Set<string>();
  for (const el of DomUtils.findAll((n) => n.name === "style", doc.children)) {
    const css = DomUtils.textContent(el).replace(/\/\*[\s\S]*?\*\//g, "");
    // Rules inside @media blocks count too: a hidden preheader is often there.
    for (const m of css.matchAll(/([^{}@]+)\{([^{}]*)\}/g)) {
      if (!hides(declarations(m[2]!))) continue;
      for (const sel of m[1]!.split(",")) {
        const s = sel.trim();
        const one = /(?:^|\s|>)([.#])([\w-]+)$/.exec(s);
        if (one) (one[1] === "." ? classes : ids).add(one[2]!.toLowerCase());
      }
    }
  }
  return { classes, ids };
}

export type CleanedEmail = {
  /** What a person would see, as plain text: blocks on their own lines, cells apart. */
  text: string;
  /** What was dropped, for the planner to see that something was. */
  dropped: { hidden: number; comments: number; invisible: number; cut: boolean };
};

/**
 * The text of an email as a person would see it. HTML is preferred when there is any, since
 * that is what a mail reader shows; its plain-text part can say something else. Hidden
 * elements (by attribute, inline style or a simple style sheet rule), comments, code and
 * invisible characters are dropped and counted.
 */
export function cleanEmail(html: string | null, plain: string | null): CleanedEmail {
  const dropped = { hidden: 0, comments: 0, invisible: 0, cut: false };
  let raw: string;
  if (html?.trim()) {
    const doc = parseDocument(html, { decodeEntities: true });
    const sheets = hiddenBySheets(doc);
    // A block's edge is a break; several in a row are one. A <br> is a line of its own.
    const BREAK = Symbol("break");
    const out: (string | typeof BREAK)[] = [];
    const isHidden = (el: El) => {
      const a = el.attribs;
      if ("hidden" in a) return true;
      if (el.name === "input" && (a.type ?? "").toLowerCase() === "hidden") return true;
      if (a.style && hides(declarations(a.style))) return true;
      const cls = (a.class ?? "").toLowerCase().split(/\s+/).filter(Boolean);
      if (cls.some((c) => sheets.classes.has(c))) return true;
      if (a.id && sheets.ids.has(a.id.toLowerCase())) return true;
      return false;
    };
    const walk = (nodes: Node[], pre: boolean) => {
      for (const n of nodes) {
        const type = String(n.type);
        if (type === "comment") {
          dropped.comments++;
          continue;
        }
        if (type === "text" && "data" in n) {
          // Invisible characters go first: some count as white space, and a space would split
          // the word they sat in.
          const { text: t, removed } = stripInvisible(n.data);
          dropped.invisible += removed;
          out.push(pre ? t : t.replace(/\s+/g, " "));
          continue;
        }
        if (!("attribs" in n)) continue;
        const name = n.name.toLowerCase();
        if (SKIP.has(name)) continue;
        if (isHidden(n)) {
          dropped.hidden++;
          continue;
        }
        if (name === "img") continue; // a picture's alt text isn't what the mail shows
        if (name === "br") {
          out.push("\n");
          continue;
        }
        const block = BLOCK.has(name);
        if (block) out.push(BREAK);
        walk(n.children as Node[], pre || name === "pre");
        if (CELL.has(name)) out.push("  ");
        if (block) out.push(BREAK);
      }
    };
    walk(doc.children, false);
    raw = "";
    let broke = true;
    for (const o of out) {
      if (o === BREAK) {
        if (!broke) raw = `${raw.replace(/[ \t]+$/, "")}\n`;
        broke = true;
      } else if (!broke || o.trim()) {
        raw += broke ? o.replace(/^[ \t]+/, "") : o;
        broke = false;
      }
    }
  } else {
    raw = plain ?? "";
  }
  const { text: visible, removed } = stripInvisible(raw.replace(/\r\n?/g, "\n"));
  dropped.invisible += removed;
  let text = visible
    .split("\n")
    .map((l) => l.replace(/[ \t\u00A0]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (text.length > EMAIL_TEXT_MAX) {
    text = text.slice(0, EMAIL_TEXT_MAX);
    dropped.cut = true;
  }
  return { text, dropped };
}

/** What Resend computed when the mail arrived; the sender can't set these. */
export const AUTH_RESULTS = ["pass", "fail", "gray", "processing_failed", "unknown"] as const;
export type AuthResult = (typeof AUTH_RESULTS)[number];

/** "Ann Lee <Ann@Example.com>" and " ann@example.com " are both ann@example.com. */
export function bareAddress(s: string): string {
  const m = /<([^<>]+)>\s*$/.exec(s);
  return (m ? m[1]! : s).trim().toLowerCase();
}

export type Gate = { ok: boolean; reasons: string[] };

/**
 * Whether Afterword reads an email (ADR-0008): its sender is on the plan's list, its DKIM
 * signature passed (signed by the From domain), and neither SPF nor DMARC failed. DMARC needn't
 * pass: Gmail's policy is "none", which reads as gray. Anything else waits for the planner.
 */
export function trustGate(i: {
  from: string;
  senders: string[];
  spf: AuthResult;
  dkim: AuthResult;
  dmarc: AuthResult;
}): Gate {
  const reasons: string[] = [];
  const from = bareAddress(i.from);
  if (!i.senders.map(bareAddress).includes(from)) {
    reasons.push(`${from || "The sender"} isn't on your list of senders.`);
  }
  if (i.dkim !== "pass") reasons.push("It isn't signed by the sender's domain (DKIM didn't pass).");
  if (i.spf === "fail")
    reasons.push("It came from a server its domain doesn't allow (SPF failed).");
  if (i.dmarc === "fail") reasons.push("Its domain's policy rejects it (DMARC failed).");
  return { ok: reasons.length === 0, reasons };
}
