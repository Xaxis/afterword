import type { Metadata } from "next";
import { CopyField } from "@/components/CopyField";
import { Page } from "@/components/Page";

export const metadata: Metadata = { title: "Claude and ChatGPT" };

const ORIGIN = process.env.PUBLIC_ORIGIN ?? "https://afterword.diy";

export default function Assistants() {
  return (
    <Page>
      <article className="book">
        <h1 className="text-h1 mb-6">Using Afterword with Claude or ChatGPT</h1>
        <p className="text-lead font-serif">
          If you already talk to Claude or ChatGPT, you can connect it to your plan. Then you can
          ask it things like:
        </p>
        <ul>
          <li>
            "Ask me the next question for my plan." It asks one at a time, and writes down your
            answers.
          </li>
          <li>"Help me write a letter to my grandson for his wedding day."</li>
          <li>"Add my new doctor, Dr. Patel at Riverside, 555-0142."</li>
          <li>"Who gets the truck?" or "Where did I say the will is kept?"</li>
          <li>"Will everything reach someone?"</li>
        </ul>
        <p>
          A son or daughter helping can use it too, and after a death the family can ask "What do we
          do now?" and keep track of who is doing what.
        </p>
        <p>
          Anything it adds is marked "needs checking" until you look at it. It can't change who sees
          what, invite anyone, change how your plan is passed on, send anything, or delete anything.
        </p>
        <h2>The address to use</h2>
        <div className="my-6">
          <CopyField label="Afterword's connector address" value={`${ORIGIN}/mcp`} />
        </div>
        <h2>Claude</h2>
        <ol>
          <li>In Claude, open Settings, then Connectors.</li>
          <li>Choose "Add custom connector".</li>
          <li>Give it the name Afterword and paste the address above.</li>
          <li>
            Choose Connect. Afterword opens: sign in, read what Claude will be able to do, and
            choose Allow.
          </li>
        </ol>
        <h2>ChatGPT</h2>
        <ol>
          <li>
            In ChatGPT, open Settings, then Apps and Connectors. Some plans need Developer mode
            turned on first.
          </li>
          <li>Choose to create a connector, name it Afterword and paste the address above.</li>
          <li>Afterword opens: sign in, read what ChatGPT will be able to do, and choose Allow.</li>
        </ol>
        <h2>Stopping it</h2>
        <p>
          In Afterword, open Settings. Under "Claude and ChatGPT" you'll see each connected
          assistant. Choose Disconnect, and it can't reach your plan any more.
        </p>
      </article>
    </Page>
  );
}
