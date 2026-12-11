import {
  ALargeSmall,
  Archive,
  Bot,
  Fingerprint,
  LifeBuoy,
  LogOut,
  Mail,
  UserRound,
} from "lucide-react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { AddPasskey } from "@/components/AddPasskey";
import { CopyField } from "@/components/CopyField";
import { Email } from "@/components/Email";
import { LocalTime } from "@/components/LocalTime";
import { Page } from "@/components/Page";
import { Problem } from "@/components/Problem";
import { Submit } from "@/components/Submit";
import { listConnections } from "@/server/auth/oauth";
import { listPasskeys } from "@/server/auth/passkeys";
import { browserName } from "@/server/auth/people";
import { recoveryMadeAt } from "@/server/auth/recovery";
import { listSessions } from "@/server/auth/sessions";
import { requireViewer } from "@/server/auth/viewer";
import { keeperPrice, money, planSummary } from "@/server/billing";
import { env } from "@/server/env";
import { listPlans } from "@/server/plan/access";
import { ownKeyShown } from "@/server/plan/own-key";
import { NUDGE_MONTHS, spanWords } from "@/server/plan/touch";
import { dateWords } from "@/server/plan/words";
import {
  disconnect,
  dropOwnKey,
  dropPasskey,
  getKeeper,
  manageBilling,
  saveName,
  saveNudge,
  saveOwnKey,
  savePages,
  signOutOne,
  signOutOthers,
} from "./actions";
import { RecoverySheet } from "./RecoverySheet";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Settings" };

