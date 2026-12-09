import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/components/Page";

export const metadata: Metadata = { title: "For families" };

export default function ForFamilies() {
  return (
    <Page>
      <article className="book">
        <h1 className="text-h1 mb-6">If you're helping a parent</h1>
        <p className="text-lead font-serif">
          Many plans are started by a son or daughter sitting beside a parent. Here's how to help
          without taking over.
        </p>
        <h2>Their plan, in their name</h2>
        <p>
          A plan belongs to the person it's about. Help them start it with their own email address.
          Then they can invite you as a helper, and you can add to it together, from your own
          account, wherever you are.
        </p>
        <h2>Start small</h2>
        <p>
          Don't try to do it all in one visit. Ten minutes on the people to call, or where the will
          is, is a real start. The plan remembers where you left off.
        </p>
        <h2>Let them decide</h2>
        <p>
          Only the planner can invite people, decide who sees what, or change how the plan is passed
          on. As a helper, you can add and correct things, and anything you change shows your name.
          Money details stay private to them unless they choose to share them with you.
        </p>
        <h2>Talk about the hard parts</h2>
        <p>
          The questions about care and funerals are often easier as a conversation.{" "}
          <a
            href="https://theconversationproject.org/get-started/"
            target="_blank"
            rel="noopener noreferrer"
          >
            The Conversation Project
          </a>{" "}
          has a free guide for starting one.
        </p>
        <h2>If you're worried about someone</h2>
        <p>
          If you think an older person is being pressured or taken advantage of, the Eldercare
          Locator can connect you with local help: call 1-800-677-1116, or visit{" "}
          <a href="https://eldercare.acl.gov/" target="_blank" rel="noopener noreferrer">
            eldercare.acl.gov
          </a>
          .
        </p>
        <p className="mt-10">
          <Link href="/how-it-works">How Afterword works</Link>
        </p>
      </article>
    </Page>
  );
}
