# Design direction

Afterword should look and read like a well-made book kept for a family. First the checklist every
screen is held to, then the direction behind it. **[02]** is
`docs/research/02-users-and-emotional-design.md` and **[07]** is
`docs/research/07-craft-and-identity.md`. Values come from `apps/web/src/app/globals.css`.

## The checklist

Run it on every screen you add or change, at 390px and 1280px wide, with light and dark pages.
Each line can be checked on a screenshot or in the code.

1. **Type size.** Body text 20px (1.25rem), 19px (1.1875rem) under 640px. Nothing on screen
   under 17px (1.0625rem). Sizes in rem only: no `text-xs`, `text-sm`, `text-base`, no px font
   sizes. [02 rule 1; 07 §2.2]
2. **Reading column.** Running text no wider than the 42rem column (about 70 characters), line
   height at least 1.5, left-aligned. At 390px no heading wraps past four lines. [02 rule 2]
3. **Contrast.** Text only in `ink`, `ink-soft`, blue-black (`press`) or `oxblood`, on `paper`,
   `paper-deep` or `field`. Those pairs are all 7:1 or better. Control edges and focus rings 3:1 or
   better. No opacity, grey or tint on words someone must read. [02 rule 3; 07 §3]
4. **One primary action.** At most one blue filled button on the screen (`className="button"`
   with no modifier, or `<Submit>` with no `kind`). Everything else is a secondary button or a
   link. [02 rule 10; 07 §4.4]
5. **Oxblood means stop.** Oxblood (`button-warning`, `link-button-warning`, `text-oxblood`) only
   for problems and for removing, deleting, disconnecting or leaving. Never for a safe choice,
   never for "needs checking". [07 §3.1]
6. **Targets.** Primary buttons 60px tall, secondary buttons and inputs 52px, choice rows 48px with
   32px boxes. A link that stands on its own line (Change, Cancel, a back link, navigation, a list
   of links) is a control: 48px tall, 8px apart. Give it `.tap`, or put `.taps` on its list or nav.
   A link inside a sentence is not. [02 §1.3, rule 6]
7. **Labels always visible.** Every field has a `.label` above it, a `.hint` between label and box
   when needed, and its error above the box. No `placeholder`, no floating labels. Radios and
   checkboxes sit inside their label (`.choice`), grouped in a fieldset with a legend. [02 rule 16;
   07 §4.3]
8. **Words on every control.** No icon-only buttons, no icon library. A glyph (←, →, ✓) only next
   to a word. [02 §1.4; 07 "Iconography"]
9. **Status in words.** Every state is a word: "Started", "Done", "Needs checking", "Saved."
   Never a colored dot, a bare tick, a percentage or a ring. Say only what's true for this reader
   and what is there, never what is left: no "to go", and no "Not started" to someone who can't see
   the whole plan. [02 rules 4 and 31; 07 §4.2]
10. **Errors that help.** A failed form shows the "There is a problem" box at the top (it takes
    focus and links to the field), the same message above the field and tied to it with
    `aria-describedby`, and a 3px oxblood border on the box. The message says what to do, without
    "please". [07 §4.3; 02 rule 20]
11. **Plain words.** Nothing from the "Say instead" table below. Death is named. No exclamation
    marks. No em dashes: `node tools/no-em-dash.mjs` prints nothing. [02 §6.3; 07 §5.4]
12. **Busy and done.** A button that saves says what it is doing while it works
    (`busy="Sending…"`, never a vague "One moment…"), keeps its full contrast meanwhile, and can't
    be pressed twice. The result ("Saved.") stays on the page until the next action. No toasts that
    vanish. [02 rule 15; 07 §4.4]
13. **Keyboard.** First Tab shows "Skip to the page". Every control then shows the 3px ink ring,
    never hidden behind anything. [02 rule 9; 07 §4.5]
14. **Dark pages.** With "Dark pages" chosen in Settings the screen still reads, and no component
    hard-codes a color (no hex, `bg-white`, `text-black` or Tailwind greys). [07 §3.4]
15. **Nothing that looks like a template.** No gradients, glass, glows, soft shadows or corners
    over 3px. No hero over a grid of cards, no stat banner, no badge or capitals label over a
    heading, no colored stripe on a box. No emoji, stock icons, illustrations or photos of people.
    Rules and space separate things; the only two boxes are `.inset` and `.problem`. [07 §1.1,
    "Do / don't" 18 to 24]
