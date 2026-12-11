---
name: verify
description: Verify Afterword (Next.js 16 web app, its server actions and API routes, an MCP connector with OAuth, two Vercel crons, a Resend inbound webhook, and the pure @afterword/core package). Has the feature map of where every page, route and cron lives, how to launch and health-check the app on an embedded local Postgres, and a proven recipe for checking each feature. Use to prove a change in this repo works, to find where a feature lives, or to see what a change could break.
---

# Verify Afterword

`FM=~/.claude/claude-core/bin/featuremap`

- **Where does a feature live?** Look it up in `features.json` (`id`, `entry`, `reach`,
  `tests`), then read `features/<area>.md` for its recipe.
- **What did my change touch?** `$FM affected` (add `--since <base>` on a branch).
  Every feature it lists is in scope.
- **Keeping it current:** when you add, rename, move or remove a feature, run
  `$FM generate --write`, update the matching `features/<area>.md`, and confirm
  `$FM check` exits 0. Commit this with the feature change.

## Static checks

Run from the repo root.

| Check | Command | Proves | Baseline (2026-12-09) |
|---|---|---|---|
| typecheck | `pnpm typecheck` | types in both packages (core and web; web runs `next typegen` first). Never `pnpm -s typecheck`: the silent recursive run hides the errors | passes, about 10s |
| lint | `pnpm lint` | biome over apps, packages, tools, plus `tools/no-em-dash.mjs` | passes with 4 warnings (`!important` in globals.css), 2s |
| test | `~/.claude/claude-core/bin/heavy pnpm test` | core's 74 unit tests; web's 122 integration tests on their own embedded Postgres, including `test/proxy.test.ts` (which routes get past the sign-in door) | passes, about 2m10s |
| build | `NEXT_DIST_DIR=.next-check ~/.claude/claude-core/bin/heavy pnpm build` | the production build | passes, about 2m25s (delete `apps/web/.next-check` after) |

Known pre-existing failures: none. `pnpm -s typecheck` prints nothing even when it fails: read its
exit code, or run it without `-s`. Type-check with `pnpm typecheck`, never `tsc` on one package:
checking only the web package once let core's tests ship broken. `tools/deploy.sh` now refuses to
ship unless typecheck and lint pass.

## Launch

```sh
cd apps/web
PORT=${PORT:-3570}   # each port gets its own Postgres (55570 + PORT - 3570) and .local/*-$PORT dirs
AFTERWORD_READER=standin PORT=$PORT nice -n 10 pnpm exec tsx --env-file=../../.env scripts/dev.ts \
  > /tmp/afterword-$PORT.log 2>&1 & echo $! > /tmp/afterword-$PORT.pid
pnpm exec tsx --env-file=../../.env scripts/demo.ts $PORT   # once per fresh database: Margaret, Sarah, Tom
```

Ready when: `Ready in` appears in the log, and `curl -sf localhost:$PORT/api/health` prints `{"ok":true}`.
Use a free port other than 3570 if another session's server holds it (`ss -ltn | grep :$PORT`).

Needs: `../../.env` exists (scripts/local-env.ts replaces every database, key and mail setting with
local ones and drops every production-only one). `AFTERWORD_READER=standin` reads notes with a
stand-in that parses `Bank:`, `Doctor:`, `Medicine:` and `Password:` lines, so nothing calls a
model; without it the real reader spends money on `ANTHROPIC_API_KEY`. Mail is written to
`.local/mail-$PORT/*.json` (the repo root's `.local`), never sent. Files go to `.local/storage-$PORT`.

## Doctor

```sh
kill -0 "$(cat /tmp/afterword-$PORT.pid)" && curl -sf localhost:$PORT/api/health | grep -q '"ok":true' \
  && echo "afterword on :$PORT is up (launcher pid $(cat /tmp/afterword-$PORT.pid))"
```

The dev server compiles the working tree on request, so "the right build" is the checkout itself.
Sign-in works when `scripts/local-env.ts`'s `sessionCookie()` (used by every check script) can
mint a session: the check scripts fail fast with a clear error if the database isn't local.

## Drive

- **Pages and forms:** the check scripts drive Chromium (on SwiftShader) against the running app as
  the demo people, and fail on any console error. Run each under `heavy` from `apps/web`:
  `pnpm exec tsx --env-file=../../.env scripts/<name>.ts $PORT`. They are `flow-check` (sign-up),
  `notes-check`, `release-check`, `letters-check` and `connector-check`, among others (`ls scripts/*-check.ts`); `shots.ts $PORT [filter]` screenshots
  pages into `.local/shots/` (`DARK=1` for dark pages). Read the PNGs at phone and desktop widths,
  against the checklist in `docs/product/design-direction.md`.
- **API routes:** `curl` as each area file says. Cron routes need `authorization: Bearer
  local-cron-secret-0123456789` locally.
- **Core:** `cd packages/core && npx vitest run`.
- **Production:** `tools/deploy.sh` checks `/api/health` on the new deployment through the
  protection bypass. Then `cd apps/web && heavy pnpm exec tsx --env-file=../../.env
  scripts/live-check.ts` proves https://afterword.diy end to end as a new person: sign-up with an
  emailed code (a Resend test address, the code read back through Resend's API), a plan, the first
  question, a will with a photo in live storage, Texas chosen as the plan's state and its witness
  rule shown on the will, the will's steps counted on "Make it count", Claude connected through the
  real consent page (discovery, PKCE, token) asking `plan_overview` for the next question and
  `find_entries` for the will, the download, and deleting the plan; it then
  removes its own account, so it leaves nothing. It prints `live check passed`. The other check
  scripts refuse a non-local database on purpose; never point them at production.

## Evidence

- Record the command and its decisive output: status plus body, the rendered text, the
  exit code, or the row read back.
- Capture both the action and the resulting state; check side effects through a
  second, read-only view (the page after the action, a mail file, a row).
- If a path is unreachable, name the missing precondition and prove the nearest
  real path. Never report it as verified.

## Cleanup

`kill $(cat /tmp/afterword-$PORT.pid)` (it stops Next and the embedded Postgres). Kill only what
this run started: other sessions' servers run on this machine. `.local/` keeps the database,
mail and screenshots between runs; delete `.local/pg-*` only to start from an empty database.
