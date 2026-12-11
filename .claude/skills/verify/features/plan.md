# The plan

A planner writes down what their family will need, chapter by chapter, and decides who sees each
entry now and who receives it later.

<!-- covers: page:/plans, page:/plans/new, page:/plan/[id], page:/plan/[id]/welcome, page:/plan/[id]/next, page:/plan/[id]/count, page:/plan/[id]/s/[section], page:/plan/[id]/add/[kind], page:/plan/[id]/e/[item], page:/plan/[id]/e/[item]/edit, page:/plan/[id]/e/[item]/share, page:/plan/[id]/s/[section]/share, page:/plan/[id]/removed, page:/plan/[id]/print, page:/plan/[id]/delete, api:GET /plan/[id]/e/[item]/file/[file], api:GET /plan/[id]/download -->

## Sub-features

- plans, new, welcome: the plans a person is in (theirs first); starting one; the first visit.
  `/plans/new?for=someone` starts a plan for someone else (`createPlanFor`): the plan is theirs,
  its planner's seat held for their address (`planner_user_id` null, `OpenPlan.settingUp`), the
  starter its first helper, who answers the guided questions ("A question for June") and invites
  helpers without a yes; "When June is ready" on the contents page sends the takeover email
  (`inviteToTakeOver`), and "Use a different address for June" corrects where it goes, saying why
  it must be hers (`changeTakeOverEmail`: not the starter's own, the old invitation stops working,
  refused once taken over); `/invite/<token>` then offers "Take over my plan" (`takeOver`), landing
  on `?yours=1`. `scripts/for-someone-check.ts $PORT` drives it all, a corrected address included;
  `test/started-for.test.ts` holds the rules (no report, trusted contacts wait, a second own plan
  refused, the address corrected).
- before it can reach the family (`readiness`, server/plan/ready.ts): a planner's contents card
  listing a missing executor (suggested from the will entry's "Executor named in it"), fewer than
  two trusted contacts, and entries that would reach nobody; `test/ready.test.ts`.
  Someone with no plan and no invitation goes from `/plans` straight to `/plans/new`.
  `scripts/first-visit.ts $PORT` walks a first visit on a phone (WIDTH=1280 for a computer) and
  shoots every screen in order into `.local/shots/first/`: read them as a newcomer would.
- contents (`/plan/[id]`): progress through the essentials in words, "Carry on" to the next
  missing one, entries that need checking (added by an assistant or from a note) with links,
  notes waiting, the circle, and a report waiting (for helpers). Its "Make it count" card names
  each kind once ("Bank accounts (11)", "Next for each: ...", at most 5 kinds) and links to
  `count`; the 25 essentials are folded into a `<details>` ("See all 25") under a one-line count.
- make it count (`count`, `entrySteps` in server/plan/steps.ts): every entry with a pathway that
  this person can see, by kind in chapter order, each with "N of M steps done" and its next step
  (said once for the kind when all share it), and the not-legal-advice notice. In the plan's
  left-hand navigation. Anyone in the plan may open it; each entry follows its own sharing.
- next: the guided start, one question per essential ("Do you have a bank account?"), with "This
  doesn't apply to me", "I'm not sure" (kept as "Not sure yet: to find out", `skips.unsure`,
  migration 0007; never counted as done), "Come back to this later" and "Stop for today" (back to
  the contents: "That's plenty for today... Next time, we'll pick up at ..."). Planner only. A
  kind's `answers` limits the ways of not answering ("me" has none; certificate, id_document,
  contact and care_wishes only "I'm not sure"), and `setSkipped` refuses the rest (`bad_answer`).
  After a save: "Saved." and the kind's `kept`. Once one answer is pressed the others rest
  (`OneAnswer`, `.answering`). The first form ("me") starts with the plan's name filled in.
- still right: "It's still right" on an entry (`markReviewed`, people on the site only) sets
  `items.reviewed_at` without changing the entry; the contents page lists entries untouched for
  365 days under "Worth a look again" (`lastLooked`, `LOOK_AGAIN_DAYS`).
