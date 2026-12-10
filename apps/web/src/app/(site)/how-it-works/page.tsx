import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/components/Page";

export const metadata: Metadata = { title: "How it works" };

export default function HowItWorks() {
  return (
    <Page>
      <article className="book">
        <h1 className="text-h1 mb-6">How Afterword works</h1>
        <p className="text-lead font-serif">
          When someone dies, the people left behind spend weeks looking for papers, guessing at
          wishes and calling banks. Afterword is where you write it down for them, and how it
          reaches them.
        </p>

        <h2>Your plan</h2>
        <p>
          Your plan is laid out like a book, in chapters: about you, your people, your health and
          care, your legal papers, your money and property, your home, your phone and computer, your
          farewell wishes, and letters and keepsakes.
        </p>
        <p>
          You don't need to fill it all in. We ask one question at a time, starting with the
          essentials, the things families say they needed most. Answer what you can, skip what you
          can't, and stop whenever you like. Everything is saved as you go, and anything you remove
          can be brought back for 30 days.
        </p>
        <p>
          For most things, you write where the paper is kept, not the paper itself: "the signed will
          is in the safe at Ms. Ortiz's office". Account numbers are kept as their last four digits,
          which is all a family needs to find an account.
        </p>

        <h2>The people around your plan</h2>
        <p>
          Your plan is yours. Nobody sees it unless you invite them, and you decide what each person
          sees.
        </p>
        <ul>
          <li>
            <strong>Helpers</strong> can see and add to your plan now, to help you put it together.
            A son or daughter who sits with you, for example.
          </li>
          <li>
            <strong>Trusted contacts</strong> see nothing now, unless you share something with
            everyone. When you die, they can let Afterword know, and then they receive what you
            chose for them.
          </li>
          <li>
            <strong>Your executor</strong> is the person who will settle your affairs. Some entries,
            like your bank accounts, go only to them.
          </li>
        </ul>
        <p>
          Only you can invite people, decide who sees what, or change how your plan is passed on.
          When a helper joins, everyone in your circle is told, so nobody can be added quietly.
        </p>

        <h2 id="release">How your plan is passed on</h2>
        <p>
          Nothing is passed on until Afterword is told, and the rules are made so a mistake, or
          someone acting in bad faith, can't do it alone:
        </p>
        <ol>
          <li>One of your trusted contacts tells Afterword that you have died.</li>
          <li>A second person in your circle confirms it.</li>
          <li>
            We wait, a week unless you chose otherwise, and email you during the wait. If you sign
            in, it stops at once. Anyone in your circle can also say it's a mistake.
          </li>
          <li>
            When the wait is over, each person can open what you chose for them, and nothing else.
            Your plan is then kept, read-only, so nothing in it can be changed.
          </li>
        </ol>
        <p>
          You can also open some parts, like your doctors and care wishes, to your helpers and
          executor if you become too ill to manage your own affairs. That works the same way, and
          ends when you sign in again.
        </p>

        <h2>On paper, too</h2>
        <p>
          You can print your plan, or save it as a PDF, at any time: the whole plan or one chapter.
          Many families keep a printed copy with the will. If Afterword ever closed, you would be
          told well ahead, with time to download everything.
        </p>

        <h2>With Claude or ChatGPT</h2>
        <p>
          If you already use Claude or ChatGPT, you can connect it to your plan, so it can tell you
          what's still missing, help you word a letter, or add things you tell it. It can't change
          who sees what, invite anyone, or remove anything.{" "}
          <Link href="/assistants">How to connect one</Link>.
        </p>

        <h2>What Afterword isn't</h2>
        <p>
          It isn't a law firm and doesn't give legal, tax or medical advice. It doesn't write your
          will or your advance directive; for those, we point you to a lawyer or your state's
          official forms. It keeps track of them, and makes sure the right people can find them.
        </p>
        <p className="mt-10">
          <Link href="/signin?start=1" className="button">
            Start your plan
          </Link>
        </p>
      </article>
    </Page>
  );
}
