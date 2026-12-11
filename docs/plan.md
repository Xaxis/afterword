# Afterword: the plan

Afterword helps an older adult gather everything the people they leave behind will need, and
makes sure the right people get it at the right time. The founder's mom is the first user: if she
can't use a feature comfortably on her own, it isn't done.

This file says where things stand, what comes next and why, and what only the owner can decide.
The evidence is in `docs/research/`; how the product works is in `docs/product/`; how to prove
any feature works is in `.claude/skills/verify/`.

## Where it stands (2026-12-10)

Built, tested and live at https://afterword.diy (Vercel project `afterword`, team xaxis-projects).
Sign-in mail goes out from hello@afterword.diy. `apps/web/scripts/live-check.ts` proves the live
site end to end after each deploy: a new person signs up with an emailed code, starts a plan,
keeps a photo with an entry, downloads everything and deletes the plan.

| Part | What a person can do | Proof |
|---|---|---|
| Sign-in | Get a six-number code by email, or use a passkey | `scripts/flow-check.ts`, `scripts/passkey-check.ts` |
| The plan | Nine chapters, guided start through the essentials, entries with plain fields, secrets refused, sharing per entry or a whole chapter at once, removing and bringing back, print, deleting a plan for good | `test/plan.test.ts`, `test/erase.test.ts`, flow-check, delete-check, shots |
| Make it count | Each entry that needs signing, filing or a company's form, its steps tracked, its state's own rule; the front page names each kind once, and one page shows how far every entry has come | `test/steps.test.ts`, `scripts/pathway-check.ts` |
| Papers and photos | A scan or photo kept with an entry, sealed, following the entry's sharing and release | `test/entry-files.test.ts`, `scripts/files-check.ts` |
| The circle | Invite helpers and trusted contacts, name an executor, approve, change, remove | `test/plan.test.ts`, shots |
| What to do now | After a death, everyone in the circle gets a list built from the plan, in the order the work comes (funeral home, death certificates counted, Social Security, the will, each account by name, credit bureau, probate, the final return), each task taken on and marked done for the others to see | `test/after.test.ts`, core `test/after.test.ts`, `scripts/after-visit.ts` |
| Asked, not assumed | When her circle says she can no longer manage, opening her signed-in tablet doesn't end it: her plan asks "Are you managing your own affairs?" and one press ends it. A report of her death still stops on a visit | `test/release.test.ts`, `scripts/release-check.ts` |
| Ready to reach the family | The planner's front page names what only she can still put in place: an executor (suggested from her will), two trusted contacts, entries that would reach nobody | `test/ready.test.ts`, `scripts/for-someone-check.ts` |
| For someone else | A son or daughter starts a plan for a parent, builds it with the helpers they invite, then invites the parent to take it over; until then nothing in it can be passed on, and who sees and receives what waits for them | `test/started-for.test.ts`, `scripts/for-someone-check.ts` |
| Passing it on | Report, a second person's confirmation, a wait the planner can stop with one press (the same link in every email), incapacity and death releases, and a living planner taking a plan back | `test/release.test.ts`, `scripts/release-check.ts`, `scripts/takeback-check.ts` |
| Notes | Photos, PDFs or typed notes read into suggestions a person keeps or sets aside; secrets left out first | `test/notes.test.ts`, `scripts/notes-check.ts`, one real reading in `scripts/reader-check.ts` |
| Notes by email | The planner gives the plan an address and chooses who may send | `test/notes-email.test.ts` (production waits on the owner, below) |
| Own AI key | Read notes with your own Anthropic or OpenAI account | notes-check |
| Claude and ChatGPT | Connect over MCP and do the site's workflows by talking: the guided start's questions and answers, search, add and change entries (each waits as "needs checking"), who receives what, notes waiting, and after a death the family's "What to do now" with who's doing which task. Three ready-made prompts. The address copies with one press | `test/mcp.test.ts`, `scripts/connector-check.ts`, `scripts/copy-check.ts` |
| Keeping in touch | "Your plan, six months on" to the planner (every 3, 6 or 12 months, or never); "Check on me" for someone who lives alone: check-ins with an "I'm fine" link, then the circle asked to check, never a release; a trusted contact's yearly note | `test/touch.test.ts`, `scripts/touch-check.ts` |
| Safeguards | A helper's first week without money and property; "I'm worried about June" for trusted contacts, pausing every change that widens access for 14 days, with the Eldercare Locator; "What others have done" for the planner, and a weekly note of who did how much; a calm check before removing someone long in the circle soon after someone new | `test/safeguards.test.ts`, `scripts/safeguards-check.ts` |
| Lost email | A printed recovery sheet with one single-use code; at /recover it and a new address move the account, with the old address and trusted contacts told | `test/recovery.test.ts`, `scripts/recovery-check.ts` |
| Letters outside the circle | A letter emailed, three days after a death, to someone with no account: a link to a page with only that letter | `test/letters.test.ts`, `scripts/letters-check.ts` |
| The look | Cards, real buttons, a progress bar, an icon per chapter, light and dark, phone and computer (`docs/product/design-direction.md`) | `scripts/shots.ts`, every check script |
| Getting it out | Download everything you can see as one file: the plan as a page that opens offline, and every paper | `test/export.test.ts`, `scripts/export-check.ts`, live-check |
| Monitoring | Overlook watches health, both crons, errors and (cookieless) visits to public pages | `scripts/overlook-check.ts`, a recorded release-cron beat |

