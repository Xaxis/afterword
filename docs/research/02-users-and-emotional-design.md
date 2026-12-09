# Afterword research 02: Users and emotional design

Written 2026-12-09. Research input for design. Every claim links to its source. Where a figure was read through a summary because the original blocked automated access, the text says so.

## Summary

- **Most older adults are online, and most still want help.** 78% of Americans 65 and older own a smartphone ([Pew, 2026](https://www.pewresearch.org/short-reads/2026/01/08/internet-use-smartphone-ownership-digital-divides-in-u-s/)). 73% say they usually need someone to set up a new device or show them how to use it ([Pew, 2017](https://www.pewresearch.org/internet/2017/05/17/barriers-to-adoption-and-attitudes-towards-technology/)). Afterword must work for her alone and with a helper beside her.
- **Older users are slower, make more errors, and blame themselves.** People 65 and older were 43% slower than people aged 21 to 55, and blamed themselves for problems 90% of the time ([NN/g, 2013](https://www.nngroup.com/articles/usability-seniors-improvements/)).
- **WCAG 2.2 AA is the floor.** Take several AAA criteria as defaults: 7:1 text contrast, large targets, no data loss from timeouts, sign-in with no memory test.
- **People put this off because it is about death.** 24% of American adults have a will ([Caring.com, 2025](https://www.caring.com/caregivers/estate-planning/wills-survey/)) and about 37% have an advance directive ([Yadav et al., 2017](https://pubmed.ncbi.nlm.nih.gov/28679811/)). When death is in focus, people push the thought away or postpone it ([Pyszczynski et al., 1999](https://pubmed.ncbi.nlm.nih.gov/10560330/)). Lead with small, practical, family-centered tasks.
- **Small, easy steps measurably help.** An easy-to-read, step-by-step planning website raised documented planning from 33% to 43% in a trial with older adults ([Sudore et al., 2018](https://pubmed.ncbi.nlm.nih.gov/30383086/)).
- **Helpers are essential and also the main risk.** A family member was involved in 46% of sampled elder theft cases ([FinCEN, 2022](https://www.fincen.gov/system/files/advisory/2022-06-15/FinCEN%20Advisory%20Elder%20Financial%20Exploitation%20FINAL%20508.pdf)). The owner must stay in charge and see who changed what.
- **Machine reading needs a human check.** Multimodal models misread about 6 to 7% of characters on old handwriting, and their errors look plausible ([Humphries et al., 2024](https://arxiv.org/abs/2411.03340)). Speech-to-text sometimes invents whole sentences ([Koenecke et al., 2024](https://arxiv.org/abs/2402.08021)). Every extracted value needs confirmation beside its source.
- **Tone: plain, warm, direct.** Say "died", as GOV.UK does ([GOV.UK](https://www.gov.uk/when-someone-dies)). Euphemisms cause misunderstanding and distress ([Rawlings et al., 2017](https://pubmed.ncbi.nlm.nih.gov/28756754/)).

Section 7 lists 40 rules a reviewer can check a screen against.

**Who this is for.** Primary user: an older adult who is not a technical person, with handwritten notes, a few digital files, and a lot of knowledge only in her head. Secondary: adult children, other helpers, executors. Claims without good evidence are labeled "hypothesis".

---

## 1. How older adults use the web and phones in 2025 and 2026

### 1.1 Devices and confidence

- In Pew's 2025 survey, **78% of adults 65 and older own a smartphone** (91% of all adults) and **70% have home broadband** (78% of all adults). 14% say they are online "almost constantly", against 41% of all adults ([Pew, 2026](https://www.pewresearch.org/short-reads/2026/01/08/internet-use-smartphone-ownership-digital-divides-in-u-s/)).
- In AARP's 2026 Tech Trends survey of adults 50 and older, 71% bought technology in 2025 and 30% use generative AI. About three in five say technology is not designed with their age in mind, and data privacy is the top barrier ([AARP, 2026](https://www.aarp.org/pri/topics/technology/internet-media-devices/2026-technology-trends-older-adults/); read through AARP's summary).
- Confidence lags ownership. Only 26% of internet users 65 and older felt very confident with electronic devices. 34% felt a little or not at all confident ([Pew, 2017](https://www.pewresearch.org/internet/2017/05/17/barriers-to-adoption-and-attitudes-towards-technology/)).
- NN/g's 2018-19 participants (65 to 89) were more capable than in 2001. Some used ad blockers and deleted accounts that collected too much data ([NN/g, 2019](https://www.nngroup.com/articles/usability-for-senior-citizens/)).

**Implication.** Design phone first. Assume she is capable, cautious and privacy-minded, and that a family member will sit beside her at least once.

### 1.2 Vision and hearing

- W3C lists reduced near focus, contrast sensitivity and color perception as common age-related changes ([W3C WAI](https://www.w3.org/WAI/older-users/)). Eyesight starts to decline in the 40s ([NN/g, 2019](https://www.nngroup.com/articles/usability-for-senior-citizens/)).
- By age 80, more than half of Americans have cataracts or have had surgery for them. Symptoms include cloudy vision, faded colors, glare and halos ([National Eye Institute](https://www.nei.nih.gov/learn-about-eye-health/eye-conditions-and-diseases/cataracts)).
- The largest age-related color errors are on the blue-yellow axis. The aging lens passes less blue light, and measured sensitivity falls about 26% per decade ([Werner, 2016](https://pmc.ncbi.nlm.nih.gov/articles/PMC5330185/)).
- Participants told NN/g "the internet is unfriendly to people with bad eyesight". Mobile text was often too small and too light ([NN/g, 2019](https://www.nngroup.com/articles/usability-for-senior-citizens/)).
- About one in three people aged 65 to 74 has hearing loss, and nearly half of those over 75 have difficulty hearing ([NIDCD](https://www.nidcd.nih.gov/health/age-related-hearing-loss)).

**Implication.** Large type, high contrast, no light gray text. Color never carries meaning alone, especially blue against gray. Audio always has captions or a transcript.

### 1.3 Motor control

- Essential tremor affects about 4.6% of people 65 and older ([Louis and Ferreira, 2010](https://doi.org/10.1002/mds.22838)). Reduced dexterity makes it "difficult to use a mouse and click small targets" ([W3C WAI](https://www.w3.org/WAI/older-users/)).
- **Double-click** had the highest error rate of any mouse task: 32.9% for older adults against 13.5% for young adults ([Laursen et al., 2001](https://doi.org/10.1007/s004210000367)). Age differences show up in clicking and double-clicking ([Smith, Sharit and Czaja, 1999](https://doi.org/10.1518/001872099779611102)).
- **Dragging** now needs a single-pointer alternative under WCAG 2.2 ([W3C](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)).
- **Hover and moving menus.** "Pull-down menus, hierarchically walking menus, and other moving interface elements are problematic for seniors who are not always steady with the mouse" ([NN/g, 2013](https://www.nngroup.com/articles/usability-seniors-improvements/)). Hover-only labels fail on touch screens ([NN/g, Icon Usability](https://www.nngroup.com/articles/icon-usability/)).
- **Target size.** Studies of older users propose 11.43 mm as a minimum with gaps of 3.17 to 12.7 mm, and found buttons larger than 15.9 by 9.0 mm performed better ([W3C research summary](https://www.w3.org/WAI/GL/mobile-a11y-tf/wiki/Summary_of_Research_on_Touch/Pointer_Target_Size)). NN/g recommends at least 1 cm square for any touch target ([NN/g](https://www.nngroup.com/articles/touch-target-size/)).

Millimeters "cannot be reliably converted" to CSS pixels ([W3C summary](https://www.w3.org/WAI/GL/mobile-a11y-tf/wiki/Summary_of_Research_on_Touch/Pointer_Target_Size)). By our own arithmetic, a current iPhone shows about 150 CSS pixels per inch, so 48px is about 8 mm and 64px about 10 mm. Hence the rules set 48px as the floor and 60px or more for primary actions. Check on real phones.

### 1.4 Cognition and memory

- Reduced short-term memory, difficulty concentrating and distractibility are common ([W3C WAI](https://www.w3.org/WAI/older-users/)). NN/g's seniors scored 49% on a memory measure against 63% for younger users ([NN/g, 2013](https://www.nngroup.com/articles/usability-seniors-improvements/)).
- In adults aged 19 to 83, pages visited depended on domain knowledge, working memory and processing speed. Age still slowed each task. The authors recommend lower memory demands and clear visual grouping ([Laberge and Scialfa, 2005](https://doi.org/10.1518/0018720054679470)).
- Only a few icons (home, print, search) are widely understood. "A text label must be present alongside an icon" ([NN/g, Icon Usability](https://www.nngroup.com/articles/icon-usability/)). Older adults with and without cognitive impairment searched better with icon-plus-text than icons alone ([Wu et al., 2022](https://www.mdpi.com/1660-4601/19/8/4525)). Unlabeled icons are "mystery meat" navigation. NN/g: "Obscure icon = wasted feature."
- Pop-ups, side panels and content that changes while she reads all split attention. One thing per page is the strongest defense ([GOV.UK Service Manual](https://www.gov.uk/service-manual/design/form-structure)).

### 1.5 Confidence and fear of "breaking something"

- Seniors were almost twice as likely to give up on a task. 45% were reluctant to try new things. They blamed themselves 90% of the time, against 58% for younger users ([NN/g, 2013](https://www.nngroup.com/articles/usability-seniors-improvements/)).
- Half kept written lists of steps for sites they used often ([NN/g, 2013](https://www.nngroup.com/articles/usability-seniors-improvements/)). A redesign can make those notes useless, so change layouts rarely and warn first.
- When an error appeared before a participant finished typing, they said, "it just feels like I broke the website" ([Baymard, 2024](https://baymard.com/blog/inline-form-validation)).
- Participants were "punished" for typing hyphens or parentheses in phone numbers, and error messages were obscure or easy to miss ([NN/g, 2019](https://www.nngroup.com/articles/usability-for-senior-citizens/)).

**Implication.** Every action must feel safe. Undo is visible. Errors blame the system, not her.

### 1.6 Scams, and why Afterword will look like one

- Older adults reported losing nearly $2.4 billion to fraud in 2024, up from about $600 million in 2020. With underreporting, the FTC estimates the true cost at $10.1 billion to $81.5 billion. People 80 and older had a median reported loss of $1,650. Older adults were five times more likely than younger people to report losing money to tech support scams, and 36% more likely for government impersonators ([FTC, 2025](https://www.ftc.gov/system/files/ftc_gov/pdf/P144400-OlderAdultsReportDec2025.pdf)).
- FBI complaint data put 2024 losses by people 60 and older at about $4.9 billion across about 147,000 complaints ([AARP summary of the FBI IC3 report](https://www.aarp.org/money/scams-fraud/fbi-report-fraud-2024/)).
- Older adults manage security risk partly by limiting or avoiding technology, and hit usability problems when they try to protect themselves ([Frik et al., SOUPS 2019](https://www.usenix.org/conference/soups2019/presentation/frik)).

**Implication.** Afterword asks for accounts, documents and family details, exactly what scammers ask for. Every message should say what Afterword will never do: phone her, ask for a code, ask for a bank password, or ask her to install anything. Helpers sit beside her or use their own accounts. Tech support scams rely on remote access, so Afterword never asks for it.

---

## 2. Accessibility: WCAG 2.2 AA as the floor, and beyond

### 2.1 The success criteria that matter most

All of WCAG 2.2 AA applies ([WCAG 2.2](https://www.w3.org/TR/WCAG22/); [What's new](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)). These matter most here:

| Criterion | Level | Requirement | Afterword default |
|---|---|---|---|
| 1.4.3 Contrast | AA | 4.5:1 text | 7:1 for body (1.4.6, AAA) |
| 1.4.4 Resize, 1.4.10 Reflow | AA | Works at 200% zoom and 320px | Test at 200% and 400% |
| 1.4.11 Non-text Contrast | AA | 3:1 for controls and focus | Borders and focus rings 3:1 or more |
| 1.4.13 Content on Hover or Focus | AA | Hover content dismissible and persistent | No hover content |
| 2.2.1 Timing Adjustable | A | Turn off, adjust or extend time limits | No time limits on any task |
| 2.4.11 Focus Not Obscured | AA | Focus not hidden by sticky content | No sticky bars over forms |
| 2.5.7 Dragging Movements | AA | Single-pointer alternative | No drag-only actions |
| 2.5.8 Target Size (Minimum) | AA | 24 by 24 CSS px | 48px floor (beyond 2.5.5, AAA, 44px) |
| 3.2.6 Consistent Help | A | Help in the same place | "Get help" in the same spot everywhere |
| 3.3.1 to 3.3.4 Errors | A/AA | Identify, suggest, prevent | Plain errors next to the field |
| 3.3.7 Redundant Entry | A | Don't ask twice | Pick people already entered from a list |
| 3.3.8 Accessible Authentication | AA | No memory or transcription test without help | Email code with paste and autofill |

Also adopt these AAA criteria: 1.4.6 Contrast (Enhanced), 1.4.8 Visual Presentation, 2.2.5 Re-authenticating, 2.2.6 Timeouts, 2.5.5 Target Size (Enhanced), 3.3.9 Accessible Authentication (Enhanced).

**2.5.8.** W3C itself says "for important links/controls, consider aiming for the stricter 2.5.5" (44 by 44 px) and names hand tremors among the needs it serves ([W3C Understanding 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)). Apple uses 44 by 44 pt ([Apple HIG](https://developer.apple.com/design/human-interface-guidelines/accessibility)). The studies in 1.3 point higher still.

**3.3.8.** A "cognitive function test" means remembering, manipulating or transcribing information. One-time codes pass only if the code can be pasted or autofilled: "Requiring users to manually transcribe a verification code is non-compliant." Blocking paste can fail. Passkeys and Touch ID or Face ID are not cognitive tests, but a device PIN may be, so offer a choice ([W3C Understanding 3.3.8](https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html)).

**2.2.x timing.** 2.2.6 asks for a warning before inactivity loses data, unless data is kept over 20 hours. "The best way to conform to this success criterion is to keep the user data for at least 20 hours" ([W3C Understanding 2.2.6](https://www.w3.org/WAI/WCAG22/Understanding/timeouts.html)). Afterword is used over months, so keep drafts indefinitely.

### 2.2 Beyond the floor

**Type size.**
- HHS sets a 16px minimum and suggests going to 19px (14 points) for many older adults ([HHS Health Literacy Online](https://odphp.health.gov/healthliteracyonline/2016/display/section-3-3/)).
- Older adults found 14-point text more legible than 12-point, and preferred it ([Bernard, Liao and Mills, CHI 2001](https://doi.org/10.1145/634067.634173)).
- Readability kept improving up to 18 points (about 24px), and 10 and 12 points did worst on comprehension ([Rello, Pielot and Marcos, CHI 2016](https://researchr.org/publication/RelloPM16)).
- A review found recommendations of 14 to 22 points on tablets at 40 cm, and warns "bigger may not always mean better" ([Hou et al., 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9376262/)).

*Recommendation:* body text at least 19px on phones and 20px on larger screens, nothing below 16px, and a one-tap "Larger text" setting (about 24px). Use a sans serif with clearly different 1, l and I, and 0 and O, because she will read account numbers.

**Line length and spacing.** WCAG 1.4.8 caps lines at 80 characters, asks for 1.5 line spacing and no justified text: "long lines of text can become a significant barrier" ([W3C Understanding 1.4.8](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html)). HHS recommends line height of 130 to 150% ([HHS](https://odphp.health.gov/healthliteracyonline/2016/display/section-3-3/)). *Recommendation:* 50 to 70 characters per line, line height 1.5, left-aligned.

**Contrast.** Cataracts fade colors and add glare ([NEI](https://www.nei.nih.gov/learn-about-eye-health/eye-conditions-and-diseases/cataracts)), and default light gray placeholder text fails contrast ([NN/g, Placeholders](https://www.nngroup.com/articles/form-design-placeholders/)). *Recommendation:* 7:1 for body text and labels, 4.5:1 for anything else that must be read, 3:1 for borders and focus rings. Every color status also has a word ("Done", "Not started").

**Targets.** *Recommendation:* 48 by 48 CSS px minimum with 8px between targets. Primary buttons and list rows at least 60px tall, primary buttons full width on phones, labels inside the tap area of checkboxes and radios.

**Plain language.**
- Federal plain language guidance (formerly plainlanguage.gov, now on digital.gov) says to write for your audience, use active voice and put the main point first. "Only write for 8th graders if your audience is, in fact, an 8th-grade class" ([digital.gov](https://digital.gov/guides/plain-language/principles)).
- In the 2003 National Assessment of Adult Literacy, 23% of Americans 65 and older had below-basic prose literacy, and older adults were the most likely to have below-basic health literacy ([Federal Interagency Forum on Aging-Related Statistics, 2008](https://webarchive.library.unt.edu/web/20121002045655/http:/www.agingstats.gov/Main_Site/Data/2008_Documents/Special_Feature.pdf)).
- NIH has set grades 4 to 8 for public information ([NIH, Clear and to the Point, archived](https://www.columbia.edu/itc/hs/medical/residency/peds/new_compeds_site/pdfs_new/health%20literacy/guidelinesto_createdocs.htm)).

*Recommendation:* aim for grade 6 to 8 and treat the score as a smoke alarm, not a goal. Explain each legal word ("executor", "power of attorney") in plain words on screen the first time it appears, never in a tooltip.

**Forgiving input.**
- NN/g participants could not type a time into a time picker and were "punished" for punctuation ([NN/g, 2019](https://www.nngroup.com/articles/usability-for-senior-citizens/)).
- *Dates:* three fields for memorable dates, approximate dates allowed ("December 2017"), and never a calendar as the only way in ([GOV.UK Dates](https://design-system.service.gov.uk/patterns/dates/)). Old policies and half-remembered years make approximate dates common here.
- *Names:* one "Full name" field that allows every character and is long enough for real names ([GOV.UK Names](https://design-system.service.gov.uk/patterns/names/)).
- *Phone numbers:* accept spaces, dashes, brackets and country codes; no input masks; no silent reformatting, which confused GOV.UK Notify users ([GOV.UK Phone numbers](https://design-system.service.gov.uk/patterns/phone-numbers/)).
- *Validation:* check when she leaves a field, not while she types, and clear the error once fixed ([Baymard, 2024](https://baymard.com/blog/inline-form-validation)).

**Autosave.** One question per page lets a service "save a user's answers automatically as they go" ([GOV.UK Service Manual](https://www.gov.uk/service-manual/design/form-structure)). A cautionary example: The Conversation Project's fillable PDF must warn users to save first, "otherwise, what you type will not be saved" ([Starter Guide](https://theconversationproject.org/wp-content/uploads/2020/12/ConversationStarterGuide.pdf)). *Recommendation:* save every field shortly after typing stops, show "Saved" in words, keep drafts indefinitely, keep version history for messages.

**Sessions.** *Recommendation:* no timeout ever discards data (2.2.5, 2.2.6). Stay signed in for at least 30 days on a trusted device. After signing in again, return to the same screen with work intact. Ask for fresh sign-in only for high-stakes actions, such as changing who receives what.

**Undo over "Are you sure?"** "If you warn people too much, they stop paying attention." Reserve confirmations for what cannot be undone, label buttons with the action, and "go to great lengths to provide undo" ([NN/g, Confirmation Dialogs](https://www.nngroup.com/articles/confirmation-dialog/)). "Never use a warning when you mean undo" ([Raskin, 2007](https://alistapart.com/article/neveruseawarning/)). *Recommendation:* deleted items go to "Recently removed" for 30 days. "Undo" stays until her next action.

**Visible labels, no icon-only buttons.** Placeholders used as labels vanish while typing, strain memory and fail contrast ([NN/g, Placeholders](https://www.nngroup.com/articles/form-design-placeholders/)). Icons need visible text ([NN/g, Icon Usability](https://www.nngroup.com/articles/icon-usability/)). *Recommendation:* labels above fields, hints between label and field, a word on every button.

**No carousels, hover menus or vanishing toasts.** Slow readers "often don't have enough time to read" auto-advancing panels, which "should show a new panel only when users ask for it" ([NN/g, Carousels](https://www.nngroup.com/articles/auto-forwarding/)). A toast that vanishes after a few seconds puts a time limit on reading, which 2.2.1 asks authors to let users extend ([WCAG 2.2](https://www.w3.org/TR/WCAG22/)). *Recommendation:* status messages stay until she moves on.

**One primary action per screen.** One thing per page helps people focus and find their way through an unfamiliar process ([GOV.UK Service Manual](https://www.gov.uk/service-manual/design/form-structure)). One filled button per screen.

**A Back button that behaves.** When users go back, previous answers should be pre-filled and the page should look the same ([GOV.UK Check answers](https://design-system.service.gov.uk/patterns/check-answers/)). Browser Back and a visible "Back" link both work with nothing lost.

**Printable output.** Half of NN/g's seniors kept handwritten lists ([NN/g, 2013](https://www.nngroup.com/articles/usability-seniors-improvements/)). Apple lets owners print a Legacy Contact's access key ([Apple Support](https://support.apple.com/en-us/102631)). Every summary prints cleanly, with the date and a note that the online copy is current.

### 2.3 Sign-in with one-time codes

Make an emailed six-digit code the default. It needs no memory and meets 3.3.8 when paste and autofill work.

- **The field** ([web.dev](https://web.dev/articles/sms-otp-form)): one input, not six boxes (web.dev's examples all use one, and split boxes often break paste). `type="text"` so a leading zero survives, `inputmode="numeric"`, `autocomplete="one-time-code"`. Strip spaces and dashes.
- **The email:** put the code in the subject ("Your Afterword code is 482 913") so she can read it in a notification without leaving the page. This is a hypothesis to test. Say Afterword will never ask for the code by phone. Include a sign-in link as a second way in, since GOV.UK treats both links and codes as standard ([GOV.UK Confirm an email address](https://design-system.service.gov.uk/patterns/confirm-an-email-address/)). Keep the code as the default because links can open in a different browser or app.
- **Expiry:** GOV.UK One Login codes last 15 minutes ([GOV.UK](https://www.gov.uk/guidance/getting-a-security-code-for-govuk-one-login)). Make Afterword's last 30 minutes, and keep earlier unused codes valid after "Send another code".
- **Resend:** show the address used and allow resending or changing it ([GOV.UK](https://design-system.service.gov.uk/patterns/confirm-an-email-address/)). Tell her a code can take a few minutes to arrive ([GOV.UK Confirm a phone number](https://design-system.service.gov.uk/patterns/confirm-a-phone-number/)).

### 2.4 Passkeys

- **Little evidence.** In workshops with 23 older adults, researchers found them generally reluctant to try new sign-in methods on their own, pointing to guided introduction ([Willis-Arnold, Vickers and Nicholson, EuroUSEC 2025](https://researchportal.northumbria.ac.uk/en/publications/are-passkeys-the-key-older-adults-perceptions-of-passwordless-aut/); read from the listing abstract). No quantitative study of older adults turned up.
- **Deployment at scale.** The NHS App offers passkeys only after a successful password and SMS sign-in, never forced. Median sign-in fell from 43 to 5 seconds. Explaining passkeys made people more hesitant, so the team used device words like "Fingerprint" and "Face ID", kept the old method as a fallback, and built recovery for lost devices ([NHS case study](https://developer.chrome.com/blog/nhs-passkeys-case-study)).
- **Recovery is the hard part** for companies deploying passkeys ([Lassak et al., USENIX Security 2024](https://www.usenix.org/conference/usenixsecurity24/presentation/lassak)).

**The "what's a passkey" problem.** Never say "passkey" in the main flow. After a successful code sign-in, offer: "Sign in faster next time with your fingerprint or face." Make "Not now" an equal choice. Email codes stay available forever. Recovery never runs through a helper's account (section 4).

---

## 3. Why people put this off, and what helps them finish

### 3.1 The numbers

- **Wills.** In Caring.com's 2025 survey with YouGov (2,500+ adults), 24% have a will, down from 33% in 2022. "Haven't gotten around to it" is the most common reason in this survey series ([Caring.com, 2025](https://www.caring.com/caregivers/estate-planning/wills-survey/); read through summaries).
- **Advance directives.** Across 150 studies, 36.7% had one. Chronically ill adults (38.2%) were barely ahead of healthy adults (32.7%) ([Yadav et al., Health Affairs, 2017](https://pubmed.ncbi.nlm.nih.gov/28679811/)). Diagnosis is a weaker trigger than people assume.
- **Talking.** 92% say talking about end-of-life wishes is important; 32% have done it ([The Conversation Project](https://theconversationproject.org/about/)).

The gap is not knowledge. People agree it matters and do not do it.

### 3.2 Why: mortality and procrastination

- **Terror management theory.** When death is in focus, people suppress the thought or postpone "the problem by denying personal vulnerability" ([Pyszczynski, Greenberg and Solomon, 1999](https://pubmed.ncbi.nlm.nih.gov/10560330/)). "I'll do it later" is the predicted response to a first screen about death.
- **Legacy motivation.** People usually give less to future generations than present ones. Priming thoughts of death reversed this, through a wish to leave a lasting impact ([Wade-Benzoni et al., 2012](https://pubmed.ncbi.nlm.nih.gov/22692338/)). Framing the work as something lasting for her family uses that motive instead of fear.
- **Procrastination** is predicted by an unpleasant task, a delayed reward, low self-efficacy and impulsiveness ([Steel, 2007](https://pubmed.ncbi.nlm.nih.gov/17201571/)). Design levers: a pleasant small first step; a payoff today ("Sarah can now see where your will is"); early steps that are easy to get right; easy return whenever the mood strikes.
- **Planning is many behaviors.** The STAMP trial tailored messages to four planning activities. Completing all four rose only from 8.2% to 14.1% ([Fried et al., 2021](https://pubmed.ncbi.nlm.nih.gov/34461035/)). Few finish everything, so partial completion must be useful.

### 3.3 The conversation movement

- **The Conversation Project** began after Ellen Goodman cared for her mother, who had Alzheimer's; they had never discussed end-of-life care ([The Conversation Project](https://theconversationproject.org/about/)). Its starter guide ([PDF](https://theconversationproject.org/wp-content/uploads/2020/12/ConversationStarterGuide.pdf)) models the tone:
  - "We'll help you take it step by step." "You can take your time!"
  - It opens with "What does a good day look like for you?"
  - Sliding scales instead of yes or no, and "There are no 'right' or 'wrong' choices."
  - "Nothing you say is permanent. You can always change your mind."
  - Ready first lines: "I need your help with something."
- **Death Over Dinner** calls the table "the most forgiving place for difficult conversation" and reports over 100,000 dinners since 2013 ([Death Over Dinner](https://deathoverdinner.org/)).
- **Five Wishes** frames its advance directive as a gift ("Give the Gift of Peace of Mind"), includes "What I want my loved ones to know", and reports 44 million copies distributed ([Five Wishes](https://www.fivewishes.org/)).

### 3.4 What triggers people to start

- Birth or marriage ranks among the top reasons people make a will; retirement is a top expected trigger ([Caring.com, 2025](https://www.caring.com/caregivers/estate-planning/wills-survey/)).
- Someone else's death. The Conversation Project suggests openers like "When ___ died, do you think their wishes and priorities were respected?" ([Starter Guide](https://theconversationproject.org/wp-content/uploads/2020/12/ConversationStarterGuide.pdf)).
- Diagnosis, for some, but not reliably ([Yadav et al., 2017](https://pubmed.ncbi.nlm.nih.gov/28679811/)).
- **Hypotheses:** a grandchild's birth, a big trip, a move, a spouse's death, a child asking. Ask "What made you start today?" at signup.

**Pattern.** Entry points that match triggers: "My daughter asked me to", "A friend died and it made me think", "I'm going on a trip", "I just want things in order". Each opens with a different small first step and leads to the same place.

### 3.5 What helps people finish

1. **Small steps, easy first win.** PREPARE, an easy-to-read step-by-step website with video stories, raised documented planning from 25% to 35% among veterans ([Sudore et al., 2017](https://pubmed.ncbi.nlm.nih.gov/28520838/)) and 33% to 43% among English- and Spanish-speaking older adults ([Sudore et al., 2018](https://pubmed.ncbi.nlm.nih.gov/30383086/)). *Example:* first question, "Where do you keep your important papers?", then "Saved. Your family will be able to find your papers. Do one more, or stop for today?"
2. **Progress as what the family will have.** People speed up as a goal gets closer ([Kivetz, Urminsky and Zheng, 2006](https://doi.org/10.1509/jmkr.43.1.39)). A head start helps: 34% completed a car wash card with 2 of 10 stamps prefilled, against 19% for a plain 8-stamp card ([Nunes and Drèze, 2006](https://doi.org/10.1086/500480)). *Example:* no percentage. A list titled "What your family will have" ("Where your will is", "Who to call first"), with "Done" beside finished items, starting with something already done.
3. **Stop and come back.** "You don't have to talk about everything or talk to everyone in the first conversation" ([Starter Guide](https://theconversationproject.org/wp-content/uploads/2020/12/ConversationStarterGuide.pdf)). *Example:* "Stop for today" on every screen, then "Next time, we'll pick up at: your doctor's name."
4. **A gift, not a death plan.** This uses legacy motivation ([Wade-Benzoni et al., 2012](https://pubmed.ncbi.nlm.nih.gov/22692338/)). *Example:* "This helps your family know what to do and what you wanted."
5. **Encourage without nagging.** Reminders raised savings goal completion. Reminders naming both the goal and the incentive worked best, and extra late reminders added nothing ([Karlan et al., 2016](https://doi.org/10.1287/mnsc.2015.2296)). EAST says make it Easy, Attractive, Social and Timely ([Behavioural Insights Team](https://www.bi.team/publications/east-four-simple-ways-to-apply-behavioural-insights/)). Repeated warnings breed habituation ([NN/g](https://www.nngroup.com/articles/confirmation-dialog/)); reminders likely wear out the same way (hypothesis). *Pattern:* opt-in, monthly by default, each naming her goal and one step ("You wanted Sarah to know where your papers are. One question left: where's the spare key?"). Stop after three unanswered. No "overdue" or "don't forget".
6. **No flippant gamification.** Evidence for gamification with older adults is "mostly weak" ([Koivisto and Malik, 2021](https://pubmed.ncbi.nlm.nih.gov/32530026/)). No points, badges, streaks or confetti. "Done. Sarah will know who to call."
7. **Help with the talk itself.** Offer ready lines she can send: "I've started writing down some things for you. Can we look at it together on Sunday?"

---

## 4. Helping each other: helpers, consent and dignity

### 4.1 How families help

- **Warm experts** are the nonprofessional people, such as relatives and friends, who help less experienced users adopt digital devices ([Olsson and Viscovi, 2018](https://doi.org/10.17011/ht/urn.201811224836)).
- **Borrowed logins are common.** At one health system, only 0.4% of portal users had formal shared access, yet care partners reported using the patient's own login in 23.3% of cases ([Wolff et al., JAMIA, 2016](https://pubmed.ncbi.nlm.nih.gov/27026614/)). If proxy access is hard, families share passwords and lose the record of who did what.
- **"With help" is a real category.** When a portal asked who filled in each questionnaire, 69% were the patient, 14% the patient with help, 17% someone else ([Lum et al., 2024](https://pubmed.ncbi.nlm.nih.gov/39354253/)).
- **Help has costs.** For older adults with mild cognitive impairment, caregiver help brings risks of lost agency, embarrassment, information leakage, and caregivers who do not always act in the person's interest ([Mentis, Madjaroff and Massey, CHI 2019](https://doi.org/10.1145/3290605.3300573)).

### 4.2 When a helper becomes a bad actor

- "Perpetrators of elder theft are often family members and non-family caregivers who abuse their relationship and position of trust." A family member was involved in 46% of sampled elder theft cases from 2013 to 2019, and powers of attorney are named as tools of abuse ([FinCEN FIN-2022-A002](https://www.fincen.gov/system/files/advisory/2022-06-15/FinCEN%20Advisory%20Elder%20Financial%20Exploitation%20FINAL%20508.pdf)).
- FinCEN's red flags map onto software: a caregiver who "does not allow the older customer to speak for himself or herself"; a new relative or friend who "suddenly begins conducting financial transactions"; a sudden change of "power of attorney, trust, or estate planning vehicles, to a different family member or a new individual" ([FinCEN](https://www.fincen.gov/system/files/advisory/2022-06-15/FinCEN%20Advisory%20Elder%20Financial%20Exploitation%20FINAL%20508.pdf)).
- Average loss was about $50,000 when the older adult knew the suspect, against $17,000 for strangers. Activity lasted about four months, and fewer than a third of reports said the bank told any authority ([CFPB, 2019](https://files.consumerfinance.gov/f/documents/cfpb_suspicious-activity-reports-elder-financial-exploitation_report.pdf)).
- Only 15.4% of elder abuse victims sought help ([Burnes et al., 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6840103/)). The National Center on Elder Abuse site (ncea.acl.gov) did not resolve when this was written, so its figures are not used.

Afterword holds what exploiters want: where the money is, who inherits, and the release rules. A helper who can quietly change "who receives what" is the product's most serious risk.

### 4.3 A model that keeps the owner in charge

**Precedents.** A FINRA trusted contact can be told about suspected exploitation but cannot transact, see balances or decide anything ([FINRA](https://www.finra.org/investors/insights/trusted-contact)). Apple's Legacy Contact is chosen by the owner, who gets an email when one is added; access needs both an access key and a death certificate ([Apple Support](https://support.apple.com/en-us/102631)). Afterword can separate "can be told" from "can change", and require two independent things before release.

| Role | Sees | Can add | Can change | Cannot |
|---|---|---|---|---|
| **Owner** | Everything | Everything | Everything | n/a |
| **Helper** | What she shares | Items, marked "added by" | Own additions, with her told | Change recipients, release rules or helpers; see her private items |
| **Trusted contact** | Nothing by default | Nothing | Nothing | Anything except being alerted and confirming a death |
| **Recipient** | Only what she assigned, after release | Nothing | Nothing | See anything before release |

**Consent.** She invites each helper. The invitation says in plain words what they can and cannot see and do. She can remove a helper in two taps, effective at once.

**"Sitting beside" mode.** The common case: a daughter at the kitchen table with her mother's phone.
- "Who's here with you?" She picks a name. A banner says "Sarah is helping." Entries read "Added by Mom, with Sarah's help."
- Nobody uses anyone else's login. Afterword makes the helper role easy enough that sharing is never needed.
- At private steps (recipients, release rules, personal messages): "Would you like to do this part on your own?" Not because helpers are suspect, but because private messages should be private.

**Who changed what.** Every item shows "Added by" and "Last changed by", in words. An Activity page lists changes in sentences, each with "Undo". When a helper changes anything, she gets a summary within a day: "Sarah added 3 things and changed 1 this week."

### 4.4 Safeguards that do not insult the helper

1. **Owner-only controls.** Recipients, release rules and helpers change only on her own sign-in, with a fresh code.
2. **A 7-day wait on high-stakes changes.** She and her trusted contacts are told and she can stop it. This answers FinCEN's sudden-change red flag.
3. **Quiet check-ins with her alone.** Every few months, and after bursts of helper activity: "Here's what changed recently. Does this look right?" This answers the red flag of a helper who speaks for her.
4. **Unusual patterns prompt a check-in, never an accusation.** Examples: many changes in a short time, a new helper editing within days, anyone adding themselves as a recipient.
5. **Two keys for release.** Death confirmed by two trusted contacts, or one plus a death certificate. No single helper can trigger release.
6. **Private by her choice.** "Only me until released" hides an item from helpers.
7. **Plain words about authority.** Afterword holds information and wishes; it is not a power of attorney. Say so, as FINRA does.
8. **Dignity in copy.** "You're helping Mom", never "Manage your parent's account".

If her memory declines, that calls for legal arrangements (durable power of attorney, guardianship), not a product switch. Explain this plainly and point to legal help.

---

## 5. Capturing messy reality

Her material: photos of handwritten notes, scans, PDFs, typed lists, voice memos. Get it in with little effort, then organize it without ever writing anything she did not confirm.

### 5.1 Getting the image

- On the web, `<input type="file" accept="image/*" capture="environment">` opens the rear camera on phones and a file picker on desktop ([MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/capture)). Also offer "Choose a photo you already took".
- Native scanners detect edges, capture automatically, fix rotation and perspective, remove shadows, and handle multiple pages, all on-device ([Google ML Kit](https://developers.google.com/ml-kit/vision/doc-scanner)). A future native app should use the platform scanner.
- Edge detection is hard in real kitchens: standard detectors pick up text more than page borders, and clutter defeats simple rectangle detection. Dropbox's tuned detector needed 60% fewer manual corrections than Apple's API at the time ([Dropbox Tech, 2016](https://dropbox.tech/machine-learning/fast-and-accurate-document-detection-for-scanning)).

**Tips, shown once with a picture:** paper on a dark surface; daylight, flash off (glare); phone flat above the page; one page at a time. Glare matters on glossy paper and in eyes with cataracts ([NEI](https://www.nei.nih.gov/learn-about-eye-health/eye-conditions-and-diseases/cataracts)). After capture, show the photo large: "Can you read it?"

### 5.2 How well machines read handwriting

- On 18th and 19th century English handwriting, commercial models from OpenAI, Anthropic and Google reached 5.7 to 7% character error and 8.9 to 15.9% word error, better than the specialist tool Transkribus. A second model correcting the first brought errors down to 1.8% and 3.5% ([Humphries et al., 2024](https://arxiv.org/abs/2411.03340)).
- Failure modes: errors persist because "they indeed represent a probable output, just not the correct one" (a model wrote "furs" where the page said "furrs"); models "showed no statistically significant ability to self-correct their own outputs"; models may "recite" a known text from memory ([Humphries et al., full text](https://arxiv.org/html/2411.03340)).
- On a 2025 benchmark, models gave "excellent results in recognizing modern handwriting", did best in English, and had "limited ability to autonomously correct errors" ([Crosilla, Klic and Colavizza, 2025](https://arxiv.org/abs/2503.15195)).

**Implication.** On hard handwriting, expect about one wrong word in 10 to 15, and wrong words that look right. One wrong digit makes an account or phone number useless.

### 5.3 Review and confirm

- **Automation bias.** People using decision aids miss what the aid missed and follow its wrong suggestions; training does not prevent it ([Parasuraman and Manzey, 2010](https://pubmed.ncbi.nlm.nih.gov/21077562/)). Helpful design measures include showing confidence with the output and giving information rather than a direct recommendation ([Goddard, Roudsari and Wyatt, 2012](https://pubmed.ncbi.nlm.nih.gov/21685142/)).
- **Human-AI guidelines** ([Amershi et al., CHI 2019](https://www.microsoft.com/en-us/research/publication/guidelines-for-human-ai-interaction/)): make clear how well the system can do what it does (G2); support efficient correction (G9); scope services when in doubt (G10); make clear why the system did what it did (G11).
- **Check before saving.** A check-answers page gives "a second chance to notice and correct errors" ([GOV.UK](https://design-system.service.gov.uk/patterns/check-answers/)).

**The review screen.**
- Photo beside the results (above on phones). Tapping an item zooms the photo to the matching spot.
- "Here's what I read", spelling included. "Here's where I'd put it": "This looks like your doctor's phone number. Put it under Doctors?" with "Somewhere else" and "Don't save this part".
- "Not sure about this word" in text, beside the cropped image. Every digit string gets its own "Is this right?".
- Nothing enters her record until she taps "Save these". "Save the photo only" is always available.
- Every extracted item links to its source: "From your note, photo taken 3 Dec".
- Long lists come in groups of 3 to 5. A wall of 40 fields invites approving everything.

### 5.4 Voice memos and older voices

- Whisper invented whole phrases in about 1% of transcriptions; 38% of those inventions contained explicit harms. They were more common for speakers with aphasia, whose speech has longer silences ([Koenecke et al., FAccT 2024](https://arxiv.org/abs/2402.08021)). Older people often pause mid-sentence, so this is plausibly relevant (hypothesis).
- Standard models do worse on older voices. Fine-tuning Whisper on older Dutch speakers cut word error by 65% relative ([Shekoufandeh et al., 2025](https://arxiv.org/abs/2502.17284)), and on speakers 70 and older by up to 58.2% ([Lee et al., 2026](https://arxiv.org/abs/2604.24770)). Earlier work tied higher error rates to changes in the aging voice ([Vipperla, Renals and Frankel, 2010](https://doi.org/10.1155/2010/525783)).

**Implication.** The audio is the record; the transcript is a reading aid labeled "may contain mistakes", with "Play this part" on each sentence. Names and numbers from audio go through the same review screen. A message for a grandchild is delivered as audio with captions, never rewritten. Playback has large controls and captions ([NIDCD](https://www.nidcd.nih.gov/health/age-related-hearing-loss)).

### 5.5 The ideal capture flow

1. **"Add something"** on the home screen, with four worded choices: "Take a photo", "Choose a file", "Record your voice", "Type it".
2. **Capture** with the rear camera. Tips only the first time.
3. **"Can you read it?"** Buttons: "Yes, use this photo", "Take it again", "Add another page". Reorder with "Move up" and "Move down".
4. **Save the original at once.** "Saved. You can stop here if you like."
5. **Reading.** "Reading your note..." If slow: "You can leave this screen. We'll keep going."
6. **"Here's what I read"**: the review screen above.
7. **Confirm in groups of 3 to 5.** "Save these" is primary. "Skip for now" keeps the photo and remembers what is left.
8. **"Done. Here's where it went."** "Dr. Patel's phone number, under Doctors", each with "Undo".
9. **Sharing:** "Should Sarah be able to see this?" defaulting to her choice for that section.
10. **Trail:** the item shows its source; the activity page records it, with "with Sarah's help" if a helper was present.

PDFs skip steps 2 and 3. Voice memos replace step 3 with "Listen back", and step 6 shows the transcript with "Play this part".

---

## 6. Emotional tone

### 6.1 Neither morbid nor saccharine

Most of the time she will be doing ordinary things: a doctor's number, the house deed, a message for a grandchild. Match the tone to the task in front of her, not the subject behind it.

- **Plain and practical, like GOV.UK.** "What to do after someone dies" uses "death", "died" and "the person who died", with imperative steps ("Register the death") and "Check if..." for conditional ones ([GOV.UK](https://www.gov.uk/when-someone-dies)). Tell Us Once lets families "report a death to most government organisations in one go" ([GOV.UK](https://www.gov.uk/after-a-death/organisations-you-need-to-contact-and-tell-us-once)). This is the register for facts and tasks, especially for recipients.
- **Warm and unhurried, like The Conversation Project** ([Starter Guide](https://theconversationproject.org/wp-content/uploads/2020/12/ConversationStarterGuide.pdf)). This is the register for wishes, values and messages.
- **Hopeful, not heavy.** Five Wishes puts "What I want my loved ones to know" beside medical choices ([Five Wishes](https://www.fivewishes.org/)). Dying Matters aims for "an open culture in which we're comfortable talking about death, dying and grief" ([Hospice UK](https://www.hospiceuk.org/our-campaigns/dying-matters)).
- **Grief literacy.** Researchers describe grief literacy as part of compassionate communities, bringing death and grief out of clinical settings into everyday life ([Breen et al., 2022](https://pubmed.ncbi.nlm.nih.gov/32189580/)). For Afterword, that means writing for grieving recipients: short sentences, one task at a time, no assumptions about how they feel, permission to come back later.

### 6.2 Euphemisms

471 people contributed 3,053 death euphemisms; the authors warn they cause "misunderstandings and misinterpretations which can cause embarrassment and distress" ([Rawlings et al., 2017](https://pubmed.ncbi.nlm.nih.gov/28756754/)). A 2022 JAMA Network Open article examined how clinicians use euphemisms to avoid saying "death" and "dying" ([Pitt, Hendrickson and Marmet, 2022](https://doi.org/10.1001/jamanetworkopen.2022.33727)). People may use soft words for themselves. Afterword's system text is direct about facts and gentle in framing: "When you die, Sarah will get this letter", not "Upon your passing, this item will be released".

### 6.3 Words to use and avoid

| Use | Avoid | Why |
|---|---|---|
| "When you die", "the person who died" | "Pass away", "if something happens", "expire", "lost" | Euphemisms mislead ([Rawlings et al.](https://pubmed.ncbi.nlm.nih.gov/28756754/)); GOV.UK is direct ([GOV.UK](https://www.gov.uk/when-someone-dies)) |
| Names: "Sarah", "your family" | "Beneficiaries", "users", "contacts" | Concrete; legal words explained once, not used as labels |
| "Things your family will need" | "Estate data", "assets", "digital legacy vault" | Plain words ([digital.gov](https://digital.gov/guides/plain-language/principles)) |
| "Your wishes" | "Directives", "preferences" | Used by Five Wishes and The Conversation Project |
| "Stop for today", "Pick up where you left off" | "Incomplete", "Overdue", "You haven't finished" | No guilt (3.5) |
| "Done" | "Congratulations!", "Achievement unlocked" | No gamification (3.5) |
| "Sarah is helping" | "Sarah manages your account" | She is the owner (4) |
| "We couldn't read this part" | "Invalid input", "You entered it wrong" | Older users blame themselves ([NN/g, 2013](https://www.nngroup.com/articles/usability-seniors-improvements/)) |
| "Removed. Undo" | "Permanently deleted" (unless true) | Undo over warnings ([Raskin](https://alistapart.com/article/neveruseawarning/)) |

**Also avoid:** exclamation marks near death-related content; countdowns; stock photos of grief, candles, doves or hourglasses; funeral styling; mascots; "legacy" as a sales word; urgency ("Before it's too late"). The Conversation Project's "It always seems too soon, until it's too late" works in a guide she chose to open, but from a product it reads as pressure.

### 6.4 Sample copy (drafts to test)

- **First screen:** "Afterword helps you write down what your family will need to know, and makes sure the right people get it at the right time. Start with one small thing. You can stop whenever you like."
- **Before a personal message:** "This is for anything you'd like someone to have from you. A letter, a recording, a recipe. You decide who gets it and when."
- **Reminder subject:** "One small question about your papers".
- **To a recipient:** "Margaret Ellis asked us to send you this after her death. We're sorry for your loss. There's no rush: it will be here when you're ready."
- **Error:** "We couldn't read this photo. It might be a bit dark. Try again near a window, or choose a different photo."

---

## 7. Design rules for Afterword

Each rule can be checked against a screen, a build or a flow. "She" is the owner.

### Reading and seeing

1. **Text size.** Body text is at least 19px on phones and 20px on screens wider than 600px. Nothing a user must read is below 16px. A "Larger text" setting (about 24px) is one tap away on every screen and persists.
2. **Spacing.** Body line height is at least 1.5, paragraph spacing at least 1em, lines at most 70 characters (80 absolute), left-aligned.
3. **Contrast.** Body text and labels at least 7:1. Other text that must be read at least 4.5:1. Borders, focus rings and control edges at least 3:1.
4. **Never color alone.** Every status, error and selection has a word or shape as well as a color.
5. **Zoom.** Every screen works at 200% zoom and 320px wide with no horizontal scrolling or overlap.

### Touching and clicking

6. **Targets.** Every target is at least 48 by 48 CSS px with at least 8px between targets. Primary buttons and list rows are at least 60px tall; primary buttons are full width on phones.
7. **Single tap only.** No action needs double-click, drag, long-press, swipe, pinch or hover. Reordering uses "Move up" and "Move down".
8. **No hover content.** No hover menus, hover-only labels or tooltips carrying needed information.
9. **Focus visible.** The focus ring is always visible and never covered by sticky content.

### Finding the way

10. **One primary action.** Each screen has exactly one filled button.
11. **One thing per screen.** Each screen asks one question or covers one task.
12. **Words on every control.** Every button and link has visible text. Icons never replace words.
13. **Back works.** Browser Back and a visible "Back" link return to the previous screen with all entered data intact.
14. **Stable layout.** Navigation and "Get help" sit in the same place on every screen. Layout changes to existing screens are announced in the app two weeks ahead.
15. **Nothing moves on its own.** No carousels, auto-advance, autoplay or timed messages. Status messages stay until her next action.

### Typing and answering

16. **Visible labels.** Every field has a label above it that stays visible. Placeholders are never labels.
17. **Forgiving dates.** Memorable dates use day, month and year fields. Past-event fields accept approximate answers ("about 1985", "I don't know"). A calendar is never the only way.
18. **Forgiving numbers.** Phone, account, policy and code fields accept spaces, dashes, brackets, dots and a leading +, strip them before checking, and never silently reformat.
19. **Forgiving names.** One "Full name" field accepting any character, at least 200 characters, spellcheck off.
20. **Kind validation.** Validation runs when she leaves a field or submits, never while typing. Errors sit next to the field, say what to do, and never blame her.
21. **No retyping.** Nothing already entered is asked again. Known people are picked from a list.

### Never losing work

22. **Autosave.** Changes save within 2 seconds of typing stopping, and the screen says "Saved".
23. **No lost work.** No timeout discards data; drafts are kept indefinitely. Sessions on a trusted device last at least 30 days, and signing back in returns her to the same screen with work intact.
24. **Undo.** Anything removed can be restored for 30 days from "Recently removed", and "Undo" stays on screen until her next action.
25. **Few confirmations.** Confirmations appear only when something goes to another person or cannot be undone, and the button names the action ("Send to Sarah now"), never "Yes" or "No".

### Signing in

26. **No memory tests.** Sign-in never requires a password or typing a code by hand. The default is an emailed code that can be pasted or autofilled.
27. **Code details.** 6 digits, in the email subject, valid at least 30 minutes, not cancelled by requesting another. One text input with `inputmode="numeric"` and `autocomplete="one-time-code"`, paste allowed, spaces ignored. Every code email says Afterword will never phone, text or email to ask for it.
28. **Passkeys later and optional.** Offered only after a successful sign-in, in device words ("your fingerprint or face"), with "Not now" as an equal choice. Email codes always remain.

### Language and tone

29. **Plain words.** Every screen reads at grade 8 or below. Legal terms are explained on screen the first time they appear. Instruction sentences have 20 words or fewer.
30. **Direct and calm about death.** System text uses "die", "died", "death" for facts, never "pass away", "expire" or "if something happens". Nothing death-related uses exclamation marks, countdowns, urgency words, confetti, badges, points or streaks.
31. **Progress as a list.** Progress shows plain items marked "Done", never a percentage, score or streak, and the list is never empty.
32. **Reminders she controls.** Opt-in, frequency she chooses (monthly default), each naming her goal and one next step. They stop after three with no response and never say "overdue", "haven't" or "don't forget".

### Capturing

33. **Original first.** Every photo, file or recording is saved as-is before any reading, and stays linked to everything extracted from it.
34. **Nothing silent.** Extracted text is saved only after she confirms it on a screen showing the source beside each item, at most 5 items per screen.
35. **Numbers checked.** Every number read from an image or audio is shown beside its cropped source and confirmed on its own. Uncertain words say "Not sure" in text.
36. **Audio stays audio.** Recordings are kept and delivered as audio. Transcripts are labeled as possibly wrong, and each sentence links to its place in the recording.

### Helpers and safety

37. **Who did what.** Every item shows who added and last changed it, in words, including "with [name]'s help". An activity page lists every change with "Undo".
38. **Owner-only controls.** Only she, on her own sign-in with a fresh code, can change recipients, release rules, private items or helpers. Helpers cannot see items marked "Only me until released".
39. **Owner always told.** She hears in the app and by email, within 24 hours, about every helper change. Changes to recipients or release rules wait 7 days, during which she and her trusted contacts are told and she can stop them.
40. **Printable.** Every summary prints on letter paper at 14pt or larger, nothing cut off, with the date and a note that the online copy is current.

---

## 8. Research gaps to close with real users

- **Passkeys with older adults:** offer after the second sign-in; measure acceptance, success and recovery.
- **Code in the email subject:** test against a plain subject for time to sign in and errors.
- **Triggers:** record "What made you start today?" and track which entry points lead to completion.
- **Handwriting on real family notes:** build a consented test set and measure character and digit errors separately, with and without a second-model check.
- **Older voices:** measure transcript errors and invented sentences on real memos from people over 70.
- **Sitting-beside mode:** observe parent and child pairs. Who holds the phone, who decides, and does the "helping" label feel respectful?
- **Reminder cadence:** monthly against fortnightly; stopping after two against three.

---

## Sources

### Older adults and technology
- AARP (2026). 2026 Tech Trends and the 50+. https://www.aarp.org/pri/topics/technology/internet-media-devices/2026-technology-trends-older-adults/
- Pew Research Center (2026). Internet use, smartphone ownership, digital divides. https://www.pewresearch.org/short-reads/2026/01/08/internet-use-smartphone-ownership-digital-divides-in-u-s/
- Pew Research Center (2017). Barriers to adoption and attitudes towards technology. https://www.pewresearch.org/internet/2017/05/17/barriers-to-adoption-and-attitudes-towards-technology/
- Kane, L. (2019). Usability for Older Adults: Challenges and Changes. NN/g. https://www.nngroup.com/articles/usability-for-senior-citizens/
- Nielsen, J. (2013). Usability for Senior Citizens: Improved, But Still Lacking. NN/g. https://www.nngroup.com/articles/usability-seniors-improvements/
- W3C WAI. Older Users and Web Accessibility. https://www.w3.org/WAI/older-users/
- National Eye Institute. Cataracts. https://www.nei.nih.gov/learn-about-eye-health/eye-conditions-and-diseases/cataracts
- Werner, J. S. (2016). Short-wave-sensitive cone pathways across the life span. JOSA A. https://pmc.ncbi.nlm.nih.gov/articles/PMC5330185/
- NIDCD. Age-Related Hearing Loss. https://www.nidcd.nih.gov/health/age-related-hearing-loss
- Louis, E. D., and Ferreira, J. J. (2010). Worldwide prevalence of essential tremor. Movement Disorders. https://doi.org/10.1002/mds.22838
- Laursen, B., et al. (2001). Computer mouse tasks in young and elderly adults. European Journal of Applied Physiology. https://doi.org/10.1007/s004210000367
- Smith, M. W., Sharit, J., and Czaja, S. J. (1999). Aging, motor control, and computer mouse tasks. Human Factors. https://doi.org/10.1518/001872099779611102
- W3C. Summary of Research on Touch/Pointer Target Size. https://www.w3.org/WAI/GL/mobile-a11y-tf/wiki/Summary_of_Research_on_Touch/Pointer_Target_Size
- Harley, A. (2019). Touch Targets on Touchscreens. NN/g. https://www.nngroup.com/articles/touch-target-size/
- Laberge, J. C., and Scialfa, C. T. (2005). Predictors of Web Navigation Performance in a Life Span Sample of Adults. Human Factors. https://doi.org/10.1518/0018720054679470
- Wu, J., et al. (2022). How Do Older Adults Process Icons in Visual Search Tasks? IJERPH. https://www.mdpi.com/1660-4601/19/8/4525
- Harley, A. (2014). Icon Usability. NN/g. https://www.nngroup.com/articles/icon-usability/
- Scott, E. (2024). Usability Testing of Inline Form Validation. Baymard. https://baymard.com/blog/inline-form-validation
- FTC (2025). Protecting Older Consumers 2024-2025. https://www.ftc.gov/system/files/ftc_gov/pdf/P144400-OlderAdultsReportDec2025.pdf
- AARP (2025). Summary of the FBI 2024 Internet Crime Report. https://www.aarp.org/money/scams-fraud/fbi-report-fraud-2024/
- Frik, A., et al. (2019). Privacy and Security Threat Models and Mitigation Strategies of Older Adults. SOUPS. https://www.usenix.org/conference/soups2019/presentation/frik

### Accessibility, forms and sign-in
- W3C. WCAG 2.2. https://www.w3.org/TR/WCAG22/
- W3C WAI. What's New in WCAG 2.2. https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/
- W3C. Understanding 3.3.8 Accessible Authentication (Minimum). https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html
- W3C. Understanding 2.2.6 Timeouts. https://www.w3.org/WAI/WCAG22/Understanding/timeouts.html
- W3C. Understanding 2.5.8 Target Size (Minimum). https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
- W3C. Understanding 1.4.8 Visual Presentation. https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html
- Apple. Human Interface Guidelines: Accessibility. https://developer.apple.com/design/human-interface-guidelines/accessibility
- HHS ODPHP. Health Literacy Online, Section 3.3. https://odphp.health.gov/healthliteracyonline/2016/display/section-3-3/
- Bernard, M., Liao, C. H., and Mills, M. (2001). Font type and size and online text legibility for older adults. CHI EA. https://doi.org/10.1145/634067.634173
- Rello, L., Pielot, M., and Marcos, M.-C. (2016). Make It Big! CHI. https://researchr.org/publication/RelloPM16
- Hou, G., Anicetus, U., and He, J. (2022). How to design font size for older adults. Frontiers in Psychology. https://pmc.ncbi.nlm.nih.gov/articles/PMC9376262/
- digital.gov. Plain language principles. https://digital.gov/guides/plain-language/principles
- Federal Interagency Forum on Aging-Related Statistics (2008). Special Feature (archived). https://webarchive.library.unt.edu/web/20121002045655/http:/www.agingstats.gov/Main_Site/Data/2008_Documents/Special_Feature.pdf
- NIH. Clear and to the Point (archived copy). https://www.columbia.edu/itc/hs/medical/residency/peds/new_compeds_site/pdfs_new/health%20literacy/guidelinesto_createdocs.htm
- GOV.UK Service Manual. Structuring forms. https://www.gov.uk/service-manual/design/form-structure
- GOV.UK Design System. Dates. https://design-system.service.gov.uk/patterns/dates/
- GOV.UK Design System. Names. https://design-system.service.gov.uk/patterns/names/
- GOV.UK Design System. Phone numbers. https://design-system.service.gov.uk/patterns/phone-numbers/
- GOV.UK Design System. Check answers. https://design-system.service.gov.uk/patterns/check-answers/
- GOV.UK Design System. Confirm an email address. https://design-system.service.gov.uk/patterns/confirm-an-email-address/
- GOV.UK Design System. Confirm a phone number. https://design-system.service.gov.uk/patterns/confirm-a-phone-number/
- GOV.UK. Getting a security code for GOV.UK One Login. https://www.gov.uk/guidance/getting-a-security-code-for-govuk-one-login
- web.dev. SMS OTP form best practices. https://web.dev/articles/sms-otp-form
- Sherwin, K. (2014). Placeholders in Form Fields Are Harmful. NN/g. https://www.nngroup.com/articles/form-design-placeholders/
- Nielsen, J. (2018). Confirmation Dialogs Can Prevent User Errors. NN/g. https://www.nngroup.com/articles/confirmation-dialog/
- Raskin, A. (2007). Never Use a Warning When You Mean Undo. A List Apart. https://alistapart.com/article/neveruseawarning/
- Nielsen, J. (2013). Auto-Forwarding Carousels and Accordions Annoy Users. NN/g. https://www.nngroup.com/articles/auto-forwarding/
- Chrome for Developers. NHS England passkeys case study. https://developer.chrome.com/blog/nhs-passkeys-case-study
- Willis-Arnold, Vickers, and Nicholson (2025). Are Passkeys the Key? EuroUSEC. https://researchportal.northumbria.ac.uk/en/publications/are-passkeys-the-key-older-adults-perceptions-of-passwordless-aut/
- Lassak, L., et al. (2024). Why Aren't We Using Passkeys? USENIX Security. https://www.usenix.org/conference/usenixsecurity24/presentation/lassak

### Planning, procrastination and motivation
- Caring.com (2025). Wills and Estate Planning Survey. https://www.caring.com/caregivers/estate-planning/wills-survey/
- Yadav, K. N., et al. (2017). One in three US adults completes an advance directive. Health Affairs. https://pubmed.ncbi.nlm.nih.gov/28679811/
- The Conversation Project. About. https://theconversationproject.org/about/
- The Conversation Project (2021). Your Conversation Starter Guide. https://theconversationproject.org/wp-content/uploads/2020/12/ConversationStarterGuide.pdf
- Pyszczynski, T., Greenberg, J., and Solomon, S. (1999). A dual-process model of defense against death-related thoughts. Psychological Review. https://pubmed.ncbi.nlm.nih.gov/10560330/
- Wade-Benzoni, K. A., et al. (2012). Death, legacies, and intergenerational decisions. Psychological Science. https://pubmed.ncbi.nlm.nih.gov/22692338/
- Steel, P. (2007). The nature of procrastination. Psychological Bulletin. https://pubmed.ncbi.nlm.nih.gov/17201571/
- Fried, T. R., et al. (2021). The STAMP intervention. Annals of Internal Medicine. https://pubmed.ncbi.nlm.nih.gov/34461035/
- Sudore, R. L., et al. (2017). PREPARE among veterans. JAMA Internal Medicine. https://pubmed.ncbi.nlm.nih.gov/28520838/
- Sudore, R. L., et al. (2018). The PREPARE randomized clinical trial. JAMA Internal Medicine. https://pubmed.ncbi.nlm.nih.gov/30383086/
- Kivetz, R., Urminsky, O., and Zheng, Y. (2006). The Goal-Gradient Hypothesis Resurrected. Journal of Marketing Research. https://doi.org/10.1509/jmkr.43.1.39
- Nunes, J. C., and Drèze, X. (2006). The Endowed Progress Effect. Journal of Consumer Research. https://doi.org/10.1086/500480
- Karlan, D., et al. (2016). Getting to the Top of Mind: How Reminders Increase Saving. Management Science. https://doi.org/10.1287/mnsc.2015.2296
- Behavioural Insights Team. EAST. https://www.bi.team/publications/east-four-simple-ways-to-apply-behavioural-insights/
- Koivisto, J., and Malik, A. (2021). Gamification for Older Adults. The Gerontologist. https://pubmed.ncbi.nlm.nih.gov/32530026/
- Death Over Dinner. https://deathoverdinner.org/
- Five Wishes. https://www.fivewishes.org/

### Helpers, consent and exploitation
- Olsson, T., and Viscovi, D. (2018). Warm experts for elderly users. Human Technology. https://doi.org/10.17011/ht/urn.201811224836
- Wolff, J. L., et al. (2016). Shared access to the patient portal. JAMIA. https://pubmed.ncbi.nlm.nih.gov/27026614/
- Lum, H. D., et al. (2024). Authorship identity in a portal-based intervention. Journal of General Internal Medicine. https://pubmed.ncbi.nlm.nih.gov/39354253/
- Mentis, H. M., Madjaroff, G., and Massey, A. K. (2019). Upside and Downside Risk in Online Security for Older Adults with Mild Cognitive Impairment. CHI. https://doi.org/10.1145/3290605.3300573
- FinCEN (2022). Advisory on Elder Financial Exploitation, FIN-2022-A002. https://www.fincen.gov/system/files/advisory/2022-06-15/FinCEN%20Advisory%20Elder%20Financial%20Exploitation%20FINAL%20508.pdf
- CFPB (2019). Suspicious Activity Reports on Elder Financial Exploitation. https://files.consumerfinance.gov/f/documents/cfpb_suspicious-activity-reports-elder-financial-exploitation_report.pdf
- Burnes, D., Acierno, R., and Hernandez-Tejada, M. (2019). Elder abuse victims seeking help. Innovation in Aging. https://pmc.ncbi.nlm.nih.gov/articles/PMC6840103/
- FINRA. Trusted Contact. https://www.finra.org/investors/insights/trusted-contact
- Apple Support. Legacy Contact. https://support.apple.com/en-us/102631

### Capture, machine reading and transcription
- MDN. HTML attribute: capture. https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/capture
- Google. ML Kit Document Scanner. https://developers.google.com/ml-kit/vision/doc-scanner
- Xiong, Y. (2016). Fast and Accurate Document Detection for Scanning. Dropbox Tech. https://dropbox.tech/machine-learning/fast-and-accurate-document-detection-for-scanning
- Humphries, M., et al. (2024). Unlocking the Archives. arXiv. https://arxiv.org/abs/2411.03340
- Crosilla, G., Klic, L., and Colavizza, G. (2025). Benchmarking LLMs for Handwritten Text Recognition. arXiv. https://arxiv.org/abs/2503.15195
- Parasuraman, R., and Manzey, D. H. (2010). Complacency and bias in human use of automation. Human Factors. https://pubmed.ncbi.nlm.nih.gov/21077562/
- Goddard, K., Roudsari, A., and Wyatt, J. C. (2012). Automation bias: a systematic review. JAMIA. https://pubmed.ncbi.nlm.nih.gov/21685142/
- Amershi, S., et al. (2019). Guidelines for Human-AI Interaction. CHI. https://www.microsoft.com/en-us/research/publication/guidelines-for-human-ai-interaction/
- Koenecke, A., et al. (2024). Careless Whisper: Speech-to-Text Hallucination Harms. FAccT. https://arxiv.org/abs/2402.08021
- Shekoufandeh, G., et al. (2025). Fine-tuning Whisper on the JASMIN-CGN Corpus. arXiv. https://arxiv.org/abs/2502.17284
- Lee, M., et al. (2026). Elderly-Contextual Data Augmentation for Elderly ASR. arXiv. https://arxiv.org/abs/2604.24770
- Vipperla, R., Renals, S., and Frankel, J. (2010). Ageing Voices. EURASIP Journal on Audio, Speech, and Music Processing. https://doi.org/10.1155/2010/525783

### Tone, death and grief
- GOV.UK. What to do after someone dies. https://www.gov.uk/when-someone-dies
- GOV.UK. Tell Us Once. https://www.gov.uk/after-a-death/organisations-you-need-to-contact-and-tell-us-once
- Rawlings, D., et al. (2017). Never say die: death euphemisms. International Journal of Palliative Nursing. https://pubmed.ncbi.nlm.nih.gov/28756754/
- Pitt, M. B., Hendrickson, M. A., and Marmet, J. (2022). Euphemisms for death and dying in critical care conversations. JAMA Network Open. https://doi.org/10.1001/jamanetworkopen.2022.33727
- Breen, L. J., et al. (2022). Grief literacy: A call to action for compassionate communities. Death Studies. https://pubmed.ncbi.nlm.nih.gov/32189580/
- Hospice UK. Dying Matters. https://www.hospiceuk.org/our-campaigns/dying-matters
