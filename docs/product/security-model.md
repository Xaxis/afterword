# Security model

What protects a plan in Afterword as built, and why. Code is cited by path; the evidence is
`docs/research/03-trust-release-security.md` ("research 03" below).

The central risk is not a stranger. A plan maps an older person's accounts, papers and family, and
the people most likely to misuse that are family and caregivers (research 03, section 5.1). So the
rules live in server code, not only in what pages show, and only the planner widens access.

Afterword is not "zero knowledge": the server holds the keys, because it must read notes with a
model, answer an assistant, and pass a plan on without the planner (research 03, sections 2.6 and
2.7).

## Encryption at rest

Envelope encryption in three layers, all AES-256-GCM with a random nonce
(`apps/web/src/server/crypto.ts`):

1. **The master key** (`AFTERWORD_MASTER_KEY`, only in the server's settings) wraps each plan's key.
2. **A plan key** per plan, stored only wrapped (`plans.data_key`), seals every title, field, name,
   relationship, report note, file name, and everything about a note.
3. **A file key** per file, sealed under the plan key, encrypts the file's bytes in private storage.
   Files are the photos and PDFs in notes, and the papers and photos kept with an entry
   (`apps/web/src/server/plan/entry-files.ts`).

Every sealed value is bound to its place by additional authenticated data (`plan:<id>`,
`item:<id>:data`, `member:<id>:name`, `file:<id>`, `bytes:<id>` and so on), so a value or key
copied to another row or plan fails to open. The sealed form starts `v1.`, so a later scheme can
come in as `v2`.

**What stays readable**, because access and progress are decided from it: an entry's section, kind,
sharing, status and timestamps. Around them: who is in each circle (addresses, roles, the executor
mark), release state and wait, the plan's state (two letters, so "Make it count" can choose that
state's rules without unsealing anything; only the planner sets it), report kind and status, a file's type, size and SHA-256, account
names and addresses, and the event log.

Erasing is crypto-shredding. Deleting a plan (`apps/web/src/server/plan/erase.ts`) deletes its
stored files first, then `afterword.erase_plan()` deletes the plan, its key, everything in it and
its history, so a sealed copy left outside the database (a log, say) can't be opened. A daily
database backup still holds the wrapped key beside the sealed values until it is replaced. The
public privacy and security pages say so, and that a deleted plan is never brought back from one.

## Who sees what

One pure function decides, from the entry's sharing, the person's role and the plan's state
(`packages/core/src/sharing.ts`). Each entry answers two questions apart, plus one flag:

- **Now:** only me, me and my helpers, or everyone in my circle.
- **After I die:** everyone in the circle, my executor, certain people, or no one.
- **If I can't manage:** helpers and the executor may see it during an incapacity release.

Each kind starts with its own default. A helper's new entry is never "only me", or they would lose
it. Only the planner changes sharing (`canShare`). A helper changes only what they can see now and
can never widen who sees or receives anything: the change a bad actor posing as a helper would want
most. After a death the plan is read-only for everyone, until the planner, alive, takes it back
(Passing a plan on). A removed entry can be restored for 30 days, then it is deleted.

**Papers and photos follow their entry** (`entry-files.ts`). Whoever may see the entry may open
them, whoever may change it may add or remove them, and a release passes them on with it. Each is
sealed with its own key. An entry keeps up to 20, each up to 4 MB, and a plan up to 100 MB. A
removed file can be brought back for 30 days, then the daily sweep deletes it and its stored bytes;
files go with their entry when it is swept.

## The circle

The people around a plan (`apps/web/src/server/plan/circle.ts`). The executor is a mark the planner
puts on one or more helpers or trusted contacts.

| | Planner | Helper | Trusted contact |
|---|---|---|---|
| Sees entries now | All | Shared with helpers or the circle | Shared with the circle |
| Adds and changes entries and their papers, says "It's right" | Yes | Those they can see now | No |
| Adds notes | Yes, sees all notes | Yes, sees their own | No |
| Decides who sees and receives | Yes | No | No |
| Invites someone | Yes | Yes, waits for the planner's yes (a helper, at once, while it's being set up) | No |
| Removes people, changes roles, marks executor | Yes | No | No |
| Sets the release wait and notes by email | Yes | No | No |
| Deletes the plan, or takes it back after a release | Yes | No | No |
| Reports or objects to a release | No | Yes | Yes |
| Confirms a release (after 30 days in the circle) | No | No | Yes |
| Sees during an incapacity release | - | Entries marked for it | Only if executor |
| Receives after a death | - | What each entry names them for | Same |

