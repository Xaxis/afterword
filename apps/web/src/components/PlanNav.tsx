"use client";

import { SECTIONS } from "@afterword/core";
import { BookOpen, Camera, ClipboardCheck, Printer, Scale, Send, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CHAPTER_ICONS } from "./ui";

/**
 * The plan's own navigation, down the left on a computer: the contents, the nine chapters, and the
 * plan's other places. Always words beside each icon; the page you're on is marked.
 */
export function PlanNav({
  planId,
  places,
}: {
  planId: string;
  /** Which of the plan's other places are this person's: the rest aren't offered. */
  places: { count: boolean; notes: boolean; release: boolean; after: boolean };
}) {
  const path = usePathname();
  const base = `/plan/${planId}`;
  const item = (href: string, label: string, Icon: typeof BookOpen, exact = false) => {
    const here = exact ? path === href : path === href || path.startsWith(`${href}/`);
    return (
      <li key={href}>
        <Link
          href={href}
          aria-current={here ? "page" : undefined}
          className={`flex min-h-[2.875rem] items-center gap-3 rounded-[0.625rem] px-3 py-2 text-[1.0625rem] leading-snug no-underline transition-colors ${
            here ? "bg-press-wash font-semibold text-press" : "text-ink hover:bg-paper"
          }`}
        >
          <Icon aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.9} />
          <span>{label}</span>
        </Link>
      </li>
    );
  };
  return (
    <aside
      aria-label="This plan"
      className="no-print hidden w-72 shrink-0 border-r border-rule bg-card lg:block"
    >
      <nav className="sticky top-0 max-h-dvh overflow-y-auto px-4 py-6">
        <ul className="list-none space-y-0.5 p-0">{item(base, "Contents", BookOpen, true)}</ul>
        <p className="mt-6 mb-2 px-3 text-[1rem] font-semibold text-ink-soft">Chapters</p>
        <ol className="list-none space-y-0.5 p-0">
          {SECTIONS.map((s) => item(`${base}/s/${s.key}`, s.title, CHAPTER_ICONS[s.key]))}
        </ol>
        <p className="mt-6 mb-2 px-3 text-[1rem] font-semibold text-ink-soft">Around the plan</p>
        <ul className="list-none space-y-0.5 p-0">
          {item(`${base}/circle`, "The circle", Users)}
          {places.after ? item(`${base}/after`, "What to do now", ClipboardCheck) : null}
          {places.count ? item(`${base}/count`, "Make it count", Scale) : null}
          {places.notes ? item(`${base}/notes`, "Notes and photos", Camera) : null}
          {places.release ? item(`${base}/release`, "Passing it on", Send) : null}
          {item(`${base}/print`, "Print or save a PDF", Printer)}
        </ul>
      </nav>
    </aside>
  );
}
