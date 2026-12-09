import type { Metadata } from "next";
import { Page } from "@/components/Page";

export const metadata: Metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <Page>
      <article className="book">
        <h1 className="text-h1 mb-4">Privacy</h1>
        <p className="note mb-8">Last changed on December 9, 2026.</p>
        <p className="text-lead font-serif">
          This is what Afterword keeps about you, why, and who else sees it.
        </p>
        <h2>What we keep</h2>
        <ul>
          <li>Your email address and name, to sign you in and so your circle knows who you are.</li>
          <li>
            Your plan: what you and your helpers write and add. It's encrypted with a key of its
            own.
          </li>
          <li>
            A history of changes to your plan (who changed what, and when), and of sign-ins (the
            browser and a rough network location), to keep your account safe.
          </li>
        </ul>
        <h2>What we don't do</h2>
        <ul>
          <li>We don't sell or rent anything about you, and we don't show advertising.</li>
          <li>We don't use your plan to train anyone's AI.</li>
          <li>
            We don't use tracking cookies. The only cookies keep you signed in and remember your
            settings.
          </li>
        </ul>
        <h2>Counting visits</h2>
        <p>
          We count visits to our public pages, like this one, with our own privacy-friendly
          analytics. Pages of your plan, invitations and sign-in are never counted. It sets no
          cookies and stores nothing on your device unless you opt out; your IP address is used only
          to make a daily anonymous count and is never stored. To opt out on this site, open any
          page with <span className="code">?ov_ignore=1</span> at the end of its address, which this
          browser then remembers.
        </p>
        <h2>Who else handles it</h2>
        <p>Afterword runs on a few services that store or carry data for us under contract:</p>
        <ul>
          <li>Vercel runs the website.</li>
          <li>Supabase stores the database and files, encrypted, in the United States.</li>
          <li>Resend delivers our emails.</li>
          <li>
            Anthropic reads photos of handwritten notes when you ask us to, and keeps nothing for
            training. Only the photo you send is shared, never the rest of your plan.
          </li>
        </ul>
        <p>
          If you connect Claude or ChatGPT, what that assistant reads from your plan is also handled
          under its own privacy terms.
        </p>
        <h2>Your choices</h2>
        <p>
          You can print your plan or save it as a PDF, change it, or delete it at any time ("Delete
          this plan", on its contents page). Deleting a plan destroys its key, so nothing readable
          is left; our daily database backups keep a copy until they are replaced, and we never
          bring a deleted plan back from them. You can ask us what we hold about you, or to delete
          your account, by writing to privacy@afterword.diy.
        </p>
        <h2>After you die</h2>
        <p>
          Your plan is passed to the people you chose, as you chose, and then kept read-only so they
          can return to it. Your executor can ask us to delete it.
        </p>
      </article>
    </Page>
  );
}
