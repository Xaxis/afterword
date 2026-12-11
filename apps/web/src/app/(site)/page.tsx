import { KINDS, SECTIONS } from "@afterword/core";
import {
  ArrowRight,
  Bot,
  Camera,
  Check,
  HeartPulse,
  KeyRound,
  Lock,
  Mail,
  MessageSquareText,
  PhoneOff,
  Scale,
  Send,
} from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChapterIcon, Pill } from "@/components/ui";
import { getViewer } from "@/server/auth/viewer";

export const dynamic = "force-dynamic";

const ESSENTIALS = KINDS.filter((k) => k.essential).length;

/** What a plan looks like, drawn from the real pieces: shown beside the opening words. */
function PlanPreview() {
  const rows = [
    { key: "about", title: "About me", state: "Done" },
    { key: "health", title: "Health and care", state: "Started" },
    { key: "money", title: "Money and property", state: "Started" },
    { key: "farewell", title: "Farewell wishes", state: "Done" },
    { key: "keepsakes", title: "Letters and keepsakes", state: "" },
  ];
  return (
    <div className="relative" aria-hidden="true">
      <div className="card p-6 sm:p-7 sm:pb-20">
        <p className="font-sans text-[1.0625rem] font-semibold text-ink-soft">An example plan</p>
        <p className="mb-4 font-serif text-[1.75rem] leading-tight">Margaret's plan</p>
        <p className="mb-2 font-sans text-[1.0625rem] font-semibold">
          11 of {ESSENTIALS} essentials in place
        </p>
        <div className="progress mb-6">
          <span style={{ width: `${Math.round((11 / ESSENTIALS) * 100)}%` }} />
        </div>
        <ul className="rows list-none p-0">
          {rows.map((r) => (
            <li key={r.key} className="flex items-center gap-3 py-3">
              <ChapterIcon section={r.key} />
              <span className="flex-1 font-serif text-[1.25rem]">{r.title}</span>
              {r.state ? (
                <Pill tone={r.state === "Done" ? "done" : "started"}>{r.state}</Pill>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
      <div className="card absolute -right-3 -bottom-6 hidden max-w-[20rem] items-start gap-3 p-4 sm:flex lg:-right-6">
        <span className="icon-chip">
          <Send className="size-5" strokeWidth={1.75} />
        </span>
        <p className="font-sans text-[1.0625rem] leading-snug">
          <strong className="block">Bank accounts</strong>
          After Margaret dies, Tom, her executor, receives it.
        </p>
      </div>
    </div>
  );
}

export default async function Home() {
  if (await getViewer()) redirect("/plans");
  return (
    <main id="main">
      <section className="mx-auto grid max-w-[76rem] items-center gap-14 px-5 pt-12 pb-20 sm:px-10 sm:pt-20 lg:grid-cols-[1.05fr_1fr]">
        <div>
          <h1 className="text-title mb-6 sm:text-[3.5rem]">
            What your family will need to know, written down by you.
          </h1>
          <p className="text-lead mb-8 max-w-[36rem] font-serif">
            Afterword helps you set down your wishes, where your papers are, your accounts and the
            people to call, a little at a time. After you die, each part goes to the person you
            chose, and not before.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/signin?start=1" className="button">
              Start your plan
              <ArrowRight aria-hidden="true" className="size-5" strokeWidth={2.5} />
            </Link>
            <Link href="/how-it-works" className="button button-secondary">
              See how it works
            </Link>
          </div>
          <p className="mt-5 font-sans text-[1.125rem]">
            Setting one up for a parent? <Link href="/signin?start=someone">Start it for them</Link>
            , and they take it over when it's ready.
          </p>
          <ul className="mt-8 flex list-none flex-wrap gap-x-6 gap-y-3 p-0 font-sans text-[1.125rem]">
            <li className="flex items-center gap-2">
              <Check aria-hidden="true" className="size-5 shrink-0 text-sage" strokeWidth={2.75} />
              Free to start
            </li>
            <li className="flex items-center gap-2">
              <Mail aria-hidden="true" className="size-5 shrink-0 text-sage" strokeWidth={2.25} />
              No password to forget
            </li>
            <li className="flex items-center gap-2">
              <Lock aria-hidden="true" className="size-5 shrink-0 text-sage" strokeWidth={2.25} />
              Each plan locked with its own key
            </li>
          </ul>
        </div>
        <PlanPreview />
      </section>

      <section aria-labelledby="contents" className="border-y border-rule bg-card">
        <div className="mx-auto max-w-[76rem] px-5 py-20 sm:px-10">
          <div className="mb-10 max-w-[42rem]">
            <h2 id="contents" className="text-h1 mb-4">
              What goes in a plan
            </h2>
            <p className="text-lead font-serif">
              Nine chapters, like a book. You don't have to write all of it: most people start with
              the essentials, one question at a time.
            </p>
          </div>
          <ol className="grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
            {SECTIONS.map((s, i) => (
              <li key={s.key} className="rounded-2xl border border-rule bg-paper p-5">
                <div className="mb-3 flex items-center gap-3">
                  <ChapterIcon section={s.key} />
                  <span className="font-sans text-[1.0625rem] font-semibold text-ink-soft">
                    Chapter {i + 1}
                  </span>
                </div>
                <h3 className="mb-1 font-serif text-[1.375rem] font-semibold">{s.title}</h3>
                <p className="note">{s.intro}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="who" className="mx-auto max-w-[76rem] px-5 py-20 sm:px-10">
        <div className="mb-10 max-w-[42rem]">
          <h2 id="who" className="text-h1 mb-4">
            Who sees what, and when
          </h2>
          <p className="text-lead font-serif">
            You decide, for every entry. Nothing is passed on until you've died or can't manage,
            someone confirms it, and a wait has passed.
          </p>
        </div>
        <ol className="grid list-none gap-5 p-0 md:grid-cols-3">
          {[
            {
              icon: Lock,
              title: "Now",
              text: "Your plan is yours. Nobody sees it unless you invite them. Ask a son, a daughter or a friend to help, and choose what they see.",
            },
            {
              icon: HeartPulse,
              title: "If you can't manage",
              text: "Open certain parts, like your doctors and your care wishes, to your helpers if you become too ill to manage your own affairs.",
            },
            {
              icon: Send,
              title: "After you die",
              text: "Someone you trust tells Afterword, a second person confirms it, and we wait a week, emailing you at each step. Then each person receives what you chose for them.",
            },
          ].map((step, i) => (
            <li key={step.title} className="card card-pad">
              <div className="mb-4 flex items-center justify-between">
                <span className="icon-chip">
                  <step.icon aria-hidden="true" className="size-6" strokeWidth={1.75} />
                </span>
                <span className="font-serif text-[2rem] leading-none text-line" aria-hidden="true">
                  {i + 1}
                </span>
              </div>
              <h3 className="text-h3 mb-2">{step.title}</h3>
              <p className="text-[1.1875rem]">{step.text}</p>
            </li>
          ))}
        </ol>
        <p className="mt-6 -ml-4">
          <Link href="/how-it-works#release" className="button-quiet">
            More about how a plan is passed on
            <ArrowRight aria-hidden="true" className="size-5" strokeWidth={2.5} />
          </Link>
        </p>
      </section>

      <section aria-labelledby="ways" className="border-y border-rule bg-card">
        <div className="mx-auto grid max-w-[76rem] gap-12 px-5 py-20 sm:px-10 lg:grid-cols-2">
          <div>
            <h2 id="ways" className="text-h1 mb-4">
              Fill it in your way
            </h2>
            <p className="text-lead mb-8 font-serif">
              Ten minutes is enough to make a real start, and you can stop whenever you like.
            </p>
            <ul className="list-none space-y-6 p-0">
              {[
                {
                  icon: MessageSquareText,
                  title: "One question at a time",
                  text: "We ask about the essentials first, in plain words, and say why each one matters.",
                },
                {
                  icon: Camera,
                  title: "From your own notes",
                  text: "Take a photo of what you've already written, or email it in. We suggest entries; you check each one.",
                },
                {
                  icon: Bot,
                  title: "With Claude or ChatGPT",
                  text: "Talk it through with an assistant you already use. What it adds waits until you say it's right.",
                },
              ].map((w) => (
                <li key={w.title} className="flex gap-4">
                  <span className="icon-chip">
                    <w.icon aria-hidden="true" className="size-6" strokeWidth={1.75} />
                  </span>
                  <div>
                    <h3 className="text-h3 mb-1">{w.title}</h3>
                    <p className="text-[1.1875rem]">{w.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-rule bg-paper p-6 sm:p-8">
            <h2 className="text-h2 mb-5">What Afterword isn't</h2>
            <ul className="list-none space-y-5 p-0">
              {[
                {
                  icon: Scale,
                  text: "It isn't a law firm, and it doesn't write your will. It keeps track of the will you have, and tells you where a lawyer is the safe choice.",
                },
                {
                  icon: KeyRound,
                  text: "It never asks for your passwords, PINs or full account numbers. You write where you keep them, which is safer and all your family needs.",
                },
                {
                  icon: PhoneOff,
                  text: "It never phones you or asks you to install anything. If someone does, it isn't us.",
                },
              ].map((x) => (
                <li key={x.text} className="flex gap-4">
                  <x.icon
                    aria-hidden="true"
                    className="mt-1 size-6 shrink-0 text-press"
                    strokeWidth={1.75}
                  />
                  <p className="text-[1.1875rem]">{x.text}</p>
                </li>
              ))}
            </ul>
            <p className="mt-6 -ml-4">
              <Link href="/security" className="button-quiet">
                How we keep your plan safe
                <ArrowRight aria-hidden="true" className="size-5" strokeWidth={2.5} />
              </Link>
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="start" className="mx-auto max-w-[76rem] px-5 py-20 sm:px-10">
        <div className="rounded-3xl bg-press px-6 py-12 text-center sm:px-12 sm:py-16">
          <h2 id="start" className="text-h1 mb-4 text-[var(--on-press)]">
            Start with one thing
          </h2>
          <p className="text-lead mx-auto mb-8 max-w-[36rem] font-serif text-[var(--on-press)]">
            Most people begin with the people who should be told first, or where the will is kept.
          </p>
          <Link href="/signin?start=1" className="button button-on-press">
            Start your plan
            <ArrowRight aria-hidden="true" className="size-5" strokeWidth={2.5} />
          </Link>
        </div>
      </section>
    </main>
  );
}
