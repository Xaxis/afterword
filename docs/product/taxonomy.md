# The taxonomy: the shape of a plan

A plan is a set of entries. Each entry is one **kind** of thing (a bank account, a doctor, a letter),
and each kind belongs to one **section** (a chapter of the plan). The taxonomy is the list of
sections and kinds, with each kind's fields, its default sharing, whether it is one of the
essentials, and the plain words the pages use to ask about it.

It lives in one file, `packages/core/src/taxonomy.ts`, and nothing else defines it. The forms, the
guided start, progress, the notes reader, the connector for Claude and ChatGPT, the release preview
and the printed plan all read it from there. Change it in one place and every one of those follows.

As built: **9 sections, 48 kinds, 25 essentials, 14 kinds that hold only one entry.**

## Why the plan is shaped this way

The evidence is in `docs/research/01-domain.md` (what families need after a death) and
`docs/research/02-users-and-emotional-design.md` (what older adults find comfortable). References
below are `file:line`.

**It follows what families are asked for, roughly in the order they are asked.**

- "The first hours run on paper and phone numbers, not logins" (01:19). People to tell, care wishes
  and funeral wishes are essentials, and they are open to the circle now, not locked until a release.
- The death certificate needs facts families often don't know: father's name, mother's name before
  marriage, birthplace, schooling, usual work. Some are also security answers, "so release them only
  after death" (01:20). That is the `certificate` kind, kept to the planner now and released after.
- "Survivors can only claim what they know exists" (01:147). Lost life insurance is common enough that
  the NAIC locator has matched more than 780,000 policies (01:849). Hence the money essentials, and
  the locator link on `life_insurance`.
- Beneficiary forms beat the will (01:15, 01:848), so `retirement` and `life_insurance` ask who is
  named. A will whose original can't be found can be presumed revoked (01:843), so `will` asks where
  the signed original is. Without a financial power of attorney a family may need a court
  guardianship (01:844), so it is an essential.
- Platform tools beat the will for digital accounts (01:16). Afterword can't be that tool, so the
  `device`, `password_manager` and `online_account` kinds link to Apple Legacy Contact, Google
  Inactive Account Manager (with 12 or 18 months, as 01:24 advises) and the password managers'
  emergency access.
- Pets and dependents need care in the first hours (01:856), so they sit in My people, near the people
  to tell.

**It records, locates and points. It never drafts.** "The legal line holds: record, locate, point. Do
not draft" (01:17). Legal papers record status, who is named and where the original is, and each
legal kind's `professional` note says where a lawyer or an official form comes in. The heirloom list
says it "isn't legally binding" on its own, and points to the will that can make it so (01:135,
01:712).

**It never stores secrets; it stores where they are** (01:18; 03-trust-release-security.md:211-225).
Account and Social Security numbers are kept as `last4`. Kinds where a person might reach for a secret
carry a `caution`, and Passwords is an essential precisely so the plan says where they are.

**The sections follow the research's outline, rearranged.** 01:660-671 proposes ten sections. The
build keeps nine, moves Health and care ahead of Legal papers and Home and everyday ahead of the
online and farewell chapters, puts pets in My people, and leaves out the tenth, a generated
"after-death playbook" (not built).

**The essentials follow the research's "essentials first" list** (01:838-856), with these
differences as built:

- Covered: key people (People to tell), dependents and pets, will, financial power of attorney,
  health care proxy and directive, care goals, a health snapshot (Doctors, Medicines, Health
  conditions and allergies), long-term care insurance (the owner's ask), accounts with beneficiaries
  (Bank, Retirement), pensions and regular income, life insurance, debts, bills, home, digital keys
  (Devices, Passwords), final arrangements, vital facts and identity papers (My details, Facts for
  the death certificate, Cards and certificates).
- Not essentials as built, though the research's list includes them: the POLST location (01:846,
  "if seriously ill": the POLST is its own kind, and "My wishes for care" points to it), insurance
  cards (01:847) and the car (01:851). Each would add a question everyone answers for a thing many
  don't have.
- Added as built: Letters. The research leaves personal messages out of the essentials on purpose,
  but says "a product can still invite one short message early, because it is often what motivates
  people to start" (01:858).
- The research marks some items "essential when it applies" (01:647). The build has one list for
  everyone and lets a person say "This doesn't apply to me" to any essential.

**It is paced for someone who will do a little at a time.** Few people finish every part of planning,
"so partial completion must be useful" (02:188). The guided start asks one question per page and
offers to come back later (02:212, 02:214, 02:396); progress is a list of what is there, with no score,
streak or badge (02:217, 02:427-428). The first question is the easiest one there is, a name and a
date of birth, because a pleasant small first step beats a first screen about death (02:185, 02:187).

