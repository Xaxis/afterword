import type { Metadata } from "next";
import { Page } from "@/components/Page";

export const metadata: Metadata = { title: "Terms" };

export default function Terms() {
  return (
    <Page>
      <article className="book">
        <h1 className="text-h1 mb-4">Terms</h1>
        <p className="note mb-8">Last changed on December 9, 2026.</p>
        <p className="text-lead font-serif">
          The plain version of what you and Afterword agree to.
        </p>
        <h2>What Afterword is</h2>
        <p>
          Afterword is a place to write down and organize your plans and wishes, and to pass them to
          the people you choose. It isn't a law firm, a financial adviser or a medical service, and
          nothing in it is legal, tax or medical advice. A list of wishes in Afterword is not a
          will, and doesn't replace one.
        </p>
        <h2>Your plan is yours</h2>
        <p>
          You own what you write. You let us store it, show it to the people you choose, and pass it
          on as you set out. You can take it with you or delete it at any time.
        </p>
        <h2>Using it fairly</h2>
        <ul>
          <li>Start a plan only for yourself, in your own name.</li>
          <li>Don't use Afterword to deceive or take advantage of anyone.</li>
          <li>Only report a death or illness that you believe to be true.</li>
        </ul>
        <h2>What we promise, and what we can't</h2>
        <p>
          We work hard to keep Afterword running and your plan safe, and to pass it on as you set
          out. We can't promise it will never be unavailable or never make a mistake, and we're not
          responsible for decisions made from what's written in a plan. If we ever close Afterword,
          we'll give at least 90 days' notice and a way to download everything.
        </p>
        <h2>Changes</h2>
        <p>
          If we change these terms in a way that matters, we'll email you before it takes effect.
        </p>
      </article>
    </Page>
  );
}
