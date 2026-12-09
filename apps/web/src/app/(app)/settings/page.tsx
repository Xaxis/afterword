import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { AddPasskey } from "@/components/AddPasskey";
import { LocalTime } from "@/components/LocalTime";
import { Page } from "@/components/Page";
import { Problem } from "@/components/Problem";
import { Submit } from "@/components/Submit";
import { listConnections } from "@/server/auth/oauth";
import { listPasskeys } from "@/server/auth/passkeys";
import { browserName } from "@/server/auth/people";
import { listSessions } from "@/server/auth/sessions";
import { requireViewer } from "@/server/auth/viewer";
import { disconnect, dropPasskey, saveName, savePages, signOutOne, signOutOthers } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Settings" };

export default async function Settings({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const v = await requireViewer("/settings");
  const [passkeys, sessions, connections] = await Promise.all([
    listPasskeys(v.user.id),
    listSessions(v.user.id),
    listConnections(v.user.id),
  ]);
  const pages = (await cookies()).get("aw_pages")?.value ?? "device";
  const now = new Date();

  return (
    <Page>
      <h1 className="text-h1 mb-4">Settings</h1>
      <hr className="chapter-rule mb-10" />
      {sp.problem ? <Problem items={[{ message: sp.problem }]} /> : null}

      <section id="named" aria-labelledby="h-you" className="mb-14 scroll-mt-8">
        <h2 id="h-you" className="text-h2 mb-4">
          You
        </h2>
        <p className="mb-6 font-sans text-[1.125rem]">
          Signed in as <strong className="break-all">{v.user.email}</strong>
        </p>
        <form action={saveName}>
          <label htmlFor="f-name" className="label">
            Your name
          </label>
          <span className="hint">How it appears to the people in your circle.</span>
          <input
            id="f-name"
            name="name"
            className="input mb-4"
            defaultValue={v.user.name ?? ""}
            autoComplete="name"
          />
          <Submit kind="secondary">Save your name</Submit>
          {sp.named ? (
            <span role="status" className="ml-4 font-sans">
              Saved.
            </span>
          ) : null}
        </form>
      </section>

      <section id="pages" aria-labelledby="h-pages" className="mb-14 scroll-mt-8">
        <h2 id="h-pages" className="text-h2 mb-4">
          How pages look
        </h2>
        <form action={savePages}>
          <fieldset className="mb-4">
            <legend className="sr-only">Light or dark pages</legend>
            {[
              ["device", "Follow this device's setting"],
              ["light", "Light pages, dark writing"],
              ["dark", "Dark pages, light writing"],
            ].map(([v2, label]) => (
              <label key={v2} className="choice">
                <input type="radio" name="pages" value={v2} defaultChecked={pages === v2} />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>
          <Submit kind="secondary">Save</Submit>
          {sp.pages ? (
            <span role="status" className="ml-4 font-sans">
              Saved.
            </span>
          ) : null}
        </form>
        <p className="note mt-4">
          To make writing bigger, hold the Control key (or Command on a Mac) and press the plus key.
          On a phone or tablet, use its text size setting.
        </p>
      </section>

      <section id="devices" aria-labelledby="h-signin" className="mb-14 scroll-mt-8">
        <h2 id="h-signin" className="text-h2 mb-2">
          Signing in
        </h2>
        <p className="mb-6">
          You sign in with a code we email you. You can also sign in with your face, fingerprint or
          screen lock on devices you set up here.
        </p>
        {sp.passkey ? (
          <p role="status" className="inset mb-6 font-sans">
            Removed.
          </p>
        ) : null}
        {passkeys.length ? (
          <ul className="mb-6 list-none border-t border-rule p-0">
            {passkeys.map((k) => (
              <li
                key={k.id}
                className="flex flex-wrap items-center justify-between gap-4 border-b border-rule py-4"
              >
                <span>
                  <span className="font-sans text-[1.1875rem] font-bold">{k.name}</span>
                  <span className="block font-sans text-[1.0625rem] text-ink-soft">
                    {k.waits_until && k.waits_until > now ? (
                      <>
                        Starts working <LocalTime iso={k.waits_until.toISOString()} as="both" />
                      </>
                    ) : k.last_used_at ? (
                      <>
                        Last used <LocalTime iso={k.last_used_at.toISOString()} as="date" />
                      </>
                    ) : (
                      <>
                        Added <LocalTime iso={k.created_at.toISOString()} as="date" />
                      </>
                    )}
                  </span>
                </span>
                <form action={dropPasskey}>
                  <input type="hidden" name="passkey" value={k.id} />
                  <Submit kind="link-warning" busy="Removing…">
                    Remove<span className="sr-only"> {k.name}</span>
                  </Submit>
                </form>
              </li>
            ))}
          </ul>
        ) : null}
        <AddPasskey
          label={passkeys.length ? "Set up another device" : "Set up this device"}
          again="/settings#devices"
        />

        <h3 id="others" className="text-h3 mt-12 mb-3 scroll-mt-8">
          Where you're signed in
        </h3>
        {sp.others ? (
          <p role="status" className="inset mb-6 font-sans">
            Done.
          </p>
        ) : null}
        <ul className="mb-6 list-none border-t border-rule p-0">
          {sessions.map((s) => (
            <li
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-4 border-b border-rule py-4"
            >
              <span className="font-sans text-[1.125rem]">
                <strong>{browserName(s.user_agent)}</strong>
                {s.id === v.session.id ? " (this one)" : ""}
                <span className="block text-ink-soft">
                  Last seen <LocalTime iso={s.seen_at.toISOString()} as="both" />
                </span>
              </span>
              {s.id !== v.session.id ? (
                <form action={signOutOne}>
                  <input type="hidden" name="session" value={s.id} />
                  <Submit kind="link" busy="Signing out…">
                    Sign out there
                  </Submit>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
        {sessions.length > 1 ? (
          <form action={signOutOthers}>
            <Submit kind="secondary" busy="Signing out…">
              Sign out everywhere else
            </Submit>
          </form>
        ) : null}
      </section>

      <section id="assistant" aria-labelledby="h-assist" className="mb-14 scroll-mt-8">
        <h2 id="h-assist" className="text-h2 mb-2">
          Claude and ChatGPT
        </h2>
        <p className="mb-6">
          If you use Claude or ChatGPT, you can let it read your plan and add to it for you.{" "}
          <Link href="/assistants">How to connect one</Link>.
        </p>
        {sp.assistant ? (
          <p role="status" className="inset mb-6 font-sans">
            Disconnected.
          </p>
        ) : null}
        {connections.length ? (
          <ul className="list-none border-t border-rule p-0">
            {connections.map((c) => (
              <li
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-4 border-b border-rule py-4"
              >
                <span className="font-sans text-[1.125rem]">
                  <strong>{c.label}</strong>
                  <span className="block text-ink-soft">
                    {c.scopes.includes("write") ? "Can read and add" : "Can read"}. Connected{" "}
                    <LocalTime iso={c.created_at.toISOString()} as="date" />
                    {c.last_used_at ? (
                      <>
                        , last used <LocalTime iso={c.last_used_at.toISOString()} as="date" />
                      </>
                    ) : null}
                    .
                  </span>
                </span>
                <form action={disconnect}>
                  <input type="hidden" name="grant" value={c.id} />
                  <Submit kind="link-warning" busy="Disconnecting…">
                    Disconnect
                  </Submit>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <p className="note">No assistants are connected.</p>
        )}
      </section>

      <section aria-labelledby="h-out" className="mb-8">
        <h2 id="h-out" className="text-h2 mb-4">
          Signing out
        </h2>
        <form action="/api/auth/signout" method="post">
          <button type="submit" className="button button-secondary">
            Sign out
          </button>
        </form>
      </section>
    </Page>
  );
}