The executor mark also gives a person the entries set to "my executor", the incapacity entries
during an incapacity release, and the release email.

- **An invitation** is an emailed link holding 32 random bytes, stored only as a hash, good once
  for 14 days, and only for an account signed in with the address it was sent to, so a forwarded
  link opens nothing.
- **A helper's invitation** waits for the planner's yes, and the planner is emailed. Only the
  planner marks an executor.
- **Everyone in the circle is emailed when a helper joins**, so a new face is never a secret
  (research 03, section 5.4).
- Trusted contacts see others by name only, never their addresses.
- Removing someone ends their access at once and takes them off every entry's "certain people".
- Every change to the circle needs a sign-in from the last 15 minutes.

**A plan started for someone else** (`createPlanFor` in `access.ts`, `inviteToTakeOver` and
`takeOver` in `circle.ts`). A son or daughter can start a plan for a parent. The plan is the
parent's from the first moment: in their name, with the planner's seat held for their address and
nobody in it (`plans.planner_user_id` is null; `OpenPlan.settingUp`). The person who started it is
its first helper, with a helper's powers and two more, both because there is nobody yet to ask:
they invite other helpers without waiting for a yes, and they answer the guided questions. Until the
planner takes the plan over:
- nothing can be reported, so nothing can be passed on to anyone (`makeReport` refuses
  `not_taken_over`);
- a trusted contact can be suggested but waits for the planner's yes, like any helper's
  suggestion, and only the planner marks an executor;
- who sees and receives each entry, the release wait, removing people and deleting the plan stay the
  planner's, so nobody can do them;
