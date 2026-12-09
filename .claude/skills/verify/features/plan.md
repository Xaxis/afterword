# The plan

A planner writes down what their family will need, chapter by chapter, and decides who sees each
entry now and who receives it later.

<!-- covers: page:/plans, page:/plans/new, page:/plan/[id], page:/plan/[id]/welcome, page:/plan/[id]/next, page:/plan/[id]/s/[section], page:/plan/[id]/add/[kind], page:/plan/[id]/e/[item], page:/plan/[id]/e/[item]/edit, page:/plan/[id]/e/[item]/share, page:/plan/[id]/removed, page:/plan/[id]/print -->

## Sub-features

- plans, new, welcome: the plans a person is in (theirs first); starting one; the first visit.
- contents (`/plan/[id]`): progress through the essentials in words, "Carry on" to the next
  missing one, entries that need checking (added by an assistant or from a note) with links,
  notes waiting, the circle, and a report waiting (for helpers).
- next: the guided start, one question per essential ("Do you have a bank account?"), with
  "I don't have one" (skip).
- chapter (`s/[section]`), add (`add/[kind]`), entry (`e/[item]`), edit, share: entries by kind;
  fields from the taxonomy (packages/core/src/taxonomy.ts); secrets refused before saving
  (`findSecrets`); sharing (now: me, helpers or circle; after: circle, executor, chosen people or
  nobody; incapacity yes or no) set by the planner only.
- needs checking: an entry an assistant added or changed shows "This needs checking" with
  "It's right" (one press, `checkItem`, people only) and "Change something".
- removed: entries removed in the last 30 days, with "Bring it back".
- print: the whole plan as a book, for paper.

## How to reach it

- Header "Your plans" -> a plan -> its contents; chapter titles; "Carry on"; each entry's page.
- Contents page, under "Also": "Print the plan, or save it as a PDF" (`/plan/<id>/print`),
  "Things removed in the last 30 days" (`/plan/<id>/removed`).

## How to check it

Static: `test/plan.test.ts` (adding, sharing, secrets, removing), `test/mcp.test.ts` (drafts,
`checkItem` refuses an assistant), `pnpm typecheck`.

Runtime (from `apps/web`):

```sh
~/.claude/claude-core/bin/heavy pnpm exec tsx --env-file=../../.env scripts/flow-check.ts $PORT
~/.claude/claude-core/bin/heavy pnpm exec tsx --env-file=../../.env scripts/connector-check.ts $PORT
for f in contents chapter entry next print; do
  ~/.claude/claude-core/bin/heavy pnpm exec tsx --env-file=../../.env scripts/shots.ts $PORT $f; done
```

Proves it when: flow-check prints `flow check passed` (a new person signs up, starts a plan,
answers the first question and finds the entry on the contents page, and a typed password is
caught before saving); connector-check's last two steps show Claude's entry listed under "needs
checking" on Margaret's contents page, "It's right" marking it checked, and the list empty after;
the screenshots of contents, a chapter and an entry read well at 390 and 1280 wide.

## Gotchas

- Every page opens the plan through `pagePlan()` -> `openPlan()`. A page that reads rows another
  way is a bug, whatever it shows.
- Only the planner opening a page on the site counts as a sign of life (it stops a waiting
  report). An assistant's call never does.
- After a death release the plan is read-only: edit, share, add and remove are gone.
- A kind that holds one entry (funeral wishes) updates the one there instead of adding another.
