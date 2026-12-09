# Passing a plan on

When the planner dies or can no longer manage, the circle reports it, a second person confirms,
and after a wait the planner can stop with one press, each part goes to the people chosen.

<!-- covers: page:/plan/[id]/report, page:/plan/[id]/release, page:/here/[token], api:GET /api/cron/release -->

## Sub-features

- report: a helper or trusted contact says the planner has died or can't manage their affairs.
  It needs a second person's confirmation within 14 days, unless only one person could report
  (then the wait doubles). Someone the planner stopped can't report again for 30 days.
- wait: 3, 7, 14 or 30 days (7 by default, set by the planner on `/plan/<id>/release`, with a
  preview of who receives what). The planner is mailed on days 0, 2, 4 and 6 with a
  `/here/<token>` link.
- here (`/here/[token]`): "I'm here" stops the report without signing in (a press, because mail
  scanners follow links). The planner opening their plan on the site stops it too; an
  assistant's call does not.
- release: incapacity opens only what the planner marked for it, and closes when they sign in; a
  death release passes each entry to its receivers and makes the plan read-only.
- cron (`/api/cron/release`, every 15 minutes): lapses unconfirmed reports, sends reminders,
  releases what's due, then takes waiting email and reads waiting notes; pings Overlook's
  "Release cron" heartbeat.

## How to reach it

- Contents page (helper or trusted), under "Also" -> "Let Afterword know something has happened to
  Margaret" (`/plan/<id>/report`).
- Planner: contents, under "Also" -> "When and how your plan is passed on" (`/plan/<id>/release`).
- The `/here/<token>` link in the planner's alert mail.
- Vercel cron, or `curl` with the cron secret.

## How to check it

Static: `test/release.test.ts` (reports, confirmation, waits, stops, lapse, release, read-only).

Runtime (from `apps/web`):

```sh
~/.claude/claude-core/bin/heavy pnpm exec tsx --env-file=../../.env scripts/release-check.ts $PORT
curl -s localhost:$PORT/api/cron/release -H 'authorization: Bearer local-cron-secret-0123456789'
curl -s -o /dev/null -w '%{http_code}\n' localhost:$PORT/api/cron/release
```

Proves it when: release-check prints its pass line (Tom reports, Sarah confirms, Margaret stops it
from the link in her mail without signing in; Sarah reports again and Margaret opening her plan
stops that too); the cron answers `{"ok":true,"lapsed":…,"reminded":…,"released":…,"emails":…,"notes":…}`
with the secret and 401 without it.

## Gotchas

- release-check clears the demo plan's reports first; it never releases the demo plan.
- Production: `tools/deploy.sh` doesn't run the cron. To prove the heartbeat, call it once with the
  production `CRON_SECRET` through the protection bypass and read the beat in Overlook.
- Never test a release on a plan someone uses: a death release can't be undone.
