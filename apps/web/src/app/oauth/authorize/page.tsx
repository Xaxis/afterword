import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { destinationName, isLoopback, parseAuthorize } from "@/server/auth/oauth";
import { getViewer } from "@/server/auth/viewer";

export const metadata: Metadata = { title: "Connect an assistant" };
export const dynamic = "force-dynamic";

/** The fields the answer (POST /oauth/approve) checks again from scratch. */
const CARRIED = [
  "response_type",
  "client_id",
  "redirect_uri",
  "state",
  "code_challenge",
  "code_challenge_method",
  "resource",
  "scope",
] as const;

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader signedIn />
      <main id="main" className="mx-auto max-w-[64rem] px-6 pt-12 pb-24 sm:px-12 sm:pt-20">
        <div className="max-w-[36rem]">{children}</div>
      </main>
    </>
  );
}

/**
 * A person's yes or no to Claude, ChatGPT or another assistant reaching their plans. It needs a
 * sign-in from the last 15 minutes, names the assistant by where the answer goes (a program that
 * registered itself chose its own name), and says in plain words what it can and can't do.
 */
export default async function AuthorizePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const params: Record<string, string> = {};
  for (const [k, v] of Object.entries(sp)) {
    const value = Array.isArray(v) ? v[0] : v;
    if (value !== undefined) params[k] = value;
  }
  const here = `/oauth/authorize?${new URLSearchParams(params)}`;
  const viewer = await getViewer();
  if (!viewer) redirect(`/signin?next=${encodeURIComponent(here)}`);
  if (!viewer.fresh) redirect(`/signin?again=1&next=${encodeURIComponent(here)}`);
  const parsed = await parseAuthorize(params);
  if (parsed.kind === "redirect") redirect(parsed.url);
  if (parsed.kind === "fatal") {
    return (
      <Frame>
        <h1 className="text-h1 mb-6">This link doesn't work</h1>
        <p className="text-lead">{parsed.message}</p>
      </Frame>
    );
  }
  const r = parsed.request;
  const local = isLoopback(r.redirectUri);
  const who = r.client.pinned ? r.client.name : destinationName(r.redirectUri);
  const It = local ? "The program" : who;
  const wantsWrite = r.requested.includes("write");
  return (
    <Frame>
      <h1 className="text-h1 mb-6">Connect {who} to Afterword?</h1>
      <p className="text-lead mb-8">
        {r.client.pinned ? who : `A program calling itself "${r.client.name}"`} is asking to reach
        your plans, as you ({viewer.user.email}).
      </p>
      {local ? (
        <p className="inset mb-8 font-sans">
          Allow this only if you just started connecting from Claude Code or another program on this
          computer yourself.
        </p>
      ) : null}

      <form method="post" action="/oauth/approve">
        {CARRIED.map((k) =>
          params[k] !== undefined ? (
            <input key={k} type="hidden" name={k} value={params[k]} />
          ) : null,
        )}
        <h2 className="text-h3 mb-3">{It} will be able to</h2>
        <ul className="mb-6 list-disc space-y-1 pl-7">
          <li>read what you can read in your plans</li>
        </ul>
        {wantsWrite ? (
          <label className="choice mb-6">
            <input type="checkbox" name="write" value="yes" defaultChecked />
            <span>
              Also add things and change them.
              <span className="hint block">
                Anything it adds or changes is marked "needs checking" until you look at it.
              </span>
            </span>
          </label>
        ) : null}
        <h2 className="text-h3 mb-3">{It} will never be able to</h2>
        <ul className="mb-8 list-disc space-y-1 pl-7">
          <li>change who sees or receives anything</li>
          <li>invite anyone, or change your circle</li>
          <li>change how or when your plan is passed on</li>
          <li>delete anything, or send anything to anyone</li>
        </ul>
        <p className="mb-8 font-sans text-ink-soft">
          It stops after 60 days without use, and after six months in any case. You can stop it any
          time in Settings, under "Claude and ChatGPT". We'll email you to say it was connected.
        </p>
        <div className="flex flex-wrap items-center gap-6">
          <button type="submit" name="decision" value="allow" className="button">
            Allow
          </button>
          <button type="submit" name="decision" value="deny" className="button button-secondary">
            Don't allow
          </button>
        </div>
      </form>
    </Frame>
  );
}