**Words are the family's words.** Labels are plain ("Person to tell", not "contact"; "Facts for the
death certificate", not "vital statistics"), and each kind's `why` is one sentence from the family's
side, which is also where a legal term is explained the first time (02:129, 02:426).

## What a kind says about itself

Every kind is a `Kind` (`packages/core/src/taxonomy.ts`, the interface at the top):

| Part | What it is | Example (`bank_account`) |
|---|---|---|
| `key` | Stable id, stored on every entry as `items.kind`. Never renamed. | `bank_account` |
| `section` | Which chapter it sits in. | `money` |
| `label` | One entry, in plain words. | "Bank account" |
| `plural` | The heading on the chapter page and in the essentials list. | "Bank accounts" |
| `prompt` | The guided start's question, answerable yes or no. | "Which banks or credit unions do you have accounts with?" |
| `why` | One sentence, from the family's side. Shown under the question and on the add page. | "Accounts nobody knows about end up as unclaimed money, sometimes for years." |
| `fields` | The form, in order. | bank, kind, last4, joint; more: automatic, notes |
| `titleField` | The field that names an entry in lists. Empty: the label is used. A one-only kind is always called by its label ("Will"), except `me`, which takes the person's name (`entryTitle()`). | `bank` |
| `many` | Several entries (accounts) or only one (funeral wishes). | `true` |
| `essential` | One of the essentials: what matters most if someone only does a little. | `true` |
| `sharing` | Who sees a new entry, now and after (see below). | Money |
| `professional` | Optional. Where Afterword's job ends and a professional's begins. | (none) |
| `steps` | Optional. Things done outside Afterword, each with a link to the official page. | (none) |
| `caution` | Optional. What never to write here, shown before the form starts. | "Only the last four digits of the account number. Never a PIN or password." |

How the parts show up on the site:

- The **caution** appears above the form as "Note: ..." (`apps/web/src/components/EntryForm.tsx`).
- The **add button** reads from `addWords()`: "Add a bank account", "Add your will", "Add another
  pet". Where the label wouldn't read right after "a", "an", "your" or "another" (a one-only kind
  named "My ...", or "Someone who depends on me"), the kind has its own words in `ADD` beside it:
  "Add your details", "Add someone who depends on you", "Say where your passwords are kept".
- The **professional** note and the **steps** appear in a "Good to know" box under the form and on
  the entry page, each link marked "(opens another website)" (`apps/web/src/components/KindNotes.tsx`).
- Fields marked `more` wait behind "More details, if you know them", which opens by itself when one
  of them already has a value or an error.
- For one-only kinds, adding again changes the entry that is already there instead of making a
  second one (`addItem` in `apps/web/src/server/plan/items.ts`). The connector says so with
  `updated_the_one_already_there`.

## Field types

From `packages/core/src/fields.ts`. Input is forgiving on the way in and strict about what is kept:
a value either parses or is kept as typed, never dropped without a word. Fields a kind doesn't have
are dropped (`cleanValues`). Every field's label sits above its box, and its hint under the label
(`apps/web/src/components/FieldInput.tsx`).

| Type | Used for | How it is kept | How it is shown |
|---|---|---|---|
| `text` | Names, places, "where is it kept" | Trimmed, spaces collapsed, up to 300 letters | One-line box |
| `long` | Notes, letters, wishes | Line breaks kept, up to 8,000 letters ("That's longer than this box holds. Split it in two.") | Five-line box; fourteen lines for letters, stories and "What I've learned" |
| `date` | Birth, signing, expiry | Kept as typed ("March 27, 1948" or just a year) | Narrow box, with the hint "For example, "March 27, 1948". A year on its own is fine." |
| `phone` | Phone numbers | Kept as typed, any shape | Phone keyboard on a phone |
| `email` | Email addresses | Checked for a plausible address, lowercased | Email keyboard |
| `money` | Amounts | Kept as typed | Number pad with a decimal point |
| `choice` | One of a list | A listed option, or what was typed if it isn't one (up to 300 letters) | Large radio buttons |
| `yesno` | Yes or no | "yes" or "no" from y, yes, true, 1 and the like | Two radio buttons, Yes and No |
| `last4` | Account, card, member and SSN numbers | Only the last four digits; fewer than four is an error ("Type at least the last four numbers.") | Short box; read back as "ending 4417" |
| `number` | (defined, unused today) | Kept as typed | Number pad |
| `url` | (defined, unused today) | Kept as typed | URL keyboard |

