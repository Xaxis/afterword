# Afterword: the plan

Afterword helps an older adult gather everything the people they leave behind will need, and
makes sure the right people get it at the right time. The founder's mom is the first user: if she
can't use a feature comfortably on her own, it isn't done.

This file says where things stand, what comes next and why, and what only the owner can decide.
The evidence is in `docs/research/`; how the product works is in `docs/product/`; how to prove
any feature works is in `.claude/skills/verify/`.

## Where it stands (2026-12-09)

Built, tested and deployed to Vercel (project `afterword`, team xaxis-projects). It answers today
at https://afterword-black.vercel.app and will answer at https://afterword.diy once the DNS below
is in. Sign-in mail can't go out until the mail records are in too.

| Part | What a person can do | Proof |
|---|---|---|
| Sign-in | Get a six-number code by email, or use a passkey | `scripts/flow-check.ts` |
| The plan | Nine chapters, guided start through the essentials, entries with plain fields, secrets refused, sharing per entry, removing and bringing back, print, deleting a plan for good | `test/plan.test.ts`, `test/erase.test.ts`, flow-check, delete-check, shots |
| Papers and photos | A scan or photo kept with an entry, sealed, following the entry's sharing and release | `test/entry-files.test.ts`, `scripts/files-check.ts` |
| The circle | Invite helpers and trusted contacts, name an executor, approve, change, remove | `test/plan.test.ts`, shots |
| Passing it on | Report, a second person's confirmation, a wait the planner can stop with one press (the same link in every email), incapacity and death releases, and a living planner taking a plan back | `test/release.test.ts`, `scripts/release-check.ts`, `scripts/takeback-check.ts` |
| Notes | Photos, PDFs or typed notes read into suggestions a person keeps or sets aside; secrets left out first | `test/notes.test.ts`, `scripts/notes-check.ts`, one real reading in `scripts/reader-check.ts` |
| Notes by email | The planner gives the plan an address and chooses who may send | `test/notes-email.test.ts` (production waits on the owner, below) |
| Own AI key | Read notes with your own Anthropic or OpenAI account | notes-check |
| Claude and ChatGPT | Connect over MCP: read, and add entries that wait as "needs checking" | `test/mcp.test.ts`, `scripts/connector-check.ts` |
| Monitoring | Overlook watches health, both crons, errors and (cookieless) visits to public pages | `scripts/overlook-check.ts`, a recorded release-cron beat |

## Waiting on the owner

Nothing below can be done from here. Everything else is.

1. **Point afterword.diy at Vercel** (Namecheap, Advanced DNS):
   - `A` record, host `@`, value `216.150.1.1`, and a second `A` record, host `@`, value
     `216.150.16.1` (Vercel's first choice; `76.76.21.21` also works).
   - `CNAME` record, host `www`, value `cname.vercel-dns.com.` (www redirects to the bare domain).
2. **Let afterword.diy send mail** (same place). The domain is already added to Resend (the third
   team, with a sending key limited to it) and verification is started:

   | Type | Host | Value | Priority |
   |---|---|---|---|
   | TXT | `resend._domainkey` | `p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQDBuTeSniC8hu7K6O5dxB2Qq2QITYW5qyuiANbn0NPAvhmXmxECDgl1SwD+/w16ctr1iPL5ZL1G9Zv18L7HYXBNKcwn/3CDhwt/ga6G+0OPLbudFunY3flx502oXWhTgIiGIrdwict7Jm+wr4zCOhiGiflHiBrXeu1wGr2IQjZtSQIDAQAB` | |
   | MX | `send` | `feedback-smtp.us-east-1.amazonses.com` | 10 |
   | TXT | `send` | `v=spf1 include:amazonses.com ~all` | |
   | CNAME | `rsend` | `send.forge.rmta.net` | |

3. **Notes by email needs a Resend team of Afterword's own.** Any full-access key on a team can
   read every email that team receives, and the shared team's key sits in four other projects. In
   Resend: make a team called Afterword, make a full-access API key in it, and put it in `.env`
   as `RESEND_INBOUND_KEY`. Then `node tools/inbound-setup.mjs` does the rest (adds
   `in.afterword.diy` with receiving on, the webhook, its secret) and prints one MX record for
   Namecheap. Until then the page says notes by email aren't switched on yet.
4. **The name.** Afterword Inc. holds live USPTO registrations for AFTERWORD covering
   death-planning software and estate-planning information (Reg. Nos. 8053907 and 8413711;
   `docs/research/06-business.md`). A rename is far cheaper before launch than after. Building
   continues under the name; nothing name-dependent (a logo, marketing) gets made until you
   decide.

## Next, in order

Each step ends proven (`.claude/skills/verify/`) and shipped before the next starts.

1. **Prove it on its own domain** once the DNS is in: sign-in mail arrives, the tracker counts a
   visit (Overlook's `site-check.mjs afterword`), and a real Claude custom connector connects,
   reads the plan and adds an entry. ChatGPT the same, in a workspace that allows custom
   connectors.
2. **Sit with the first user.** Watch the founder's mom start her plan on her own device, without
   help, and write down every place she pauses. Fix those before anything new. This is the test
   the whole product answers to.
3. **Letters for people outside the circle.** A letter to someone in the circle already reaches
   them alone after a death. A letter to someone who isn't (a grandchild with no account) reaches
   nobody today; the release preview says so. Next: send them a one-time link after the release,
   to a page with just their letter.
4. **Getting a plan out.** A download of the whole plan (a PDF plus its files in one archive) for
   the planner any time, and for receivers after a release, so the plan outlives the subscription
   and the company (`docs/research/05-competitors.md`: the category's products die).
5. **Who sees a whole chapter.** Set sharing for every entry in a chapter at once, with each
   entry still free to differ.
6. **Paying for it,** through Admission (the owner's billing service), on the research's terms:
   the essentials, the circle, the connectors and release are free forever; Keeper $59 a year or
   $179 once; Family $99 a year; no monthly plan. After a death, billing stops, nothing is deleted,
   and a released plan stays readable free for at least 10 years (`06-business.md`, section 2).
   Prices go live only after the owner sees them in test mode.
7. **Closer to the research on passing a plan on** (`docs/research/03-trust-release-security.md`,
   sections 1 and 2): only trusted contacts who joined more than 30 days ago may confirm; a report
   nobody else can confirm asks for a death certificate or an obituary link; warnings reach the
   planner by text message as well as email; an incapacity release lapses after 90 days unless
   renewed.
8. **Closer to the research on the plan itself** (`01-domain.md`, `02-users-and-emotional-design.md`):
   review the essentials (debts, pensions, where the POLST form is, conditions and allergies,
   dependents and pets); a "Not sure" answer, a "last looked at" date and "Stop for today" on
   every step; a note's suggestions checked a few at a time, numbers confirmed one by one; one
   press for larger text in Settings; screenshots of dark pages in the checks.
9. **Smaller things:** a script that
   checks passkeys with a virtual authenticator; MCP on SDK v2 (protocol 2026-07-28); a
   published ChatGPT app (consumer plans can't add custom connectors) and a Claude directory
   listing.
10. **First partners,** once the product has a name it can keep: solo estate-planning attorneys
   (prepaid Keeper codes for clients), then hospices and Area Agencies on Aging as free
   distribution (`06-business.md`, section 3).

## Open questions

Only the owner's. Everything else has been decided and is written down where it applies.

- Rename before launch? (Waiting on the owner, item 4.)
- Does the founder's mom want to be the first user on afterword.diy itself, or on a copy first?
- Prices: the research's recommendation is in "Next", step 7. Say if you want different ones;
  otherwise they go to test mode as written.
