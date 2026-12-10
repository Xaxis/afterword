# The circle

The planner invites the people who help now and receive later; only the planner decides who is in.

<!-- covers: page:/plan/[id]/circle, page:/plan/[id]/circle/invite, page:/plan/[id]/circle/[member], page:/invite/[token], page:/plan/[id]/worried, page:/plan/[id]/activity, page:/plan/[id]/circle/[member]/remove -->

## Sub-features

- circle: everyone in the plan by name, relationship, role (planner, helper, trusted contact),
  executor, and status (joined, invited, waiting for a yes, expired).
- invite: the planner (fresh sign-in) invites by name and email as a helper or trusted contact;
  the invitation mail carries a one-time `/invite/<token>` link. A helper may suggest someone,
  who then waits for the planner's yes.
- member: change role, relationship or executor; resend; remove (planner only, fresh sign-in).
- accept (`/invite/[token]`): the invited person signs in (with the address invited) and joins.
- what each role sees: helpers read and change what's shared with helpers; trusted contacts read
  what's shared with the circle and change nothing; everyone sees names, never other people's
  addresses (trusted contacts see only names).
- a helper's first week (`SETTLING_DAYS` in `@afterword/core/sharing`, applied in `items.ts`
  through `canSeeEntry`/`canEditEntry`): for 7 days from accepting, a helper sees nothing in Money
  and property but what they added; the contents page and that chapter say until when
  (`OpenPlan.settlingUntil`). Trusted contacts and releases are unaffected.
- worried (`/plan/[id]/worried`, trusted contacts only; `server/plan/safeguards.ts`, migration
  0010): "I'm worried about June" in the contents page's "More" pauses, for 14 days
  (`plans.paused_until`), every change that widens access: inviting, approving, accepting an
  invitation, a new role or executor, sharing that `widens()`, a shorter wait, a letter to a new
  address (`requireNotPaused`, 409 `paused`). Narrowing never waits. The planner is emailed
  "Someone in your circle is looking out for you" (never who) and sees a notice; other trusted
  contacts get "Tom is worried about June". Any trusted contact can "End the pause". The page
  gives 911, the Eldercare Locator's number as a call link, and its website.
- the isolation check (`/plan/[id]/circle/[member]/remove`; `newcomersBesides` and
  `removeMember(..., { checked })` in circle.ts, migration 0012): removing someone in the circle
  30 days or more while someone else joined in the last 30 days answers 409 `check_first`, and
  "Remove from the circle" lands on "Before you remove Tom": "Is anyone asking you to make this
  change?", the Eldercare Locator's number, primary "Keep Tom in my circle", secondary "Yes,
  remove Tom". Afterwards the trusted contacts there 30 days or more get "June changed who is in
  their circle" (never who), and the newcomers' first stretch becomes 14 days
  (`members.settle_days`). Never blocks; never asks when nobody is new or the one leaving is new.
- what others have done (`/plan/[id]/activity`, planner only, "More" on the contents page;
  `server/plan/activity.ts`, migration 0011): the last 30 days of what people in the circle and
  assistants did, by day, in sentences ("Sarah Ellis looked at Doctor: Dr. Lee, 3 times"). A
  non-planner opening an entry on the site is recorded as `item.viewed`, at most once an hour per
  entry; the planner's own doings and anything about a pause are never listed. The maintain cron
  emails the planner "What happened in your plan this week" in counts only ("Sarah Ellis joined
  your circle, looked at 1 entry and made 1 change.") in weeks when someone else did something
  (`plans.digest_sent_at`).

## How to reach it

- Contents page -> "Change your circle" (planner) or "See the circle" (`/plan/<id>/circle`); while
  the planner is alone in the circle the button is "Invite someone" (`/plan/<id>/circle/invite`)
- `scripts/circle-visit.ts $PORT` walks the circle's first visit on a phone: the planner invites a
  helper and a trusted contact through the pages, and each opens the email, signs up from it,
  accepts and looks around; every email and screen is shot in order into `.local/shots/circle/`.
  Read them as the invited would: the welcome says what their role asks of them, and nothing
  speaks to them as if they were the planner.
  -> the invite form (`/plan/<id>/circle/invite`); each person's page from the list.
- The link in the invitation mail.

## How to check it

Static: `test/plan.test.ts` (invite, accept, roles), `test/release.test.ts` and `test/mcp.test.ts`
build circles with `invite` + `acceptInvitation`; `test/safeguards.test.ts` (a helper's first week:
money hidden but what they add, seen after 8 days, trusted unaffected; the pause: every widening
change refused, narrowing goes through, who is told what, trusted only, joining held, runs out);
`packages/core/test/sharing.test.ts` (`widens`, `canSeeEntry`); `test/activity.test.ts` (views
recorded once an hour and never the planner's, the page planner-only and silent on pauses, the
weekly note in counts with nothing from the plan, and none in a quiet week); the isolation check in
`test/safeguards.test.ts` (asks first, nothing changes until then, the longest-standing told and
never who, the newcomer's 14 days; never asks when nobody or only the leaver is new).

Runtime (from `apps/web`, after `scripts/demo.ts $PORT`):

```sh
for f in circle invite contents-helper contents-trusted; do
  ~/.claude/claude-core/bin/heavy pnpm exec tsx --env-file=../../.env scripts/shots.ts $PORT $f; done
ls -t ../../.local/mail-$PORT/*.json | head -3 | xargs grep -l '/invite/' | head -1
~/.claude/claude-core/bin/heavy pnpm exec tsx --env-file=../../.env scripts/safeguards-check.ts $PORT
```

Proves it when: the circle page lists Margaret (planner), Sarah (daughter, helper) and Tom (son,
trusted contact, executor); the invite form shows both roles explained in words; Sarah's contents
page shows what helpers see and Tom's only what the circle receives, with no "Add" anywhere for
Tom; an invitation mail in `.local/mail-$PORT` holds an `/invite/` link (demo.ts sent them);
safeguards-check prints `safeguards check passed` (a throwaway plan: Sarah, a helper since today,
is told money and property shows after her first week and doesn't see the bank account shared
with everyone; Tom presses "I'm worried about June" and pauses changes; June sees "Someone in your
circle is looking out for you", a 3-day wait is refused and a 14-day one saved; Tom ends the
pause; June opens "What others have done" and sees Sarah looked at the doctor and nothing about
the pause; June removes Tom, there for months, the day Sarah joined, sees "Before you remove Tom
Okafor" with Tom still in, and "Yes, remove Tom Okafor" removes him;
`.local/shots/safeguards-*.png`; it erases its plan).

## Gotchas

- Inviting, approving and removing need a sign-in from the last 15 minutes; a stale session gets
  "please sign in again first".
- An invitation link works once and expires; accepting with a different address than the one
  invited is refused.
- The circle can't change after a death release.
- A helper who joined in the last 7 days doesn't see money entries: a check that has a new helper
  look at the money chapter must backdate `members.accepted_at` (as `test/sharing.test.ts` does).
