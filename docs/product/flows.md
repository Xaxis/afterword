# Flows: what a person does, step by step

Each journey as built, from the person's side, with page paths and the words on screen. "Primary" is
the one filled button on a screen. "Planner only" marks what nobody else can do. Seven scripts drive
most of this for real in Chromium: `apps/web/scripts/flow-check.ts`, `files-check.ts`,
`notes-check.ts`, `connector-check.ts`, `release-check.ts`, `takeback-check.ts` and
`delete-check.ts`. The kinds of entry are in `taxonomy.md`.

## Who is who

| Role | Now | When the plan is passed on |
|---|---|---|
| Planner | Whose plan it is: "Decides everything." | After a death, the plan can't be changed |
| Helper | "Sees what the planner shares with helpers, and adds to it, to help put the plan together." | Receives what the planner chose; sees "if I can't manage" entries on incapacity |
| Trusted contact | "Sees nothing now unless it's shared with everyone." Changes nothing. | Receives what's meant for them, and "can let Afterword know" |
| Executor | A mark on a helper or trusted contact: "the person who will settle things." | Receives "Only my executor" entries (money, by default); sees "if I can't manage" entries |

Wording from `apps/web/src/server/plan/words.ts`. Who sees and changes what is decided in one place,
`packages/core/src/sharing.ts`.

## 1. First visit and sign-up

1. Home `/`: "Start your plan" goes to `/signin?start=1`.
2. `/signin?start=1`, "Start your plan": "First, your email address. We'll send a code to it, and
   that's how you'll sign in. There's no password to remember." Field "Your email address". Primary:
   **"Email me a code"**. Below: "Already started one? This signs you back in too." A beginner has
   no device sign-in and no recovery sheet yet, so neither is offered here. The plain `/signin`
   ("Sign in to Afterword", from the header) offers both.
3. "Check your email": a six-digit code that "works for 30 minutes". Field "The code from the email".
   Primary: **"Sign in"**. Below: "send a new code" and "Use a different email address".
4. Someone new, with no plan and no invitation waiting, goes straight to `/plans/new` (section 2);
   someone with exactly one plan and no invitation, straight into it; anyone else, to `/plans`.

No passwords anywhere. Sessions last 30 days idle and 90 at most, because people here sign in rarely
(`apps/web/src/server/auth/sessions.ts`). Changing the circle, the release wait, notes by email,
an own AI key, passkeys, connecting an assistant, taking a plan back and deleting it need a sign-in
from the last 15 minutes: she sees "Confirm it's you" and signs in again.

**Passkeys, later.** The welcome page offers "Make signing in easier" with "Set it up on this
device"; Settings, "Signing in", has "Set up this device". After that, `/signin` shows "Or use this
device" with "Use my face, fingerprint or screen lock".

Driven by `flow-check.ts`.

## 2. Starting a plan and the guided start

1. `/plans/new`, "What is your full name?": "The plan is yours, in your name. Only you decide who sees
   it and who receives what." Primary: **"Start my plan"**. A side box, "Helping someone else with
   theirs?", says a plan belongs to the person it's about. Each person has one plan of their own.
2. `/plan/[id]/welcome`, "Welcome, Margaret.": a book of 9 chapters, start with the 25 essentials,
   "We'll ask one question at a time. Answer what you can, skip what you can't, and stop whenever you
   like." and "For now, only you can see your plan." Primary: **"Start with the first question"**.
   Link: "Look at the contents first".
3. `/plan/[id]/next`: one essential per page, in contents order. Running head the chapter ("About
   me") over a thin bar, never "question 1 of 25"; heading the kind's question; under it, why it
   matters. Then:
   - Primary: **"Yes, let's write it down"** (one-only kinds) or **"Add a doctor"** (kinds with
     several entries; the words come from `addWords()` in `packages/core/src/taxonomy.ts`, so it
     reads "Add a person to tell" or "Add someone who depends on you"), opening
     `/plan/[id]/add/[kind]?then=next`.
   - "This doesn't apply to me": counts as done. Not offered where it can't be true (her own
     details, the death certificate's facts, her cards and certificates, people to tell, wishes
     for care: `answers` in the taxonomy), and the server refuses it there.
   - "I'm not sure": moves on and isn't asked again, but never counts as done. Not offered on her
     own details. It waits on the
     contents page's essentials as "Not sure yet: to find out", and in its chapter with a "Not sure
     yet" pill: "You weren't sure about this yet. When you find out, add it, or say it doesn't
     apply." Adding an entry, or "This doesn't apply to me", settles it. An assistant sees it as
     `not_sure_yet` in the plan overview.
   - "Come back to this later": moves on, marks nothing, asks again next time.
   - "Stop for today": back to the contents, where it picks up next time.

   Once one of these is pressed, the others rest (dimmed, not pressable) until the next question
   arrives (`OneAnswer`): on a slow phone a second press used to land on the same question as a
   different answer.
4. The first form, "My details", asks for three things: her full legal name, already filled in
   with the name she started the plan with, her date of birth and her place of birth. The rest
   wait under "More details, if you know them".
5. After saving: back on `/next` with "Saved." and what her family now has, from the kind's
   `kept` ("Saved. Your family will know who to call first."), and, where it fits, "Add another
   doctor".
6. At the end: "That's all for now" ("What you skipped for later will be here when you're ready.",
   never how many) or "Every essential is in place". Primary: "Back to the contents".

The contents page `/plan/[id]` is home from then on. A progress card says "6 of the 25 essentials
are in place." (never how many are left) beside a bar, with primary **"Pick up where you left off"**
and "Next: medicines" beside it; a "Have notes already?" card offers "Add notes". Below, the nine
chapters as cards in a 3 by 3 grid, each with its icon, its whole introduction and a "Done" or
"Started" pill; "Make it count" (below); the essentials folded under one line ("If someone only
does a little... 9 in place, 1 not sure yet.") with **"See all 25"**, which opens the checklist (a
tick for done, "Doesn't apply" under a skipped one), so a phone isn't a long scroll; and below them
the circle (initials, name, role, "Change your circle", or "Invite someone" while she's the only
one in it) and "More" (print, download, for the
planner "How your plan is passed on", "Removed in the last 30 days", and "Delete this plan"). On a
phone everything is one column and each chapter is a row with its pill under the title.

