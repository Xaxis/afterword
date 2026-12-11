# Passing a plan on

When the planner dies or can no longer manage, the circle reports it, a second person confirms,
and after a wait the planner can stop with one press, each part goes to the people chosen.

<!-- covers: page:/plan/[id]/report, page:/plan/[id]/after, page:/plan/[id]/release, page:/here/[token], page:/fine/[token], api:GET /api/cron/release, page:/letter/[token], api:GET /letter/[token]/file/[file] -->

## Sub-features

- report: a helper or trusted contact says the planner has died or can't manage their affairs.
  It needs a trusted contact's confirmation within 14 days, and only a trusted contact in the
  circle for at least 30 days may confirm (`canConfirm`; helpers and newcomers see why, and can
  still say it's a mistake). When nobody else could confirm, the wait doubles instead, and a death
  needs an obituary link or the funeral home's name (`evidence_sealed`, migration 0006; never a
  death certificate, which often shows the SSN). Someone the planner stopped can't report again
  for 30 days.
- wait: 3, 7, 14 or 30 days (7 by default, set by the planner on `/plan/<id>/release`, which sends
  anyone else back to the contents, never to the report form; with a
  preview of who receives what). The planner is mailed on days 0, 2, 4 and 6 with a
  `/here/<token>` link.
- here (`/here/[token]`): "I'm here" stops the report without signing in (a press, because mail
  scanners follow links). The link is the same in every email about one report (`hereToken`, an
  HMAC of its id), so the first email's link works after reminders. A used or ended link never
  says all is well: it says to sign in, to see where things stand. For a report that the planner
  can't manage, the page and button say "I'm managing: stop this", and the press counts as her answer.
- confirmation: the planner is mailed at once ("passed on unless you stop it"), and the
  reminders on days 2, 4 and 6 count again from the confirmation. The planner opening their plan on the site stops a report of
  their death; an assistant's call does not. A report that they can't manage stays: the contents page asks "Are you managing
  your own affairs?" and only the press stops it (`managing` in release.ts, `managingNow` in release-actions.ts).
- release: incapacity opens only what the planner marked for it, and closes when they press "I'm managing: make it
  private again" (a visit leaves it open), or
  after 90 days (the cron's `ended`) unless a new report from day 60 renewed it; a
  death release passes each entry to its receivers (unchecked ones too, named "not yet checked"
  in the preview) and makes the plan read-only.
- take back: a living planner, after a death release, sees "Afterword was told that you had
  died" on their contents page and presses "It's me: take my plan back" (fresh sign-in needed,
  never just a visit: someone may be using their tablet after a real death). The plan is theirs
  again, the circle is mailed, and the reporter can't report again for 30 days.
- letters outside the circle (`server/plan/letters.ts`): on a letter's "Who sees this" page the
  planner adds up to 5 email addresses ("Send it to them after I die"). Three days after a death
  release (never an incapacity one) the cron emails each a link, `/letter/<43 chars>`, to a page
  with only that letter and its photos (`/letter/<link>/file/<file id>`). Taking the plan back or
  removing the letter stops the link.
