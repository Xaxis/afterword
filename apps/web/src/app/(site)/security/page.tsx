import type { Metadata } from "next";
import { Page } from "@/components/Page";

export const metadata: Metadata = { title: "Keeping it safe" };

export default function Security() {
  return (
    <Page>
      <article className="book">
        <h1 className="text-h1 mb-6">How we keep your plan safe</h1>
        <p className="text-lead font-serif">
          A plan holds some of the most private things a person writes down. Here is what we do,
          plainly, and what we can't promise.
        </p>
        <h2>What we never ask for</h2>
        <p>
          No part of Afterword asks for a password, a PIN, a full Social Security number, a full
          card or account number, or a recovery phrase for cryptocurrency. If you type one, we warn
          you before saving it. Write where those things are kept instead: that's safer, and it's
          all your family needs.
        </p>
        <h2>Locked with its own key</h2>
        <p>
          Every plan is encrypted with a key of its own, and the names, titles and everything you
          write are stored only in that locked form. Files you add are encrypted the same way. If
          you delete your plan, its key is destroyed, so nothing readable is left behind. Our daily
          backups of the database keep a copy until they are replaced, and we never bring a deleted
          plan back from them.
        </p>
        <p>
          We should be honest about one thing: Afterword's own systems hold the keys, because they
          must show your plan to the people you chose, at the right time. That means we could be
          compelled by a court to hand over a plan, and it means we don't call Afterword "zero
          knowledge". We don't look at plans, and our staff have no tool to browse them.
        </p>
        <h2>Signing in</h2>
        <p>
          There are no passwords to steal. You sign in with a six-digit code we email you, or with
          your face, fingerprint or screen lock on a device you've set up. Changing your circle
          needs a sign-in from the last 15 minutes. If someone signs in with a code while you use
          your fingerprint, we email you.
        </p>
        <h2>Who can see what</h2>
        <p>
          Only you decide who sees each part of your plan, and only you can change it. Every change
          is recorded in your plan's history: who did it, and when. When someone new joins your
          circle as a helper, everyone already in it is told.
        </p>
        <h2>Passing it on</h2>
        <p>
          No single person can open your plan after you die. One trusted contact reports it, a
          second confirms it, and we wait a week, emailing you each step. If you sign in, it stops.
        </p>
        <h2>Claude and ChatGPT</h2>
        <p>
          If you connect an assistant, it signs in through Afterword with your permission, and you
          can disconnect it at any time in Settings. It can read and add to your plan, but it can
          never change who sees what, invite anyone, change how your plan is passed on, or delete
          anything.
        </p>
        <h2>If something goes wrong</h2>
        <p>
          If we ever find that someone got into Afterword who shouldn't have, we'll tell you what
          happened, what it means for you, and what we're doing about it.
        </p>
      </article>
    </Page>
  );
}
