# Operations and core

The health check, the daily maintenance, Overlook monitoring, and the pure core package every
other area builds on.

<!-- covers: api:GET /api/health, api:GET /api/cron/maintain, export:@afterword/core, export:@afterword/core/* -->

## Sub-features

- health (`/api/health`): `{"ok":true}` when the database answers; what deploys and Overlook probe.
- maintain (`/api/cron/maintain`, daily at 09:23 UTC): drops spent codes, sessions, limits,
  challenges and OAuth grants, entries removed 30 days ago, notes older than 30 days, old inbound
  events; then keeps in touch (`keepInTouch`, server/plan/touch.ts: "Your plan, six months on",
  "Check on me" check-ins and asking the circle, trusted contacts' yearly note, the planner's
  weekly "What happened in your plan this week"; its counts under `touch`); pings Overlook's "Maintenance cron" heartbeat.
- overlook (`server/overlook.ts`): failures as signed "error" events; cron heartbeats. Off without
  `OVERLOOK_KEY` and the `OVERLOOK_BEAT_*` URLs, which local runs and tests always drop.
- the door (`src/proxy.ts`): without a session, private pages redirect to `/signin?next=` and
  private API routes answer 401; the `PUBLIC` list names the routes that prove themselves another
  way (signature, secret, bearer token, one-time link). `test/proxy.test.ts` checks each one.
- core (`packages/core`): the taxonomy, fields and their cleaning, sharing rules, progress,
  secrets (`findSecrets`, `leaveOutSecrets`), email cleaning and the trust gate, and reading
  checks. No I/O and no clock.

## How to reach it

- `curl localhost:$PORT/api/health`; Vercel's cron calls the cron routes with `CRON_SECRET`.
- `import { ... } from "@afterword/core"`.

## How to check it

Static: `cd packages/core && npx vitest run` (40 tests: taxonomy, sharing, progress, secrets,
reading, email); `pnpm typecheck`.

Runtime (from `apps/web`):

```sh
curl -s localhost:$PORT/api/health
curl -s localhost:$PORT/api/cron/maintain -H 'authorization: Bearer local-cron-secret-0123456789'
pnpm exec tsx --env-file=../../.env scripts/overlook-check.ts
```

Proves it when: health prints `{"ok":true}`; maintain answers `{"ok":true,"counts":{…}}` with the
secret (401 without); overlook-check prints `signed push: 202; wrongly signed: 401` against the
real Overlook (it sends an empty push, which changes nothing).

## Gotchas

- Production deploys run `tools/deploy.sh`: typecheck and lint must pass, then it migrates,
  ships HEAD from a git archive, and checks `/api/health` through the protection bypass.
- `packages/core` must stay pure: no `fetch`, no `Date.now()`, no database. Pass the time in.