The guided start, the progress and the essentials are the planner's: a helper sees only part of the
plan, so "what's missing" would ask about things the planner already wrote down. A helper's contents
page says "This is what Margaret has shared with you so far. Add what you know: Margaret decides who
sees it.", with a count of what they can see beside each chapter. A trusted contact sees only the
chapters with something shared with them.

Driven by `flow-check.ts` (plan started, first question answered, "1 of the 25 essentials" counted).

## 3. Adding and changing entries

1. A chapter, `/plan/[id]/s/[section]`, shows each kind in its own card with its entries as rows
   that open them, or its question when empty, and on a computer the nine chapters down the side; with "Add a pet", "Add your will", "Add someone who depends on you" or "Add another pet"
   (`addWords()`). Empty essentials also offer "This doesn't apply to me" ("Actually, it does" undoes
   it) and "I'm not sure".
2. `/plan/[id]/add/[kind]`: heading, why it matters, any caution as "Note: ...", then each field with
   its label above and hint below. Rarer fields wait behind "More details, if you know them".
   Primary: **"Save this"** ("Save my details" for kinds named "My ..."); "Cancel". A "Good to know"
   box holds the professional note and official links.
3. `/plan/[id]/e/[item]`: "Saved." with the time. The heading is the entry's name; a one-only entry
   is called by its kind ("Will", "Facts for the death certificate"), except "My details", which
   takes her name. Each answer beside its question with "Change"; a secondary "Add more details" or
   "Change this"; "Papers and photos" (section 4); "Who sees this" in three sentences; "Last changed
   ... by Sarah, first added by you."; for anyone who may change it, **"It's still right"**, which
   changes nothing in the entry and says "Thank you. We'll remember you looked at it today." and
   then "Last looked at ..., and still right."; "Remove this entry". An entry nobody has changed or
   looked at for a year is listed on the planner's contents page under "Worth a look again", with
   "Last looked at ..." (the National Institute on Aging advises a yearly review). Only a person on
   the site says it's still right, never an assistant.
4. `/plan/[id]/e/[item]/edit`, primary **"Save changes"**. If someone saved first: "Someone changed
   this entry while you had it open. Your changes weren't saved. Look at it again."

What was typed survives every problem. A one-only kind never gets a second entry; adding again
changes the one there. Helpers add and change what they can see. Trusted contacts read only. An
entry someone may not see is simply "not found".

## 4. Papers and photos

The "Papers and photos" part of an entry's page keeps a scan of the real thing with it: the will,
the front of a policy, the deed (`apps/web/src/server/plan/entry-files.ts`).

1. Empty, it says "Nothing is kept with this yet. A photo or scan of the real thing helps your
   family find it and trust it." Field "Add a photo or a PDF", hint "On a phone this lets you take a
   photo. A photo of the first page is often enough. Please don't add anything that shows a
   password or a full card or account number." Under it our own button, **"Take a photo or choose
   a file"** (never the browser's "Choose Files"), and "Nothing chosen yet." or "Chosen:
   statement.jpg"; once something is chosen the button reads "Choose again" and **"Keep it with
   this entry"** becomes the primary button. The notes page uses the same picker.