Counts across all kinds: 112 text, 64 long, 25 choice, 7 date, 7 phone, 5 last4, 2 email, 2 yesno,
2 money.

`last4` is how the taxonomy keeps account numbers without keeping a secret: a family needs the bank's
name and the last four digits to find an account, and nothing more. The field throws the rest away
before it is stored.

## Default sharing

Sharing has two questions and one flag (`packages/core/src/sharing.ts`):

- **Now:** who can see it while the planner is here: only the planner (`me`), the planner and
  helpers (`helpers`), or everyone in the circle (`circle`).
- **After:** who receives it once the plan is passed on after a death: everyone in the circle, only
  the executor, only people the planner picks, or no one.
- **Incapacity:** if the planner can no longer manage their own affairs, whether helpers and the
  executor may see it.

Each kind starts with one of these defaults. The planner can change any entry's sharing at
`/plan/[id]/e/[item]/share`; nobody else can.

| Preset (name in `taxonomy.ts`) | Now | After | Opened to helpers and executor on incapacity | Why |
|---|---|---|---|---|
| Open (`OPEN`) | Whole circle | Whole circle | Yes | Wishes everyone may know now: details, people to tell, funeral wishes |
| Practical (`PRACTICAL`) | Helpers | Whole circle | No | Practical facts the family needs once you're gone: where papers are, bills, devices |
| Health (`HEALTH`) | Helpers | Whole circle | Yes | Doctors, medicines and care wishes matter most when you can't speak for yourself |
| Money (`MONEY`) | Only the planner | Executor | Yes | Money details are what people who exploit older adults look for (`docs/research/03-trust-release-security.md`) |
| Personal (`PERSONAL`) | Only the planner | People the planner picks (nobody yet) | No | Letters go to the people they are for |
| Private until after (set inline) | Only the planner | Whole circle | No | Death-certificate facts double as security answers; heirloom wishes and "What I've learned" are personal until then |
| Shared keepsake (set inline) | Whole circle | Whole circle | No | Stories and recipes are meant to be read now |
| Crypto (set inline) | Only the planner | Executor | No | Like money, but not opened on incapacity |

Two rules sit on top of the defaults. A helper's own new entry is never "only the planner", or they
would add something and lose it (`addItem`, `apps/web/src/server/plan/items.ts`). And a letter's
default "people the planner picks" starts with nobody picked, so a letter reaches no one until the
planner chooses who: the entry page says "Nobody is chosen yet", and the release page lists it under
"Nobody yet" (`apps/web/src/app/(app)/plan/[id]/release/page.tsx`).

## The sections, in order

The order below is the order of the contents page, the guided start, "Pick up where you left off"
and the printed plan. In the tables, "Essential" and "One only" are as set in `taxonomy.ts`; sharing uses the
presets above. Field lists give the field key, with its type when it isn't `text`; fields after
"more:" wait behind "More details, if you know them".

### 1. About me (`about`)

"The basics your family will be asked for, and where your important cards and papers are kept."

| Kind key | Label | Essential | One only | Default sharing |
|---|---|---|---|---|
| `me` | My details | Yes | Yes | Open |
| `certificate` | Facts for the death certificate | Yes | Yes | Private until after |
| `id_document` | Card or certificate | Yes | No | Practical |
| `military` | Military service | No | Yes | Open |