- a helper's first week doesn't apply (there is nothing of the planner's to hold back), and the
  keeping-in-touch emails, digests and alerts, which go to the planner's account, aren't sent.

The planner takes it over from an emailed link like any invitation (30 days, for that address
only), sent when the helper chooses. Taking it over fills the seat and sets the plan's planner in one
transaction; the helpers are emailed. A person who already has a plan of their own can't take over
a second one.

## Passing a plan on

`apps/web/src/server/plan/release.ts`, run every 15 minutes by `/api/cron/release`. A wrong
cancellation can be fixed and a wrong release cannot, so stopping is easy and releasing is slow
(research 03, section 1.6).

1. **Report.** Anyone in the circle but the planner says the planner has died or can no longer
   manage. One report waits at a time.
2. **Confirm.** A trusted contact other than the reporter, in the circle for at least 30 days,
   confirms within 14 days, or it lapses. If nobody else could, the wait is doubled instead (at
   least 14 days), the reporter's page says so, and a report of a death needs an obituary link or
   the funeral home's name, sealed and shown to the circle. Never a death certificate: it often
   shows the Social Security number, and Afterword keeps no secrets.
3. **Warn.** The planner is emailed at once, on days 2, 4 and 6 while it waits for a second
   person, the moment someone confirms it, and on days 2, 4 and 6 after that. Every email about
   one report carries the same "I'm here: stop this" link (`hereToken`, an HMAC of the report's
   id, stored only as a hash), so an older email still works. The link works without signing in
   and takes a press, so a mail scanner can't stop a report. A link with nothing left to stop says
   to sign in, to see where things stand and stop anything still waiting.
4. **Wait.** Once confirmed, 7 days unless the planner chose 3, 14 or 30.
5. **Stop.** The planner opening their plan on the site stops a report of their death; so does
   pressing the link. A report that they can no longer manage stops only when they press "I'm
   managing: stop this", on the contents page or from the link: being signed in on a tablet says
   nothing about managing, and a parent with dementia may open hers every day. Anyone in the
   circle can say it's a mistake, and everyone is told who did. A reporter the planner stopped
   can't report again for 30 days; a visit never blocks anyone.
6. **Release.** Each person can open what the planner chose for them, with the papers and photos
   kept with it. After a death the plan is kept read-only. An incapacity release opens only entries
   marked for it, to helpers and the executor, and ends when the planner presses "I'm managing:
   make it private again", or after 90 days unless a new, confirmed report from day 60 renews it
   (research 03, section 1.7). Research 03 has her sign-in end it; we ask instead, for the reason
   in step 5, and her answer is one press, never a test: she keeps her rights, and ending it is
   hers. The circle is told either way.
7. **Take back.** A living planner can undo a release after a death: "It's me: take my plan back"
   on the contents page. It needs a sign-in from the last 15 minutes and a press, never a mere
   visit, because someone else may be using her signed-in tablet after a real death
   (`takeBackPlan`, proven in `apps/web/test/release.test.ts`). The plan is private to her again,
   the circle is emailed, and the reporter can't report again for 30 days.

The planner can preview what everyone, one person, or nobody would receive. Entries nobody has
checked are passed on too, so the preview names them "(not yet checked)", and the release email
goes to everyone who receives any entry, checked or not.

**Someone taking advantage of the planner** (research 03, section 5.4). A helper sees nothing in
Money and property for their first 7 days but what they add (`heldBack` in
`@afterword/core/sharing`, applied wherever entries are read). A trusted contact's "I'm worried
about June" sets `plans.paused_until` 14 days out; until then `requireNotPaused()` refuses every
change that widens access (invite, approve, accept, a new role or executor, sharing that
`widens()`, a shorter wait, a letter to a new address), and never one that narrows it. The planner
is told someone is looking out for them, never who. A pause reveals no content. The planner sees
what others did (`server/plan/activity.ts`: changes, an assistant's reads, and anyone else opening
an entry), on a page only they can open and in a weekly email of counts with no content. Removing
someone long in the circle within 30 days of someone new asks the planner first ("Is anyone asking
you to make this change?"), tells the longest-standing trusted contacts the circle changed without
saying who left, and doubles the newcomers' first week (`removeMember`, `newcomersBesides`).

**Silence never releases anything.** "Check on me" (`server/plan/touch.ts`, flows section 18) only
writes: to the planner after the months of silence they chose, then to their circle on day 30 of a
round. Its "I'm fine" link is an HMAC of the plan and the round's start (`fineToken`), stored only
as a hash, the same in each email of a round and dead once the round ends; it takes a press, and
it is a sign of life like "I'm here". The emails carry first names and dates, nothing from the plan.

**Only the planner's own visit to the site is a sign of life.** An assistant answering whoever holds
the planner's Claude or ChatGPT account must never stop a release (`openPlan()` checks
`actor.via === "site"`, proven in `apps/web/test/mcp.test.ts`).

**What to do now, after a death** (`apps/web/src/server/plan/after.ts`). The list is built from
the plan for each reader, from the entries that reader receives, so a task never names an entry
its reader couldn't open. Who took a task on and who marked it done are kept as the task's key
("ssa", or "acct:" and an entry's id) and member ids, never content (`after_tasks`, migration
0014). Only people in the circle, once a plan is passed on after a death; never its planner.

## One door into a plan

Every route, page, server action and connector tool opens a plan through `openPlan()`
(`apps/web/src/server/plan/access.ts`). It needs a live membership (accepted, approved, not removed)
and answers "not found" whether or not the plan exists. It opens the plan key, records the planner's
visit, and returns the viewer that `@afterword/core/sharing` judges every entry against. Inside an
opened plan, an entry, note or file the person may not see answers "not found" too, never an error
page (`orNotFound`, `apps/web/src/server/plan/page.ts`). A few system paths open a key directly
for one job each: the release cron, the email webhook, the note reader, the invitation and
"I'm here" links, and a letter's link (below).

**"Make it count" steps** (`steps.ts`) are content: sealed with the plan's key in their own column
(`items.steps_sealed`), shared as the entry is, logged only as "steps changed" on an entry. Only a
person on the site sets one; an assistant's `get_entry` reads them and no tool writes them.

**A letter's link.** A letter can be emailed to someone outside the circle (`letters.ts`). Only the
planner adds the address, only to a letter, never after a death; the address is sealed with the
plan's key. The email goes out three days after a release on death, never on an incapacity one,
with a link of 32 random bytes made at that moment; only its hash is kept. The link opens that one
letter and its files, read-only, by the hash alone: no session, no membership, nothing else of the
plan. It stops working when the planner takes the plan back (`resetOutside`, in the same
transaction) or the letter is removed. The page is `noindex`, outside `robots.txt`, and the
`same-origin` referrer policy keeps the link from leaking to other sites.

## Signing in

**Emailed codes** (`apps/web/src/server/auth/codes.ts`, `flow.ts`): six numbers, good once for 30
minutes, dead after 5 wrong tries. Only an HMAC of (address, code) is stored. A code belongs to the
browser that asked, so a code asked for elsewhere can't replace it or spend its tries.

Six digits, not eight, because people type the code from a phone's mail app into another window.
Limits count whoever asks, never only the address: a browser that has signed in as this address in
the last 400 days is limited on its own. From any other browser an address gets 12 codes and 10
guesses a day; a network, 30 codes and 60 guesses an hour. Every such guess, right or wrong, is
counted before it is checked, one atomic step per limit (`take()` in `limits.ts`), so guesses sent
all at once can't slip past, and once the limit is reached even the right code waits
(`apps/web/test/signin.test.ts`).

That holds a stranger to about a 1 in 100,000 chance a day at one address (10 guesses at one in a
million), as `codes.ts` says. Every code a stranger asks for is also mailed to the person, so an
attack shows.

**Passkeys** (`passkeys.ts`): user verification required, only Afterword's origin. Adding one needs a
fresh sign-in and is emailed. Once a person has a working passkey, one added in a code sign-in waits
a day, removing a working one needs a passkey sign-in, and every code sign-in is emailed. Each
passkey prompt has its own challenge, good once for its few minutes and kept with the browser that
asked (the sign-in page gives it that asker cookie first). An answer made for another challenge is
refused without spending the live one, so a second tab, or a stale or forged answer, can't stop
the person's own (`passkey-check.ts`).

**Sessions** (`sessions.ts`): the cookie holds 32 random bytes; only their SHA-256 is stored. 30 days
idle, 90 at most, longer than research 03 suggested (section 4.3), because these people sign in
rarely and being asked again is how they lose their way in.

**Fresh sign-in:** a sign-in from the last 15 minutes is needed to change the circle, the release
wait or notes by email, set an own AI key, connect an assistant, add or remove a passkey, take a
plan back after a release, or delete a plan. Changing an entry's sharing doesn't need one: it can
only name people already in the circle, and adding someone does (`sessions.ts`).

**The proxy** (`apps/web/src/proxy.ts`) refuses requests without a live session except its `PUBLIC`
list: public pages, sign-in, invitation, "I'm here" and letter links, the crons (`CRON_SECRET`), the health
probe, Resend's webhook (its own signature), `/mcp` and OAuth's discovery, registration and token
endpoints (their own tokens), as `apps/web/test/proxy.test.ts` checks. Pages check the session
again. Server actions and JSON posts must
come from Afterword's origin. A strict content security policy with a fresh nonce means typed text,
or text a model read, can never run.

**Lost email** (research 03, section 4.2). A printed recovery sheet holds one single-use code,
100 bits from 32 unconfusable characters, stored only as an HMAC with the code secret
(`server/auth/recovery.ts`). Using it needs the new address proved with a mailed code in the same
browser; it spends the code in the same transaction that moves the account, ends every session,
and mails the old address and the trusted contacts of the person's plans (NIST: recovery "SHALL
cause a notification"). Guesses are limited per network and overall.

## Never stored

No field asks for a password, PIN, full Social Security, card or account number, or recovery phrase
(research 03, section 3.1). `findSecrets()` (`packages/core/src/sensitive.ts`) spots them.
`neverKept()` picks out the three that are never saved, by anyone, on any path: a full Social
Security number, a full card number and a recovery phrase. `addItem` and `updateItem`
(`apps/web/src/server/plan/items.ts`) refuse them.

- **On the site** it names them before saving. A password, PIN, security answer or backup codes may
  be a mistake, so the person may still choose "Save it as it is". A full Social Security or card
  number or a recovery phrase has no such choice: "Change it below: Afterword can't keep this one."
- **From an assistant**, `add_entries` and `change_entry` refuse every kind of secret and say why.
- **In notes**, every line that looks like a secret is replaced before the note is kept, and the
  reading drops any value that looks like one. A suggestion is refused if a secret is typed into it.
- **Papers and photos kept with an entry** are never read, so nothing checks them. The form asks
  people not to add anything that shows a password or a full card or account number.

## Notes and email intake

A note (photo, PDF, typed text or email) is read into suggestions a person checks
(`apps/web/src/server/plan/notes.ts`). Files are told apart by their bytes, never their name. The
planner sees every note; others see their own. Notes and their files are deleted 30 days after they
arrive.

**Notes by email** (`notes-email.ts`): the planner gives the plan its own address and chooses who may
send, only them or also their helpers.

- The webhook must carry Resend's Svix signature (HMAC over the raw body, within five minutes,
  constant time) and is handled once. Only addresses Afterword issued count.
