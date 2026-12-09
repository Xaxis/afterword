# The circle

The planner invites the people who help now and receive later; only the planner decides who is in.

<!-- covers: page:/plan/[id]/circle, page:/plan/[id]/circle/invite, page:/plan/[id]/circle/[member], page:/invite/[token] -->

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

## How to reach it

- Contents page -> "See or change your circle" (planner) or "See the circle" (`/plan/<id>/circle`)
  -> the invite form (`/plan/<id>/circle/invite`); each person's page from the list.
- The link in the invitation mail.

## How to check it

Static: `test/plan.test.ts` (invite, accept, roles), `test/release.test.ts` and `test/mcp.test.ts`
build circles with `invite` + `acceptInvitation`.

Runtime (from `apps/web`, after `scripts/demo.ts $PORT`):

```sh
for f in circle invite contents-helper contents-trusted; do
  ~/.claude/claude-core/bin/heavy pnpm exec tsx --env-file=../../.env scripts/shots.ts $PORT $f; done
ls -t ../../.local/mail-$PORT/*.json | head -3 | xargs grep -l '/invite/' | head -1
```

Proves it when: the circle page lists Margaret (planner), Sarah (daughter, helper) and Tom (son,
trusted contact, executor); the invite form shows both roles explained in words; Sarah's contents
page shows what helpers see and Tom's only what the circle receives, with no "Add" anywhere for
Tom; an invitation mail in `.local/mail-$PORT` holds an `/invite/` link (demo.ts sent them).

## Gotchas

- Inviting, approving and removing need a sign-in from the last 15 minutes; a stale session gets
  "please sign in again first".
- An invitation link works once and expires; accepting with a different address than the one
  invited is refused.
- The circle can't change after a death release.
