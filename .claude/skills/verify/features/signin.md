# Sign-in and Settings

A person signs in with a six-number code emailed to them, or a passkey, and manages their account.

<!-- covers: page:/signin, api:POST /api/auth/code, api:POST /api/auth/verify, api:POST /api/auth/signout, api:POST /api/auth/passkey/*, page:/settings, page:/recover, api:POST /api/auth/recover/* -->

## Sub-features

- code: `POST /api/auth/code` mails a code (sets an asker cookie); `POST /api/auth/verify` with
  the code signs in (session cookie). Codes last 30 minutes and die after 5 wrong tries. A
  stranger (a device that never signed in to that address) gets 10 guesses a day per address,
  each counted atomically before it's checked: about 1 in 100,000 a day.
- passkeys: `/api/auth/passkey/options` + `/verify` sign in; `/new` + `/add` add one (Settings,
  "Set up this device"). A passkey added in a code sign-in from a new place waits before working,
  and the person is mailed.
- signout: `POST /api/auth/signout`; Settings also signs out one device or everywhere else.
- recovery sheet (`server/auth/recovery.ts`, migration 0013): Settings, "If you lose your email"
  (`#recovery`), "Make my recovery sheet" (fresh sign-in) shows one 20-character code (32
  unconfusable characters, 100 bits; only its HMAC is kept in `recovery_codes`) on a sheet that
  covers the screen (portalled into the body) and prints alone (`.print-alone`). A new sheet
  replaces the old code. `/recover` (linked from sign-in, "Use your recovery sheet"): the code
  (any case, any spaces) and a new address (`POST /api/auth/recover/start`, refused if that
  address has its own account), then the six numbers mailed there (`/finish`, bound to the asking
  browser): the account and its memberships move to the new address, the code is spent, every
  session ends, a new one starts, the old address and the trusted contacts of the person's plans
  are mailed, and `/plans?recovered=1` says "You're back in".
- settings: name, how pages look (size of the writing: Regular, Larger 112.5%, Largest 125%,
  kept in the `aw_text` cookie and set on the root, which scales everything since all sizes are
  rem; light/dark/device in `aw_pages`), devices (this one plus the 5 latest, then
  "And N more"), connected assistants with Disconnect, the optional own AI key (Anthropic or
  OpenAI), checked with one request before it's sealed, and "Emails about your plan" (`#emails`,
  for each plan the person plans: every three or six months, once a year or never; `setNudge`,
  server/plan/touch.ts; proven by touch-check and `test/touch.test.ts`).
- your plan (billing, `server/billing.ts`, Admission product `afterword`): with `ADMISSION_KEY`
  set, Settings shows "Your plan: Free" or "Keeper", Free's limits (circle 3, letters 3, 100 MB,
  20 note pages a month), "Get Keeper" (Stripe Checkout, test mode) once Admission has a Keeper
  price, else "Keeper ... isn't on sale yet", and "Manage billing" for someone who pays. The limits
  are checked where things are added (`invite`, `addItem` for letters, `addEntryFile`, `readNote`
  on Afterword's own key); a death release ends the planner's subscription
  (`stopBillingAfterDeath`). Without the key (production until the owner approves prices) the
  card is hidden and nothing is limited.
- fresh sign-in: guarded actions (own key, circle changes, notes by email, connecting an assistant)
  need a sign-in from the last 15 minutes, else they send the person to `/signin?again=1`.

## How to reach it

- `/signin` (every private page redirects there with `?next=`); header "Settings" for `/settings`.
  Every "Start your plan" on the public pages goes to `/signin?start=1`: headed "Start your plan",
  with no device sign-in or recovery sheet offered (a beginner has neither).

## How to check it

Static: `test/billing.test.ts` drives billing against `test/fake-admission.ts` (each limit, Keeper
lifting it, the planner's account deciding for a helper, billing stopping after a death, nobody
stopped when Admission is down, nothing limited without a key). `test/signin.test.ts` drives the code routes: the right code signs in, and a stranger's
15 guesses sent at once get at most 10 checks (each counted before it's checked), after which even
the right code waits. `test/recovery.test.ts` drives the recovery routes (moved once and spent,
the old address and trusted contacts told; a wrong code, someone else's address, a wrong mailed
code and another browser refused; a new sheet stops the old). The rest of the suite signs people
in through `ensureUser`.

Runtime (from `apps/web`):

```sh
A=check.$(date +%s)@example.com; J=$(mktemp)
curl -s -c $J -X POST localhost:$PORT/api/auth/code -H "origin: http://localhost:$PORT" \
  -H 'content-type: application/json' -d "{\"email\":\"$A\"}"
CODE=$(grep -l "\"$A\"" ../../.local/mail-$PORT/*.json | tail -1 | xargs python3 -c \
  'import json,re,sys; print(re.search(r"\b\d{6}\b", json.load(open(sys.argv[1]))["text"]).group())')
curl -s -b $J -c $J -X POST localhost:$PORT/api/auth/verify -H "origin: http://localhost:$PORT" \
  -H 'content-type: application/json' -d "{\"email\":\"$A\",\"code\":\"$CODE\"}"
curl -s -b $J -o /dev/null -w '%{http_code}\n' localhost:$PORT/settings
~/.claude/claude-core/bin/heavy pnpm exec tsx --env-file=../../.env scripts/flow-check.ts $PORT
~/.claude/claude-core/bin/heavy pnpm exec tsx --env-file=../../.env scripts/notes-check.ts $PORT
~/.claude/claude-core/bin/heavy pnpm exec tsx --env-file=../../.env scripts/comfort-check.ts $PORT
~/.claude/claude-core/bin/heavy pnpm exec tsx --env-file=../../.env scripts/passkey-check.ts $PORT
~/.claude/claude-core/bin/heavy pnpm exec tsx --env-file=../../.env scripts/recovery-check.ts $PORT
```

Proves it when: the code call answers `{"sent":true}`; verify answers 200 and sets the session
cookie; `/settings` then answers 200 with the jar (307 to `/signin` without it); flow-check signs
a new person up through the real form; notes-check's last step opens Settings' own-key section and
sees a short key refused inside it ("That doesn't look like a whole key."); with the test key in
`.env`, `shots.ts $PORT settings` shows "Your plan: Free" with the four limits, read from the real
Admission in test mode; comfort-check prints
`comfort check passed` (Largest makes the root 20px on every page with nothing scrolling sideways
at 390px, then back to Regular); passkey-check prints `passkey check passed` (a virtual
authenticator sets up "this device" in Settings, the passkey works at once, and with the cookies
cleared the passkey alone signs back in, with no refused request on the way); recovery-check
prints `recovery check passed` (a throwaway planner makes a sheet in Settings, which covers the
screen from the top; a never-signed-in browser follows "Use your recovery sheet", types the code in
lower case and a new address, the mailed six numbers, and lands on "You're back in" with the plan,
while the first browser is signed out; `.local/shots/recovery-*.png`; it erases its plan).

## Gotchas

- `code-gap` allows one code per address and device every 20 seconds: wait before asking again.
- Seen once (2026-12-09, live-check started seconds after a deploy): the right code was refused
  with "That code has run out or was already used", and its row in `auth_codes` still had 0 tries,
  so the verify request didn't carry the asker cookie the code was bound to. Not reproduced since;
  the person can ask for a new code. If it recurs, capture the request's cookies before changing
  the asker binding, which is what keeps a code asked for elsewhere from being spent.
- POSTs from another origin are refused by the proxy; send `origin` as above.
- Chrome's virtual authenticator answers the sign-in page's passkey autofill offer at once, which
  no person does; passkey-check lets that sign them in and presses the button only if it hasn't.
  Turning automatic presence off makes the authenticator refuse at once, not wait. It clears the
  local rate limits first: a dozen runs trip the passkey sign-in limit (429), which is right.
- In development React runs the sign-in page's passkey offer twice, so `/signin` shows two
  `options` calls. Each ceremony has its own challenge (migration 0008) and the proxy gives
  `/signin` its asker cookie first, so neither undoes the other; a `verify` 410 means a challenge
  really was missing.
- Tests never reach the real Admission: `test/setup.ts` drops `ADMISSION_KEY`, and billing tests
  swap in the fake (`swapAdmission`). After a fake subscription, call `admission().forget(id)` as
  coming back from Checkout does: the client otherwise answers from its cached Free state.
- `tools/env.mjs` copies only a named list to production, and `ADMISSION_KEY` isn't on it: the
  local test key can't reach the live site. A live key goes in only once the owner approves prices.
- A real own AI key costs nothing to check (one `models` request), but never paste one into a
  test: notes-check only proves the refusal of a malformed key.