16. **Both widths, read.** The 390px and 1280px PNGs have been opened and read: nothing overlaps,
    nothing scrolls sideways, rows and leaders line up. [CLAUDE.md, "Look at the pages"]

## The idea

An afterword is the part of a book written after the main text, looking back. The product takes
that literally. A plan opens on a **contents page**: numbered chapters ("1 About me", "5 Money and
property"), a dotted leader, and the state of each chapter in a word on the right ("Done",
"Started", or nothing yet). On a phone the word sits under the title, so a long title can wrap. Chapters open
with a small-caps running head ("Chapter 5"), a large title and a 2px ink rule. Entries read like a
ledger: the question on the left, the answer on the right, a "Change" link per row. [07 §4.1, §4.2]

The tone is warm and calm, like a careful librarian. Never cheerful-corporate (no confetti, no
"You're all set!") and never morbid (no candles, doves or funeral styling). Most of the time she is
writing down a doctor's number; match the task in front of her, not the subject behind it.
[02 §6.1; 07 §6]

The screens today: cream paper, near-black ink, Literata headings, one blue-black button with a
darker bottom edge, underlined links, a hairline under the header, an oxblood leaf before
"Afterword", and a colophon in the footer. No pictures of our own anywhere: the only images are her
own photos of notes and of the papers kept with an entry.

## Typography

Two families with two jobs. **Literata** is for reading: body, headings, letters, the printed
plan. **Atkinson Hyperlegible Next** is for doing: labels, typed text, buttons, navigation,
status. It keeps O and 0, 1 and l apart, which matters when she copies an account ending from
paper. **Atkinson Hyperlegible Mono** sets codes and account endings (`.code`). Serif says "read
this"; sans says "you can act on this". [07 §2.4, §2.5]

At 20px both clear the 9.4px x-height floor for older readers, hence 20px body. [07 §2.2; 02 §2.2]

| Name | Size | Line height | Face and weight | Use |
|---|---|---|---|---|
| `text-title` | 3rem (48px) | 1.1 | Literata 500 | Home page only (56px from 640px) |
| `text-h1` | 2.5rem (40px) | 1.15 | Literata 500 | One per page |
| `text-h2` | 1.75rem (28px) | 1.25 | Literata 600 | Sections |
| `text-h3` | 1.375rem (22px) | 1.35 | Literata 700 | Sub-sections |
| `text-lead` | 1.5rem (24px) | 1.5 | Literata 400 | The paragraph under a title |
| body | 1.25rem (20px), 1.1875rem (19px) under 640px | 1.6 | Literata 400 | Running text |
| `.label` | 1.25rem (20px) | 1.4 | Atkinson 700 | Field labels, legends |
| `.input` | 1.25rem (20px) | 1.4 | Atkinson 400 | Typed text, lining tabular figures |
| `.button` | 1.1875rem (19px) | 1.2 | Atkinson 700 | Buttons, sentence case |
| `.hint`, `.note` | 1.125rem (18px) | 1.5, 1.55 | Atkinson / Literata, `ink-soft` | Hints, notes, captions |
| `.running` | 1.125rem (18px) | | Literata 500 small caps | Running head over a title |
| `text-meta` | 1.0625rem (17px) | 1.4 | Atkinson 600 | Status words, footer links: the floor |

Headings keep their size on phones ([07] proposed 36px titles and 32px h1 there; not built), so
keep titles short. Prefer the named sizes over `text-[1.125rem]` and the like.

## Color

Paper, ink and two meaningful colors, as in two-color printing. Blue-black means "you can press
this". Oxblood means "stop and read". Links are always underlined, because blue-black against ink is
only 1.83:1. [07 §3.1, §3.2]

| Token | Light | Dark | Use |
|---|---|---|---|
| `--paper` | `#faf6ee` | `#1c1a17` | Page |
| `--paper-deep` | `#f1eadc` | `#26231f` | `.inset`, secondary buttons |
| `--field` | `#fffdf8` | `#14130f` | Inside inputs, the problem box |
| `--ink` | `#221e19` (15.37:1) | `#ece5d8` (13.86:1) | Text, focus ring, chapter rule |
| `--ink-soft` | `#4e463b` (8.61:1) | `#c4baa8` (9.04:1) | Hints, notes, status words |
| `--blue-black` | `#234a78` (8.39:1) | `#a8c2e3` (9.50:1) | Links, primary button |
| `--blue-black-deep` | `#183659` | `#c3d5ec` | Button hover and bottom edge |
| `--oxblood` | `#7e2a22` (8.69:1) | `#eda79c` (8.77:1) | Problems, removing, the leaf |
| `--line` | `#7a6f60` (4.56:1) | `#8e8474` (4.72:1) | Borders of inputs and choices |
| `--rule` | `#d8cdba` | `#3f3a33` | Hairlines only, never a control edge |
| `--on-press` | `#faf6ee` | `#1c1a17` | Text on filled buttons |