2. Photos shrink on the device (2000px on the longest side) and go one at a time ("Keeping 2 of
   3…"); PDFs go as they are. Then "Kept." or "Kept, all of them."
3. Each file: the photo itself (a PDF shows only its name), its name, "Photo, 240 KB, added December
   9, 2026", and "Open", "Save a copy" and "Remove".
4. "Remove" acts at once: "Removed. You can bring it back for 30 days." with **"Bring it back"**
   ("It's back."). After 30 days the daily sweep deletes it and its stored bytes. A removed entry's
   files go with it when it is swept.

Only photos and PDFs, told apart by their bytes ("Afterword keeps photos and PDFs. That file is
neither."). Up to 20 per entry, 4 MB each, and 100 MB per plan ("Your plan holds 100 MB of papers and
photos, and this would go over. Remove some you no longer need first.").

Papers follow their entry: whoever may see it may open them, whoever may change it may add or
remove them until a death, and a release passes them on with it. To anyone else the entry and its files are "not
found". The printed plan lists their names ("Kept with it in Afterword: ..."), and an assistant sees
only their names (`get_entry`).

Driven by `files-check.ts` (a photo shrunk, kept, shown, saved, removed and brought back, at phone
and desktop widths; a trusted contact gets "not found" for an entry he may not see and its file).

## 5. Choosing who sees an entry (planner only)

"Change who sees this" opens `/plan/[id]/e/[item]/share`, "Who sees ...?":

- "Who can see it now?": "Only me", "Me and my helpers", "Everyone in my circle, trusted contacts too".
- "Who receives it when you die?": "Everyone in my circle", "Only my executor", "Only the people I
  choose" (a tick box per person), "No one. It stays private." Hint: "Nobody receives anything until
  Afterword has been told, and the wait you set has passed."
- "If you can no longer manage your own affairs": "Let my helpers and executor see it, so they can
  look after things for me".

**A whole chapter at once.** Above "Written down" on a chapter, the planner has "Who sees this
chapter" (`/plan/[id]/s/[section]/share`): the same three questions, "This sets who sees all 4
entries in money and property at once", and **"Save for the whole chapter"**, then "Saved. Who
sees all 4 entries in this chapter is changed." Each entry can still differ afterwards; entries
added later start from their usual setting. Changing who sees an entry never marks it checked.
Driven by `sharing-check.ts`.

Primary: **"Save who sees this"**, then "Who sees this is changed." A helper can never widen sharing,
an assistant can't reach it, and after a death nobody can change it. `/plan/[id]/release` lists what
each person would receive, each line linking back here.

**Letters outside the circle.** On a letter's page only, a second card, "Someone outside your
circle": "If this letter is for someone who isn't in your circle, like a grandchild without an
account, we can email it to them. We send it 3 days after your plan is passed on, so your family has
time to tell them the news first. They get a link to a page with this letter and its photos, and
nothing else." Label "Their email address", button **"Send it to them after I die"**, then "Added.
It goes to them after you die." Each address has "Don't send it"; up to 5 per letter. The entry's
"Who sees this" card adds "We also email it to ..., 3 days after your plan is passed on."

After a death, the circle's email says letters will follow and on what date. Three days after the
release, the person gets "A letter from Margaret Ellis" with **"Read the letter"**. `/letter/[link]`
shows "A letter from Margaret Ellis", "For Jamie", the letter on its own white page, any photos kept
with it ("Save a copy"), and "Print it, or save it as a PDF": no header links, no sign-in, nothing
else of the plan. A wrong or stopped link says "This link doesn't open a letter".

Driven by `letters-check.ts`; `apps/web/test/letters.test.ts` covers the planner-only rule, the
wait, the once-only email, the incapacity case, removed letters and taking the plan back.

## 6. Secrets caught before saving

`findSecrets()` (`packages/core/src/sensitive.ts`) checks every value for a password, PIN, full Social
Security or card number, recovery phrase, security answer or backup codes.

- **On the site**, nothing is saved yet. "Before we save this" names it ("This looks like a password.
  Afterword isn't the place for passwords. Say where they are kept instead.") and offers to change
  it or "Save it as it is". A full Social Security or card number or a recovery phrase can't be
  saved past the warning, on any path: the box says "Change it below: Afterword can't keep this
  one." (`neverKept()`). Everything typed stays in the form.
- **From a note**, it is left out of the suggestions: "Your note had what looks like a password, PIN
  or full number. We left it out and didn't keep it." A secret typed into a suggestion is refused.
- **From an assistant**, an addition or a change is refused with the reason.
- **Papers and photos** aren't read, so nothing checks them; the hint asks her not to add one that
  shows a password or a full number.

Driven by `flow-check.ts` (caught, typed text kept) and `notes-check.ts` (never reaches the page).

## 7. Removing and bringing back

"Remove this entry" acts at once, with no "are you sure". The chapter then says "Removed. You can
bring it back for 30 days." with **"Undo"**. "Removed in the last 30 days" on the contents page
opens `/plan/[id]/removed`, with "Bring it back" beside each ("It's back."). After 30 days the daily
sweep deletes it for good, with its papers and photos. Whoever could change an entry can remove and
restore it, until a death.

## 8. The circle

`/plan/[id]/circle`, "Your circle": "Only you decide who is here and what they see." Each person with
role, relationship and what the role means, and a box, "What each person can do".

**Inviting (planner).** Without a fresh sign-in, the page first asks her to "Confirm it's me". "Invite
someone" opens `/plan/[id]/circle/invite`, "Who would you like to invite?": "Their name", "Their email
address", "Who they are to you" (optional), "What they'll do" (Helper or Trusted contact, each
explained, in the words the circle page uses), "They are my executor". Primary: **"Send the
invitation"**, then "Invitation sent. They'll get an email with a link. It helps to tell them it's
coming, so they know it's really from you."

**Accepting.** The email ("Margaret asked you to join Margaret's plan on Afterword"), headed as the
page it opens ("Margaret has asked you to help with Margaret's plan", or "to be a trusted contact
for"), says what the role means to them (`roleForInvitee`, the same words on the page) and has
"See the invitation". The link works for 14 days, once, and only for the address it was sent to, so a
forwarded link opens nothing. `/invite/[token]` explains the role, then: "Continue with sarah@..."
(to `/signin`, headed "Accept the invitation", her address filled in, no device sign-in or
recovery sheet offered: she has neither yet); primary **"Accept and open the plan"** once signed in as that
address; "Sign out" if signed in as someone else. Expired: "This invitation has run out." Used or
taken back: "This invitation can't be used". Invitations also wait on `/plans` with "Accept". Either
way she lands on the contents page, the welcome first and said once: "Welcome. You're in Margaret's
circle now, as a helper.", with "Every new helper waits a week to see Money and property. You'll see
what Margaret has shared there from ..." for a helper, and "There's nothing you need to do now. If
Margaret dies or can no longer manage, you'll be one of the people who confirm it, and then you'll
see what Margaret chose for you." for a trusted contact.

**Reading someone else's plan.** Everything is said to the reader: chapter introductions in their
own words (`introOf`: "the words Margaret would like said"), kind names in the third person
(`forOthers`: "People who depend on Margaret", "Add Margaret's will"), "This doesn't apply to
Margaret" and "Not sure yet" for a helper, "Margaret's daughter" for the planner's "my daughter",
and no "why it matters" line, which speaks to the planner. A trusted contact sees no progress pills,
and "Previous chapter" and "Next chapter" move only between the chapters with something for them.
`/plan/[id]/release` sends anyone but the planner back to the contents. When a helper joins,
everyone already in the circle is emailed, so a new face is never a secret.

**A helper invites.** The button reads "Suggest someone to Margaret". "Margaret will be asked first. Nobody is invited until Margaret says yes."
Primary: "Ask for a yes". The planner is emailed and sees "Waiting for your yes" with "Yes, invite
Ruth" and "No".

**Changing and removing (planner only, fresh sign-in).** "Change" opens `/plan/[id]/circle/[member]`
(relationship, role, executor; "Save"). "Remove from the circle" and "Send the invitation again" act at
once, each saying what it is doing ("Removing…", "Sending it again…"). Anyone but the planner can
"Leave Margaret's circle".

## 9. Notes: a photo, typed text or an email

1. "Have notes already? Add them from a photo or an email" on the contents page opens
   `/plan/[id]/notes`, "Notes and photos": "Afterword reads it and suggests what to add to the plan.
   Nothing is saved until you check it."
2. "A photo of your notes, or a document" (up to 10 photos or a PDF; on a phone it takes a photo) and
   "Or type or paste your notes". Primary: **"Read my note"**. Photos shrink on the device and go one
   at a time ("Sending photo 2 of 3…", "Keep this page open.").
3. `/plan/[id]/notes/[note]`: "Reading your note…", "This page will update by itself."
4. Then "2 things to check", a one-sentence summary, and each suggestion: its kind, "From your note:
   "..."", and its fields as a form she can change, beside the photo (above it on a phone). Primary per
   suggestion: **"Save to the plan"**; or "Not this". Three at a time ("And 4 more after these.
   They'll show here as you save or set these aside."), since a long list invites approving
   everything. Under each field the reader filled with a number (an account's digits, a phone, a
   date) sits a tick, "I checked this number against my note", and saving without it says "Check
   Bank or credit union against your note, and tick the box beside it." A number she typed herself
   needs no tick. When none are left: "All checked". If nothing fitted: "We didn't find anything for
   the plan in this note."

A saved suggestion is an ordinary checked entry: she confirmed it. Notes and photos are deleted 30
days after they arrive ("Delete this note now" does it sooner); what was saved stays. Planner and
helpers can add notes; a helper sees only their own. The contents page says "A note is waiting for
you to check" until it's done.

**Notes by email (planner only).** "Set up notes by email" opens `/plan/[id]/notes/email`. "Who may
email notes to your plan?": "Off", "Only me", "Me and my helpers" (fresh sign-in). The plan gets its own
address, like `margaret.k7q2m9x4p3w8@...`, shown on the notes page with "Save this address as a
contact". Mail from an allowed sender, signed by the sender's domain, is read the same way, and the
sender gets a reply with "Check my note". Anything else is held, "An email is waiting for you", with
"Read it anyway" and "Delete it", and is never replied to. "Give my plan a new address" retires the old
one.

Driven by `notes-check.ts` (two suggestions read, the password left out, one changed and saved, one
set aside, the entry found in the plan).

## 10. Entries that need checking

Anything an assistant adds or changes is saved as "needs checking". It shows on the contents page
("One entry needs checking:"), in its chapter (a "Needs checking" tag in blue-black, not a warning),
and on the entry: "This needs checking. Claude added this, and nobody has checked it yet. Read it
below. If it's right, say so; if not, change it." Primary: **"It's right"**; or "Change something".
Then "Thank you. It's checked." Saving a change on the site also checks it.

Only a person on the site can check an entry. Until then it doesn't count toward the essentials. It
is still passed on in a release, so the release preview names it with "(not yet checked)", and it
prints with "(not yet checked)".

## 11. Connecting Claude or ChatGPT

1. `/assistants` gives the address, `https://afterword.diy/mcp`, and the steps for Claude ("Add custom
   connector") and ChatGPT (Apps and Connectors).
2. The assistant sends her to `/oauth/authorize` (fresh sign-in). "Connect Claude to Afterword?" says
   it will "read what you can read in your plans" and, when the assistant asks to write, a ticked box
   "Also add things and change them." It never gets more than it asked for or she allowed. It "will
   never be able to" change who sees or receives anything, change the circle, change how or
   when the plan is passed on, delete or send anything. "It stops after 60 days without use, and after
   six months in any case." Primary: **"Allow"**; or "Don't allow". An email confirms it.
3. Settings, "Claude and ChatGPT", lists each connection with "Disconnect".

The tools (`apps/web/src/server/mcp/tools.ts`) open each plan as the person behind the connection, so
the assistant sees exactly what they would. An assistant reading the planner's plan never counts as
the planner being here (section 12).

Driven by `connector-check.ts` (discovery, consent, "Don't allow" and "Allow", tokens, tool calls, and
Margaret checking Claude's entry on the site).

## 12. Reporting, and passing a plan on

Rules: `apps/web/src/server/plan/release.ts` and `life.ts`. The planner reads them on
`/plan/[id]/release`, "How your plan is passed on": "Nothing is passed on until Afterword is told, one
of your trusted contacts confirms it, and a wait has passed. If you sign in at any point, a report
of your death stops. If someone says you can no longer manage, you'll be asked when you sign in, and
one press stops it."
With fewer than two trusted contacts, the page says what that means and offers "Invite a trusted
contact".

**Reporting (anyone in the circle but the planner).** "Tell Afterword that Margaret has died or can no
longer manage" on the contents page opens `/plan/[id]/report`, "Let Afterword know about Margaret".
"What has happened?": "Margaret has died" or "Margaret can no longer manage, because of illness or
injury". An optional note everyone sees. "What happens next" in four steps, the first "We email
everyone in Margaret's circle now. If they don't know yet, you may want to tell them yourself
first.", the second why Margaret is emailed ("In case it's a mistake"); and a required tick, "I understand, and what I'm telling Afterword is true". Primary: **"Tell
Afterword"**. One report waits at a time.

When nobody else could confirm (no other trusted contact of 30 days), the form adds "If Margaret has
died": "A link to the obituary" or "Or the name of the funeral home", one of which a report of a
death needs ("Nobody else can confirm this yet, so add a link to the obituary, or the name of the
funeral home."). It says "Please don't add a death certificate: it often shows a Social Security
number", which Afterword never keeps. Both are sealed, and everyone in the circle sees them on the
report page. A report that Margaret can't manage needs neither: its doubled wait is the safeguard.

**Alerts to the planner, by email only.** At once (day 0): "Are you all right? Someone has contacted
Afterword about you" ("Margaret, if you're reading this, it's a mistake", and "If you're reading
this email for Margaret, you don't need to do anything"), with one button, **"I'm here: stop
this"**. Again on days 2, 4 and 6 while it waits for a second person. The moment someone confirms
it: "Are you all right? Your plan opens to your circle on December 17, 2026 unless you stop it",
and again on days 2, 4 and 6 after that, each saying it was confirmed and the date. Never "passed
on" with a date, which reads as a date of death. Every email about one report
carries the same link, so pressing an older one still works.

**Confirming (a trusted contact, within 14 days).** The others are emailed, and their contents page
says "Tom Ellis told Afterword that Margaret has died." with "Confirm it, or say it's a mistake" for a
trusted contact, and "See it, or say it's a mistake" for anyone else. The report page shows "Told Afterword on" (never a bare "When", which reads as when she died),
what was written, the obituary or funeral home if given, and what happens next. "Only confirm it if
you know it to be true. Then we wait 7 days, and on December 17, 2026 each person can open what
Margaret chose for them." Primary: **"Yes, I confirm it"**. Nobody is thanked for reporting or
confirming a death. The reporter can't confirm their own report,
and only a trusted contact in the circle for at least 30 days can confirm one: a helper reads "Only
Margaret's trusted contacts can confirm this", a newer trusted contact reads why, and both can still
say it's a mistake. Unconfirmed, it ends after 14 days. If nobody else in the circle could confirm, the wait is doubled instead (twice
the planner's wait, at least 14 days), and the release page warns the planner of this. The reporter
is told so too: "Nobody else in the circle can confirm it, so we'll wait twice as long before
anyone can open what Margaret chose for them." While a report waits, "I'm worried about Margaret"
isn't offered.

**The wait (planner only).** From confirmation: 3, 7 ("most people choose this"), 14 or 30 days, set
with "Save the wait" (fresh sign-in). Everyone is told the date.

**Stopping it.** Any of these ends a waiting report, and the circle is told:
- The planner opens her plan on the site. Her contents page says "Because you're here, we've stopped
  it, and told your circle. Nothing was passed on." Only her own visit counts, never an assistant's
  (`openPlan`, `apps/web/src/server/plan/access.ts`).
- She opens the emailed link, `/here/[token]`, "Are you all right?", and presses **"I'm here: stop
  this"**. No sign-in; a press, so a mail scanner following the link can't stop anything. Then
  "Thank you. It's stopped." A link with nothing left to stop says "This link has nothing waiting
  to stop", tells her that signing in shows where things stand and lets her stop anything still
  waiting, and offers **"Sign in to Afterword"**. For a report that she can't manage, the page
  says so and its button is **"I'm managing: stop this"**.
- Anyone in the circle presses "It's a mistake: stop this" (the reporter: "Take back my report"), a
  secondary button, since stopping is the safe choice.

A person whose report the planner stopped can't report again for 30 days.

**Release.** A job every 15 minutes releases what is due. After a death, each person who receives
something, and the executor, is emailed "Margaret left some things for you in Afterword"; the
executor's also says "Margaret named you executor. What Margaret wrote down about money, property
and papers is a good place to start.", as does their contents page. They see only the chapters
holding what they receive, each saying "These are what Margaret chose to show you.", with the papers
and photos kept with each entry: "Margaret wrote these down for the family, and chose these for you.
Take your time: nothing in it will change." Each entry says who it was for ("Margaret chose this for
Sarah Ellis."), never the "now" and "after" of a living plan; a letter is headed "A letter from
Margaret", "For Sarah", and ends "Margaret wrote this on ...". "Make it count" isn't offered: its
steps were Margaret's, to take while alive. In its place, everyone in the circle gets **"What to do
now"** (`/plan/[id]/after`, a card at the top of the contents page, and the release email says so):
a list built from what Margaret wrote down, in the order the work comes (`afterTasks` in
`packages/core/src/after.ts`, from research 01 section 8). In the first days: call the funeral
home she named, order about as many certified copies of the death certificate as there are
companies in her plan that keep one, plus two, make sure Social Security is told, find the
original will where she said it is, tell the people on her list, see that pets and dependents are
looked after, keep the home insured. In the first weeks: one task per bank, insurer, pension and
debt ("Tell First Federal"), one credit bureau, bills and subscriptions, the VA for a veteran,
licence, voter registration and passport. Then probate or the state's simpler path, the estate's
free tax number, and the final tax return. Each has "What Margaret wrote" and an official page
where one helps; each can be taken on ("I'll do this") and marked done ("It's done"), and everyone
sees who. Each person sees the tasks about entries they receive, and the ones everyone needs. Then
"What not to do" and the not-legal-advice note. A letter outside the circle goes three days later,
opening "We're writing because Margaret Ellis has died." The plan is read-only for everyone, the planner included:
"This plan is now kept as it was." Only a living planner can undo it (section 13).

**Incapacity is different.** Helpers and the executor see what the planner marked "Let my helpers and
executor see it" (health and money entries, by default). The plan stays editable for her. Her visit
doesn't close it: a card at the top asks "Are you managing your own affairs?", says what's open and
until when ("Nothing meant for after you die is open"), says "If you're glad of the help, you don't
need to do anything", and offers **"I'm managing: make it private again"** and "See what they've
looked at". One press closes it: "It's private to you again, and we've told your circle." While the
report still waits, the same card names who reported it, and the button is **"I'm managing: stop
this"**. Otherwise it lasts 90 days: the report page says "Margaret's plan is open to the
people who look after things until March 9, 2027", and from day 60 offers "Margaret still can't
manage: keep the plan open for another 90 days", a new report that is confirmed like any other and
starts 90 days again. On day 90 without one, it closes, and everyone in the circle and the planner
are emailed: "... is private to Margaret again".

**What the planner checks.** The release page's "What each person would receive" shows, after a death
and on incapacity, what everyone gets, what only one person gets, and "Nobody yet": entries nobody
would receive; and, after a death, "Emailed to people outside your circle", each letter with its
addresses. Each is named "Bank account: First
Federal", or just "Will" for an entry called by its kind, with "(not yet checked)" after any entry
nobody has checked.

Driven by `release-check.ts` (the tick is required; Tom, the only trusted contact, must name the funeral
home; Sarah, a helper, sees it and can't confirm; Margaret stops it from the emailed link, once; Sarah
reports that Margaret can't manage and Tom confirms; her opening the plan stops it; the release
page). The release after the wait, the reminders and the lapses are not driven by a script;
`apps/web/test/release.test.ts` covers the reminders, the one link, the email on confirmation,
trusted-only confirming, the obituary or funeral home, and the 90-day end and renewal.

## 13. Taking a plan back (planner only)

If a plan was passed on after a report of her death and Margaret is alive, her contents page says
"Afterword was told that you had died": "What you chose for each person was opened to them on ...
If you're reading this, it was a mistake. You can take your plan back: it becomes private to you
again, and we tell your circle." If letters outside the circle already went, it names who: "Your
letter to carol@... was already emailed, on ... We can't call it back, so you may want to get in
touch yourself." Primary: **"It's me: take my plan back"**.

1. Without a sign-in from the last 15 minutes, pressing it sends her to "Confirm it's you" first,
   then back to the contents page to press it again.
2. Then "Your plan is yours again, private as it was, and we've told your circle." The circle is
   emailed "Margaret is here: the plan was passed on by mistake". Whoever reported it can't report
   again for 30 days.

Opening the plan is not enough, unlike stopping a waiting report: after a real death someone else
may be using her signed-in tablet. It takes a fresh sign-in and a press (`takeBackPlan`,
`apps/web/src/server/plan/release.ts`). An incapacity release needs no fresh sign-in; it ends
when she presses "I'm managing" (section 12).

Driven by `takeback-check.ts` (a throwaway plan marked passed on, its planner sees what happened,
presses once, and the plan is hers again).

## 14. Print

"Print it, or save a PDF" opens `/plan/[id]/print`. Primary: **"Print, or save as a PDF"**
(the browser's print). "This shows only what you can see. Printed pages aren't locked, so keep them
somewhere safe, like with your will." A title page ("What my family will need to know", "Printed on
... Check Afterword for anything newer."), the contents, then each chapter on its own pages, each entry
ending with the names of papers kept with it ("Kept with it in Afterword: ...") and who receives it.
Anyone who can open a plan can print what they can see.

## 15. Deleting a plan (planner only)

"Delete this plan" in "Also" on the contents page opens `/plan/[id]/delete`, "Delete this plan":
"Everything in it goes: every entry, letter, paper and photo, and the record of who changed what.
Nobody in your circle will be able to open it again, and neither will we. It can't be undone." Then
"If you'd like a copy first, print it, or save it as a PDF." and "We'll email the people in your
circle to say it has been deleted."

1. Without a sign-in from the last 15 minutes: "To keep your plan safe, sign in again first." with
   "Sign in again".
2. Then a tick, "I understand that my plan will be deleted for good.", and **"Delete my plan for
   good"** in oxblood ("Deleting…").
3. She lands on `/plans`: "Your plan has been deleted, and we've told your circle." The circle is
   emailed "Margaret has deleted their plan". The plan's address now answers "not found".

The stored files go first, then the plan, its key, everything in it and its history
(`apps/web/src/server/plan/erase.ts`). Not offered once a plan was passed on after a death; then the
executor asks Afterword (the privacy page).

Driven by `delete-check.ts` (a throwaway planner with a helper deletes the plan from its own page,
is told so, and the plan's address is gone).

## 16. Make it count (every entry that needs signing, filing or a company's form)

An entry whose kind has a pathway (`packages/core/src/pathway.ts`: a will, a trust, a power of
attorney, an advance directive, a POLST, the home, bank, retirement and insurance accounts, a car,
funeral wishes, donation, devices and accounts, a child, a pet, long-term care insurance, military
service) shows a **"Make it count"** card on its page: one sentence on what makes it count ("A
will counts once it is signed the way your state requires, usually with two witnesses"), who does
it, and its steps, each with a circle. A person who may change the entry presses **"Done"** (it
records today) or, for an optional step, **"Not needed"**; then the step reads "You marked this
done on May 3, 2026" and offers "Not done after all". Steps that differ by state say so and send
them to their state's own form or a lawyer. Under the steps, always: "Afterword isn't a law firm
and doesn't give legal advice. These steps are general information, the same for everyone, and
are not a substitute for the advice of an attorney," with free legal help (Eldercare Locator, the
Legal Services Corporation, the state bar).

The front page's "Make it count" card names each kind once, at most five: one entry as "Will /
Next: Have a lawyer write it...", several as "Bank accounts (11) / Next for each: Ask the bank for
its payable-on-death form...", with "0 of 14 entries have every step done" above and **"See every
step"** below. That opens `/plan/[id]/count`, "Make it count" (also in the plan's left-hand
navigation): a card per kind in chapter order with what makes it count, the next step said once
when every entry shares it, and each entry with "2 of 7 steps done" and a thin bar, or "Every step
done" with a tick; each row opens the entry's steps. The notice that this isn't legal advice and
the free legal help close the page. Anyone in the plan may open it, and each entry follows its own
sharing.

**Your state's rules.** Where a step differs by state, the card asks the planner once, "Which state
do you live in?" (a list of the 50 states and DC). From then on those steps show that state's own
rule in a blue panel headed "The rule in Texas": "Sign in front of two witnesses, who watch you sign and sign it too.
Each witness must be at least 14," with its source ("Texas law, Estates Code 251.051, read on a copy
of the law, as of December 9, 2026"). Five rules come from the state table
(`packages/core/src/state-rules.ts`, from section 6 of `08-legal-pathways.md`): how a will is
witnessed, how the health care agent form is signed, how a financial power of attorney is signed,
the state's way to name the person who decides about a funeral, and whether the state has a
transfer-on-death deed. Two more come from the deed research (`09-deed-signing.md`,
`10-deeds-into-trust.md`): who signs a deed (witnesses beside the notary in Connecticut, Florida,
Georgia, Louisiana and South Carolina, and when a spouse who isn't on the deed must sign too), on the
home's witness step; and what goes with a deed into your own living trust (the transfer tax, and the
state's own forms, linked, such as California's Preliminary Change of Ownership Report or
Washington's excise tax affidavit), on the home's recording step and the trust's "move your home
into the trust" step. The home's card also lists what to do after recording (write to the mortgage
company; ask the title insurer, the home insurer and the county assessor) and two cautions: the
federal mortgage protection doesn't cover a reverse mortgage, and a living trust doesn't protect a
home from nursing home costs. A rule confirmed only from a secondary source is never shown as the state's
rule: the step says "We haven't confirmed Alabama's rule for this yet. Follow the signing page of
your state's official form, or ask a lawyer." A rule with a start date (Oklahoma's one-witness rule
from July 1, 2027) changes on that day. Only the planner sets the state ("Showing the rules for
Texas. Live somewhere else?" changes it); others see "Margaret hasn't said which state yet."

Nothing here drafts, pre-fills or chooses for the person, or says a document is valid
(`docs/research/08-legal-pathways.md`, section 4.4). Step progress is sealed with the entry and
shared as the entry is. An assistant reads it through `get_entry` but can never set it.

Driven by `pathway-check.ts`; `apps/web/test/steps.test.ts` and `packages/core/test/pathway.test.ts`
cover the rules.


## 17. Your plan: Free or Keeper (Settings)

With billing set up (`ADMISSION_KEY`; test mode locally, nothing in production until the owner
approves prices), Settings has **"Your plan: Free"**: "The essentials, passing your plan on, Claude
and ChatGPT, and downloading everything are free for good. Free also keeps:" a circle of 3 people, 3
letters, 100 MB of papers and photos, 20 note pages read a month (with how many this month). Then
"Keeper lifts all of these, with 10 GB of papers and photos, for $59 a year." and **"Get Keeper"**
(Stripe Checkout), or, until Admission has a price, "Keeper, with none of these limits, isn't on
sale yet." Always: "When a plan is passed on after a death, billing stops that day, and the family
reads it free. Nothing is ever deleted because a payment stops."

On Keeper: "Keeper renews on ...", or "Keeper ends on ..." once cancelled, or "Your last payment
didn't go through. Update your card to keep Keeper", with **"Manage billing"** (Stripe's page).

The limits show where she meets them, in her words: inviting a fourth person, "Your plan is on
Free, which has room for 3 people in your circle. Keeper has room for everyone: see Settings."
(a helper reads "Margaret's plan is on Free..."); a fourth letter; papers past 100 MB; a note read
past the month's pages ("This month's note pages on Free are used up..."; on her own AI key pages
aren't counted). The planner's account decides for everyone in her plan. If Admission can't be
reached, nobody is stopped.

Driven by `test/billing.test.ts` against a fake Admission; the Settings card by `shots.ts settings`
against Admission's test mode.

## 18. Keeping in touch

`apps/web/src/server/plan/touch.ts`, run daily by `/api/cron/maintain`. No email carries anything
from the plan but first names and dates.

**"Your plan, six months on."** When a plan hasn't been changed or opened in the time its planner
chose, Afterword writes once (research 07, the nudge email): "Hello June, You last changed your
plan on September 4. Nothing needs doing. If something has changed, such as a new address, a new
bank or someone new in your life, it takes a few minutes to update." with **"Open your plan"**, and
"You can change how often we write, or stop these emails, in Settings." Settings, "Emails about
your plan": every three months, every six months (most people choose this, and it's where a plan
starts), once a year, or never. Never after a death.

**Check on me** (research 03, section 1.9), a card on "How your plan is passed on": "If you live
alone, Afterword can notice when we haven't heard from you..." Off until the planner chooses three
months, six months (most people who use it choose this) or a year; it names who would be asked, or
says "There's nobody in your circle yet for us to ask" with "Invite someone to your circle". After
that long without the planner opening their plan on the site, she gets "Are you all right, June?"
on days 0, 7, 14 and 21, each with the same **"I'm fine"** link: "If we don't hear from you by
January 9, we'll ask the people in your circle to check on you. Nothing in your plan is passed on
because of this." The link opens `/fine/<token>`, "Are you all right?", with one button (a press,
since mail scanners follow links); then "Thank you. We're glad you're well." On day 30 everyone
joined in her circle gets "Please check on June": "We haven't heard from June in seven months...
Please check on June: a call or a visit... Nothing in June's plan is passed on because of this. If
June has died or can no longer manage their own affairs, you can tell Afterword from the plan's
page." Silence never starts a release. Her visit, "I'm here" or "I'm fine" ends the round; if her
circle was asked, they get "June is all right". A helper's visit or an assistant's call doesn't.
Text messages and a phone call on day 14, as the research suggests, wait on a text-message
provider.

**A trusted contact's yearly note** (research 03, section 1.3): a year after joining, and each
year after, "You're still June's trusted contact... Nothing is needed from you now. If June dies or
can no longer manage their own affairs, you can tell Afterword... If you'd rather not be June's
trusted contact any more, tell June: they can change their circle at any time."

## 19. Safeguards against someone taking advantage

`apps/web/src/server/plan/safeguards.ts` and `@afterword/core/sharing` (research 03, section 5.4,
which names elder financial abuse through Afterword itself as the central risk).

**A helper's first week.** For 7 days after a helper says yes, Money and property stays hidden
from them, except what they add themselves. Their contents page says "For your first week as a
helper, Money and property stays hidden. You'll see what June has shared there from December 17.
It's one of the ways Afterword keeps June safe."; the chapter says it too. The invite form's
description of a helper ends "Money and property shows after their first week."

**"I'm worried about June."** In the "More" card of a trusted contact's contents page. It opens
"Worried about June?": "If you think someone may be pressuring June, or taking advantage of them,
you can pause any change that would give anyone more of June's plan, for 14 days." What a pause
does, in five lines; a box, "I understand, and I'm worried about June"; primary **"Pause changes
for 14 days"**; and "Where to turn": 911 if June is in danger, the Eldercare Locator's number to
call (free; it connects to Adult Protective Services) and its website. While paused: nobody joins
or gets a bigger role, nothing is shared more widely, the wait can't shorten, no letter goes to a
new address; each refusal reads "Until December 24, changes that would give anyone more of your
plan are paused, because someone in your circle asked us to wait. Removing people and making
entries more private still work." Narrowing never waits. June is emailed "Someone in your circle
is looking out for you" (never who) and her contents page says so; the other trusted contacts are
emailed "Tom is worried about June", so they can talk. Any trusted contact can **"End the pause"**,
and June is told. A pause shows nothing in the plan to anyone.

**What others have done.** "What others have done" in the planner's "More" card opens a page of
the last 30 days, a card a day: "Sarah Ellis looked at Doctor: Dr. Lee, 3 times." "Claude, for
Sarah, looked over your plan." "Tom Ellis joined your circle." "Only you see this page." Opening an
entry is recorded for anyone but the planner, at most once an hour. Nothing about a pause is ever
listed, so it can't say who asked. Each week that someone else did something, the planner is
emailed "What happened in your plan this week": "Sarah Ellis joined your circle, looked at 4
entries and made 2 changes." with **"See what they did"**; it carries counts, never entries.

**The isolation check.** Removing someone who has been in the circle for 30 days or more, while
someone else joined in the last 30, opens "Before you remove Tom" alone on the page: "Someone new
joined your circle recently. People who are being taken advantage of are sometimes asked to cut
others out. Is anyone asking you to make this change? You can take your time: nothing changes
until you decide." with the Eldercare Locator's number, primary **"Keep Tom in my circle"** and
secondary **"Yes, remove Tom"**. It never blocks. After a removal past it, the trusted contacts
who have been there longest are emailed "June changed who is in their circle" without saying who
left, and the newcomers' first stretch without money and property becomes 14 days.

Not built from section 5.4: holding every widening change for 7 days with notices (the pause covers
the worrying case without making every honest change wait), sending the weekly note to a second
trusted contact when the planner hasn't opened one in 8 weeks, and session signals.

## 20. Lost email: the recovery sheet

`apps/web/src/server/auth/recovery.ts` (research 03, section 4.2: "Lost email is the common
case"). Settings, **"If you lose your email"**: "If you ever lose the email address you use here, a
printed recovery sheet gets you back in with a new one. It has one code that works once. Keep it
with your will." Primary **"Make my recovery sheet"** (a sign-in from the last 15 minutes). The
sheet covers the screen and prints alone: "Recovery sheet. For Ruth Adler, made on December 10,
2026." the code in four groups of five, the three steps ("Go to afterword.diy/recover. Type this
code, and a new email address that's yours. Type the six numbers we email to that new address."),
"Your plan stays just as it is. The code works once. Keep this sheet with your will. Anyone who
has it can get into your Afterword account, so keep it somewhere safe. If you make a new sheet,
this one stops working." with **"Print it"** and "I've printed it or written it down". The code is
shown only then; afterwards Settings says when the sheet was made.

The sign-in page ends "Can't get into your email any more? Use your recovery sheet." `/recover`,
"Lost your email?": the code (any case, spaces ignored) and a new address, **"Continue"**; then
"Check your new email" and the six numbers sent there, **"Move my account and sign in"**. The
account moves to the new address, the code is spent, every other device is signed out, and she
lands on her plans: "You're back in. Your account now uses ... Your recovery sheet has been used,
so it won't work again. Make a new one in Settings." The old address gets "Your Afterword account
moved to a new email address", and the trusted contacts of her plans get "Ruth used their
recovery sheet ... If you weren't expecting that, check with Ruth."

Not built from section 4.2: a code by text message (needs a text-message provider), helper-assisted
recovery (a second vouch, a week's wait, 30 days of restricted use) and staff recovery with an ID
check.

## 21. A plan started for someone else

A son or daughter setting up a plan for a parent (`/plans/new?for=someone`). "What is your full
name?" carries a card under the form, "Starting one for someone else?", with **"Start a plan for
someone else"**; "Your plans" always has it too, for a second parent.

1. "Who are you starting a plan for?": "Their full name", "Their email address" ("We won't email
   them until you say so. It's how they'll take the plan over."), "Who they are to you" (optional),
   and "Your name" if we don't have it, "So they know who started it." Beside it, "How it works"
   in three steps. Primary: **"Start their plan"**.
2. `/plan/[id]/welcome`, "You've started June's plan.": it's June's, in June's name; we ask one
   question at a time as we'd ask June; when you're ready, invite June to take it over; until then
   nothing in it is passed on to anyone. Primary: **"Start with the first question"**.
3. The guided start, as June's: "A question for June: answer what you know" above each question,
   "This doesn't apply to June" and "Not sure yet". The first form starts with June's name filled
   in.
4. The contents page reads "You're setting this up for June", with the progress card and a card
   "When June is ready" ("Invite June to take it over", secondary: filling it in is the main thing),
   which once sent says when and to which address, with "Send it again". Folded under it, "Use a
   different address for June" says the address must be June's own ("If anyone ever tells
   Afterword that June has died and it isn't true, that address is how we reach June to stop it.
   If June doesn't have one, or shares one, you could set one up together first.") and takes a new
   one; an invitation already sent stops working (`changeTakeOverEmail`). There is no hand-over
   without an address of her own: a false report must reach her, and a shared address would make
   someone else's sign-in count as hers. The circle card offers
   "Invite someone to help": a helper is emailed at once; a trusted contact waits for June's yes.
   No report link: nothing can be passed on.
5. June's email: "Tom Parker has started a plan for you on Afterword", saying it's hers, nothing
   is passed on until she takes it over, and then she decides who sees and receives what. Its page,
   "Tom Parker has started a plan for you", has **"Take over my plan"** once she's signed in with
   that address (from "Continue with ..." or "Your plans").
6. She lands on her contents page: "This is your plan now. Everything in it says who added it ...
   From now on you decide who sees each part, and who receives what. The people who helped set it
   up are still helpers", and a link if a trusted contact is waiting for her yes. Tom is emailed
   "June has taken over June's plan".

A planner alone in her own circle sees "Would someone like to help?" beside "Have notes already?",
with **"Invite someone to help"**.

**Before your plan can reach your family.** Once a plan has something in it, its planner's contents
page lists, until each is done, what only she can put in place, because each fails silently
otherwise (`readiness`, `apps/web/src/server/plan/ready.ts`):
- "Choose your executor": entries meant for her executor (money and property, by default) would
  reach nobody with nobody marked. If her will entry names someone in her circle, "Your will names
  Tom Parker: mark them as executor"; if it names someone outside it, "invite them as your
  executor".
- "Ask two people to be trusted contacts" (or one more): one tells Afterword, another confirms;
  without them the family waits twice as long, with an obituary or the funeral home's name.
- "N entries would reach nobody after you die", linking to what each person would receive.
After taking a plan over, her welcome points to this card. A helper who set the plan up before she
took it over doesn't wait out a new helper's first week.

Driven by `for-someone-check.ts`; the rules by `test/started-for.test.ts`.