## Waiting on the owner

Nothing below can be done from here. Everything else is.

0. **Should Afterword prepare deeds?** The owner asked for a quitclaim deed into the planner's
   trust, "notarized as a proposal, proper form". The research (`08-legal-pathways.md`, section 4)
   puts deed preparation on the wrong side of the line: Texas reserves paid deed preparation to
   lawyers, North Carolina leaves real estate out of its safe harbor for document software, and
   *Janson v. LegalZoom* held that filling a person's own document from their answers can be the
   practice of law whatever the disclaimer says. Built instead: the home's "Make it count" steps
   (decide with a lawyer, the county's form, notary, record) and the trust's "move your home into
   the trust" step. Generating the filled-in deed would need a licensed lawyer behind it, for
   example a partner who reviews and signs off each deed. Owner's call.

0b. **Prices.** Keeper is set up in Admission's test mode with no price yet: Admission asks the
   owner to confirm any price, test mode included. The research says $59 a year; say yes or another
   number, and it goes on in test mode to try with a test card, then live when you say so. Two
   things need more than a yes: "Keeper once" ($179, no renewals) needs Admission to sell a one-time
   price, which it doesn't today, and the Family plan needs its coordinator view built first.

1. **Notes by email needs a Resend team of Afterword's own.** Any full-access key on a team can
   read every email that team receives, and the shared team's key sits in four other projects. In
   Resend: make a team called Afterword, make a full-access API key in it, and put it in `.env`
   as `RESEND_INBOUND_KEY`. Then `node tools/inbound-setup.mjs` does the rest (adds
   `in.afterword.diy` with receiving on, the webhook, its secret) and prints one MX record for
   Namecheap. Until then the page says notes by email aren't switched on yet.
2. **The name.** Afterword Inc. holds live USPTO registrations for AFTERWORD covering
   death-planning software and estate-planning information (Reg. Nos. 8053907 and 8413711;
   `docs/research/06-business.md`). A rename is far cheaper before launch than after. Building
   continues under the name; nothing name-dependent (a logo, marketing) gets made until you
   decide.

## Next, in order

Each step ends proven (`.claude/skills/verify/`) and shipped before the next starts.

1. **Connect a real assistant.** The site, mail and tracker are proven on afterword.diy; what
   no script can do is add Afterword as a custom connector in Claude (and in a ChatGPT workspace
   that allows them), allow it, and ask it to read the plan and add an entry.
2. **Sit with the first user.** Watch the founder's mom start her plan on her own device, without
   help, and write down every place she pauses. Fix those before anything new. This is the test
   the whole product answers to. Until then, `apps/web/scripts/first-visit.ts` walks a first
   visit on a phone and shoots every screen in order, for a read as a newcomer would see it. The
   first such read (2026-12-10) found her asked her name twice, "This doesn't apply to me" under
   her own name, a second press on a slow phone answering the same question twice, "Question 1
   of 25", a sign-in page for someone who came to start, and a dozen smaller pauses; all fixed.
   `scripts/circle-visit.ts` does the same for the people she invites, from the email on. Its
   first read found a son sent to the form for reporting her death when he opened "how it's
   passed on", her own questions shown to her daughter as if they were the daughter's ("This
   doesn't apply to me"), "the words June'd like said", and an email warning "we'll never ask for
   a sign-in code" just before asking them to type one; all fixed. `scripts/after-visit.ts` walks
   a death, from the report to each person's view and a letter outside the circle. Its first read
   found an executor shown the planner's own steps ("Ask the bank for its payable-on-death form"),
   "Only June can see this now. After June dies, it goes to Sarah" above the letter Sarah was
   reading, "the plan will be passed on December 17" read as a date of death, a sister told of the
   death in a side clause, and a planner taking her plan back never told her sister had already
   been sent a letter; all fixed.
3. **A legal pathway for every part of a plan** (the owner's ask, 2026-12-09). Built: "Make it
   count" on every entry that needs signing, filing or a company's form, its steps tracked, and
   the next step of each on the front page; the plan's state, and that state's own rule on the
   steps that differ (wills, health care agents, financial powers of attorney, funeral agents,
   transfer-on-death deeds), each with its source and date; and for the home, who signs a deed in
   each state and what goes with a deed into your own trust (tax and the state's forms). Next: the
   deed itself, which needs the owner's decision (above); `10-deeds-into-trust.md` section 6 says
   what a deed feature would take. Each entry should end
   in the step that makes it count: the state's advance directive or POLST form, beneficiary and
   payable-on-death designations, a transfer-on-death deed, the providers' own legacy-contact
   tools, a guardian named in the will, the will signed with the right witnesses. Afterword points
   to official forms and professionals and tracks each step (chosen, signed, witnessed, where the
   original is); it never drafts. Research in `docs/research/08-legal-pathways.md`, then the
   taxonomy, then the screens.
4. **Paying for it,** through Admission (the owner's billing service), on the research's terms:
   the essentials, the circle, the connectors and release are free forever; Keeper $59 a year or
   $179 once; Family $99 a year; no monthly plan. After a death, billing stops, nothing is deleted,
   and a released plan stays readable free for at least 10 years (`06-business.md`, section 2).
   Prices go live only after the owner sees them in test mode. Built, in test mode: Admission
   product `afterword` with Free (a circle of 3, 3 letters, 100 MB of papers, 20 note pages read a
   month) and Keeper (no limits, 10 GB); the limits checked where things are added; "Your plan" in
   Settings with "Get Keeper" and "Manage billing"; billing ended by a death release. Production
   has no key, so nothing is limited there. Waiting on the owner (see "Waiting on the owner"):
   Keeper's price, "Keeper once" (Admission sells only monthly and yearly), and the Family plan
   (its coordinator view isn't built).
5. **Closer to the research on passing a plan on** (`docs/research/03-trust-release-security.md`,
   sections 1 and 2). Built: only trusted contacts of 30 days confirm; a report of a death nobody
   else can confirm needs an obituary link or the funeral home's name (not a death certificate,
   which often shows the Social Security number); an incapacity release ends after 90 days unless
   renewed; "Check on me" for a planner who lives alone (section 1.9) and a trusted contact's
   yearly note (1.3), by email. Still to do: warnings and check-ins by text message as well as
   email, which needs a text-message provider (the owner's account and money). Section 5.4's
   safeguards: built, a helper's first week, the trusted contact's pause, and what others have
   done with its weekly note, and the isolation check; not yet, the 7-day hold on every widening
   change, and session signals.
6. **Closer to the research on the plan itself** (`01-domain.md`, `02-users-and-emotional-design.md`).
   Built: "I'm not sure" on every essential, kept as something to find out; "It's still right" and
   "Worth a look again" for entries untouched in a year; "Stop for today" on every question; pets,
   long-term care, dependents, conditions and allergies, pensions and debts among the essentials
   (the POLST, insurance cards and the car stay optional); a note's suggestions checked three at a
   time, each number ticked as checked against the note.
7. **Smaller things.** Built: `passkey-check.ts` drives passkeys with a virtual authenticator, and
   found two sign-in bugs it now guards (a second passkey prompt or tab undid the first one's
   challenge; two first requests got two asker cookies). Still to do: MCP on SDK v2 (protocol
   2026-07-28); a published ChatGPT app (consumer plans can't add custom connectors) and a Claude
   directory listing, both once the product has a name it can keep.
8. **First partners,** once the product has a name it can keep: solo estate-planning attorneys
   (prepaid Keeper codes for clients), then hospices and Area Agencies on Aging as free
   distribution (`06-business.md`, section 3).

## Open questions

Only the owner's. Everything else has been decided and is written down where it applies.

- Rename before launch? (Waiting on the owner, item 2.)
- Does the founder's mom want to be the first user on afterword.diy itself, or on a copy first?
- Prices: the research's recommendation is in "Next", step 7. Say if you want different ones;
  otherwise they go to test mode as written.
