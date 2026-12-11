import { progress, SECTIONS } from "@afterword/core";
import type { Metadata } from "next";
import Link from "next/link";
import { AddPasskey } from "@/components/AddPasskey";
import { Page } from "@/components/Page";
import { listPasskeys } from "@/server/auth/passkeys";
import { firstName } from "@/server/plan/access";
import { countKinds, skipsOf } from "@/server/plan/items";
import { pagePlan } from "@/server/plan/page";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Welcome" };

/** The page after starting a plan: what it is, how it goes, and nothing more than that. */
export default async function Welcome({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { p, viewer } = await pagePlan(id, `/plan/${id}/welcome`);
  const prog = progress({ counts: await countKinds(p), ...(await skipsOf(p)) });
  const hasPasskey = (await listPasskeys(viewer.user.id)).length > 0;
  const owner = firstName(p.name);
  if (p.settingUp) {
    return (
      <Page>
        <p className="running mb-2">{owner}'s plan is ready to fill in</p>
        <h1 className="text-h1 mb-6">You've started {owner}'s plan.</h1>
        <div className="mb-10 space-y-5">
          <p>
            It's {owner}'s plan, in {owner}'s name: a book with {SECTIONS.length} chapters, from{" "}
            {owner}'s details and people to wishes and letters. Most people start with the {prog.of}{" "}
            essentials, the things families say they needed most.
          </p>
          <p>
            We'll ask one question at a time, as we'd ask {owner}. Write down what you know, skip
            what you don't, and stop whenever you like. You can invite anyone else who can help.
          </p>
          <p>
            When you're ready, invite {owner} to take it over. Then it's {owner}'s: {owner} decides
            who sees each part, and who receives what. Until then, nothing in it is passed on to
            anyone.
          </p>
        </div>
        <div className="mb-12 flex flex-wrap items-center gap-3">
          <Link href={`/plan/${id}/next`} className="button">
            Start with the first question
          </Link>
          <Link href={`/plan/${id}`} className="button button-secondary">
            Look at the contents first
          </Link>
        </div>
      </Page>
    );
  }
  return (
    <Page>
      <p className="running mb-2">Your plan is ready</p>
      <h1 className="text-h1 mb-6">Welcome, {firstName(p.name)}.</h1>
      <div className="mb-10 space-y-5">
        <p>
          Your plan is like a book with {SECTIONS.length} chapters, from your details and your
          people to your wishes and letters. You don't have to fill in all of it. Most people start
          with the {prog.of} essentials: the things families say they needed most.
        </p>
        <p>
          We'll ask one question at a time. Answer what you can, skip what you can't, and stop
          whenever you like. Everything is saved as you go.
        </p>
        <p>
          For now, only you can see your plan. When you're ready, you can invite a son, a daughter
          or a friend to help, and choose who receives what after you die.
        </p>
      </div>
      <div className="mb-12 flex flex-wrap items-center gap-3">
        <Link href={`/plan/${id}/next`} className="button">
          Start with the first question
        </Link>
        <Link href={`/plan/${id}`} className="button button-secondary">
          Look at the contents first
        </Link>
      </div>
      {!hasPasskey ? (
        <aside className="inset" aria-labelledby="easier">
          <h2 id="easier" className="mb-2 font-serif text-[1.375rem] font-bold">
            Make signing in easier
          </h2>
          <p className="mb-5">
            Next time, you could sign in with your face, fingerprint or the code you use to unlock
            this phone or computer, instead of waiting for an email.
          </p>
          <AddPasskey again={`/plan/${id}/welcome`} />
        </aside>
      ) : null}
    </Page>
  );
}
