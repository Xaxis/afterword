# 07. Craft and identity

How Afterword should look, read and behave so that it feels made by people who care, not generated from defaults. Written for the founder and whoever builds the first screens.

Date: 2026-12-09.

**Method and limits.** I read the sources linked inline. I measured the candidate fonts myself (x-height, figures, OpenType features, glyph coverage) from the OFL files in the [google/fonts repository](https://github.com/google/fonts/tree/main/ofl) with fontTools, and computed every contrast ratio myself with the [WCAG formula](https://www.w3.org/WAI/WCAG22/Understanding/contrast-enhanced.html). Some primary pages (ACM, ERAU, UX Collective) refused automated reading; where I rely on a search summary of a paper rather than its text, I say so. The session's web search allowance ran out partway through, so lens yellowing and stock imagery of older people rest on fewer sources than I would like.

---

## The short version

- **Type:** [Literata](https://www.typetogether.com/literata-font) for reading (body and headings), [Atkinson Hyperlegible Next](https://www.brailleinstitute.org/freefont/) for everything you operate (labels, inputs, buttons, navigation), Atkinson Hyperlegible Mono for codes. All OFL, all self-hostable. Body 20px (1.25rem), line height 1.6, about 65 characters a line.
- **Colour:** warm paper `#FAF6EE`, warm ink `#221E19` (15.37:1), one blue-black for things you can press `#234A78` (8.39:1), one oxblood for problems and irreversible actions `#7E2A22` (8.69:1). Every text colour passes AAA (7:1) on every background it is used on.
- **Layout:** one reading column, generous margins, a notes column on wide screens, chapters instead of a dashboard, a contents page instead of a progress bar, hairline rules instead of cards.
- **Behaviour:** buttons that look like buttons, one question per page, errors that say what to do, almost no motion, every page prints well.
- **Voice:** plain, warm, direct. Say "died". Never cute, never grave.

---

## 1. Crafted versus generated

### 1.1 The generated look

By late 2025 the "AI look" had a name. Anthropic's write-up on frontend design calls the cause **distributional convergence**: without guidance a model "will almost always conform to Inter fonts, purple gradients on white backgrounds, and minimal animations," because "safe design choices ... dominate web training data" ([Anthropic, Nov 2025](https://claude.com/resources/articles/improving-frontend-design-through-skills)).

Adrian Krebs then measured it. He loaded Show HN landing pages in a headless browser and scored them with deterministic CSS and DOM checks: Inter everywhere, a serif italic accent word in an Inter headline, a purple palette, permanent dark mode with grey text, gradients, coloured top or left borders on cards, identical icon-topped feature cards, numbered 1-2-3 steps, stat banners, a badge above the headline, emoji in navigation, shadcn/ui, glassmorphism. Of 1,590 submissions, 22% showed four or more ([Krebs, Apr 2026](https://www.adriankrebs.ch/blog/design-slop/)). An earlier cut of 500 sites gave per-pattern shares ([GIGAZINE](https://www.gigazine.net/gsc_news/en/20260423-design-slop)):

| Pattern | Share of sites |
|---|---|
| Heavy gradients in backgrounds or titles | 28% |
| shadcn/ui in its default state | 23.5% |
| Centred hero title | 23.5% |
| Always-dark mode, grey text, uppercase labels | 20.3% |
| Grid of three or six identical icon cards | 20.1% |
| Frosted glass panels | 17.1% |
| Space Grotesk, Instrument Serif, Geist, Syne, Fraunces | 15.8% |
| Coloured stripe on the top or left edge of cards | 13% |
| Stat banner ("10,000 users, 99.9% uptime") | 12.2% |
| Indigo or violet call-to-action buttons | 10.7% |

Two findings matter for Afterword. **Some serifs are now part of the default look:** Instrument Serif and Fraunces are good typefaces, but they now read as "template." And **the coloured left stripe is a tell,** even though many design systems use it for callouts, so Afterword needs another way to set text apart.

Others describe the same defaults. Alan West traces the purple to Tailwind UI's `bg-indigo-500` placeholder and lists the median output: Inter, a white or light grey background, heavily rounded corners, faint shadows, a three-column icon grid, a gradient headline, a purple button. "The AI isn't designing. It's averaging" ([West, DEV](https://dev.to/alanwest/why-every-ai-built-website-looks-the-same-blame-tailwinds-indigo-500-3h2p)). Kosta Canatselis adds "typography with no opinion," "same padding, same radius, same card height across the whole screen," generic fade-ins, and a perfect happy path with no designed empty or error states: "Slop is design with no author" ([Canatselis, Jul 2026](https://world.hey.com/kostac/spot-the-slop-a-ui-designer-s-guide-to-fixing-ai-defaults-4c448c9c)). Tanya Donska: "the work that ages best will be the work that was actually made by someone with a point of view" ([Built In, Nov 2026](https://builtin.com/articles/ai-design-slop-era)).

The problem is not one component. It is the absence of decisions.

### 1.2 What considered work does instead

The products people point to as warm and well made look quite different from each other. They share habits.

- **Type is the interface.** iA: "95% of the information on the web is written language," and web design "is not about picking great typefaces, it is how we use them" ([iA, 2006](https://ia.net/topics/the-web-is-all-about-typography-period)). iA Writer: "Every feature in iA Writer earns its place. Nothing competes with your words" ([iA Writer](https://ia.net/writer)).
- **They remove things.** GOV.UK: "Do the hard work to make it simple" and "This is for everyone" ([Government Design Principles](https://www.gov.uk/guidance/government-design-principles)). Are.na: "a mindful space where you can work through any project over time," with "no ads, no personalized recommendations" ([Are.na](https://www.are.na/about)).
- **Specific words.** Stripe Press describes a film as "Between the farm and the forge, Ferguson shows the kind of expertise that is difficult to write down," and uses labelled fields ("Runtime", "Release date") and a numbered list of titles rather than marketing sections ([Stripe Press](https://stripe.press/)).
- **Book habits, on purpose.** Robin Sloan's site is one column, with sections split by rows of asterisks, soft hyphens for better wrapping, a colophon, and a line saying it "aspires to the speed and privacy of the printed page" ([robinsloan.com](https://www.robinsloan.com/)). The asterisks are a **dinkus**, the traditional break within a chapter ([Wikipedia](https://en.wikipedia.org/wiki/Dinkus)). Craig Mod's "A Simpler Page" looks for "the baseline for designers looking to produce beautiful, readable text" and answers with a typographic baseline, not decoration ([Mod](https://craigmod.com/essays/a_simpler_page/)).
- **They work with the medium.** Frank Chimero's "The Web's Grain" compares sites that force impressive tricks to a bear riding a bicycle: "It is fascinating that you can do that, but it's really not what a website is supposed to do" (quoted in [Bram.us](https://www.bram.us/2015/03/04/the-webs-grain/)).
- **They are fast.** Craig Mod: "Speed can be a good proxy for general engineering quality" ([Fast Software](https://craigmod.com/essays/fast_software/)).
- **Small things are finished.** Things 3 has won the Apple Design Award twice; reviewers quoted on its page call it "a delightful interface that never gets in the way of your work" ([Cultured Code](https://culturedcode.com/things/)).

### 1.3 Techniques Afterword can take

1. **Rules, not cards.** Butterick: "do you really need a rule or border to make a visual distinction?" Space often works. If you need a line, keep it thin; "thicker borders are counterproductive," and dotted or double lines add noise ([Practical Typography](https://practicaltypography.com/rules-and-borders.html)).
2. **Real small caps, sparingly,** with added letterspacing; never shrunken capitals ([Practical Typography](https://practicaltypography.com/small-caps.html)). Literata has real ones (`smcp`, `c2sc`; I checked). Use them for running heads and abbreviations, not as "eyebrow" labels over every heading.
3. **Good line breaks.** `text-wrap: balance` for headings and `pretty` for paragraphs; Baseline widely available ([MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/text-wrap)).
4. **Hanging punctuation** (`hanging-punctuation: first last`) as a progressive touch; it is not Baseline ([MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/hanging-punctuation)).
5. **Ornaments with a history.** The hedera or "aldus leaf" (❦), named for Aldus Manutius ([Wikipedia](https://en.wikipedia.org/wiki/Fleuron_(typography))). Literata lacks U+2766 and U+2767 (I checked), so draw one SVG leaf to match its stroke. Literata does have ⁂, § and ¶.
6. **One spot colour, as in two-colour printing.** Red for emphasis goes back to Egyptian papyri; rubrication gave us "rubric" ([Wikipedia](https://en.wikipedia.org/wiki/Rubrication)). Use it rarely and only where it means something.
7. **Asymmetry with a reason.** A reading column left of centre and a narrower notes column ("Why we ask this") to its right, like an annotated book.
8. **Real content in every mock-up.** No lorem ipsum, no "John Doe".
9. **Designed unhappy paths:** empty, loading, error, expired link, a helper on the account ([Canatselis](https://world.hey.com/kostac/spot-the-slop-a-ui-designer-s-guide-to-fixing-ai-defaults-4c448c9c)).
10. **A colophon** naming the typefaces, the makers and where the data lives.

---

## 2. Typography for older readers

### 2.1 Serif or sans

Serifs matter much less than size, x-height, spacing and contrast.

- Arditi and Cho compared fonts that differed only in serifs and judged serif effects "unlikely to be of significance at typical print sizes viewed under normal conditions"; small serifs helped slightly, which they put down to the extra spacing serifs bring ([Arditi & Cho 2005](https://pmc.ncbi.nlm.nih.gov/articles/PMC4612630)).
- Bernard, Liao and Mills tested two serif and two sans fonts at 12 and 14 points with older adults on screen: 14 point was significantly more legible and preferred ([CHI '01](https://doi.org/10.1145/634067.634173)). A companion study (mean age 70) found no significant effect of typeface, with a preference for the larger sans faces ([Bernard et al. 2001](https://portfolio.erau.edu/en/publications/examining-perceptions-of-online-text-size-and-typeface-legibility/)). I read only search summaries of these two.
- A 2022 systematic review found older adults prefer larger sizes but "there exists a critical size at which readability declines." On serif versus sans it is mixed: UK participants in one study found sans "easier and less tiring," while comprehension was better with larger and serif fonts ([Hou, Anicetus & He 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9376262/)).
- Legge and Bigelow argue that **x-height**, not point size, is what matters, and note that Verdana beat Times New Roman on screen partly because of its larger x-height ([Legge & Bigelow 2011](https://pmc.ncbi.nlm.nih.gov/articles/PMC3428264/)).

So a serif for reading is a fair identity choice if it has a large x-height, open spacing and sturdy strokes, and is set large. Forms, where people read single words and type numbers, should use a sans built for unambiguous letters.

### 2.2 How big

Legge and Bigelow give a consensus **critical print size of 0.2° of x-height**; below it reading slows sharply. They also note that people in their 70s are hit harder by poor lighting, glare and low-contrast print than their acuity suggests ([Legge & Bigelow](https://pmc.ncbi.nlm.nih.gov/articles/PMC3428264/)). The CSS reference pixel is about 0.0213° at arm's length ([CSS Values 4](https://www.w3.org/TR/css-values-4/#reference-pixel)), so 0.2° is about **9.4 CSS px of x-height**. That is a floor; older readers need margin above it.

| Font | x-height/em (measured) | at 18px | at 20px |
|---|---|---|---|
| Literata | 0.507 | 9.1px | **10.1px** |
| Source Serif 4 | 0.475 | 8.6px | 9.5px |
| Newsreader | 0.426 | 7.7px | 8.5px |
| EB Garamond | 0.405 | 7.3px | 8.1px |
| Atkinson Hyperlegible Next | 0.496 | 8.9px | **9.9px** |

At 20px, Literata and Atkinson Next clear the line. EB Garamond would need about 23px, which confirms that its x-height is too small for this audience.

Other benchmarks agree. GOV.UK sets body text at 19px on all screens ([type scale](https://design-system.service.gov.uk/styles/type-scale/)). NN/g found seniors (65+) succeeded at 55.3% of tasks against 74.5% for ages 21 to 55, and advises larger default text that users can enlarge ([Nielsen 2013](https://www.nngroup.com/articles/usability-seniors-improvements/)). Its 2019 round, mostly people over 70, still found mobile text "too small" and "lightly colored" ([Kane 2019](https://www.nngroup.com/articles/usability-for-senior-citizens/)).

**Set every size in rem and never fix the root size in px.** Many older users raise the browser's default size, and text must resize to 200% without loss ([W3C WAI](https://www.w3.org/WAI/older-users/developing/)).

### 2.3 Line height, length, spacing

- **Length:** Butterick says 45 to 90 characters ([Practical Typography](https://practicaltypography.com/line-length.html)). WCAG 1.4.8 (AAA) asks for 80 or fewer, no justified text, line spacing of at least 1.5, and paragraph spacing at least 1.5 times that ([WCAG 1.4.8](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html)). I measured Literata's average English character at 0.476em, so `max-width: 32em` gives about 67 characters at any size.
- **Line height:** 1.6 for body, 1.4 to 1.5 for UI text, 1.1 to 1.25 for headings.
- **Letter spacing:** leave body text at the default. No negative tracking anywhere. Add 0.05 to 0.08em to small caps.
- **Paragraphs:** space between them on screen, indents in print.

### 2.4 The candidates

All are in the [google/fonts `ofl` directory](https://github.com/google/fonts/tree/main/ofl) (SIL Open Font License: free to self-host and embed). Figures from my own measurements.

| Font | x-height/em | Small caps | Old-style + lining | Tabular | Optical sizes | Verdict |
|---|---|---|---|---|---|---|
| **Literata** | 0.507 | yes | yes | yes | 7 to 72 | Commissioned by Google for Play Books, for long reading on many screens ([TypeTogether](https://www.typetogether.com/literata-font)). **Chosen.** |
| Source Serif 4 | 0.475 | yes | yes | yes | 8 to 60 | Transitional, after Fournier ([description](https://github.com/google/fonts/tree/main/ofl/sourceserif4)). **Runner-up.** |
| Merriweather | 0.555 | yes | yes | yes | 18 to 144 | Biggest x-height; wide, heavy, very common. |
| Newsreader | 0.426 | no | no | yes | 6 to 72 | Fine for headlines; too small for body here. |
| Spectral | 0.450 | yes | yes | yes | no | Too delicate at body size. |
| Crimson Pro | 0.420 | no | yes | yes | no | Small x-height. |
| EB Garamond | 0.405 | yes | yes | yes | no | Smallest x-height of the set. |
| Fraunces | 0.482 | no | no | no | 9 to 144 | On the AI-font list. Avoid. |
| Instrument Serif | 0.510 | no | no | no | no | One weight, display only, on the list. Avoid. |
| **Atkinson Hyperlegible Next** | 0.496 | no | lining | yes | no | Braille Institute, 2025; 7 weights, 150+ languages; "Similarly-shaped upright letters are distinctly different" ([Braille Institute](https://www.brailleinstitute.org/freefont/)). **Chosen for UI.** |
| Inter | 0.546 | no | no | yes | 14 to 32 | Legible, but it is the default. Avoid. |

Public Sans (0.517), IBM Plex Sans (0.516) and Instrument Sans (0.510) are all sound but read as government form, corporate, and startup respectively.

### 2.5 The pairing: Literata for reading, Atkinson for doing

- **Literata** carries the voice: chapter titles, questions, explanations, letters, the printed binder. Large x-height, sturdy serifs, an optical size axis, real small caps, both figure styles. Designed by Veronika Burian, José Scaglione and colleagues at TypeTogether ([TypeTogether](https://www.typetogether.com/literata-font)).
- **Atkinson Hyperlegible Next** handles what people operate: labels, typed text, buttons, navigation, status, dates and numbers. Afterword will ask people to copy account numbers, policy numbers and codes from paper. A face built to separate O from 0 and 1 from l and I is a direct fit ([Braille Institute](https://www.brailleinstitute.org/freefont/)).
- **Atkinson Hyperlegible Mono** for recovery codes and access keys ([google/fonts](https://github.com/google/fonts/tree/main/ofl/atkinsonhyperlegiblemono)).

One family would not do. A serif in forms makes codes harder to read; a sans everywhere loses the book quality. The split also teaches: serif means "read this," sans means "you can act on this."

Weights: Literata 400 for body and 500 to 600 for headings (its hairlines thin out at large optical sizes; test capping `opsz` near 36 if headings look frail). Atkinson 400 for typed text and hints, 700 for labels and buttons. Nothing below 400.

### 2.6 Numbers

Butterick: old-style figures "work best in lowercase body text"; lining figures go with capitals; tabular figures are essential for "vertically aligned columns" ([Practical Typography](https://practicaltypography.com/alternate-figures.html)). CSS sets this with `font-variant-numeric` ([MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/font-variant-numeric)).

- **Forms, dates, amounts, account numbers, tables:** lining and tabular. Numbers people type or copy should look like a bank statement.
- **Prose in Literata:** proportional old-style figures are allowed ("born in 1948"). Keep lining in headings and anywhere numbers are compared.
- **Contents page chapter numbers:** lining, tabular, so they align.

---

## 3. Colour

### 3.1 Paper, ink and one colour

Book papers are traditionally "off-white or low-white papers (easier to read)" ([Wikipedia: Book paper](https://en.wikipedia.org/wiki/Book_paper)). Stationery uses a few materials: paper, black ink, blue-black writing ink, a red for corrections and emphasis ([Rubrication](https://en.wikipedia.org/wiki/Rubrication)). Afterword follows that. The background is warm paper, not white and not yellow. Text is warm ink, not pure black. Two colours carry meaning:

- **Blue-black** (fountain-pen ink): "you can press or follow this." Links, buttons, the current place in the contents.
- **Oxblood:** "stop and read." Errors and actions that cannot be undone, plus the leaf in the wordmark.

This matches convention, which older users lean on. GOV.UK keeps red for warning buttons on "actions with serious destructive consequences" and says not to rely on red alone ([GOV.UK button](https://design-system.service.gov.uk/components/button/)). A red "Save and continue" would alarm someone already anxious.

### 3.2 Colour and older eyes

- "Most older people's color perception changes, and they lose contrast sensitivity" ([W3C WAI](https://www.w3.org/WAI/older-users/developing/)).
- Colour discrimination worsens on all three axes, including blue-yellow, from the 40s on ([Paramei 2012](https://opg.optica.org/abstract.cfm?URI=josaa-29-2-A290)).
- Acquired blue-yellow effects are "most typically an effect of yellowing or removal of the lens" ([Wikipedia: Color blindness](https://en.wikipedia.org/wiki/Color_blindness)). Friedman: for older adults "shades of blue/purple and yellow/green are often difficult to distinguish" ([Smashing, 2024](https://www.smashingmagazine.com/2024/02/guide-designing-older-adults/)).

Consequences:

1. **Never rely on hue alone.** Status is a word plus a glyph, not a coloured dot (WCAG 1.4.1, [W3C WAI](https://www.w3.org/WAI/older-users/developing/)).
2. **Underline every link.** Blue-black is only 1.83:1 against body ink. Colour-only links need 3:1 against surrounding text ([WCAG G183](https://www.w3.org/WAI/WCAG22/Techniques/general/G183)), which cannot coexist with 7:1 on paper. A yellowed lens also darkens blues. The underline does the work.
3. **No yellow focus rings or highlights on cream.** GOV.UK's yellow focus state works on white ([GOV.UK focus states](https://design-system.service.gov.uk/get-started/focus-states/)); yellow on cream fails the very eyes in question. Afterword's ring is near-black.
4. **No pale tints carrying meaning.** No light blue info boxes, pale green success boxes, grey disabled text.
5. **No meaning that depends on blue versus green or purple versus blue.**

### 3.3 How I computed contrast

Relative luminance L = 0.2126R + 0.7152G + 0.0722B, each 8-bit channel linearised (c/255; at or below 0.04045 divide by 12.92, otherwise ((c + 0.055)/1.055)^2.4). Contrast = (L1 + 0.05)/(L2 + 0.05), lighter over darker. AAA is 7:1 for normal text, a level set for people with about 20/80 vision ([WCAG 1.4.6](https://www.w3.org/WAI/WCAG22/Understanding/contrast-enhanced.html)). Control borders and focus rings need 3:1 (WCAG 1.4.11). The full token tables with ratios are in the identity section below.

### 3.4 Dark mode

NN/g found light mode gave better performance for people with normal vision, including adults aged 60 to 85, and advises offering dark mode but not defaulting to it, using the operating system setting. People with cataracts and other cloudy ocular media may read faster in dark mode ([Budiu 2020](https://www.nngroup.com/articles/dark-mode/)). For an audience of 60 to 90 that is a real group. So: light by default, follow `prefers-color-scheme` when set, and offer a plain "Light pages / Dark pages" choice. The dark palette is lamplight, warm near-black with off-white text, never pure white on pure black.

---

## 4. Layout and components

### 4.1 The page as a book page

- **One reading column**, max 32em, left of centre on wide screens, with a notes column about 14em wide in `paper-deep` for "Why we ask" and examples. On phones the notes become a "Why we ask this" disclosure under the question.
- **Generous margins.** Space is the main grouping tool.
- **Chapters, not modules.** 1 About you, 2 The people, 3 Money and property, 4 Online accounts, 5 Health and care, 6 Your funeral, 7 Letters, 8 Where things are kept. Each opens with its number, title, a 2px ink rule, and one paragraph on what it covers and roughly how long it takes.
- **Home is a contents page.** No dashboard, charts or tiles.
- **Headings are the question.** GOV.UK: one question per page, the heading is the question, because it "helps users understand what you're asking them to do"; and a back link at the top, since "some users do not trust browser back buttons when they're entering data" ([GOV.UK question pages](https://design-system.service.gov.uk/patterns/question-pages/)).

### 4.2 Progress without gamification

People will build a plan over weeks, in short sittings, sometimes with help. GOV.UK's "complete multiple tasks" pattern is made for this: tasks grouped into sections with plain statuses ("Completed", "Incomplete", "Cannot start yet"), shown at the start of each return visit, with as few statuses as possible ([GOV.UK](https://design-system.service.gov.uk/patterns/complete-multiple-tasks/)). Afterword's version is a book's contents page:

```
  Contents                                   4 of 8 written

  1   About you ..................................  Written ✓
  2   The people .................................  Written ✓
  3   Money and property .........................  Started
  4   Online accounts ............................  Not started
  5   Health and care ............................  Written ✓
  6   Your funeral ...............................  Not started
  7   Letters ....................................  Written ✓
  8   Where things are kept ......................  Not started

  Last changed on September 4, 2026.
```

- Status is a word, with a drawn tick only on "Written".
- Dot leaders join title and status, as in print.
- A count in words, never a percentage bar or ring. No streaks, badges, points or confetti. Planning for your own death is not a game, and reward mechanics would feel like a trick.
- Each row is a full-width link at least 48px tall.

### 4.3 Forms that feel like a good printed form

- **Labels above fields, always visible.** No placeholder labels: "Placeholders suck" ([Adam Silver](https://adamsilver.io/blog/form-design-from-zero-to-hero-all-in-one-blog-post/)). No floating labels for older adults ([Friedman](https://www.smashingmagazine.com/2024/02/guide-designing-older-adults/)).
- **Width matches the answer:** "The width of an input gives users a clue about the length of content required" ([Silver](https://adamsilver.io/blog/form-design-from-zero-to-hero-all-in-one-blog-post/)).
- **Dates as three boxes** with a hint like "For example, 27 3 1948". Accept month names, which "dramatically reduced errors" in one service ([GOV.UK date input](https://design-system.service.gov.uk/components/date-input/)). No calendar pickers for known dates.
- **Forgive formatting** in phone, account and card numbers; NN/g found seniors penalised for spaces and dashes ([Nielsen 2013](https://www.nngroup.com/articles/usability-seniors-improvements/)).
- **Errors:** a "There is a problem" summary at the top that takes focus and links to each field ([GOV.UK error summary](https://design-system.service.gov.uk/components/error-summary/)), and the same message above the field ([Silver](https://adamsilver.io/blog/form-design-from-zero-to-hero-all-in-one-blog-post/); [Friedman](https://www.smashingmagazine.com/2024/02/guide-designing-older-adults/)). NN/g: "focus on the error, explain it clearly, and make it as easy as possible to fix" ([Kane 2019](https://www.nngroup.com/articles/usability-for-senior-citizens/)).
- **A ledger at the end of each chapter**: question on the left, answer on the right, a "Change" link per row, hairlines between rows, "Not provided" for skipped questions. GOV.UK says this raises confidence and cuts errors ([check answers](https://design-system.service.gov.uk/patterns/check-answers/)).
- **Save as people go** and say so ("Saved at 3:41 p.m."). Never lose typed text to a timeout; people must be able to extend time limits ([W3C WAI](https://www.w3.org/WAI/older-users/developing/)).

### 4.4 Buttons that look like buttons

NN/g's eyetracking study of 71 people found weak clickability signifiers cost 22% more time and 25% more fixations, and 9 of 24 people on one weak page never noticed the link; it recommends strong signifiers ([Moran 2017](https://www.nngroup.com/articles/flat-ui-less-attention-cause-uncertainty/)). For seniors, NN/g asks for large, well-spaced targets and no pull-down or hierarchical menus ([Nielsen 2013](https://www.nngroup.com/articles/usability-seniors-improvements/)).

- Solid fill, a 2px darker bottom edge so it reads as raised, radius 3px at most.
- At least 48px tall with 8px between targets. WCAG 2.5.8 requires 24 by 24 CSS px and suggests aiming for 44 by 44 for important controls, citing hand tremors among other needs ([WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)).
- Left-aligned under the last field "so users do not miss it" ([GOV.UK](https://design-system.service.gov.uk/patterns/question-pages/)).
- Sentence-case labels that say what happens: "Save and continue" only if it saves ([GOV.UK button](https://design-system.service.gov.uk/components/button/)).
- One primary button per page.
- Prevent double submission; GOV.UK Notify found people double-clicking "send" ([GOV.UK button](https://design-system.service.gov.uk/components/button/)).

### 4.5 Focus

Focus states "let users know which element they're currently on" ([GOV.UK](https://design-system.service.gov.uk/get-started/focus-states/)). Afterword: a 3px solid ink outline with a 3px offset on everything focusable, so a paper-coloured gap separates it from a blue button; inputs also thicken their border to 3px ink.

### 4.6 Print: the binder

People in this domain print. Apple tells Legacy Contact users to keep a printed copy of the access key with their estate planning documents ([Apple](https://support.apple.com/en-us/102631)). Treat the printed plan as a real output.

- `@media print`: hide navigation and buttons, print link addresses with `a[href]::after { content: " (" attr(href) ")" }`, keep tables whole with `break-inside: avoid`, set `orphans` and `widows` to at least 2 ([Smashing](https://www.smashingmagazine.com/2018/05/print-stylesheets-in-2018/)).
- `@page` margins, with margin boxes for a running head and page numbers. `@page` is Baseline 2024 but parts vary, so test margin boxes per browser ([MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/@page)).
- Title page, contents with page numbers, each chapter on a new page (`break-before: page`).
- Literata at 11 or 12pt, indented paragraphs, black only. Meaning never depends on oxblood, which prints grey.
- "Print this chapter" on every chapter, "Print the whole plan" on the contents. Each page footer: "Printed on September 4, 2026. Check Afterword for anything newer."

---

## 5. Voice and copy

### 5.1 What good sensitive writing does

- **GOV.UK is kind by being useful.** "What to do when someone dies: step by step" speaks to "you," uses "death" and "died," and says "the person who died," not "passed away" ([GOV.UK](https://www.gov.uk/when-someone-dies)).
- **Hospice UK's Dying Matters** wants "an open culture in which we're comfortable talking about death, dying and grief" ([Hospice UK](https://www.hospiceuk.org/our-campaigns/dying-matters)).
- **The Conversation Project** writes in the first person, around what matters to the person: "What Matters to Me," "Talk about the Care I want for my Serious Illness" ([The Conversation Project](https://theconversationproject.org/get-started/)).
- **Mailchimp:** "We are plainspoken," "consider the reader's state of mind," "it's always more important to be clear than entertaining," "If you're unsure, keep a straight face" ([Mailchimp](https://styleguide.mailchimp.com/voice-and-tone/)).
- **GOV.UK on errors:** say what happened and how to fix it; no "please" (implies choice), "sorry" (doesn't help), "valid/invalid", "oops" or "you forgot" ([error message](https://design-system.service.gov.uk/components/error-message/)). Its words to avoid include deliver, empower, facilitate, leverage, robust, streamline, transform ([A to Z](https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/style-guides/a-to-z-style-guide/)).
- **The platforms are factual, and cold.** Apple: the contact needs "both the access key and your death certificate to request access after you pass away" ([Apple](https://support.apple.com/en-us/102631)). Google sends the user's own message with a footer saying they "instructed Google to send you this mail automatically" ([Google](https://support.google.com/accounts/answer/3036546)). Afterword can be warmer without softening the facts.

### 5.2 Afterword's voice

1. **Plain.** Short sentences, common words. Write for someone tired, worried, or without their reading glasses.
2. **Direct about death.** "After you die," "the person who died." People may use their own words; we don't hide behind ours.
3. **Warm through care, not adjectives.** Anticipate the next worry ("You can change this later"), use names, never rush.
4. **Steady.** The same calm tone for sign-up and for a son opening his mother's letters. No exclamation marks, no jokes.
5. **Honest about limits.** Say what Afterword is not (a will, legal advice) and what we can and cannot see.

### 5.3 Microcopy

Names, numbers, dates and time limits are examples; use the product's real values (the app code already has invitation links good for 14 days, for instance). Write dates in words in the reader's locale. Role names should match the product's model in `apps/web/src/server/plan/circle.ts`: helpers (add and change things now), trusted contacts (receive things on release), executor. Whether "circle" is shown to people or stays internal is worth testing; "the people you've chosen" is plainer.

**Buttons and links**

1. `Start your plan`
2. `Save and continue`
3. `Save and come back later`
4. `Add another person`
5. `Skip this question for now`
6. `Change` (hidden text: "Change your date of birth")
7. `Print this chapter`
8. `Print the whole plan`
9. `Invite someone to help you`
10. `Send me a sign-in link`
11. `Keep it` / `Yes, delete this letter`

**Headings and helper text**

12. Chapter opener: "The people. Who should receive what you write here, and who will tell us after you die. About 10 minutes."
13. Hint on a funeral question: "If you don't mind, you can say that. It is an answer, and it helps the people deciding."
14. Notes column, "Why we ask": "Banks ask for this first. Writing it down now saves your family a phone call they may not know how to make."
15. First visit: "This is not a will. Afterword helps you write down what matters and where things are. For a will, you'll need a lawyer or your state's own process. We'll show you how."
16. Next to sensitive fields (only if true): "Only you can read this until it is released. Our staff can't read it either."

**Empty states**

17. Letters: "No letters yet. A letter can be short. Some people write three lines." `Write a letter`
18. People: "You haven't named anyone yet. Start with one person you trust."
19. Documents: "Nothing stored here yet. Add a photo of a paper document, or just write down where the original is kept."
20. Online accounts: "No accounts listed. You don't need passwords here. Write down which accounts exist and what you'd like done with each."

**Errors**

21. "Enter your email address"
22. "Enter an email address in the right format, like name@example.com"
23. "Date of birth must include a year"
24. "Date of birth must be in the past"
25. "This file is larger than 25 MB. Try a smaller photo, or scan the page at a lower quality."
26. Our fault: "We couldn't save that just now. What you wrote is still on this page. Try again in a minute. If it keeps happening, call us on (800) 555-0142."
27. "This sign-in link has expired. Links work for 30 minutes. We can send you a new one." `Send a new link`

**Progress and saving**

28. "4 of 8 written"
29. "Saved at 3:41 p.m."
30. "That chapter is written. You can change it at any time."
31. "Welcome back, Margaret. You were last here on September 4, part way through Money and property." `Carry on where you stopped`

**Sign-in email**

32. Subject: "Your link to sign in to Afterword"
    > Hello Margaret,
    >
    > Here is your link to sign in. It works once, for the next 30 minutes.
    >
    > [Sign in to Afterword]
    >
    > If you didn't ask for this, you can ignore this email. Nobody can sign in without the link.

**Nudge email** (every few months at most, easy to stop)

33. Subject: "Your plan, three months on"
    > Hello Margaret,
    >
    > You last changed your plan on September 4. Nothing needs doing.
    >
    > If something has changed, such as a new address, a new bank or someone new in your life, it takes a few minutes to update.
    >
    > [Open your plan]
    >
    > You can change how often we write, or stop these emails, in Settings.

**Asking a trusted person to confirm a death**

34. Subject: "A question about Margaret Ellis"
    > Dear Ruth,
    >
    > Margaret Ellis named you as one of the people who would let us know after her death. Someone has told us that Margaret has died. Before we release anything she wrote, two of the people she chose need to confirm it. If this is true, we're very sorry.
    >
    > [Yes, Margaret has died]  [No, this is a mistake]
    >
    > Nothing will be sent until two people confirm. If you're not sure what to do, call us on (800) 555-0142 and a person will help.

**The message a recipient gets after a release**

35. Subject: "Letters and wishes from Margaret Ellis"
    > Dear David,
    >
    > Before she died, Margaret Ellis wrote some things down in Afterword and asked us to send them to you. They were released on March 12, after Ruth Ellis and Tom Baker confirmed her death.
    >
    > We're sorry. We know this may not be an easy email to open.
    >
    > There is no rush. The link stays open for a year, and you can print everything or save it as a PDF.
    >
    > [Read what Margaret left for you]
    >
    > If this reached the wrong person, or you'd like help, reply to this email. A person will answer.

**Endings**

36. To the trusted people, after release: "Margaret's plan has been sent to the 4 people she chose. Thank you for doing this for her."
37. Deleting: heading "Delete your plan and everything in it"; body "This can't be undone. We delete your plan within 30 days and our backups within 90." `Yes, delete my plan` (oxblood, only after a first step in a neutral style)
38. After inactivity: "You were away for a while, so we signed you out to keep your plan safe. Everything you wrote was saved."

### 5.4 Words

**Avoid**

| Avoid | Why | Use instead |
|---|---|---|
| passed away, passed on, lost, departed | Euphemism; GOV.UK uses "died" ([GOV.UK](https://www.gov.uk/when-someone-dies)) | died, death, after you die |
| deceased, decedent | Legal, cold | the person who died, or their name |
| loved ones (as a default) | Stock phrase | your family and friends, the people you choose, names |
| legacy, journey, transition | Inflated | your plan, what you leave |
| peace of mind, rest easy | A promise we can't measure | the concrete result: "your family will know where the deeds are" |
| seamless, effortless, simply, just, easy | Marketing; blames whoever finds it hard | name the steps and the time |
| unlock, empower, leverage, streamline, robust | GOV.UK words to avoid ([A to Z](https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/style-guides/a-to-z-style-guide/)) | plain verbs |
| vault, fortress, bank-grade, military-grade | Fear and hype | what we actually do, if true: "encrypted", "we can't read it" |
| digital assets, data, content, user | Jargon | online accounts, what you've written, you |
| oops, whoops, awesome, congrats, you're all set | Wrong register ([GOV.UK](https://design-system.service.gov.uk/components/error-message/)) | a plain statement |
| please, sorry (in validation errors) | GOV.UK: implies choice, doesn't help | the instruction |
| invalid, required, forbidden | Blames, adds nothing | what to enter |
| submit | Form jargon | send, save, confirm |
| final wishes, last wishes (in headings) | Heavy, urgent | your wishes, your funeral |

**Use:** died, death, after you die; write, letter, chapter, plan, contents, print, save, change; the people you choose; "You can change this later"; "There is no rush"; "About 10 minutes"; "Not provided"; names, real dates and times; "we" for Afterword and "you" for the reader, never "users".

---

## 6. Illustration and imagery

**Photographs of people: no.** Stock imagery tends to show older people as frail and dependent; the Centre for Ageing Better built a free library specifically to "challenge the idea that all older people are frail and vulnerable" ([Centre for Ageing Better](https://ageing-better.org.uk/news/age-positive-image-library-launched)). Even good photos invite comparison: a widow does not need a smiling couple on a porch. Candles, sunsets and held hands drift toward the sympathy card. If a photo is ever needed (of the printed binder, say), photograph real objects in real light.

**Illustrated people: no.** In my judgement flat vector characters now read as a startup house style, and illustrated old people slide into caricature.

**Instead:**

1. **Typography as the image.** A chapter number, a well-set title and a rule finish a page.
2. **A few ornaments.** A drawn hedera leaf (the wordmark's mark, also closing each chapter), a dinkus or Literata's ⁂ for breaks, § in the printed binder. At most one per screen.
3. **Public-domain botanical engravings, sparingly.** The Biodiversity Heritage Library's Flickr account lists 319,661 images ([BHL on Flickr](https://www.flickr.com/photos/biodivlibrary/)). In the US an item is public domain if published 95 or more years ago; check each item's Copyright Status field; in-copyright items are usually CC BY-NC-SA and need the rights holder for commercial use; credit as "Image from the Biodiversity Heritage Library. Contributed by [Holding Institution]" ([BHL](https://about.biodiversitylibrary.org/help/copyright-and-reuse/)). Pick one plant family (evergreen leaves echo the hedera), reproduce as one-colour line engravings in `ink-soft`, and use them only on the marketing home page, the colophon and the binder's title page. Never behind text.
4. **No paper texture on screen.** It lowers contrast, costs bandwidth and tips into kitsch. The paper colour already says paper.

**Icons: almost none.** Friedman advises not relying on icons and adding labels ([Smashing](https://www.smashingmagazine.com/2024/02/guide-designing-older-adults/)). No stock icon set, no emoji. If an icon is unavoidable, draw it to match Literata's stroke and put a word beside it.

---

## 7. Motion

- Respect `prefers-reduced-motion` (Baseline since 2020); scaling or panning large objects can trigger vestibular discomfort ([MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion)).
- WCAG 2.3.3: interaction-triggered motion can be turned off unless essential; vestibular reactions "include dizziness, nausea and headaches" ([WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html)).
- NN/g: avoid moving elements for seniors ([Nielsen 2013](https://www.nngroup.com/articles/usability-seniors-improvements/)).

Rules: colour and opacity only, plus the 2px button press. 120 to 180ms, ease-out, never over 200ms. No page transitions, scroll reveals, parallax, carousels, autoplay, skeleton shimmer, typing effects, confetti or count-ups. Slow loads get a sentence ("Opening your plan…"), not a spinner. Disclosures open instantly. Speed is the motion ([Mod](https://craigmod.com/essays/fast_software/)).

---

## Proposed identity for Afterword

### Name treatment and wordmark

An afterword is the part of a book written after the main text, often by the author, looking back. The mark should look like a title page, not a logo.

- **Wordmark:** "Afterword" in Literata 500 at a large optical size, title case, default spacing. Before it, a small hedera leaf drawn in oxblood, sitting on the baseline at about x-height. Everything else in ink.
- **Favicon:** the leaf alone, oxblood on paper.
- **In running text** it is just a word in Literata. Never show ".diy" in the mark.
- **Colophon line:** "Set in Literata and Atkinson Hyperlegible. Made in [place] by [names]."

### Type system

Root size stays at the browser default (normally 16px), so rem values follow the person's setting. Mobile applies below 40rem.

| Level | Family | Desktop | Mobile | Weight | Line height | Notes |
|---|---|---|---|---|---|---|
| Title page (marketing, binder) | Literata | 48px / 3rem | 36px / 2.25rem | 500 | 1.1 | `text-wrap: balance` |
| H1 (chapter or question) | Literata | 40px / 2.5rem | 32px / 2rem | 500 | 1.15 | one per page |
| H2 | Literata | 28px / 1.75rem | 24px / 1.5rem | 600 | 1.25 | |
| H3 | Literata | 22px / 1.375rem | 21px / 1.3125rem | 700 | 1.35 | |
| Lead paragraph | Literata | 24px / 1.5rem | 21px / 1.3125rem | 400 | 1.5 | chapter openers |
| Body | Literata | 20px / 1.25rem | 19px / 1.1875rem | 400 | 1.6 | max-width 32em, `text-wrap: pretty` |
| Notes, captions | Literata | 18px / 1.125rem | 18px | 400 | 1.55 | `ink-soft` |
| Running heads | Literata small caps | 18px / 1.125rem | 17px | 500 | 1.4 | `all-small-caps`, `letter-spacing: 0.06em` |
| Field label | Atkinson Next | 20px / 1.25rem | 20px | 700 | 1.4 | above the field |
| Typed text | Atkinson Next | 20px / 1.25rem | 20px | 400 | 1.4 | `lining-nums tabular-nums` |
| Hint | Atkinson Next | 18px / 1.125rem | 18px | 400 | 1.5 | `ink-soft` |
| Button | Atkinson Next | 19px / 1.1875rem | 19px | 700 | 1.2 | sentence case |
| Navigation, status, meta | Atkinson Next | 17px / 1.0625rem | 17px | 600 | 1.4 | the smallest size anywhere |
| Codes and keys | Atkinson Hyperlegible Mono | 20px / 1.25rem | 20px | 500 | 1.5 | `letter-spacing: 0.05em`, groups of four |

Self-host variable WOFF2 files (Literata roman and italic, Atkinson Next roman and italic, Atkinson Mono roman), subset to Latin, `font-display: swap`. Fallbacks `Georgia, serif` and `system-ui, sans-serif`.

### Colour tokens

Light (default). All ratios computed with the WCAG formula.

| Token | Hex | Use | Contrast |
|---|---|---|---|
| `--paper` | `#FAF6EE` | page background | |
| `--paper-deep` | `#F1EADC` | notes column, insets | |
| `--field` | `#FFFDF8` | inside inputs | |
| `--ink` | `#221E19` | text, headings, focus ring | 15.37:1 on paper, 13.84 on paper-deep, 16.29 on field |
| `--ink-soft` | `#4E463B` | hints, captions, metadata | 8.61:1 on paper, 7.75 on paper-deep, 9.13 on field |
| `--blue-black` | `#234A78` | links, primary button, current place | 8.39:1 on paper, 7.55 on paper-deep, 8.90 on field; paper text on it 8.39 |
| `--blue-black-deep` | `#183659` | button hover and bottom edge | paper text on it 11.39:1 |
| `--oxblood` | `#7E2A22` | errors, destructive buttons, wordmark leaf | 8.69:1 on paper, 7.83 on paper-deep, 9.22 on field; paper text on it 8.69 |
| `--oxblood-wash` | `#F7E8E2` | optional error summary background | ink on it 13.88:1, oxblood on it 7.85 |
| `--line` | `#7A6F60` | input, checkbox and radio borders | 4.56:1 on paper, 4.84 on field, 4.11 on paper-deep (needs 3:1) |
| `--rule` | `#D8CDBA` | decorative hairlines only | 1.46:1, never the only edge of a control |

Dark (when chosen):

| Token | Hex | Contrast |
|---|---|---|
| `--paper` | `#1C1A17` | background |
| `--paper-deep` | `#26231F` | background |
| `--field` | `#14130F` | background |
| `--ink` | `#ECE5D8` | 13.86:1 on paper, 12.49 on paper-deep, 14.84 on field |
| `--ink-soft` | `#C4BAA8` | 9.04:1, 8.15 on paper-deep |
| `--blue-black` | `#A8C2E3` | 9.50:1, 8.56 on paper-deep; dark text on it 9.50 |
| `--blue-black-deep` | `#C3D5EC` | dark text on it 11.62:1 |
| `--oxblood` | `#EDA79C` | 8.77:1, 7.90 on paper-deep; dark text on it 8.77 |
| `--line` | `#8E8474` | 4.72:1, 5.05 on field |
| `--rule` | `#3F3A33` | 1.54:1, decorative only |

Every text pairing meets AAA (7:1). Every control boundary meets 3:1. Blue-black against ink is only 1.83:1, which is why links are always underlined.

### Spacing scale

4px base, in rem: `0.25` (4), `0.5` (8), `0.75` (12), `1` (16), `1.5` (24), `2` (32), `3` (48), `4` (64), `6` (96), `8` (128).

- Label to input 8px; hint to input 8px; between form groups 32px; last field to button 32px.
- Page side margins 24px on phones, 48px on tablets; on desktop, centre the reading and notes columns as a pair, nudged left.
- 96px above a chapter number on desktop, 48px on phones.

### Borders and rules

- **Hairline:** 1px `--rule` between ledger rows and contents entries, and under the header.
- **Chapter rule:** 2px `--ink` under chapter titles and above the contents list.
- **Controls:** 2px `--line`; 3px `--ink` on focus; 3px `--oxblood` on error.
- **Radius:** 2px inputs, 3px buttons, 0 elsewhere. No pills.
- **Shadows:** none, except the button's 2px bottom edge.
- **Boxes:** only two. The notes column (`--paper-deep`, no border) and the error summary (3px `--oxblood` border on all four sides, heading "There is a problem"). No coloured left stripes.

### Buttons, inputs, focus

```css
.button {
  font: 700 1.1875rem/1.2 "Atkinson Hyperlegible Next", system-ui, sans-serif;
  min-height: 3rem;                       /* 48px */
  padding: 0.75rem 1.5rem;
  border: 0;
  border-radius: 3px;
  background: var(--blue-black);
  color: var(--paper);
  box-shadow: 0 2px 0 var(--blue-black-deep);
}
.button:hover  { background: var(--blue-black-deep); }
.button:active { transform: translateY(2px); box-shadow: none; }
.button--secondary { background: var(--paper-deep); color: var(--ink);
  border: 2px solid var(--line); box-shadow: 0 2px 0 var(--line); }
.button--warning   { background: var(--oxblood); color: var(--paper); }

.input {
  font: 400 1.25rem/1.4 "Atkinson Hyperlegible Next", system-ui, sans-serif;
  font-variant-numeric: lining-nums tabular-nums;
  min-height: 3.25rem;                    /* 52px */
  padding: 0.5rem 0.75rem;
  background: var(--field);
  color: var(--ink);
  border: 2px solid var(--line);
  border-radius: 2px;
}
.input[aria-invalid="true"] { border: 3px solid var(--oxblood); }

:focus-visible { outline: 3px solid var(--ink); outline-offset: 3px; }
.input:focus-visible { border: 3px solid var(--ink); outline-offset: 2px; }

a { color: var(--blue-black); text-decoration: underline;
    text-decoration-thickness: 1px; text-underline-offset: 0.18em; }
a:hover { text-decoration-thickness: 2px; }
```

- Checkboxes and radios 32px, 2px `--line` border, drawn ink tick, whole label clickable.
- Radios instead of selects for short lists.
- Letter text areas at least 10 lines, in Literata 20px, so writing a letter looks like writing.

### Iconography

Words first. Five drawn glyphs at most: tick, back arrow, external-link mark, printer (beside "Print"), hedera. 1.5px stroke at 20px, in `--ink`, always next to a word. No icon library, no emoji.

### Imagery

No photos or illustrations of people. Typography and a few drawn ornaments carry the identity. BHL botanical engravings, one colour, only on the marketing home page, colophon and binder title page, credited. No textures on screen.

### Motion

Colour and opacity only, 120 to 180ms, ease-out, removed under `prefers-reduced-motion: reduce`. The only movement is the 2px button press.

### Voice principles

1. Plain: short sentences, common words.
2. Direct: say "died."
3. Warm through care: anticipate the next worry, use names, never rush.
4. Steady: one calm tone everywhere, no exclamation marks, no jokes.
5. Honest: say what Afterword is not, and what we can and cannot see.

### Do / don't checklist

Check every screen against this list.

**Do**

1. Body in Literata at 1.25rem (1.1875rem on phones), line height 1.6, max width 32em.
2. All sizes in rem. Test with a 24px browser default and at 200% zoom.
3. Only the colour tokens above; every text pairing at 7:1 or more.
4. Underline every link.
5. One heading per page, phrased as the question when the page asks one.
6. One question per page, unless the parts belong together (an address).
7. Labels above fields, always visible; field width matches the answer.
8. Errors as instructions, above the field and in a focused "There is a problem" summary.
9. Status in words, with a tick for "Written", never colour alone.
10. One primary button per page, left-aligned, at least 48px tall, labelled with what it does.
11. Accept spaces, dashes and brackets in numbers, and month names in dates.
12. Show when something was saved, with the time.
13. A clean printed version of every page.
14. Lining, tabular figures in forms and tables.
15. Real words in every mock-up, read aloud before shipping.
16. Empty, loading, error and expired states designed with the happy path.
17. A visible 3px focus ring on everything focusable.

**Don't**

18. Inter, Fraunces, Instrument Serif, Space Grotesk, Geist, or a system-font-only stack.
19. Gradients, glass, glows, coloured shadows.
20. Cards with soft shadows and large radii; use space and hairlines.
21. A coloured stripe on the left or top edge of anything.
22. Three-icon-card grids, stat banners, badges above headings, all-caps eyebrow labels.
23. Emoji or stock icon sets.
24. Photos or illustrations of people.
25. Percentages, rings, streaks, points, badges, confetti.
26. Placeholder or floating labels; date pickers for known dates; dropdowns for short lists.
27. Animating position, scale or scroll; anything over 200ms; ignoring reduced motion.
28. Red for anything but problems and actions that cannot be undone; yellow or pale tints carrying meaning.
29. "Passed away", "loved ones", "journey", "seamless", "unlock", "peace of mind", "oops", "invalid", "submit"; exclamation marks.
30. Timing anyone out without warning, or losing what they typed.

---

## Sources

**Generated look and craft**
- Anthropic, [Improving frontend design through Skills](https://claude.com/resources/articles/improving-frontend-design-through-skills) (Nov 2025)
- Adrian Krebs, [Scoring Show HN submissions for AI design patterns](https://www.adriankrebs.ch/blog/design-slop/) (Apr 2026)
- GIGAZINE, [Show HN design pattern analysis](https://www.gigazine.net/gsc_news/en/20260423-design-slop) (Apr 2026)
- Alan West, [Why every AI-built website looks the same](https://dev.to/alanwest/why-every-ai-built-website-looks-the-same-blame-tailwinds-indigo-500-3h2p)
- Kosta Canatselis, [Spot the Slop](https://world.hey.com/kostac/spot-the-slop-a-ui-designer-s-guide-to-fixing-ai-defaults-4c448c9c) (Jul 2026)
- Tanya Donska, [AI Makes Bad Design Look Good Enough](https://builtin.com/articles/ai-design-slop-era) (Nov 2026)
- iA, [Web Design is 95% Typography](https://ia.net/topics/the-web-is-all-about-typography-period); [iA Writer](https://ia.net/writer)
- [Stripe Press](https://stripe.press/); [Robin Sloan](https://www.robinsloan.com/); [Are.na, About](https://www.are.na/about); [Things](https://culturedcode.com/things/)
- Craig Mod, [A Simpler Page](https://craigmod.com/essays/a_simpler_page/); [Fast Software, the Best Software](https://craigmod.com/essays/fast_software/)
- Bram.us, [The Web's Grain](https://www.bram.us/2015/03/04/the-webs-grain/) (on Frank Chimero)
- Matthew Butterick, Practical Typography: [rules and borders](https://practicaltypography.com/rules-and-borders.html), [line length](https://practicaltypography.com/line-length.html), [small caps](https://practicaltypography.com/small-caps.html), [alternate figures](https://practicaltypography.com/alternate-figures.html)
- Wikipedia: [Dinkus](https://en.wikipedia.org/wiki/Dinkus), [Fleuron](https://en.wikipedia.org/wiki/Fleuron_(typography)), [Rubrication](https://en.wikipedia.org/wiki/Rubrication), [Book paper](https://en.wikipedia.org/wiki/Book_paper), [Color blindness](https://en.wikipedia.org/wiki/Color_blindness)
- MDN: [text-wrap](https://developer.mozilla.org/en-US/docs/Web/CSS/text-wrap), [hanging-punctuation](https://developer.mozilla.org/en-US/docs/Web/CSS/hanging-punctuation), [font-variant-numeric](https://developer.mozilla.org/en-US/docs/Web/CSS/font-variant-numeric), [@page](https://developer.mozilla.org/en-US/docs/Web/CSS/@page), [prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion)

**Reading, vision and older adults**
- Arditi & Cho, [Serifs and font legibility](https://pmc.ncbi.nlm.nih.gov/articles/PMC4612630) (2005)
- Bernard, Liao & Mills, [Font type and size, online text, older adults](https://doi.org/10.1145/634067.634173) (CHI '01); Bernard et al., [Online text size and typeface legibility for older males and females](https://portfolio.erau.edu/en/publications/examining-perceptions-of-online-text-size-and-typeface-legibility/) (2001)
- Hou, Anicetus & He, [How to design font size for older adults](https://pmc.ncbi.nlm.nih.gov/articles/PMC9376262/) (2022)
- Legge & Bigelow, [Does print size matter for reading?](https://pmc.ncbi.nlm.nih.gov/articles/PMC3428264/) (2011)
- Paramei, [Color discrimination across four life decades](https://opg.optica.org/abstract.cfm?URI=josaa-29-2-A290) (2012)
- NN/g: [Nielsen 2013](https://www.nngroup.com/articles/usability-seniors-improvements/), [Kane 2019](https://www.nngroup.com/articles/usability-for-senior-citizens/), [Moran 2017](https://www.nngroup.com/articles/flat-ui-less-attention-cause-uncertainty/), [Budiu 2020](https://www.nngroup.com/articles/dark-mode/)
- Vitaly Friedman, [A Guide To Designing For Older Adults](https://www.smashingmagazine.com/2024/02/guide-designing-older-adults/) (2024)
- W3C WAI, [Developing Websites for Older People](https://www.w3.org/WAI/older-users/developing/)
- WCAG 2.2 Understanding: [1.4.6](https://www.w3.org/WAI/WCAG22/Understanding/contrast-enhanced.html), [1.4.8](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html), [2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html), [2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html), [G183](https://www.w3.org/WAI/WCAG22/Techniques/general/G183)
- W3C, [CSS Values 4: reference pixel](https://www.w3.org/TR/css-values-4/#reference-pixel)

**Fonts**
- TypeTogether, [Literata](https://www.typetogether.com/literata-font); Braille Institute, [Atkinson Hyperlegible](https://www.brailleinstitute.org/freefont/)
- [google/fonts ofl directory](https://github.com/google/fonts/tree/main/ofl), including [Source Serif 4](https://github.com/google/fonts/tree/main/ofl/sourceserif4) and [Atkinson Hyperlegible Mono](https://github.com/google/fonts/tree/main/ofl/atkinsonhyperlegiblemono)

**Patterns and print**
- GOV.UK, [Government Design Principles](https://www.gov.uk/guidance/government-design-principles)
- GOV.UK Design System: [type scale](https://design-system.service.gov.uk/styles/type-scale/), [complete multiple tasks](https://design-system.service.gov.uk/patterns/complete-multiple-tasks/), [question pages](https://design-system.service.gov.uk/patterns/question-pages/), [check answers](https://design-system.service.gov.uk/patterns/check-answers/), [button](https://design-system.service.gov.uk/components/button/), [focus states](https://design-system.service.gov.uk/get-started/focus-states/), [date input](https://design-system.service.gov.uk/components/date-input/), [error summary](https://design-system.service.gov.uk/components/error-summary/), [error message](https://design-system.service.gov.uk/components/error-message/)
- Adam Silver, [Form design from zero to hero](https://adamsilver.io/blog/form-design-from-zero-to-hero-all-in-one-blog-post/)
- Smashing Magazine, [Print stylesheets in 2018](https://www.smashingmagazine.com/2018/05/print-stylesheets-in-2018/)

**Voice**
- GOV.UK, [What to do when someone dies](https://www.gov.uk/when-someone-dies); [A to Z style guide](https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/style-guides/a-to-z-style-guide/)
- Hospice UK, [Dying Matters](https://www.hospiceuk.org/our-campaigns/dying-matters)
- The Conversation Project, [Get started](https://theconversationproject.org/get-started/)
- Mailchimp, [Voice and tone](https://styleguide.mailchimp.com/voice-and-tone/)
- Apple, [Legacy Contact](https://support.apple.com/en-us/102631); Google, [Inactive Account Manager](https://support.google.com/accounts/answer/3036546)

**Imagery**
- Centre for Ageing Better, [Age-positive image library](https://ageing-better.org.uk/news/age-positive-image-library-launched)
- Biodiversity Heritage Library, [Copyright and reuse](https://about.biodiversitylibrary.org/help/copyright-and-reuse/); [BHL on Flickr](https://www.flickr.com/photos/biodivlibrary/)