Fields:
- `me`: legal_name, other_names, born_on (date), born_in, address (long), phone (phone), marital (choice); more: notes (long)
- `certificate`: father, mother, ssn_last4 (last4), education, occupation; more: industry, spouse, notes (long)
- `id_document`: what (choice: birth certificate, Social Security card, passport, driver's license or state ID, Medicare card, marriage certificate, divorce papers, citizenship papers, DD-214, other), where; more: expires (date), notes (long)
- `military`: branch (choice), served, dd214, honors (choice: Yes, No, Let my family decide), notes (long)

Caution:
- `id_document`: "Write where it is, not the full number."

Official steps:
- `military`: "Veterans burial benefits (VA)" (va.gov/burials-memorials); "Request a copy of your DD-214" (archives.gov military service records).

The `certificate` kind explains its own sharing: "Some are also security questions, so they stay
private until they're needed." Its Social Security field takes only the last four digits ("Your
family can find the rest on your card or tax papers.").

### 2. My people (`people`)

"Who should be told, who helps you, and who depends on you, pets included."

| Kind key | Label | Essential | One only | Default sharing |
|---|---|---|---|---|
| `contact` | Person to tell | Yes | No | Open |
| `advisor` | Professional (heading: "Lawyer, accountant and other professionals") | No | No | Practical |
| `dependent` | Someone who depends on me | No | No | Practical |
| `pet` | Pet | Yes | No | Open |

Fields:
- `contact`: name, relationship, phone (phone), email (email), when (choice: Right away, In the first few days, When there's news of the service, Later); more: address (long), notes (long)
- `advisor`: name, role (choice: lawyer, accountant, financial advisor, insurance agent, banker, clergy, other), firm, phone (phone), email (email), notes (long)
- `dependent`: name, relationship, needs (long), who_steps_in; more: notes (long)
- `pet`: name, animal, caretaker, vet, care (long); more: notes (long)

Professional note:
- `dependent`: "To name a guardian for a child, that has to be written into a will or a guardianship nomination. A lawyer can help."

People to tell are not the circle. A person to tell is a name and a phone number written in the
plan; the circle (`/plan/[id]/circle`) is people with their own sign-in. See `flows.md`.

### 3. Health and care (`health`)

"Your doctors, medicines and the care you would want if you couldn't say so yourself."

| Kind key | Label | Essential | One only | Default sharing |
|---|---|---|---|---|
| `care_wishes` | My wishes for care | Yes | Yes | Health |
| `doctor` | Doctor | Yes | No | Health |
| `medication` | Medicine | Yes | No | Health |
| `condition` | Health condition or allergy | No | No | Health |
| `health_insurance` | Health insurance | No | No | Health |
| `long_term_care` | Long-term care insurance | Yes | No | Health |
| `organ_donation` | Organ and body donation | No | Yes | Open |

Fields:
- `care_wishes`: matters (long), life_support (choice), where (choice); more: spiritual (long), visitors (long), notes (long)
- `doctor`: name, specialty, practice, phone (phone); more: notes (long)
- `medication`: name, dose, for; more: prescriber, pharmacy, notes (long)
- `condition`: name, kind (choice), detail (long); more: notes (long)
- `health_insurance`: insurer, kind (choice), phone (phone), where; more: member_last4 (last4), notes (long)
- `long_term_care`: insurer, policy, pays, premium, where; more: waiting, lasts, claim (long), agent, notes (long)
- `organ_donation`: wish (choice), registered (yesno); more: program, notes (long)

Caution:
- `health_insurance`: "Write where your card is kept rather than your full Medicare number."

Professional note:
- `care_wishes`: "To make your wishes legally binding, sign an advance directive for your state (see Legal papers). Your doctor can also fill in a POLST form if you are seriously ill."

Official steps:
- `care_wishes`: "Free advance directive forms for every state (AARP)"; "The Conversation Project starter kit".
- `long_term_care`: "What long-term care insurance covers (U.S. Administration for Community Living)"; "Long-term care insurance guide (NAIC)".
- `organ_donation`: "Register as a donor (US)" (organdonor.gov).

`care_wishes` says plainly what it is not: "This is not a legal form, but it helps the people who
decide." The legal form is `advance_directive`, in Legal papers.

### 4. Legal papers (`papers`)

"Your will and the other documents that speak for you, and where the signed originals are."

| Kind key | Label | Essential | One only | Default sharing |
|---|---|---|---|---|
| `will` | Will | Yes | Yes | Practical |
| `trust` | Trust | No | No | Practical |
| `poa_financial` | Financial power of attorney | Yes | Yes | Money |
| `advance_directive` | Healthcare power of attorney and advance directive | Yes | Yes | Health |
| `polst` | POLST or MOLST form | No | Yes | Health |
| `legal_other` | Other legal paper | No | No | Practical |

Fields:
- `will`: status (choice), signed_on (date), where, drafted_by, executor; more: notes (long)
- `trust`: name, trustee, where, drafted_by; more: notes (long)
- `poa_financial`: status (choice), agent, where; more: backup, signed_on (date), notes (long)
- `advance_directive`: status (choice), agent, backup, where; more: doctor_has_copy (yesno), signed_on (date), notes (long)
- `polst`: where, signed_on (date); more: notes (long)
- `legal_other`: what, where; more: signed_on (date), notes (long)

Professional notes:
- `will`: "Afterword keeps track of your will. It doesn't write one. Wills must be signed with witnesses under your state's rules, so a lawyer, or at least a reputable state-specific form, is the safe way."
- `trust`: "Trusts are set up by lawyers. Afterword keeps where the papers are and who the trustees are."
- `poa_financial`: "A power of attorney must follow your state's rules and is usually notarized. A lawyer or your state's official form is the safe way."
- `advance_directive`: "Each state has its own form, and some need witnesses or a notary. AARP keeps free forms for every state."

Official steps:
- `will`: "Find a lawyer through your state bar" (American Bar Association directories); "Free legal help for older adults (Eldercare Locator)".
- `advance_directive`: "Free advance directive forms for every state (AARP)".
- `polst`: "About POLST" (polst.org).

The pattern for this whole section: Afterword records that a paper exists, who it names and where
the signed original is. It never drafts one.

### 5. Money and property (`money`)

"Accounts, insurance, property and debts, so nothing is missed or lost."

| Kind key | Label | Essential | One only | Default sharing |
|---|---|---|---|---|
| `bank_account` | Bank account | Yes | No | Money |
| `retirement` | Retirement or investment account | Yes | No | Money |
| `pension` | Pension or regular income | No | No | Money |
| `life_insurance` | Life insurance | Yes | No | Money |
| `property` | Home or land | Yes | No | Money |
| `vehicle` | Car or other vehicle | No | No | Money |
| `debt` | Debt or credit card | No | No | Money |
| `safe_deposit` | Safe deposit box or safe | No | No | Money |
| `business` | Business | No | No | Money |
| `crypto` | Cryptocurrency | No | No | Crypto |
| `valuable` | Something valuable | No | No | Practical |
| `taxes` | Taxes | No | Yes | Money |

Fields:
- `bank_account`: bank, kind (choice), last4 (last4), joint; more: automatic (long), notes (long)
- `retirement`: firm, kind (choice), last4 (last4), beneficiary; more: advisor, notes (long)
- `pension`: source, amount, survivor; more: phone (phone), notes (long)
- `life_insurance`: insurer, policy, beneficiary, where; more: amount (money), notes (long)
- `property`: address, owned, mortgage, insurer; more: deed, notes (long)
- `vehicle`: what, title, goes_to; more: loan, notes (long)
- `debt`: lender, kind (choice); more: last4 (last4), notes (long)
- `safe_deposit`: where, key, others, inside (long); more: notes (long)
- `business`: name, share, partners (long); more: papers, notes (long)
- `crypto`: where, access (long); more: notes (long)
- `valuable`: what, where; more: worth (money), notes (long)
- `taxes`: preparer, returns; more: notes (long)

Cautions:
- `bank_account`: "Only the last four digits of the account number. Never a PIN or password."
- `retirement`: "Only the last four digits of the account number."
- `safe_deposit`: "Write where the key or combination is kept, not the combination itself."
- `crypto`: "Never write a recovery phrase, seed words or private key here. Write where they are kept, and how your executor should get help."

Official steps:
- `pension`: "Social Security survivor benefits" (ssa.gov/survivor).
- `life_insurance`: "Find a lost policy (NAIC policy locator)".
- `debt`: "Are family members responsible for debts? (CFPB)".

`retirement` explains why the beneficiary field matters: "These go to whoever is named as
beneficiary on the account, even if your will says otherwise." `debt` says the reassuring thing
families most need to hear: "Debts are paid from the estate, not by your family personally."

### 6. Home and everyday (`home`)

"Keys, bills, services and the small things only you know about the house."

| Kind key | Label | Essential | One only | Default sharing |
|---|---|---|---|---|
| `bill` | Bill or regular payment | Yes | No | Practical |
| `house_notes` | Note about the house | No | No | Practical |
| `service` | Someone who helps around the house | No | No | Practical |

Fields:
- `bill`: who, for, how (choice), keep (choice); more: notes (long)
- `house_notes`: about, detail (long)
- `service`: name, does, phone (phone); more: notes (long)

Caution:
- `house_notes`: "Write where an alarm code is kept rather than the code itself."

### 7. Phone, computer and online (`online`)

"How to get into your devices and accounts, and what should happen to them."

| Kind key | Label | Essential | One only | Default sharing |
|---|---|---|---|---|
| `device` | Phone, computer or tablet | Yes | No | Practical |
| `password_manager` | Passwords | Yes | Yes | Practical |
| `online_account` | Email or online account | No | No | Practical |
| `subscription` | Subscription | No | No | Practical |

Fields:
- `device`: what, unlock, legacy (choice); more: notes (long)
- `password_manager`: how (choice), where, emergency; more: notes (long)
- `online_account`: service, username, wish (choice); more: notes (long)
- `subscription`: service, paid_with; more: notes (long)

Cautions:
- `device`: "Don't write your passcode here. Write where it's kept, or set up the phone's own legacy feature below."
- `password_manager`: "Never write passwords here. Say where they are kept."
- `online_account`: "The name of the service and your username are enough. Never the password."

Official steps:
- `device`: "iPhone: add a Legacy Contact"; "Android and Google: set up Inactive Account Manager (choose 12 or 18 months, so a long hospital stay doesn't set it off)".
- `password_manager`: "1Password: print your Emergency Kit and keep it with your will" (1Password has no emergency access); "Bitwarden: emergency access"; "LastPass: emergency access"; "Keeper: emergency access"; "Proton Pass: emergency access"; "Apple Passwords: share passwords with family" (Apple's Legacy Contact leaves out saved passwords). Corrected 2026-12-10 from `docs/research/08-legal-pathways.md`.
- `online_account`: "Facebook: choose a legacy contact"; "Instagram: choose a legacy contact"; "Google: Inactive Account Manager".

This section is where "never store secrets" is hardest, so it does the most pointing elsewhere.
`password_manager` is an essential precisely so the plan says *where* the passwords are, and its
`why` says so: "Afterword never stores passwords. It's safer to keep them in a password manager or a
notebook, and to tell your family where."

### 8. Farewell wishes (`farewell`)

"The service, burial or cremation, and the words you'd like said."

| Kind key | Label | Essential | One only | Default sharing |
|---|---|---|---|---|
| `funeral` | Funeral and service wishes | Yes | Yes | Open |
| `prepaid` | Prepaid funeral plan or cemetery plot | No | No | Open |
| `obituary` | Obituary notes | No | Yes | Open |

Fields:
- `funeral`: body (choice), service (choice), place, funeral_home, music (long); more: ashes (long), flowers, dress, spend, notes (long)
- `prepaid`: provider, what (long), contract; more: notes (long)
- `obituary`: draft (long); more: photo, papers

Official steps:
- `funeral`: "Your rights when buying funeral services (FTC Funeral Rule)".

### 9. Letters and keepsakes (`keepsakes`)

"Messages to the people you love, your stories, recipes, and who gets what."

| Kind key | Label | Essential | One only | Default sharing |
|---|---|---|---|---|
| `letter` | Letter | Yes | No | Personal |
| `heirloom` | Something to pass on | No | No | Private until after |
| `story` | Story or memory | No | No | Shared keepsake |
| `recipe` | Recipe | No | No | Shared keepsake |
| `values` | What I've learned | No | Yes | Private until after |

Fields:
- `letter`: to, body (long); more: when (choice: After I'm gone, On a special day, Whenever they need it)
- `heirloom`: what, to, story (long), where
- `story`: title, body (long)
- `recipe`: name, ingredients (long), method (long); more: story (long)
- `values`: body (long)

Professional note:
- `heirloom`: "This list tells your family your wishes, but on its own it isn't legally binding. In many states a will can point to a signed list of personal items, which can make it binding, so if you have a will, tell your lawyer about it."

Letters, stories and "What I've learned" get the writing layout: a tall box to write in, and the
text read back as a page rather than a ledger (`EntryForm.tsx` and `e/[item]/page.tsx` pick these
three keys by name).

### The essentials at a glance

In the order the guided start asks them (the order of `KINDS`):

1. My details, 2. Facts for the death certificate, 3. Cards and certificates (About me)
4. People to tell, 5. People who depend on me, 6. Pets (My people)
7. My wishes for care, 8. Doctors, 9. Medicines, 10. Health conditions and allergies, 11. Long-term care insurance (Health and care)
12. Will, 13. Financial power of attorney, 14. Healthcare power of attorney and advance directive (Legal papers)
15. Bank accounts, 16. Retirement and investment accounts, 17. Pensions and regular income, 18. Life insurance, 19. Homes and land, 20. Debts and credit cards (Money and property)
21. Bills and regular payments (Home and everyday)
22. Phones, computers and tablets, 23. Passwords (Phone, computer and online)
24. Funeral and service wishes (Farewell wishes)
25. Letters (Letters and keepsakes)

Every section has at least one essential, so the guided start passes through every chapter.

## How progress works

`packages/core/src/progress.ts`. It is pure: it takes a tally (how many finished entries of each
kind the person can see, and which kinds were marked as not applying) and returns words and lists.

**Each essential is in one of three states** (`essentials()`):

- **done**: at least one finished entry of that kind. "Finished" means saved and not waiting to be
  checked: entries marked "needs checking" (from an assistant) don't count until a person says
  "It's right" (`countKinds` in `apps/web/src/server/plan/items.ts` counts `status = 'done'` only,
  and never removed entries).
- **skipped**: the planner or a helper pressed "This doesn't apply to me". It counts toward progress
  like done. Adding an entry of that kind later clears the skip (`addItem`), and "Actually, it does"
  on the chapter page undoes it.
- **missing**: neither.

Only essentials can be skipped, and only essentials count. The other 28 kinds are there for whoever
wants them, and leaving them empty costs nothing.

**`progress()`** returns how many essentials are done or skipped, out of how many, the missing ones,
and `next`: the first missing essential in contents order. That is where "Pick up where you left
off" goes.

**`progressWords()`** says what is there, never what is left:

- Nothing yet: "Start with one thing. You can stop whenever you like and pick up here."
- Some: "6 of the 25 essentials are in place."
- All: "Every essential is in place. Your family will know where to start."

**`sections()`** gives each chapter its entry count and its essentials done, which the contents page
turns into a word per chapter for the planner: "Done" (every essential in it done or skipped),
"Started" (anything in it) or nothing. Anyone else sees a count of what they can see ("3 entries"),
or nothing.

**On the pages** (`apps/web/src/app/(app)/plan/[id]/page.tsx`), for the planner only:

- The sentence from `progressWords()` under the plan's name.
- One primary button: "Start with the first question" when nothing is done, otherwise "Pick up
  where you left off", with "Next: medicines." under it. It goes to `/plan/[id]/next`.
- "The essentials" list, each linked to its place in its chapter, marked ", done" or ", doesn't
  apply".

**No scores, percentages, streaks, badges or reminders to come back.** The comment at the top of
`progress.ts` sets the rule: "Never a score or a streak: a list of what's there and what isn't, like
a contents page with ticks." The guided start's "Come back to this later" moves on without marking
anything, and the essential is simply asked again next time.

**Progress is the planner's.** The tally counts only entries the person looking can see. A helper
does not see money entries (they are "only the planner" now), so progress counted for a helper would
show money essentials as missing when the planner has filled them in. So on the site only the
planner sees progress, the essentials and the guided start (`next/page.tsx` sends anyone else back
to the contents). The connector's `plan_overview` still counts progress for whoever is connected.

## Where the taxonomy is used beyond the forms

**The guided start** (`apps/web/src/app/(app)/plan/[id]/next/page.tsx`). One essential per page, in
`KINDS` order: the chapter as a running head (never "question 4 of 25"), the kind's `prompt` as the
heading, its `why` under it, then the kind's add words ("Add a doctor") for kinds with several
entries or "Yes, let's write it down" (one only), the ways of not answering its `answers` allows
("This doesn't apply to me", "I'm not sure"; both unless it says fewer), and "Come back to this
later". After a save, "Saved." and its `kept`: what the family has now, in one sentence. Only the
planner sees it. See `flows.md`.

**Chapter pages** (`/plan/[id]/s/[section]`). Every kind in the section, with its `plural` as the
heading, its entries listed, and, when empty, its `prompt` (to the planner) or its `why` (to anyone
else). Each kind's add link comes from `addWords()`. Essentials with no entry offer "This doesn't
apply to me".

**The notes reader's guide** (`readingGuide()` in `packages/core/src/reading.ts`). The instructions
given to the model that reads a photo, PDF or email are built from `KINDS`: every kind's key, label,
"Can be several." or "Only one.", its caution as "Careful: ...", and every field's key, type, label
and choice options. Because it is built from the taxonomy, it never drifts from what a plan can hold,
and because it is the same text for every note, it can be cached. What comes back is checked against
the taxonomy by `checkReading()`: unknown kinds and fields are dropped, values are cleaned with the
same `cleanValue()` as typed input, anything that looks like a secret is left out and counted, and a
"many" kind keeps one suggestion per title. At most 40 suggestions come from one note.

**The connector for Claude and ChatGPT** (`apps/web/src/server/mcp/tools.ts`).
- `entry_kinds` returns each section's kinds with label, `only_one` for one-only kinds, `why`,
  `caution`, and every field's key, label, type, options and hint. It is how an assistant learns the
  exact field keys before adding anything.
- `add_entries` and `list_entries` validate `kind` against `KIND_KEYS` and `section` against
  `SECTION_KEYS`, both taken from the taxonomy. Unknown field keys are refused with the kind's real
  field list, rather than dropped quietly (`knownFields`).
- `plan_overview` reports "6 of 25 essentials done", each section's "x of y", and every missing
  essential with its `why` and its `prompt` (as `ask`), so an assistant can pick up the guided start
  in conversation.

**The printed plan** (`apps/web/src/app/(print)/plan/[id]/print/page.tsx`). A title page, a contents
page of the chapters that have entries, then each chapter in `SECTIONS` order with each kind's
`plural` as a heading and each entry's filled fields by label. `last4` prints as "ending 4417".
Each entry ends with the names of the papers and photos kept with it, then who receives it after a
death, in words.

**Secrets** (`packages/core/src/sensitive.ts`). No field asks for a secret, and the taxonomy test
checks that no field label mentions a password, PIN, passcode, recovery phrase or seed. Separately,
`findSecrets()` checks every value typed, read from a note, or sent by an assistant, and a full
Social Security or card number or a recovery phrase is never saved (`neverKept()`).

**The release preview** (`apps/web/src/server/plan/release.ts`, `preview()`) names each entry as
"Label: title", for example "Bank account: First Federal of Tulsa", or by its label alone when the
entry is called by its kind ("Will"). An entry nobody has checked ends with "(not yet checked)".

## Adding a kind safely

1. **Add it to `KINDS`** in `packages/core/src/taxonomy.ts`, at the place in its section where it
   should be asked. Position matters: it sets the order of the chapter page, the guided start and
   "Pick up where you left off".
2. **Pick a key you will never change.** The key is stored on every entry (`items.kind` in
   `apps/web/migrations/0001_init.sql`) and on every skip (`skips.kind`). An entry whose kind is no
   longer in the taxonomy is silently left out of every list (`open()` in `items.ts` returns null).
   Never rename or remove a key that has entries; if a kind must go, plan a migration first.
3. **Write the words for the person**: a `label` that reads after "a", "an", "your" or "another"
   ("Add a pet", "Add your will", "Add another pet"), because `addWords()` builds every add button
   from it; if it doesn't, give the kind its own words in `ADD` beside `addWords()` in
   `taxonomy.ts`. A one-only kind is called by its label in every list, so make that label read as
   a name. Then a `prompt` they can answer yes or no, and a `why` from the family's side, in one
   sentence. Plain words, no em dashes (`node tools/no-em-dash.mjs`).
4. **Fields**: every key unique within the kind, `titleField` one of them, and ideally a field that
   names the entry the way a person would (a name, not a date or a place). Put rarely known fields
   behind `more: true`. Never a field for a password, PIN, passcode, full number or recovery phrase:
   use `last4` or "where is it kept".
5. **Sharing**: start from a preset. Anything about money stays "only the planner" now.
6. **Essential?** Only if families say it is among what they needed most, or the owner asks (pets
   and long-term care insurance, 2026-12-09). The test allows 12 to 22 essentials, and there are 21.
   `apps/web/scripts/flow-check.ts` reads the count from the taxonomy.
7. **Caution, professional, steps**: add a caution wherever a person might be tempted to write a
   secret; a professional note wherever Afterword stops and a lawyer or doctor starts; steps only to
   official pages.
8. **A writing kind** (a letter-like long text) also needs its key added to the `letter` check in
   `apps/web/src/components/EntryForm.tsx` and the `writing` check in
   `apps/web/src/app/(app)/plan/[id]/e/[item]/page.tsx`.

Nothing else needs changing by hand: the connector's enums and `entry_kinds`, the reading guide,
progress, the chapter page and the print view all read the taxonomy.

**Tests that guard it:**

- `packages/core/test/taxonomy.test.ts`: every kind has a known section, a unique key and a
  `titleField` among its fields, with no duplicate field keys; 12 to 20 essentials; no field label
  asks for a secret; `last4` keeps four digits; unknown fields are dropped; progress counts done and
  skipped and picks `next` in contents order; every kind's add words read right ("an email or
  online account", never "a someone"); a one-only entry is called by its kind; a full SSN or card
  number is never kept while a password may be saved past the warning.
- `packages/core/test/reading.test.ts`: every kind appears in `readingGuide()`, the guide is the same
  text every time, and `checkReading()` keeps only known kinds and fields and drops secrets.
- `pnpm lint && pnpm typecheck && pnpm test`, then drive the change for real: `scripts/flow-check.ts`
  (guided start and progress), `scripts/notes-check.ts` (the reader), `scripts/connector-check.ts`
  (`entry_kinds` and `add_entries`), and shoot the new kind's add page and chapter with
  `apps/web/scripts/shots.ts` at phone and desktop widths.