- chapter (`s/[section]`), add (`add/[kind]`), entry (`e/[item]`), edit, share: entries by kind;
  fields from the taxonomy (packages/core/src/taxonomy.ts); secrets refused before saving
  (`findSecrets`); sharing (now: me, helpers or circle; after: circle, executor, chosen people or
  nobody; incapacity yes or no) set by the planner only. A chapter groups its kinds as "Written
  down", "Still to answer" (essentials) and "You could also add". "Who sees this chapter"
  (`s/[section]/share`, planner only) sets every entry of the chapter at once (`shareSection`);
  each entry can still differ after. Changing only who sees an entry never marks it checked.
- needs checking: an entry an assistant added or changed shows "This needs checking" with
  "It's right" (one press, `checkItem`, people only) and "Change something".
- papers and photos (`e/[item]`, "Papers and photos"): photos (shrunk on the device) and PDFs
  kept with an entry, each sealed with its own key; they follow the entry's sharing and release.
  each a tile with "Open", "Save" (named "Save a copy of ..." for screen readers, `file/[file]?download=1`), "Remove" then "Bring it back" for 30 days.
  20 per entry, 4 MB each, 100 MB per plan. The print lists their names; the connector's
  `get_entry` lists them as `papers_kept_with_it` (names only).
- not found: an entry, note or file this person may not see answers 404 (`orNotFound` in
  `server/plan/page.ts`), never an error page.
- removed: entries removed in the last 30 days, with "Bring it back".
- print: the whole plan as a book, for paper.
- download (`/plan/[id]/download`, contents "Also" -> "Download everything" or "Download what you
  can see"): fresh sign-in; one ZIP, streamed (`server/zip.ts`, store-only), with `plan.html` (opens
  offline in any browser), `README.txt` and `papers/` holding each entry's files; only what this
  person may see; logged as `plan.downloaded`. File names keep apostrophes (`disposition` in
  `server/http.ts`).
