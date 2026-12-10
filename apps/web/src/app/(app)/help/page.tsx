import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/components/Page";

export const metadata: Metadata = { title: "Help" };

export default function Help() {
  return (
    <Page>
      <article className="book">
        <h1 className="text-h1 mb-6">Help</h1>
        <h2 className="!mt-6">Making the writing bigger</h2>
        <p>
          In <Link href="/settings#pages">Settings, under "How pages look"</Link>, choose Larger or
          Largest. To make it bigger still on a computer, hold the Control key (Command on a Mac)
          and press the plus key; press minus to make it smaller again. On a phone or tablet, use
          the text size in its own settings.
        </p>
        <h2>Signing in</h2>
        <p>
          Type your email address and we'll send a six-digit code. If it doesn't arrive in a few
          minutes, look in your spam or junk folder. You can also set up your face, fingerprint or
          screen lock in <Link href="/settings">Settings</Link>.
        </p>
        <h2>If you make a mistake</h2>
        <p>
          You can change anything at any time. If you remove something by mistake, it waits for 30
          days under "Removed in the last 30 days" on your plan's contents page, and you can bring
          it back.
        </p>
        <h2>Who can see my plan?</h2>
        <p>
          Only the people you invite, and only what you choose for them. Each entry says who can see
          it, with a link to change it.
        </p>
        <h2>Something isn't working</h2>
        <p>
          Write to <a href="mailto:help@afterword.diy">help@afterword.diy</a> and tell us what
          happened. Don't include anything private from your plan. We'll never ask for your sign-in
          code.
        </p>
      </article>
    </Page>
  );
}