export default async function Settings({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const v = await requireViewer("/settings");
  const [passkeys, sessions, connections, ownKey, plan, price, plans, sheetMade] =
    await Promise.all([
      listPasskeys(v.user.id),
      listSessions(v.user.id),
      listConnections(v.user.id),
      ownKeyShown(v.user.id),
      planSummary(v.user.id),
      keeperPrice(),
      listPlans(v.user.id),
      recoveryMadeAt(v.user.id),
    ]);
  const ownPlans = plans.filter((x) => x.role === "planner" && x.state === "none");
  const limit = (k: string) => plan?.limits[k]?.limit;
  // This device first, then the five seen most recently; the rest are summed up.
  const shownSessions = [
    ...sessions.filter((s) => s.id === v.session.id),
    ...sessions.filter((s) => s.id !== v.session.id).sort((a, b) => +b.seen_at - +a.seen_at),
  ].slice(0, 6);
  const jar = await cookies();
  const pages = jar.get("aw_pages")?.value ?? "device";
  const text = jar.get("aw_text")?.value ?? "regular";
  const now = new Date();

  return (
    <Page>
      <h1 className="text-h1 mb-8">Settings</h1>
      {sp.problem ? <Problem items={[{ message: sp.problem }]} /> : null}

      <section id="named" aria-labelledby="h-you" className="card card-pad mb-6 scroll-mt-8">
        <h2 id="h-you" className="text-h2 mb-4 flex items-center gap-3">
          <span className="icon-chip" aria-hidden="true">
            <UserRound className="size-6" strokeWidth={1.75} />
          </span>
          You
        </h2>
        <p className="mb-6 font-sans text-[1.125rem]">
          Signed in as{" "}
          <strong>
            <Email address={v.user.email} />
          </strong>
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

      <section id="pages" aria-labelledby="h-pages" className="card card-pad mb-6 scroll-mt-8">
        <h2 id="h-pages" className="text-h2 mb-4 flex items-center gap-3">
          <span className="icon-chip" aria-hidden="true">
            <ALargeSmall className="size-6" strokeWidth={1.75} />
          </span>
          How pages look
        </h2>
        <form action={savePages}>
          <fieldset className="mb-6">
            <legend className="label">Size of the writing</legend>
            {[
              ["regular", "Regular"],
              ["larger", "Larger"],
              ["largest", "Largest"],
            ].map(([v2, label]) => (
              <label key={v2} className="choice">
                <input type="radio" name="text" value={v2} defaultChecked={text === v2} />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>
          <fieldset className="mb-4">
            <legend className="label">Light or dark</legend>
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
          This is remembered on this device. To make writing bigger still, hold the Control key (or
          Command on a Mac) and press the plus key; on a phone or tablet, use its text size setting.
        </p>
      </section>

      {ownPlans.length ? (
        <section id="emails" aria-labelledby="h-emails" className="card card-pad mb-6 scroll-mt-8">
          <h2 id="h-emails" className="text-h2 mb-2 flex items-center gap-3">
            <span className="icon-chip" aria-hidden="true">
              <Mail className="size-6" strokeWidth={1.75} />
            </span>
            Emails about your plan
          </h2>
          <p className="mb-5">
            When your plan hasn't been changed or opened for a while, we send one short email saying
            when you last changed it, in case something has changed since. Nothing from your plan is
            ever in it.
          </p>
          {ownPlans.map((op) => (
            <form key={op.id} action={saveNudge} className="mb-2">
              <input type="hidden" name="plan" value={op.id} />
              <fieldset className="mb-5">
                <legend className="label">
                  {ownPlans.length > 1 ? `For ${op.title}: write` : "Write to me"}
                </legend>
                {NUDGE_MONTHS.map((m) => (
                  <label key={m} className="choice">
                    <input
                      type="radio"
                      name="months"
                      value={m}
                      defaultChecked={op.nudgeMonths === m}
                    />
                    <span>
                      {m === 12 ? "Once a year" : `Every ${spanWords(m)}`}
                      {m === 6 ? " (most people choose this)" : ""}
                    </span>
                  </label>
                ))}
                <label className="choice">
                  <input
                    type="radio"
                    name="months"
                    value="never"
                    defaultChecked={op.nudgeMonths === null}
                  />
                  <span>Never</span>
                </label>
              </fieldset>
              <Submit kind="secondary">Save</Submit>
              {sp.emails ? (
                <span role="status" className="ml-4 font-sans">
                  Saved.
                </span>
              ) : null}
            </form>
          ))}
          <p className="note mt-4">
            If you live alone, Afterword can also check on you when we haven't heard from you: see{" "}
            <Link href={`/plan/${ownPlans[0]!.id}/release#check-on-me`}>Check on me</Link>.
          </p>
        </section>
      ) : null}

      {plan ? (
        <section id="plan" aria-labelledby="h-plan" className="card card-pad mb-6 scroll-mt-8">
          <h2 id="h-plan" className="text-h2 mb-4 flex items-center gap-3">
            <span className="icon-chip" aria-hidden="true">
              <Archive className="size-6" strokeWidth={1.75} />
            </span>
            Your plan: {plan.name}
          </h2>
          {sp.billing === "done" ? (
            <p role="status" className="inset inset-ok mb-4">
              {plan.keeper
                ? "Thank you. Your plan is on Keeper now."
                : "Nothing was charged. If you paid just now, it can take a minute to show here."}
            </p>
          ) : null}
          {plan.keeper ? (
            <>
              <p className="mb-4">
                {plan.pastDue
                  ? "Your last payment didn't go through. Update your card to keep Keeper: nothing in your plan is lost either way."
                  : plan.ends
                    ? `Keeper ends on ${dateWords(plan.ends)}. After that your plan stays as it is, and only adding past Free's limits stops.`
                    : plan.renews
                      ? `Keeper renews on ${dateWords(plan.renews)}.`
                      : "Your plan has no limits."}
              </p>
              {plan.paying ? (
                <form action={manageBilling}>
                  <Submit kind="secondary" busy="Opening…">
                    Manage billing
                  </Submit>
                </form>
              ) : null}
            </>
          ) : (
            <>
              <p className="mb-3">
                The essentials, passing your plan on, Claude and ChatGPT, and downloading everything
                are free for good. Free also keeps:
              </p>
              <ul className="mb-4 list-disc space-y-1 pl-6">
                <li>a circle of {limit("circle") ?? 3} people</li>
                <li>{limit("letters") ?? 3} letters</li>
                <li>{limit("storage_mb") ?? 100} MB of papers and photos</li>
                <li>
                  {limit("note_pages") ?? 20} note pages read a month
                  {plan.limits.note_pages?.used
                    ? ` (${plan.limits.note_pages.used} this month)`
                    : ""}
                </li>
              </ul>
              {price ? (
                <>
                  <p className="mb-4">
                    <strong>Keeper</strong> lifts all of these, with 10 GB of papers and photos, for{" "}
                    {money(price)} a year.
                  </p>
                  <form action={getKeeper}>
                    <Submit busy="Opening…">Get Keeper</Submit>
                  </form>
                </>
              ) : (
                <p className="note">Keeper, with none of these limits, isn't on sale yet.</p>
              )}
            </>
          )}
          <p className="note mt-4">
            {plan.keeper
              ? "When a plan is passed on after a death, billing stops that day, and the family reads it free. Nothing is ever deleted because a payment stops."
              : "When a plan is passed on after a death, the family reads it free."}
          </p>
        </section>
      ) : null}

      <section id="devices" aria-labelledby="h-signin" className="card card-pad mb-6 scroll-mt-8">
        <h2 id="h-signin" className="text-h2 mb-2 flex items-center gap-3">
          <span className="icon-chip" aria-hidden="true">
            <Fingerprint className="size-6" strokeWidth={1.75} />
          </span>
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
          {shownSessions.map((s) => (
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
        {sessions.length > shownSessions.length ? (
          <p className="mb-6 font-sans text-ink-soft">
            And {sessions.length - shownSessions.length} more, seen earlier.
          </p>
        ) : null}
        {sessions.length > 1 ? (
          <form action={signOutOthers}>
            <Submit kind="secondary" busy="Signing out…">
              Sign out everywhere else
            </Submit>
          </form>
        ) : null}
      </section>

      <section
        id="recovery"
        aria-labelledby="h-recovery"
        className="card card-pad mb-6 scroll-mt-8"
      >
        <h2 id="h-recovery" className="text-h2 mb-4 flex items-center gap-3">
          <span className="icon-chip" aria-hidden="true">
            <LifeBuoy className="size-6" strokeWidth={1.75} />
          </span>
          If you lose your email
        </h2>
        {sp.sheet ? (
          <p role="status" className="inset inset-ok mb-5 font-sans text-[1.1875rem]">
            Your recovery sheet is made. Keep it with your will.
          </p>
        ) : null}
        <RecoverySheet
          made={sheetMade ? dateWords(sheetMade) : null}
          origin={env().PUBLIC_ORIGIN}
        />
      </section>

      <section id="assistant" aria-labelledby="h-assist" className="card card-pad mb-6 scroll-mt-8">
        <h2 id="h-assist" className="text-h2 mb-2 flex items-center gap-3">
          <span className="icon-chip" aria-hidden="true">
            <Bot className="size-6" strokeWidth={1.75} />
          </span>
          Claude and ChatGPT
        </h2>
        <p className="mb-6">
          If you use Claude or ChatGPT, you can let it read your plan and add to it for you. In
          Claude or ChatGPT, add a connector named Afterword with this address, then sign in when
          Afterword opens. <Link href="/assistants">Step by step</Link>.
        </p>
        <div className="mb-6">
          <CopyField label="Afterword's connector address" value={`${env().PUBLIC_ORIGIN}/mcp`} />
        </div>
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

      <section id="own-key" aria-labelledby="h-key" className="card card-pad mb-6 scroll-mt-8">
        <details open={!!ownKey || !!sp.ownkey || !!sp.keyproblem}>
          <summary className="cursor-pointer">
            <h2 id="h-key" className="text-h3 inline">
              Your own AI key (optional)
            </h2>
          </summary>
          <div className="mt-4">
            <p className="mb-4">
              Afterword reads your notes and photos with Claude, on its own account. If you'd rather
              it used your own Anthropic or OpenAI account, add a key here. It's used only for the
              plans you plan.
            </p>
            {sp.keyproblem ? <Problem items={[{ message: sp.keyproblem }]} /> : null}
            {sp.ownkey ? (
              <p role="status" className="inset mb-6 font-sans">
                {sp.ownkey === "1"
                  ? "Saved. We checked it works."
                  : "Removed. Afterword's own account reads your notes again."}
              </p>
            ) : null}
            {ownKey ? (
              <div className="flex flex-wrap items-center justify-between gap-4 border-y border-rule py-4">
                <span className="font-sans text-[1.125rem]">
                  <strong>{ownKey.provider === "anthropic" ? "Anthropic" : "OpenAI"}</strong> key
                  ending in <span className="code">{ownKey.hint}</span>
                  <span className="block text-ink-soft">Model: {ownKey.model}</span>
                </span>
                <form action={dropOwnKey}>
                  <Submit kind="link-warning" busy="Removing…">
                    Remove it
                  </Submit>
                </form>
              </div>
            ) : v.fresh ? (
              <form action={saveOwnKey}>
                <fieldset className="mb-6">
                  <legend className="label">Whose key</legend>
                  <label className="choice">
                    <input type="radio" name="provider" value="anthropic" defaultChecked />
                    <span>Anthropic (Claude)</span>
                  </label>
                  <label className="choice">
                    <input type="radio" name="provider" value="openai" />
                    <span>OpenAI</span>
                  </label>
                </fieldset>
                <div className="mb-6">
                  <label htmlFor="f-key" className="label">
                    The key
                  </label>
                  <span id="f-key-hint" className="hint">
                    It's kept sealed and never shown again. We check it with one small request
                    before saving.
                  </span>
                  <input
                    id="f-key"
                    name="key"
                    type="password"
                    autoComplete="off"
                    spellCheck={false}
                    className="input code"
                    aria-describedby="f-key-hint"
                  />
                </div>
                <div className="mb-8">
                  <label htmlFor="f-model" className="label">
                    Model (optional)
                  </label>
                  <span id="f-model-hint" className="hint">
                    Leave empty for the one we recommend: claude-opus-5-5 for Anthropic, gpt-5 for
                    OpenAI.
                  </span>
                  <input
                    id="f-model"
                    name="model"
                    type="text"
                    autoComplete="off"
                    spellCheck={false}
                    className="input code max-w-[24rem]"
                    aria-describedby="f-model-hint"
                  />
                </div>
                <Submit kind="secondary" busy="Checking the key…">
                  Check and save
                </Submit>
              </form>
            ) : (
              <Link
                href="/signin?again=1&next=%2Fsettings%23own-key"
                className="button button-secondary"
              >
                Confirm it's me to add a key
              </Link>
            )}
          </div>
        </details>
      </section>

      <section aria-labelledby="h-out" className="card card-pad mb-8">
        <h2 id="h-out" className="text-h2 mb-4 flex items-center gap-3">
          <span className="icon-chip" aria-hidden="true">
            <LogOut className="size-6" strokeWidth={1.75} />
          </span>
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
