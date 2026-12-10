# Notes

What someone already wrote down (a photo, a PDF, typed text or an email) is read into suggested
entries; nothing reaches the plan until a person keeps each one.

<!-- covers: page:/plan/[id]/notes, page:/plan/[id]/notes/[note], page:/plan/[id]/notes/email, api:GET /plan/[id]/notes/[note]/file/[file], api:GET /plan/[id]/notes/contact, api:POST /api/inbound/resend -->

## Sub-features

- add: up to 10 photos (shrunk on the device to 2000px JPEG, sent one per request) or a PDF, and
  typed text; "Read my note". Lines that look like a password, PIN or full number are left out
  before the note is kept or read (`leaveOutSecrets`), and the person is told.
- read: the reader (Claude, or the person's own Anthropic or OpenAI key from Settings; the
  stand-in locally) suggests entries; `checkReading` drops unknown kinds and fields, secrets and
  links. The page refreshes while reading.
- check (`notes/[note]`): each suggestion beside the original, with its fields to change, "Save to
  the plan" or "Not this"; the note's photos (`file/[file]`, decrypted on the fly); "Delete this
  note now". Notes are deleted 30 days after they arrive.
- by email (`notes/email`): the planner gives the plan an address (`name.<12 chars>@in.afterword.diy`)
  and chooses who may send: off, only them, or them and their helpers. `contact` downloads it as
  a vCard.
- inbound (`POST /api/inbound/resend`): Svix-signed Resend webhook; only addresses we issued; the
  sender must be allowed and DKIM-signed with no SPF or DMARC fail, or the mail is held for the
  planner; a short reply says what was found.

## How to reach it

- Contents page -> the "Have notes already?" card -> "Add notes" (`/plan/<id>/notes`).
- "Set up notes by email" on the notes page.
- Resend calls the webhook; there is no page for it.

## How to check it

Static: `test/notes.test.ts` (typed and photo notes, keeping, setting aside, secrets, who sees
which notes, the sweep), `test/notes-email.test.ts` (signature, issued addresses, trust gate,
held mail, replies, dedupe), core `test/reading.test.ts` and `test/email.test.ts`.

Runtime (from `apps/web`):

```sh
~/.claude/claude-core/bin/heavy pnpm exec tsx --env-file=../../.env scripts/notes-check.ts $PORT
curl -s -o /dev/null -w '%{http_code}\n' -X POST localhost:$PORT/api/inbound/resend \
  -H 'content-type: application/json' -d '{"type":"email.received"}'
```

Proves it when: notes-check prints `notes check passed` (at 390 and 1280 wide: a photo plus a
typed note with a password read into 2 suggestions, the password nowhere on the page, the photo
served as an image, one suggestion refused until its number ("4417") is ticked as checked, then
changed and saved and found in the plan, one set aside, the
contents page no longer saying a note waits, the email settings page shown, and no console
errors); the unsigned webhook reaches the route and answers 404 locally (inbound isn't configured
there), and in production 401 without a valid Svix signature. A 401 with `"signed_out"` in the
body means the proxy turned it away: `/api/inbound/resend` fell out of `PUBLIC` in src/proxy.ts
(`test/proxy.test.ts` guards it).

## Gotchas

- Without `AFTERWORD_READER=standin` the dev server reads with the real model and spends money.
- Notes by email in production needs a Resend team of Afterword's own (any full-access key on a
  team reads all its mail): `tools/inbound-setup.mjs` sets it up once the owner puts that team's
  key in `.env` as `RESEND_INBOUND_KEY`. Until then the email page says it isn't switched on yet.
- notes-check clears the demo plan's notes first, so it can run again.
- The daily read cap is `READS_PER_DAY` (60 by default).