Ratios are against `--paper` ([07] "Colour tokens"). In Tailwind, blue-black is `press`.

Light is the default. Dark follows the device, or her choice under "How pages look" in Settings
(the `aw_pages` cookie). Dark is lamplight, never pure white on black. Print is black on white.
[07 §3.4]

## Space and the reading column

`Page.tsx` frames every signed-in page: 64rem wide and centered, 24px sides on phones, 48px from
640px. Inside, the 42rem reading column sits on the left, so wide screens show the text a little
left of center with open paper beside it. That is about 70 characters of Literata at 20px. `wide`
drops the limit; the note-checking page uses it to set the photo of the note beside the form.
Header and footer share the 64rem frame. [07 §4.1; 02 rule 2]

Spacing: 8px label to box, 32px between fields (`mb-8`), 32px from the last field to the button,
48px to 56px between sections. Space is the main way to group things.

## Components

**Buttons.** All are left-aligned under what they act on, labelled with what happens, in
sentence case. [07 §4.4]
- `.button` (primary): blue-black fill, 2px darker bottom edge, 3px corners, 60px tall. The one
  thing this page is for: "Pick up where you left off", "Save this", "Email me a code".
- `.button-secondary`: paper-deep with a 2px border, 52px. A real action that isn't the main one
  ("Add more details"), or every action on a page of equal choices, like Settings.
- `.button-warning`: oxblood fill. Only to confirm removing or deleting something big, after a
  first step in a neutral style ("Delete my plan for good"). Stopping something is the safe choice,
  so "It's a mistake: stop this" is secondary. [07 §5.3, item 37]
- `.link-button` and `.link-button-warning`: underlined words for small actions in a row:
  "Undo", "Not this", "Bring it back", "Remove this entry". 48px tall with no side padding, so the
  words line up with the text around them.
- `.tap` makes a link on its own line a 48px target; `.taps` does it for every link in a list or
  nav. Links inside sentences stay as they are.

Words on add buttons come from `addWords()` (`packages/core/src/taxonomy.ts`), never built from a
label on the page, so none reads "Add a someone who depends on me".

[02 rule 6] asks for full-width primary buttons on phones. The build keeps them at natural width,
left-aligned, as [07 §4.4] has it. Test this with the first user.

**Submit** is every form's button. It can't be pressed twice and swaps its words while it works:
"Saving…" by default; give each action its own ("Sending…", "Removing…"). [07 §4.4]

**Choices.** `.choice` draws radios and checkboxes at 32px with a 2px `line` border and an ink dot
or tick, in a 48px row where the whole label presses. Use radios, not a select, for short lists.
[07 "Buttons, inputs, focus"; 02 §2.2]

**Inputs.** `.input` is 52px tall, 20px Atkinson, `field` background, 2px `line` border, 2px
corners, lining tabular figures. Its width hints at the answer (`FieldInput` makes dates and phones
16rem, last four digits 8rem). Focus thickens the border to 3px ink; an error makes it 3px oxblood.
Letters, stories and wishes use `.input-letter`: Literata, line height 1.7, 18rem tall, so writing
a letter looks like writing. [07 §4.3]

**Inset or problem.** Only two boxes exist. `.inset` (paper-deep, no border) holds notes, "Good to
know", saved and removed messages, and **"This needs checking"**. Needing checking is not an error:
something was read from a note or added by someone else, and she is asked to confirm it. So it is
an inset with a primary "It's right", never oxblood, and the "Needs checking" tag in a chapter's
list is blue-black (`text-press`). `.problem` (3px oxblood frame, "There is a problem") is only for
something that stopped her; it takes focus and links each message to its field. [07 "Borders and rules"; CLAUDE.md, "The model reads; the person confirms"]

**The chapter rule.** `.chapter-rule` is 2px ink under a page title and above the contents list.
Between rows, a 1px `rule` hairline. Don't stack a hairline right under the chapter rule. The
contents row uses `.leader`, a dotted line between title and status. [07 §1.3, "Borders and rules"]

