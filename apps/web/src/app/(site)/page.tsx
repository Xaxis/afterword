import { SECTIONS } from "@afterword/core";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Ornament } from "@/components/Ornament";
import { getViewer } from "@/server/auth/viewer";

export const dynamic = "force-dynamic";

export default async function Home() {
  if (await getViewer()) redirect("/plans");
  return (
    <main id="main" className="mx-auto max-w-[64rem] px-6 pt-14 pb-8 sm:px-12 sm:pt-24">
      <div className="max-w-[40rem]">
        <h1 className="text-title mb-8 sm:text-[3.5rem]">
          What your family will need to know, written down by you.
        </h1>
        <p className="text-lead mb-10 font-serif">
          Afterword helps you set down your wishes, where your papers are, your accounts and the
          people to call, a little at a time. After you die, each part goes to the person you chose,
          and not before.
        </p>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
          <Link href="/signin" className="button">
            Start your plan
          </Link>
          <Link href="/how-it-works" className="font-sans text-[1.1875rem] font-semibold">
            See how it works
          </Link>
        </div>
        <p className="note mt-6">
          Free to start. There's no password to remember: we email you a code.
        </p>
      </div>

      <Ornament />

      <section aria-labelledby="contents" className="max-w-[42rem]">
        <h2 id="contents" className="text-h2 mb-3">
          What goes in a plan
        </h2>
        <p className="mb-6">
          A plan is laid out like a book. You don't have to write all of it. Most people start with
          the essentials, one question at a time.
        </p>
        <hr className="chapter-rule mb-2" />
        <ol className="list-none p-0">
          {SECTIONS.map((s, i) => (
            <li key={s.key} className="border-b border-rule py-4">
              <div className="flex items-baseline gap-3">
                <span className="w-7 shrink-0 font-serif text-ink-soft">{i + 1}</span>
                <span className="font-serif text-[1.3125rem]">{s.title}</span>
              </div>
              <p className="note ml-10">{s.intro}</p>
            </li>
          ))}
        </ol>
      </section>

      <Ornament />

      <section aria-labelledby="who" className="book max-w-[40rem]">
        <h2 id="who" className="!mt-0">
          Who sees what, and when
        </h2>
        <p>
          <span className="runin">Now.</span> Your plan is yours. Nobody sees it unless you invite
          them. You can ask a son, a daughter or a friend to help you put it together, and choose
          what they see.
        </p>
        <p>
          <span className="runin">If you can't manage.</span> You can open certain parts, like your
          doctors and your care wishes, to your helpers if you become too ill to manage your own
          affairs.
        </p>
        <p>
          <span className="runin">After you die.</span> Someone you trust lets Afterword know, and a
          second person confirms it. We wait a week, and email you each step. If you sign in, it
          stops. Then each person receives what you chose for them, and nothing more.
        </p>
        <p>
          <Link href="/how-it-works#release">More about how your plan is passed on</Link>
        </p>
      </section>

      <Ornament />

      <section aria-labelledby="isnt" className="book max-w-[40rem]">
        <h2 id="isnt" className="!mt-0">
          What Afterword isn't
        </h2>
        <ul>
          <li>
            It isn't a law firm, and it doesn't write your will. It keeps track of the will you
            have, and tells you where a lawyer is the safe choice.
          </li>
          <li>
            It never asks for your passwords, PINs or full account numbers. You write where you keep
            them, which is safer and all your family needs.
          </li>
          <li>
            It never phones you or asks you to install anything. If someone does, it isn't us.
          </li>
        </ul>
        <p>
          <Link href="/security">How we keep your plan safe</Link>
        </p>
      </section>

      <Ornament />

      <section aria-labelledby="start" className="max-w-[40rem] pb-8">
        <h2 id="start" className="text-h2 mb-4">
          Start with one thing
        </h2>
        <p className="mb-8">
          Most people begin with the people who should be told first, or where the will is kept. Ten
          minutes is enough to make a real start.
        </p>
        <Link href="/signin" className="button">
          Start your plan
        </Link>
      </section>
    </main>
  );
}
