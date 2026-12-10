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
2. **Reading width.** Running text no wider than about 46rem (70 characters), line height at
   least 1.5, left-aligned inside its card. At 390px no heading wraps past five lines (`text-h1`
   steps down to 33px there for this). [02 rule 2]
3. **Contrast.** Words in `ink`, `ink-soft`, `press`, `sage`, `amber` or `oxblood`, on `paper`,
   `paper-deep`, `card`, `field` or their own wash (`press-wash`, `sage-wash`, `amber-wash`,
   `oxblood-wash`). No opacity or Tailwind greys on words someone must read. Control edges
   (`line`) 3:1 or better. [02 rule 3; 07 §3]
4. **One primary action.** At most one filled blue button in view (`className="button"` with no
   modifier, or `<Submit>` with no `kind`). Everything else is secondary, soft or quiet.
   [02 rule 10; 07 §4.4]
5. **Oxblood means stop.** Oxblood only for problems and for removing, deleting, disconnecting or
   leaving. Never for a safe choice, never for "needs checking". [07 §3.1]
6. **Targets.** Primary buttons 56px tall, secondary 52px, choice tiles 56px, small and quiet
   buttons 48px, rows in a list 56px. Nothing pressable under 48px, and 8px apart.
   [02 §1.3, rule 6]
7. **Labels always visible.** Every field has a `.label` above it, a `.hint` between label and box
   when needed, and its error above the box. No `placeholder`, no floating labels. Radios and
   checkboxes sit inside their tile (`.choice`), grouped in a fieldset with a legend.
   [02 rule 16; 07 §4.3]
8. **Words on every control.** Icons (lucide-react, 1.75 to 2.5 stroke) sit beside a word, never
   instead of one, and are `aria-hidden`. No icon-only buttons. [02 §1.4]
9. **Status in words.** Every state is a word, on a pill when it labels something: "Done",
   "Started", "Needs checking", "Doesn't apply", "Saved.". A progress bar always sits beside the
   words that say it ("8 of 19 essentials in place"); a tick sits beside "Done", never alone. Say
   only what's true for this reader and what is there: no "to go", and no "Not started" to someone
   who can't see the whole plan. [02 rules 4 and 31; 07 §4.2]
10. **Errors that help.** A failed form shows the "There is a problem" box at the top (it takes
    focus and links to the field), the same message above the field and tied to it with
    `aria-describedby`, and a 3px oxblood border on the box. The message says what to do, without
    "please". [07 §4.3; 02 rule 20]
11. **Plain words.** Nothing from the "Say instead" table below. Death is named. No exclamation
    marks. No em dashes: `node tools/no-em-dash.mjs` prints nothing. [02 §6.3; 07 §5.4]
12. **Busy and done.** A button that saves says what it is doing while it works
    (`busy="Sending…"`), keeps its full contrast meanwhile, and can't be pressed twice. The result
    ("Saved.", in a green panel) stays on the page until the next action. No toasts that vanish.
    [02 rule 15; 07 §4.4]
13. **Keyboard.** First Tab shows "Skip to the page". Every control then shows its focus ring (3px
    ink, or 3px blue on fields and choices), never hidden behind anything. [02 rule 9; 07 §4.5]
14. **Dark pages.** With "Dark pages" chosen (or `DARK=1` on the screenshots) the screen still
    reads, and no component hard-codes a color: tokens only, no hex, `bg-white` or Tailwind greys.
    [07 §3.4]
15. **Nothing that looks generated.** No gradients, glass, glows, neon or purple. No emoji, stock
    photos, illustrations of people or made-up numbers ("Trusted by 10,000 families"). Pictures of
    the product are built from the product's own pieces (the home page's plan preview). Corners
    10px to 16px (24px on the one closing band); shadows soft and short.
16. **Both widths, read.** The 390px and 1280px PNGs have been opened and read: nothing overlaps,
    nothing scrolls sideways, cards line up in their grid. [CLAUDE.md, "Look at the pages"]

## The idea

An afterword is the part of a book written after the main text, looking back. The product keeps
that idea in its words and its type: nine numbered chapters, Literata for reading, a plan "laid out
like a book". The screens themselves are a modern, calm tool: white cards on warm paper, real
buttons, a visible bar for how far the plan has come, an icon for each chapter, and pages that use
the whole width of a computer screen.

A plan opens on its front page: how many of the 19 essentials are in place, with a bar and the
one next step ("Pick up where you left off"); the nine chapters as cards in a 3 by 3 grid, each
with its icon and its state on a pill; the essentials as a checklist; and beside them, the circle
and the plan's other actions. A chapter lists each kind of entry in its own card, with the
chapters down the side on a computer. An entry shows what's written in a card, its papers and
photos in another, and who sees it beside them.

The first version (until 2026-12-09) took "like a book" literally: no cards, no icons, every
action an underlined link, one narrow column. It read as an unstyled document and the owner
rejected it. Keep the book in the words, not in the absence of design.

The tone is warm and calm, like a careful librarian. Never cheerful-corporate (no confetti, no
"You're all set!") and never morbid (no candles, doves or funeral styling). Most of the time she is
writing down a doctor's number; match the task in front of her, not the subject behind it.
[02 §6.1; 07 §6]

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

