/**
 * How far along a plan is, and what is still missing, from the essentials (taxonomy.ts). An
 * essential counts as done when there is at least one finished entry of it, or the person said
 * it doesn't apply to them ("I don't have one"). "I'm not sure" is an answer too: the guided start
 * moves on, and it waits on the contents page as something to find out, never counted as done
 * (01-domain.md: "Not sure" should create a follow-up task, not block progress). Never a score or a streak: a list of what's
 * there and what isn't, like a contents page with ticks.
 */
import { KINDS, type Kind, SECTIONS, type SectionKey } from "./taxonomy";

export interface Tally {
  /** kind key -> finished entries of it the viewer can see. */
  counts: Record<string, number>;
  /** kind keys the planner said don't apply. */
  skipped: ReadonlySet<string>;
  /** kind keys the planner wasn't sure about: to find out. */
  unsure: ReadonlySet<string>;
}

export type EssentialState = "done" | "skipped" | "unsure" | "missing";

export interface Essential {
  kind: Kind;
  state: EssentialState;
  count: number;
}

export function essentials(t: Tally): Essential[] {
  return KINDS.filter((k) => k.essential).map((kind) => {
    const count = t.counts[kind.key] ?? 0;
    const state: EssentialState =
      count > 0
        ? "done"
        : t.skipped.has(kind.key)
          ? "skipped"
          : t.unsure.has(kind.key)
            ? "unsure"
            : "missing";
    return { kind, state, count };
  });
}

export interface Progress {
  done: number;
  of: number;
  missing: Kind[];
  /** Essentials the planner wasn't sure about: to find out, not asked again. */
  unsure: Kind[];
  /** The first missing essential, in the order of the contents: where "Pick up where you left off" goes. */
  next: Kind | null;
}

/** In place: written down, or said not to apply. */
const inPlace = (e: Essential) => e.state === "done" || e.state === "skipped";

export function progress(t: Tally): Progress {
  const all = essentials(t);
  const missing = all.filter((e) => e.state === "missing").map((e) => e.kind);
  return {
    done: all.filter(inPlace).length,
    of: all.length,
    missing,
    unsure: all.filter((e) => e.state === "unsure").map((e) => e.kind),
    next: missing[0] ?? null,
  };
}

export interface SectionState {
  key: SectionKey;
  title: string;
  intro: string;
  /** The intro for anyone but the planner, with {name}: see `sectionIntro`. */
  introOf: string;
  entries: number;
  essentialsDone: number;
  essentialsOf: number;
}

export function sections(t: Tally): SectionState[] {
  const all = essentials(t);
  return SECTIONS.map((s) => {
    const mine = all.filter((e) => e.kind.section === s.key);
    const entries = KINDS.filter((k) => k.section === s.key).reduce(
      (n, k) => n + (t.counts[k.key] ?? 0),
      0,
    );
    return {
      key: s.key,
      title: s.title,
      intro: s.intro,
      introOf: s.introOf,
      entries,
      essentialsDone: mine.filter(inPlace).length,
      essentialsOf: mine.length,
    };
  });
}

/** "3 of 16", said the way a person would. */
export function progressWords(p: Pick<Progress, "done" | "of">): string {
  if (p.done === 0) return "Start with one thing. You can stop whenever you like and pick up here.";
  if (p.done === p.of) return "Every essential is in place. Your family will know where to start.";
  return `${p.done} of the ${p.of} essentials ${p.done === 1 ? "is" : "are"} in place.`;
}
