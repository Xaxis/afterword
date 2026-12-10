/**
 * The small pieces most signed-in pages share: a chapter's icon, a status pill, a progress bar
 * with its words, and a person's initials. Icons always sit beside words; they never stand alone.
 */
import type { SectionKey } from "@afterword/core";
import {
  Check,
  Feather,
  Flower2,
  HeartPulse,
  House,
  IdCard,
  Landmark,
  type LucideIcon,
  ScrollText,
  Smartphone,
  Users,
} from "lucide-react";

export const CHAPTER_ICONS: Record<SectionKey, LucideIcon> = {
  about: IdCard,
  people: Users,
  health: HeartPulse,
  papers: ScrollText,
  money: Landmark,
  home: House,
  online: Smartphone,
  farewell: Flower2,
  keepsakes: Feather,
};

export function ChapterIcon({ section, large = false }: { section: string; large?: boolean }) {
  const Icon = CHAPTER_ICONS[section as SectionKey] ?? IdCard;
  return (
    <span className={`icon-chip ${large ? "icon-chip-lg" : ""}`} aria-hidden="true">
      <Icon className={large ? "size-7" : "size-6"} strokeWidth={1.75} />
    </span>
  );
}

export type Tone = "done" | "started" | "check" | "plain";

/** A state in a word. "Done" carries a tick beside the word, never instead of it. */
export function Pill({ tone = "plain", children }: { tone?: Tone; children: React.ReactNode }) {
  return (
    <span className={`pill ${tone === "plain" ? "" : `pill-${tone}`}`}>
      {tone === "done" ? <Check aria-hidden="true" className="size-4" strokeWidth={3} /> : null}
      {children}
    </span>
  );
}

/** A bar for how much is in place, always next to the words that say it. */
export function ProgressBar({
  done,
  of,
  label,
  thin = false,
}: {
  done: number;
  of: number;
  label: string;
  thin?: boolean;
}) {
  const pct = of ? Math.round((done / of) * 100) : 0;
  return (
    <div
      className={`progress ${thin ? "progress-thin" : ""}`}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={of}
      aria-valuenow={done}
      aria-valuetext={`${done} of ${of}`}
    >
      <span style={{ width: `${Math.max(pct, done ? 4 : 0)}%` }} />
    </div>
  );
}

/** "MA" for Margaret Ann Ellis; one letter for a one-word name. */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "?";
  const last = parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

export function Avatar({ name }: { name: string }) {
  return (
    <span className="avatar" aria-hidden="true">
      {initials(name)}
    </span>
  );
}