- check on me (`server/plan/touch.ts`, migration 0009; the card `#check-on-me` on
  `/plan/<id>/release`): off unless the planner chooses 3, 6 or 12 months. After that long without
  the planner opening their plan (`planner_seen_at`), the daily maintain cron starts a round:
  "Are you all right, June?" on days 0, 7, 14 and 21, each with the same `/fine/<token>` link
  (`fineToken`, an HMAC of the plan and the round's start, stored as `fine_hash`), and on day 30
  "Please check on June" to everyone joined in the circle. It never starts a release. Any sign of
  the planner (`signOfLife` in life.ts: a site visit, "I'm here", "I'm fine") ends the round, and
  if the circle was asked, they get "June is all right". A helper's or an assistant's visit doesn't.
- fine (`/fine/[token]`): "I'm fine" without signing in, a press (mail scanners follow links); a
  used or ended link says "Nothing is waiting on this link".
- the yearly note: a trusted contact joined a year ago (or reminded a year ago) gets "You're still
  June's trusted contact" (`members.reminded_at`). Helpers don't.
- cron (`/api/cron/release`, every 15 minutes): lapses unconfirmed reports, sends reminders,
  releases what's due, sends letters whose wait is over, ends incapacity releases at 90 days, then takes waiting email and reads
  waiting notes; pings Overlook's "Release cron" heartbeat.

## How to reach it

- Contents page (helper or trusted), under "Also" -> "Let Afterword know something has happened to
  Margaret" (`/plan/<id>/report`).
- Planner: contents, in the "More" card -> "How your plan is passed on" (`/plan/<id>/release`).
- The `/here/<token>` link in the planner's alert mail; the `/fine/<token>` link in a check-in.
- The `/letter/<link>` link in "A letter from ..." mail to someone outside the circle; signed out.
- Vercel cron, or `curl` with the cron secret.

## How to check it

Static: `test/release.test.ts` (reports, confirmation, waits, stops, lapse, release, read-only,
the first link still working after reminders, the planner told of a confirmation, taking back);
`test/letters.test.ts` (planner only, letters only, sealed address, sent once after the wait,
never on incapacity, the link opens that letter and its files alone, stopped by taking back or
removing); `test/touch.test.ts` (check-ins on days 0, 7, 14 and 21, the circle asked on day 30
and once, no release or report, "I'm fine" ends the round once and tells the circle, the planner's
visit ends it and a helper's doesn't, planner only; the trusted contact's yearly note);
`test/proxy.test.ts` (both letter routes and `/fine/` get past the sign-in door).

Runtime (from `apps/web`):

```sh
~/.claude/claude-core/bin/heavy pnpm exec tsx --env-file=../../.env scripts/release-check.ts $PORT
~/.claude/claude-core/bin/heavy pnpm exec tsx --env-file=../../.env scripts/takeback-check.ts $PORT
~/.claude/claude-core/bin/heavy pnpm exec tsx --env-file=../../.env scripts/letters-check.ts $PORT
~/.claude/claude-core/bin/heavy pnpm exec tsx --env-file=../../.env scripts/touch-check.ts $PORT
curl -s -o /dev/null -w '%{http_code}\n' localhost:$PORT/letter/xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
curl -s localhost:$PORT/api/cron/release -H 'authorization: Bearer local-cron-secret-0123456789'
curl -s -o /dev/null -w '%{http_code}\n' localhost:$PORT/api/cron/release
```

- after (`/plan/[id]/after`, `server/plan/after.ts`, `afterTasks` in core): "What to do now" once a
  plan is passed on after a death, for the circle (never the planner): tasks built from what each
  person receives, taken on and marked done (`after_tasks`, migration 0014); `test/after.test.ts`,
  `packages/core/test/after.test.ts`; after-visit drives Tom taking one on and Sarah seeing it.

`scripts/after-visit.ts $PORT` walks a death end to end on a phone, for reading as the family would:
a son reports it, the planner and the circle are emailed, a friend confirms, the wait passes
(`runRelease` with a later clock, twice: the release, then the letters outside three days on), and
each person opens what was chosen for them, a sister her letter from the email. Every email and
screen is shot in order into `.local/shots/after/`. It moves the release clock for every plan on
that server, so don't run it beside release-check.

Proves it when: release-check prints its pass line (Tom, the demo's only trusted contact, reports a
death and is made to name the funeral home; Sarah, a helper, sees it and has no confirm button;
Margaret stops it from the link in her mail without signing in; Sarah reports that Margaret can't
manage, Tom confirms, and Margaret opening her plan only asks her; once open, her press makes it private and Tom sees it
closed; Sarah reports a death and Margaret's visit stops it); takeback-check prints `takeback check passed` (a throwaway plan marked passed on
is taken back with one press); letters-check prints `letters check passed` (a throwaway plan's
letter gets an address, the plan is marked passed on four days ago, the cron sends the mail, and a
signed-out browser reads the letter at both widths; it erases its plan); touch-check prints `touch
check passed` (a throwaway planner turns on "Check on me" at six months and sets "Emails about your
plan" to once a year, the daily job run 400 days ahead mails "Are you all right, June?", and a
signed-out browser presses "I'm fine" on its link, which ends the round; a second press finds
nothing; `.local/shots/touch-*.png`; it erases its plan); a made-up letter link
answers 200 with "This link doesn't open a letter"; the cron answers
`{"ok":true,"lapsed":…,"reminded":…,"released":…,"letters":…,"ended":…,"emails":…,"notes":…}` with the
secret and 401 without it.

## Gotchas

- release-check clears the demo plan's reports first and backdates the demo circle to 60 days in
  it (as `scripts/demo.ts` makes it), so Tom may confirm; it never releases the demo plan.
- A new migration (0006 added `reports.evidence_sealed`, 0009 the keeping-in-touch columns) needs
  the dev server restarted before the release pages work.
- `runRelease(now)` with no list covers every plan in the database, as the cron does. Test files
  share one database and run at once, so a test always passes its own plans
  (`runRelease(later(8), [planId])`): a run dated weeks ahead once lapsed another file's report.
- Production: `tools/deploy.sh` doesn't run the cron. To prove the heartbeat, call it once with the
  production `CRON_SECRET` through the protection bypass and read the beat in Overlook.
- Never test a release on a plan someone uses: a death release can't be undone.
- A new migration reaches the local database only when `scripts/dev.ts` starts: restart your dev
  server after adding one, or pages touching the new table fail with "relation does not exist".