Warm paper, white cards, ink for reading, and four colors that each mean one thing.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--paper` | `#f5f0e6` | `#181613` | The page |
| `--card` | `#fffdf9` | `#221f1b` | Cards, the header and footer, secondary buttons |
| `--paper-deep` | `#ece4d4` | `#2a2621` | `.inset` panels, plain pills, avatars, the empty part of a bar |
| `--field` | `#ffffff` | `#14130f` | Inside inputs and choice tiles |
| `--ink` | `#221e19` | `#ece5d8` | Text, focus ring |
| `--ink-soft` | `#4e463b` | `#c4baa8` | Hints, notes, secondary words |
| `--blue-black` (`press`) | `#234a78` | `#a8c2e3` | What you can press: buttons, links, icons in chips |
| `--press-wash` | `#e6edf6` | `#233040` | Icon chips, soft buttons, the chosen tile, "Needs checking" |
| `--sage` / `--sage-wash` / `--sage-fill` | `#22573f` / `#e1efe5` / `#2f7a57` | `#a3d9b9` / `#1e3128` / `#6cc196` | Done: pills, ticks, "Saved.", the progress bar |
| `--amber` / `--amber-wash` | `#6f480c` / `#f6e9cd` | `#ecc684` / `#3a2f1c` | Started, and "Essential" on a kind not yet written |
| `--oxblood` / `--oxblood-wash` | `#7e2a22` / `#f7e8e2` | `#eda79c` / `#3a2622` | Problems, removing, the leaf |
| `--line` | `#7a6f60` | `#8e8474` | Borders of inputs, secondary buttons |
| `--rule` | `#e0d6c4` | `#3a352e` | Card borders, hairlines between rows |

Light is the default. Dark follows the device, or her choice under "How pages look" in Settings
(the `aw_pages` cookie). Print is black on white, cards as thin boxes. [07 §3.4]

## Space and layout

Header, footer and pages share a 76rem frame, 20px sides on phones and 40px from 640px. `Page`
centers a 46rem column for forms and reading (settings, the circle, adding an entry, one question
at a time). `<Page wide>` gives the whole frame to pages in columns: the front page (a main column
and a 22rem side column), a chapter (16rem chapter list and the cards) and an entry (the card and
a 22rem side column). On a phone every grid becomes one column, side columns last.

Spacing: 8px label to box, 32px between fields, 24px between cards, 40px between sections.

## Components

All in `apps/web/src/app/globals.css` and `apps/web/src/components/ui.tsx`.

- **`.card`**, with `.card-pad` (20px, 28px by 32px from 640px): most of a signed-in page sits in
  cards. `.card-link` makes a whole card press (chapter cards, plans, next and previous chapter).
- **`.button`** (primary, 56px, 12px corners), **`.button-secondary`** (white with a 2px `line`
  border), **`.button-warning`** (oxblood fill, only to confirm deleting something big),
  **`.button-on-press`** (white, on the blue closing band). `.button-block` fills its card;
  `.button-phone-block` fills the width on a phone only.
- **`.link-button`**: a soft button, blue words on `press-wash`, for small actions in a row
  ("Change", "Undo", "Open", "Save a copy"). `.link-button-warning` for "Remove".
- **`.button-quiet`**: words only, a wash when pointed at: "Cancel", "Come back to this later",
  back links.
- **`Pill`** (`ui.tsx`): `done` (green, with a tick), `started` (amber), `check` (blue), plain.
- **`ProgressBar`**: a green bar with `role="progressbar"` and its numbers; always beside words.
- **`ChapterIcon`** in an `.icon-chip`: one lucide icon per chapter (`CHAPTER_ICONS`).
- **`.row-link`**: a 56px row that opens something, with a chevron; `.rows` draws hairlines
  between them.
- **`Avatar`**: initials in a circle, beside the person's name.
- **`.choice`**: a radio or checkbox in a 56px tile; the chosen tile turns `press-wash` with a blue
  border.
- **`.inset`**: a soft panel for notes and "Good to know"; with `role="status"` (or `.inset-ok`)
  it turns green for "Saved.", `.inset-press` blue for "This needs checking". `.problem` frames a
  problem in 3px oxblood.
- **`.input`** 54px, 10px corners, 2px `line` border, blue border and ring on focus. Letters use
  `.input-letter` (Literata, 18rem tall).

Words on add buttons come from `addWords()` (`packages/core/src/taxonomy.ts`), never built from a
label on the page, so none reads "Add a someone who depends on me".

**Submit** is every form's button. It can't be pressed twice and swaps its words while it works:
"Saving…" by default; give each action its own ("Sending…", "Removing…"). Its `kind` is
`primary`, `secondary`, `warning`, `link`, `link-warning` or `quiet`.

**BackLink** sits at the top of most pages and names where it goes ("← Money and property"), never
just "Back". Some people don't trust the browser's back button with a form. [07 §4.1; 02 rule 13]

**LocalTime** writes a time in the reader's time zone, in words: "3:41 p.m.", "December 9, 2026",
"December 9, 2026 at 9:04 a.m.". Until the page knows her time zone it shows the date in words, never
"2026-12-09". Use it for every date or time shown. [07 §5.3]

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
- **Focus.** 3px solid outline, offset, on everything: ink, or blue on fields and choice tiles.
  Not yellow, which fails on cream. The problem box and the sign-in steps move focus to
  themselves. [07 §3.2, §4.5]
- **Motion.** Color and border changes, 150ms, and a 1px lift on a pressable card.
  `prefers-reduced-motion` turns off all animation and transition. No carousels, auto-advance or
  spinners. [07 §7; 02 rule 15]
- **Text size.** Every size is in rem, so her browser's text setting and zoom work. Settings has
  "Size of the writing" (Regular, Larger, Largest), which scales the whole page. [02 rule 1]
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
5. `DARK=1` before the command shoots the dark pages, as `<name>-phone-dark.png`.
6. The round "N" in a corner is the Next.js dev indicator, not the page.