- **The trust gate** (`trustGate`, `packages/core/src/email.ts`): an allowed sender, DKIM passed,
  and neither SPF nor DMARC failed (DMARC needn't pass: Gmail's policy is "none"). Anything else is
  held for the planner and never replied to.
- Hidden elements, comments, code and invisible characters are dropped before anything is kept.
- **A Resend team of Afterword's own.** Any full-access key on a team reads all its mail, and the
  shared team's key sits in other projects. `tools/env.mjs` and `tools/inbound-setup.mjs` refuse the
  shared key. Until the owner makes the team, the webhook answers 404.

## The AI reader

**The model reads; the person confirms.** Nothing enters the plan until a person keeps a suggestion.
The answer is untrusted (`checkReading`, `packages/core/src/reading.ts`): kinds and fields must
exist, values are cleaned, secrets dropped.

**Uploaded content is data, never instructions.** The model gets no tools, answers in a fixed shape
with entry fields only (never people, sharing or release), and is told to ignore instructions in
the note (research 03, section 7.4).

**Own key:** a planner may read notes with their own Anthropic or OpenAI key (`own-key.ts`), checked
with one call, sealed with the master key bound to its owner, shown only as its last four
characters, never logged.

## Logging

`afterword.events` (`apps/web/src/server/events.ts`) records who did what, in which plan, through
the site, an assistant or Afterword itself. The app's database role can add and read rows, never
change or delete them; only deleting a plan removes its rows, with the plan (`erase_plan`). One
event with no link to the plan records that it happened. Details carry ids, kinds, field names and
counts, never content. Sign-in events carry a masked address and an IP prefix. An assistant's reads
record the tool name only.

