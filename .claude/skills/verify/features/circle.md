# The circle

The planner invites the people who help now and receive later; only the planner decides who is in.

<!-- covers: page:/plan/[id]/circle, page:/plan/[id]/circle/invite, page:/plan/[id]/circle/[member], page:/invite/[token], page:/plan/[id]/worried -->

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

## How to reach it

- Contents page -> "Change your circle" (planner) or "See the circle" (`/plan/<id>/circle`)
  -> the invite form (`/plan/<id>/circle/invite`); each person's page from the list.
- The link in the invitation mail.

## How to check it

Static: `test/plan.test.ts` (invite, accept, roles), `test/release.test.ts` and `test/mcp.test.ts`
build circles with `invite` + `acceptInvitation`; `test/safeguards.test.ts` (a helper's first week:
money hidden but what they add, seen after 8 days, trusted unaffected; the pause: every widening
change refused, narrowing goes through, who is told what, trusted only, joining held, runs out);
`packages/core/test/sharing.test.ts` (`widens`, `canSeeEntry`).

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
pause; `.local/shots/safeguards-*.png`; it erases its plan).

## Gotchas

- Inviting, approving and removing need a sign-in from the last 15 minutes; a stale session gets
  "please sign in again first".
- An invitation link works once and expires; accepting with a different address than the one
  invited is refused.
- The circle can't change after a death release.
- A helper who joined in the last 7 days doesn't see money entries: a check that has a new helper
  look at the money chapter must backdate `members.accepted_at` (as `test/sharing.test.ts` does).