- delete (`/plan/[id]/delete`, contents "Also" -> "Delete this plan", planner only, never after a
  death release): fresh sign-in, a tick, "Delete my plan for good". Deletes stored files, then
  `afterword.erase_plan` (rows, history and the plan's key); the circle is mailed; lands on
  `/plans?deleted=1`.
- secrets: a full SSN, card number or recovery phrase is never saved, on any path (`neverKept`
  in packages/core/src/sensitive.ts); passwords, PINs and the like warn, with "Save it as it is".

## How to reach it

- Header "Your plans" -> a plan -> its contents; chapter titles; "Carry on"; each entry's page.
- Contents page, in the "More" card: "Print it, or save a PDF" (`/plan/<id>/print`),
  "Removed in the last 30 days" (`/plan/<id>/removed`).

## How to check it

Static: `test/steps.test.ts` ("Make it count" steps: sealed, people only, optional steps only,
never after a death; `entrySteps` counts in chapter order and only what the reader can see), `packages/core/test/pathway.test.ts` (pathways on real kinds, no claim of
validity, step parsing), `test/plan.test.ts` (adding, sharing, secrets, removing), `test/sharing.test.ts` (a
whole chapter at once, planner only, never after a death; a sharing change keeps "needs checking"), `test/mcp.test.ts` (drafts,
`checkItem` refuses an assistant, `change_entry` refuses secrets), `test/export.test.ts` (a real ZIP, papers byte for byte, escaped
text, a helper's archive without what isn't shared), `test/erase.test.ts` (nothing
left: rows, history, stored bytes; planner and fresh only), `test/entry-files.test.ts` (sealed at rest, photos and PDFs
only, who may see and change, removal and the sweep, passed on at a death), `pnpm typecheck`.

Runtime (from `apps/web`):

```sh
~/.claude/claude-core/bin/heavy pnpm exec tsx --env-file=../../.env scripts/flow-check.ts $PORT
~/.claude/claude-core/bin/heavy pnpm exec tsx --env-file=../../.env scripts/connector-check.ts $PORT
~/.claude/claude-core/bin/heavy pnpm exec tsx --env-file=../../.env scripts/files-check.ts $PORT
~/.claude/claude-core/bin/heavy pnpm exec tsx --env-file=../../.env scripts/delete-check.ts $PORT
~/.claude/claude-core/bin/heavy pnpm exec tsx --env-file=../../.env scripts/export-check.ts $PORT
~/.claude/claude-core/bin/heavy pnpm exec tsx --env-file=../../.env scripts/sharing-check.ts $PORT
~/.claude/claude-core/bin/heavy pnpm exec tsx --env-file=../../.env scripts/pathway-check.ts $PORT
~/.claude/claude-core/bin/heavy pnpm exec tsx --env-file=../../.env scripts/answers-check.ts $PORT
for f in contents chapter entry next print; do
  ~/.claude/claude-core/bin/heavy pnpm exec tsx --env-file=../../.env scripts/shots.ts $PORT $f; done
```

Proves it when: answers-check prints `answers check passed` (a throwaway plan's first question
answered "I'm not sure" moves on and shows as "Not sure yet: to find out" and in its chapter; a
doctor last changed 400 days ago is under "Worth a look again" until "It's still right"; it erases
its plan); pathway-check prints `pathway check passed` (a throwaway plan's will shows its
next step on the front page; the essentials stay folded until "See all 25"; "See every step" opens
`/plan/<id>/count` with "0 of 7 steps done", and after "Done" it reads "1 of 7 steps done"
(`.local/shots/pathway-count.png`); on the will's page "Done" on "Sign it at the end" reads back as "You marked
this done on ..." and "Not done after all" takes it back; the not-legal-advice notice and its help
links show; "Which state do you live in?" set to Texas shows "The rule in Texas" with "Each witness must be at
least 14." and its "Texas law, Estates Code 251.051" source link, and changed to Alabama shows "We
haven't confirmed Alabama's rule for this yet."; `.local/shots/pathway-state.png` is that step); sharing-check prints `sharing check passed` (a throwaway plan's money chapter set
to "Everyone in my circle" in one save, both entries changed, a doctor elsewhere untouched; it
erases its plan); flow-check prints `flow check passed` (a new person signs up, starts a plan,
answers the first question and finds the entry on the contents page, and a typed password is
caught before saving); connector-check's last two steps show Claude's entry listed under "needs
checking" on Margaret's contents page, "It's right" marking it checked, and the list empty after;
export-check prints `export check passed` (the browser saves "Margaret's plan, <date>.zip",
Python's zipfile reads it whole, and plan.html opens offline from the disk); delete-check prints
`delete check passed` (a throwaway planner deletes their plan; its address
then answers 404); files-check prints `files check passed` (at both widths the picker says "Nothing chosen yet.",
then "Chosen: ..." (`.local/shots/files-chosen-*.png`), and is empty again after; a photo is shrunk to 2000px, kept, shown,
saved as an attachment, removed and brought back; Tom gets 404 for the entry and its file);
the screenshots of contents, a chapter and an entry read well at 390 and 1280 wide.

## Gotchas

- If a page fails with "<name> is not a function" right after you add an export to a server module,
  restart your dev server: Turbopack kept a stale copy of the module once (2026-12-10).
- A visually hidden span inside a button gives Chrome an accessible name with a space before it
  ("Done : Sign it at the end"): match such buttons in checks with a pattern, not exact text.

- Every page opens the plan through `pagePlan()` -> `openPlan()`. A page that reads rows another
  way is a bug, whatever it shows.
- Only the planner opening a page on the site counts as a sign of life (it stops a waiting
  report). An assistant's call never does.
- After a death release the plan is read-only: edit, share, add and remove are gone.
- A kind that holds one entry (funeral wishes) updates the one there instead of adding another.