## Monitoring

Overlook (`apps/web/src/server/overlook.ts`) gets failures (where, and the error's message) and a
heartbeat from each cron, never whose request it was or anything from a plan. Visits are counted by
Overlook's cookieless script on public pages only (`apps/web/src/components/VisitCount.tsx`).

## Paying

Admission (admission.sh, the owner's billing service, `apps/web/src/server/billing.ts`) knows a
person only by their user id, and Stripe Checkout gets their email to prefill. Neither sees
anything in a plan: limits are checked with counts Afterword sends (people in the circle, letters,
megabytes, pages read). A limit only stops adding past it; nothing is hidden or deleted when a
payment stops, and release never asks about payment. The key is a server setting; tests never
reach Admission (`test/setup.ts`).

## Known limits and open risks

- **A stranger can use up an address's guesses.** After 10 in a day, any browser that hasn't
  signed in as that address before must wait to enter a code, until the day's window ends. A
  browser that has, or a passkey, still works.
- **One person can release a plan** when nobody else could confirm. For a death they must give an
  obituary link or a funeral home's name, which nobody checks; the doubled wait and the planner's
  emails are the real check. An incapacity report from one person needs nothing more.
- **Warnings are email only,** with no text, call or letter. Reminders stop 6 days after the
  confirmation (or after the report, when nobody could confirm), so with a 14- or 30-day wait, or
  a doubled one, a release can come a week or more after the last email.
- **Whoever can read the planner's email can sign in as her.** After a death release that includes
  taking the plan back, which closes it to the people it was passed to and lets it be changed
  again. The circle is emailed when it happens.
- **Not built from research 03:** a 7-day hold on every widening change (the trusted contact's
  pause and a helper's first week stand in for it), session signals, a second channel for recipients, a hash-chained log, and
  any page that shows the log.
- **No page deletes an account;** the privacy page says to write to privacy@afterword.diy. A plan
  can't be deleted here once it was passed on after a death; the executor asks instead.
- **A daily database backup keeps a deleted plan readable** to whoever holds it and the master key,
  until the backup is replaced.
- **The master key is a server setting,** not a key service (research 03, section 2.2). Production
  settings plus the database read every plan.
- **Readable metadata** includes each file's SHA-256, which can confirm a guessed file. Papers kept
  with an entry keep theirs for as long as the file is kept.
- **The trust gate trusts Resend's verdicts.** If its DKIM "pass" doesn't mean the From domain
  signed, a sender whose domain's DMARC reads gray could be spoofed. Unverified.
- **Received mail stays at Resend** under its retention; Afterword never deletes it there.
- **Photos and PDFs in notes keep their secrets** until deleted at 30 days, and go to the model as
  they are.
- **Papers and photos kept with an entry are never checked for secrets,** and stay until someone
  removes them.
- **"Sign out everywhere else" leaves assistants connected.**
- **Error messages to Overlook aren't scrubbed;** nothing checks they carry no content.