**BackLink** sits at the top of every page below the contents and names where it goes ("← Money
and property"), never just "Back". Some people don't trust the browser's back button with a form.
[07 §4.1; 02 rule 13]

**LocalTime** writes a time in the reader's time zone, in words: "3:41 p.m.", "December 9, 2026",
"December 9, 2026 at 9:04 a.m.". Until the page knows her time zone it shows the date in words, never
"2026-12-09". Use it for every date or time shown. [07 §5.3]

**Ornament** is the hedera leaf, between parts of the public pages. One in view at a time. [07 §6]

## Writing voice

Talk to the planner as "you" and about everyone else by first name: "Margaret's plan", "Sarah is
helping". Afterword is "we". Short sentences, common words, grade 8 or below, legal words explained
on screen the first time. Warm through care, not adjectives: "You can come back and change anything
later." [07 §5.2; 02 rule 29]

**Death, plainly and kindly.** Say "die", "died", "death": direct about the fact, gentle in the
framing. The app does this well already: "Who receives it when you die?", "Tom Ellis told Afterword
that Margaret has died", "Tell Afterword that Margaret has died or can no longer manage", never
"something has happened". For the people who receive a plan: short sentences, one task at a time, no
guess at how they feel, and permission to wait ("Take your time: nothing in it will change"). No
exclamation marks, countdowns or urgency. [02 §6.1 to §6.3; 07 §5.1]

| Don't say | Say instead |
|---|---|
| passed away, lost, if something happens, "when the time comes" (for death) | died, when you die, after you die |
| deceased, decedent | the person who died, or their first name |
| user, account holder | you, or the person's name |
| content, data, assets, digital legacy | what you've written, your plan, your accounts |
| loved ones | your family, the people you choose, names |
| submit | save, send, confirm |
| invalid, required, error | what to enter: "Enter the last four numbers" |
| please, sorry (in an error) | the instruction itself |
| oops, congrats, you're all set, awesome | a plain statement: "Saved." |
| easy, simply, just, seamless | the steps and the time: "About 10 minutes" |
| incomplete, overdue, you haven't, to go, not started | what is there: "6 of the 19 essentials are in place.", "Pick up where you left off" |
| manages your account (of a helper) | is helping |

Sources: [02 §6.3], [07 §5.4]. Legal words stay only where the paper itself uses them
("Beneficiary on the account"), with the reason beside them.

## Accessibility

- **Skip link.** "Skip to the page" (`.skip-link`) is the first thing in the root layout
  (`apps/web/src/app/layout.tsx`), so every page has it, and it jumps to `<main id="main">`. Every
  page needs that `main`.
- **Focus.** 3px solid ink outline, 3px offset, on everything; inputs also thicken to 3px ink. Not
  yellow, which fails on cream. The problem box and the sign-in steps move focus to themselves.
  [07 §3.2, §4.5]
- **Motion.** Color changes only, 150ms, plus the 2px press. `prefers-reduced-motion` turns off
  all animation and transition. No carousels, auto-advance or spinners. [07 §7; 02 rule 15]
- **Text size.** Every size is in rem, so her browser's text setting and zoom work, and Settings
  tells her how (Control or Command and plus; on a phone, its text size setting). [02 rule 1] asks
  for a one-tap "Larger text" setting; that isn't built.
- **Never color alone.** Status, errors and choices always carry a word or a shape. [02 rule 4]

## How to check a screen

1. Start the app on your own port and load the demo people, as `.claude/skills/verify/SKILL.md`
   ("Launch") says.
2. From `apps/web`:
   `~/.claude/claude-core/bin/heavy pnpm exec tsx --env-file=../../.env scripts/shots.ts $PORT [filter]`.
   It writes `.local/shots/<name>-phone.png` (390px) and `<name>-desktop.png` (1280px), full page,
   one image pixel per CSS pixel, so you can measure targets.
3. Open both PNGs and go down the checklist. Phone shots run to 5,000px tall: crop them into
   pieces of about 1,300px so the text stays legible.
4. Notes, release and assistant screens come from `notes-check`, `release-check` and
   `connector-check`; papers and photos from `files-check`, taking a plan back from
   `takeback-check`, and deleting a plan from `delete-check`.
5. `shots.ts` shoots light pages only. For dark, choose "Dark pages" in Settings in a browser.
6. The round "N" in a corner is the Next.js dev indicator, not the page.
