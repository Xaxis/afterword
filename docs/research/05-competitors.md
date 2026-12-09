# 05. Competitors: digital end-of-life planning

Checked: 2026-12-09. Prices are as shown on that date unless a different date is given.

## Summary

- **This category kills its products.** In 2014, 26 of 61 digital-legacy services tracked by The Digital Beyond had died, a 42% death rate ([The Digital Beyond](https://www.thedigitalbeyond.com/?p=3633)). It has continued since: Cake closed in June 2025, Lantern was shut down after Wellthy bought it, Afternote closed on 2025-01-01, Clocr's app domain is gone, and Fabric retired its app on 2026-11-30. Sources are in the profiles below.
- **The survivors sell through institutions.** Empathy is in 45 insurers. Wealth.com and Trust & Will sell through tens of thousands of financial advisors. FreeWill is paid by 2,400+ nonprofits. Everplans, Cake and Farewill are now owned by funeral companies.
- **Release is the weak point.** Most will tools have no release at all. Vaults use one of four release models: a family member reports the death and the owner can veto, staff check a death certificate, an inactivity switch fires, or an insurer's claim process opens access. Each fails in a known way. Several lock or delete the vault when the subscription lapses, which is what happens when the payer dies.
- **The founder's hypothesis, in one line each.** Paper capture: open. No one reads handwriting. Older-user ease: open, and backed by complaints, but every rival claims it. AI access via MCP: not unique (FinalPeace already has a consumer Claude connector) and a poor fit for most people 65+, since only 23% of them have ever used a chatbot ([Pew](https://www.pewresearch.org/short-reads/2026/10/09/why-dont-some-people-use-chatbots/)).
- **The bigger gap** is not getting information in. It is getting it out: a release that works on the right timeline, and a plan that outlives both the subscription and the company.

## How this was done, and its limits

I read company pricing pages, help centers, App Store and Google Play listings, Trustpilot, BBB, press releases and acquisition notices. The session had a shared cap on web searches, and it ran out early. After that, research went through direct page fetches. So some things could not be checked: several app-store ratings, Apple Community threads, and some 2025-2026 funding news. Reddit refused automated reading, so this file has no Reddit quotes; first-person accounts come from Bogleheads, Mumsnet, Hackaday, news stories and Substack comments instead. Where a fact could not be checked, this file says "not verified". Some third-party sources are competitors of the products they describe (MORTL, EternalVault, ClearLegacy). Those are flagged where they are used.

## Comparison table

Prices checked 2026-12-09. "Release" means how the right people get the information after a death. Links for each cell are in the profiles.

| Product | Type | Price | Platforms | Release model | Security claim | Status |
|---|---|---|---|---|---|---|
| Everplans | Planning vault | Free (3 items); $99.99/yr | Web, iOS, Android | Deputy reports death; owner can veto for up to 30 days | AES-256, SOC 2 Type II | Active; owned by Precoa since 2024-10 |
| Trustworthy | Family vault with AI | Free; $10, $20, $40/mo billed yearly | Web, iOS, Android | Staff verify death certificate and survivor ID | AES-256, SOC 2 Type 2, 2FA required | Active; rebuilt 2026-03 |
| GoodTrust | Will plus vault | $149, then $39/yr to edit or download | Web | Toggle per contact; email check-in switch (3 misses) | AES-256, SOC 2 Type II | Active |
| FinalPeace | AI will plus vault | Free start; $49/yr | Web | Named person asks; staff review | AES-256; SOC 2 in progress | Active, early; has Claude MCP connector |
| Eazewell | AI planning and after-death admin | $10/mo; $25/mo | Web | Up to 3 shared family users | Not found | Active |
| IronClad Family (ex-LegacyArmour) | Vault | $189/yr | Web | Set date, or phone check then release (about 30 days) | Client-side AES-256, zero-knowledge | Active; rebranded by 2023 |
| SecureSafe | Swiss vault | CHF 40.80/yr; family CHF 94.80/yr | Web, iOS, Android | Activator code, veto window, 90-day beneficiary window; none if subscription lapsed | Zero-knowledge, ISO 27001 | Active; inheritance only in "Classic" |
| Final Wishes Vault | Vault | $79 once | Web | Seats open on release or missed check-ins | Browser-side encryption | New (2026-09) |
| EXIT Life Ready | Vault (Canada) | CAD $99.99/yr or $249.99 lifetime | iOS, Android | Share with "digital executor"; details not found | Not found | Active, small |
| My Wonderful Life | Wishes planner | "Free" (FAQ mentions trial) | Web | Invited people see it now | SSL, database encryption | Dormant since 2021 |
| MORTL | Will builders plus paper folder | $59 once; $69/yr | Web | Family link, 90-day read-only | Not checked | Active |
| Prisidio | Vault | $45/yr; $150/yr | Web, iOS, Android | "Keyholder" after verification | Not checked | Active |
| Clocr | Vault | $475 "lifetime" still listed | None working | n/a | n/a | App domain gone |
| Cake | Wishes plus content | Was free | Web | Share links (now dead) | n/a | Closed 2025-06 after funeral group bought it |
| Lantern | Planning and executor tools | n/a | n/a | n/a | n/a | Shut down by Wellthy (bought 2023-05) |
| Afternote | Wishes and messages | Was free | Web | Trustee unlock, 7-hour veto | n/a | Closed 2025-01-01 |
| Tomorrow | Wills app | n/a | n/a | n/a | n/a | Absorbed by Ethos (2022) |
| Trust & Will | Wills and trusts | Will $199; trust $499; $49/yr for edits and vault | Web, iOS, Android | Family and executor permissions; mechanics not found | AES-256, SOC 2 Type II | Active; $25M+ Series C 2025 |
| LegalZoom | Wills and trusts | $129 to $549; add-ons auto-renew $25/mo or $199/yr | Web | Storage only | Encryption, MFA | Active, public |
| FreeWill | Free wills | Free (nonprofits pay) | Web | None: keep the paper | SOC 2 Type II | Active |
| Willful | Wills (Canada) | CAD $129, $199, $349 | Web | None: does not store documents | AES-256, SOC 2 Type 1 | Active |
| Ethos estate plan | Wills with life insurance | Free with policy | Web, iOS | None found | Not stated | Active; Ethos listed 2026-01 |
| Quicken WillMaker & Trust | Will software | $109, $149, $219; $39.99/yr | Web, Windows, Mac | Through Everplans (top tier, 1 year) | Via Everplans | Active |
| Fabric by Gerber Life | Free will with insurance | Free | Web only now | None; "ShareView" ended | Not found | App retired 2026-11-30 |
| Farewill (UK) | Wills, probate, funerals | £100 will; £10/yr updates | Web, phone | None | Encrypted storage | Bought by Dignity (announced 2024-10) |
| Kwil (UK) | Wills, probate | £170 phone will plus LPA | Web, phone | None found | SSL, Azure | Live; recent reviews say phones dead |
| Gentreo | Will plus vault | $150, then $50/yr | Web | Share now; vault deleted on cancel | SSL only | Active |
| Empathy | Loss support plus vault | Only via insurer or employer | Web, mobile | Trusted contacts; insurer claim flow | SOC 2 Type II | Active; $72M Series C 2025 |
| Atticus | Executor help | $175 to $499 | Web, iOS | After death only | "bank-level" | Active |
| Estateably | Estate admin for professionals | $279 to $1,204/mo | Web | Professional-led | SOC 2 Type II | Active |
| Wealth.com | Advisor estate platform with AI | Advisor contract | Web, MCP | Advisor-led | Not checked | Active; $65M Series B 2026 |
| Apple Legacy Contact | Platform | Free | iPhone, iPad, Mac | Access key plus death certificate; no passwords; 3-year window | Apple | Active |
| Google Inactive Account Manager | Platform | Free | Web | Inactivity, up to 18 months; up to 10 contacts | Google | Active |
| Facebook legacy contact | Platform | Free | Web, apps | Manage memorial; no login | Meta | Active |
| Bitwarden Emergency Access | Password manager | $19.80/yr Premium | All | Wait period, then view or takeover | Not checked | Active |
| 1Password | Password manager | n/a | All | No heir feature; printed Emergency Kit | Not checked | Active |
| Prepared Hero, Mama Bear Legacy, Exit Box | n/a | n/a | n/a | n/a | n/a | No product found |

## Product profiles

### A. Consumer planning vaults that are still live

#### Everplans

- **What it does.** A vault and checklist for "insurance policies, legal documents, emergency contacts, passwords, financial accounts, final wishes, instructions, stories" ([Google Play](https://play.google.com/store/apps/details?id=com.everplans.everplans.prod&hl=en_US)). It sells to consumers and, through a co-branded version, to financial advisors and employers ([enterprise](https://www.everplans.com/enterprise), [benefits](https://www.everplans.com/benefits2024)).
- **Price.** Free plan stores "up to 3 items". Premium is $99.99 a year ([pricing](https://www.everplans.com/pricing)). A separate landing page sells "three premium lifetime subscriptions for only $999.99" ([landing page](https://www.everplans.com/aplaceformom)).
- **Platforms.** Web. iOS app rated 4.2 from 29 ratings ([App Store](https://apps.apple.com/us/app/everplans/id1590237847)). Android app launched 2026-10-20 ([blog](https://www.everplans.com/blog/everplans-is-now-on-android)), with "100+" downloads and no rating yet ([Google Play](https://play.google.com/store/apps/details?id=com.everplans.everplans.prod&hl=en_US)).
- **Release.** You name "Deputies" and pick what each one sees. One Deputy has the job "to report your death to Everplans." Everplans then emails you. You can block the unlock during a waiting period you set, up to 30 days. If you do not respond, "you are marked as deceased in our database" and the after-death sections open ([Everplans blog, 2018](https://www.everplans.com/blog/keep-things-private-until-after-youre-gone)). That post does not mention a death certificate. The help center blocked fetching, so I could not confirm the current rule.
- **Security.** "public/private key encryption and AES256 encryption", a SOC 2 Type II examination, HIPAA compliance, and "administrators can never see the plan information" ([security](https://www.everplans.com/security)). It does not use the words "zero-knowledge".
- **Praise.** A family wrote that after a death "we discovered a wealth of notes he had left for us, which significantly streamlined the process" ([App Store, 2025-04-24](https://apps.apple.com/us/app/everplans/id1590237847)).
- **Complaints.** "I can't believe they developed an app not designed to work on an iPad" (2026-10-28) and "the iPad app forces an iPhone size, too small to be useful" ([App Store](https://apps.apple.com/us/app/everplans/id1590237847)). Its only Trustpilot review: "False advertising on their site to try to upsell you to buy a book" ([Trustpilot](https://www.trustpilot.com/review/everplans.com)).
- **UX and older adults.** The app uses "personalized daily prompts: scan your license, add your emergency contacts" across 10 areas ([Google Play](https://play.google.com/store/apps/details?id=com.everplans.everplans.prod&hl=en_US)). Small daily steps suit an older user. But the 3-item free cap forces a pay decision at once, and the iPad app is phone-sized, a real miss for people whose main device is an iPad. No AI features.
- **Status.** Active. Bought by Precoa, a pre-need funeral marketing company, on 2024-10-16 as a "standalone wholly-owned subsidiary" ([Everplans blog](https://www.everplans.com/blog/everplans-has-a-new-home)). Since 2025-10-27, Precoa pre-need policies are delivered "digitally and directly through Everplans" ([Everplans blog](https://www.everplans.com/blog/everplans-and-precoa-re-invent-preneed-policy-sale-and-delivery)).

#### Trustworthy

- **What it does.** "The Family Operating System". A household vault that reads uploaded documents and files them, with access for family during life and after death ([pricing](https://www.trustworthy.com/pricing)). Target user: busy families and advisors, not specifically older adults.
- **Price.** Free ($0, 1 member, 2 GB, 10 AI answers a month). Silver $10 a month billed annually. Gold $20 a month billed annually. Platinum $40 a month billed annually with "Dedicated concierge (3 hrs. included)". A "Black Friday deal! 50% off first year of Gold or Silver" was running ([pricing](https://www.trustworthy.com/pricing)).
- **Platforms.** Web, iOS rated 4.3 from 119 ratings ([App Store](https://apps.apple.com/us/app/trustworthy-the-family-os/id1544087640)), Android rated 5.0 from 24 reviews, 10K+ downloads ([Google Play](https://play.google.com/store/apps/details?id=com.trustworthy.app)).
- **Release.** "A Legacy Collaborator is a trusted person who will gain full access to your Trustworthy information in the event of your passing and after their identity and a death certificate are verified" ([help](https://help.trustworthy.com/en/articles/11497025)). The survivor contacts support and needs "A death certificate or equivalent", their SSN, date of birth, photo ID, and "A smart phone that can receive SMS" ([help](https://help.trustworthy.com/en/articles/11103297)). Its "Family Resources" letters let you list recipients, but listing someone "doesn't give them access" ([help](https://help.trustworthy.com/en/articles/11624961)).
- **Security.** "AES 256-bit encryption", "fully SOC2 Type 2 certified" plus SOC 3, two-factor sign-in required "as a default", and "the Trustworthy team cannot see information like passwords, account numbers, SSNs" ([security](https://www.trustworthy.com/security)).
- **Praise.** Trustpilot 4.8 from 69 reviews; "They answer your questions right away" ([Trustpilot](https://www.trustpilot.com/review/trustworthy.com)). BBB A+ with no complaints in three years ([BBB](https://www.bbb.org/us/ca/san-francisco/profile/internet-service/trustworthy-1116-926997)). A July 2024 review called the "document analysis and detail extraction" "superb" ([Trustpilot](https://www.trustpilot.com/review/trustworthy.com)).
- **Complaints.** "Because I am 78 and need large type and display. The Trustworthy app does not work for me." (2022). "In the last 6 months, this app has become completely useless… completely missing my information." (2026-05-29, after the relaunch). "Buggy buggy buggy piece of software. Makes we start to question if I should be uploading my most sensitive data to it." (2026-01-18) ([App Store](https://apps.apple.com/us/app/trustworthy-the-family-os/id1544087640)).
- **UX and older adults.** The start is concrete: "Most people begin with the essentials: a driver's license, a passport, insurance cards" ([help](https://help.trustworthy.com/en/articles/10391745)). Uploads go to an inbox where "Trustworthy can read the document, identify important information, suggest where it belongs" ([help](https://help.trustworthy.com/en/articles/12714177)). It accepts phone photos, a ScanSnap scanner and Gmail import ([help](https://help.trustworthy.com/en/articles/11102337)). It added ID-card scanning and a printable "Family Brief" in 2026 ([product updates](https://www.trustworthy.com/topics/product-updates)). This is the strongest document-reading product in the consumer category. Handwriting is never mentioned. For a 75-year-old, the scope ("household OS"), mandatory 2FA, and the large-type complaint make it a product an adult child sets up, not one the parent runs.
- **Status.** Active. Rebuilt as "Trustworthy Next" in March 2026 ([blog](https://www.trustworthy.com/blog/trustworthy-next)). No acquisition found.

#### GoodTrust

- **What it does.** Online wills, trusts and health directives, bundled with a "Smart Digital Vault" ([home](https://mygoodtrust.com)).
- **Price.** "$149" for a will or trust, sold as "One price, the only Estate plan you'll ever need" ([pricing](https://mygoodtrust.com/pricing)). The help center adds: "After the first year, you will be charged $39 a year to continue making updates… you need to have an active subscription to be able to edit or download your documents" ([help](https://support.mygoodtrust.com/support/solutions/articles/66000513649-how-much-does-goodtrust-cost-)). On the free plan "your Will will no longer be available to download" ([help](https://support.mygoodtrust.com/support/solutions/articles/66000503686-what-is-your-refund-policy-)).
- **Platforms.** Web only. No app listing found.
- **Release.** Each trusted contact gets access "now, after your passing, or never, with just a simple toggle" ([help](https://support.mygoodtrust.com/support/solutions/articles/66000503694-who-can-access-my-digital-vault-and-when-)). There is an inactivity switch: "You select how often you would like us to check-in, 1-4 times a month/year, we send you an email, and if you don't reply after 3 times, the dead man's switch will be activated" ([help](https://support.mygoodtrust.com/support/solutions/articles/66000503696-what-is-the-dead-man-switch-and-how-does-it-work-)). It also has scheduled "Future Messages" ([help](https://support.mygoodtrust.com/support/solutions/articles/66000503687-how-do-i-create-a-future-message-)). I found no description of how a reported death is verified.
- **Security.** "AES-256 encryption… two-factor authentication (2FA)… SOC 2 Type II certified" ([help](https://support.mygoodtrust.com/support/solutions/articles/66000503693-what-security-does-goodtrust-have-)).
- **Praise.** Trustpilot 4.0 from 53 reviews, 19% one-star. "GoodTrust gave me the easy button" ([Trustpilot](https://www.trustpilot.com/review/mygoodtrust.com)).
- **Complaints.** "I just got billed $39 additional charges for a trust I don't have." (2025-07-05). "I have paid for the whole package and have not got a email call or chat for over 30 hours!" (2026-04-10). ([Trustpilot, 1-star](https://www.trustpilot.com/review/mygoodtrust.com?stars=1)).
- **UX and older adults.** A "fill-in-the-blank experience" that takes "about 20 minutes" for a full estate plan ([home](https://mygoodtrust.com)). The flow is manageable. The risk is the email-only dead man's switch: an older user who stops reading email, moves to a care home, or has a hospital stay can trip it, and one who is fine but ignores three emails can release early. The $39 renewal that locks downloads is a trap for heirs.
- **Status.** Active. No acquisition found.

#### FinalPeace

- **What it does.** An AI guide called "Grace" asks one question at a time and turns the answers into a will, a power of attorney and a health care directive. "PeaceVault" stores documents, insurance and account details, funeral wishes and personal letters ([home](https://finalpeace.co)). Small company in Los Angeles.
- **Price.** Free to start. Membership $49 a year. Through 2026-12-31, members get a printed set of the three documents mailed to them ([home](https://finalpeace.co)).
- **Platforms.** Web. The site does not mention apps.
- **Release.** "After a death, a person you named can ask for read-only access, and someone on our team reviews every request" ([home](https://finalpeace.co)).
- **Security.** "encrypted at rest with AES-256 and in transit with TLS". SOC 2 is listed as "In progress" ([home](https://finalpeace.co)).
- **AI assistant access.** This is the one consumer product in the category I found with a Claude connector. It runs a remote MCP server at `mcp.finalpeace.co/mcp`, set up in Claude under "Settings → Connectors → Add custom connector." Three public tools need no account: state signing rules, an after-loss checklist, and a gap check. Member tools use OAuth 2.1 and read plan metadata such as vault summary, document list and beneficiary names. The connector "never returns the contents of a stored document", only "its title and metadata." There is one write tool, which marks a section as started ([MCP docs](https://finalpeace.co/docs/mcp)). ChatGPT is not mentioned.
- **Reviews.** None found.
- **UX and older adults.** One question at a time and mailed paper are both good fits for older users. No uploads, scanning or handwriting are described.
- **Status.** Active, early stage. Funding not found.

#### Eazewell

- **What it does.** End-of-life planning and after-death admin with an "AI Custodian" that asks before acting, a 24/7 AI concierge, and "AI outreach" to funeral homes and vendors ([home](https://www.eazewell.com)).
- **Price.** "Advance" $10 a month (shown as reduced from $25). "Advance + Aftercare" $25 a month (reduced from $50), which adds account closures and notices to government and credit bureaus ([home](https://www.eazewell.com)).
- **Platforms.** Web.
- **Release.** Up to three family users share an account. No death-triggered release is described ([home](https://www.eazewell.com)).
- **Partners.** LegalZoom partnership announced 2025-06-17 ([Business Wire](https://www.businesswire.com/news/home/20250617080827/en/Russell-Westbrook-Backed-Eazewell-Partners-With-LegalZoom-to-Reinvent-End-of-Life-Planning-With-AI)). Enterprise platform for hospices, senior living and insurers announced 2025-10-01 ([Business Wire](https://www.businesswire.com/news/home/20251001121025/en/Russell-Westbrooks-Eazewell-Debuts-Enterprise-AI-Platform-to-Help-Hospices-Senior-Living-and-Insurers-Manage-Digital-Inheritance-and-End-of-Life-Services)).
- **Security, reviews.** Not found.
- **Status.** Active.

#### MORTL, Prisidio and Clocr

- **MORTL** offers free will, power of attorney and living-will builders, a one-time $59 "The Folder" packet, and Premium at $9 a month or $69 a year. A family link gives read-only access for 90 days ([MORTL](https://mortl.com)). It publishes useful research on dead competitors, but it sells a competing product.
- **Prisidio** has Starter at $4.99 a month or $45 a year and Unlimited at $16 a month or $150 a year. A "Keyholder" gets access after verification. iOS and Android ([Prisidio](https://www.prisidio.com), prices via [MORTL](https://mortl.com/alternatives/everplans)).
- **Clocr** still shows a pricing page (Platinum $30 a month, or $141 a year plus a $19 maintenance fee, or $475 lifetime) with a 2023 copyright ([pricing](https://clocr.com/pricing/)). Its app domain, app.clocr.com, no longer resolves (reported by [MORTL](https://mortl.com/alternatives/everplans) on 2026-11-16 and confirmed by a DNS lookup during this research). A "lifetime" price on a product whose app is gone is the worst case here.

#### SecureSafe (Switzerland)

- **What it does.** A Swiss password manager and file safe from DSwiss. Its "data inheritance" feature passes chosen files and passwords to named people ([home](https://securesafe.com/)). It now leans toward banks, insurers and fiduciaries.
- **Price (CHF).** Solo Bundle CHF 40.80 a year. Family Bundle CHF 94.80 a year. The 14-day trial needs a payment method ([pricing](https://securesafe.com/pricing-personal)).
- **Platforms.** Web. The older iOS app is rated 4.8 from 20K ratings ([App Store](https://apps.apple.com/us/app/securesafe-password-manager/id359102857)); the older Android app 4.1 from 9.65K reviews ([Google Play](https://play.google.com/store/apps/details?id=com.dswiss.securesafe.android)). Trustpilot 2.2 from 40 reviews ([Trustpilot](https://www.trustpilot.com/review/securesafe.com)).
- **Release.** The owner gives an activation code to an "activator", often "a solicitor, or other person of trust." After a death or loss of capacity, the activator enters the code ([help](https://help.securesafe.com/faq-data-inheritance-activator)). A blocking period follows in which the owner can stop it by logging in ([help](https://help.securesafe.com/faq-data-inheritance-blocking-period)). Beneficiaries then "have a 90-day window", after which "the account will be permanently blocked" ([help](https://help.securesafe.com/faq-data-inheritance-timeframe-for-beneficiaries)). The key failure: "If your SecureSafe subscription has lapsed, the inheritance process cannot be initiated for that account" ([help](https://help.securesafe.com/faq-data-inheritance-subscription-has-expired)).
- **Security.** "zero-knowledge architecture. We do not hold the keys" ([SecureSafe](https://securesafe.com/secure-data-platform-private)); ISO/IEC 27001:2022 ([certifications](https://securesafe.com/certifications)); 2FA on every account ([pricing](https://securesafe.com/pricing)).
- **Praise.** "I've been using this app for over 10 years… Six stars!" ([Google Play](https://play.google.com/store/apps/details?id=com.dswiss.securesafe.android)).
- **Complaints.** "There is no email or app warnings of your subscription ending… you won't be able to access passwords until you pay the 'ransom.'" (2026-05-05). ([App Store](https://apps.apple.com/us/app/securesafe-password-manager/id359102857)). "Login stopped working. Entered the recovery code - prompted change of password, still nothing." ([Trustpilot](https://www.trustpilot.com/review/securesafe.com)).
- **UX and older adults.** Hard. Inheritance is set up only in the web app, a six-part code goes to the activator, and renewal works only "through a web browser (not on a phone or tablet)" ([help](https://help.securesafe.com/faq-account-end-of-paid-subscription)).
- **Status.** Active but split in two. Login now offers "SecureSafe Classic" (pre-June 2025) and "SecureSafe Next" (post-June 2025) ([home](https://securesafe.com/)). Data inheritance is documented only for Classic ([help](https://help.securesafe.com/securesafe-functionalities-classic)). A 2026-10-06 article says the new products need "a new account and new subscription" and says nothing about inheritance ([help](https://help.securesafe.com/understanding-the-future-of-securesafe)).

#### IronClad Family (formerly LegacyArmour, also "iVaultX")

- **What it does.** Encrypted family vaults that are delivered to named people on a date or after a check ([home](https://www.ironcladfamily.com/)). legacyarmour.com has redirected here since at least 2023-06 ([Wayback](https://web.archive.org/web/20230617221127/http://legacyarmour.com/)).
- **Price.** Family Pro "$189, billed once a year". The trial is 14 days and is "Charged $189 on day 14 unless you cancel." A "White Glove" plan, where "We scan and file your documents", is priced on a call ([pricing](https://www.ironcladfamily.com/plans-and-pricing)).
- **Platforms.** Web only. A wallet card works with "no app needed" ([FAQ](https://www.ironcladfamily.com/faq)).
- **Release.** Release on a set date, or "If something happens to you: released only after a personal check." If the system sees signs of trouble: "We call you first. If we can't reach you, we contact the people you named. Only if no one can confirm you're OK do we release… This usually takes about 30 days" ([FAQ](https://www.ironcladfamily.com/faq)). On cancel: "Your account and everything in it is permanently deleted" ([FAQ](https://www.ironcladfamily.com/faq)).
- **Security.** "AES-256 encryption, before anything leaves your device", "Zero-knowledge", and "Two U.S. patents for secure, automated delivery" ([security](https://www.ironcladfamily.com/security)). It advertises "No AI reading your files" ([vault](https://www.ironcladfamily.com/secure-family-vault)).
- **Reviews.** Its Trustpilot reviews are about physical products it also sells ([Trustpilot](https://www.trustpilot.com/review/ironcladfamily.com)). No vault reviews found.
- **UX and older adults.** A phone call before release is the most human check in the category. The card-on-day-14 trial and delete-on-cancel rule work against older users and their heirs.
- **Status.** Active.

#### "Final Wishes" products

- **finalwishes.com** is a password-protected "Coming Soon" page and was a for-sale page in 2014 and 2018 ([site](https://finalwishes.com), [Wayback 2014](https://web.archive.org/web/20140517142114/http://finalwishes.com/)). **finalwishes.org** is parked ([site](https://finalwishes.org)). **myfinalwishes.com** says "COMING SOON" ([site](https://myfinalwishes.com)). None is a product.
- **Final Wishes Vault** is new: domain registered 2026-09-12 ([RDAP](https://rdap.verisign.com/com/v1/domain/finalwishesvault.com)). "$79 once … No subscription", an early price that will rise to $129 to $149 ([pricing](https://finalwishesvault.com/pricing)). Up to 10 people get access now or "a later seat that waits until you release the plan or check-ins go unanswered" ([features](https://finalwishesvault.com/features/trusted-sharing)). Encryption "happens in the browser, before upload" ([security](https://finalwishesvault.com/security)). It has a "Tell it your way" assistant that sorts typed or spoken text into fields for review ([help](https://finalwishesvault.com/help)). It is the only product found that states a wind-down rule: "If we wind down, you get 90 days to export" ([pricing](https://finalwishesvault.com/pricing)). The cost of its design: "If you lose both the passphrase and recovery material, support cannot recover the encrypted contents" ([help](https://finalwishesvault.com/help)). A passphrase plus a recovery card is a hard ask for a 75-year-old.
- Two small "Final Wishes" products also exist: an iOS app with "FinalWish Premium Annual $24.99" and too few ratings to show ([App Store](https://apps.apple.com/us/app/final-wishes/id6767473981)), and a $99 PDF planner ([site](https://finalwishes.nanocorp.app/)).

#### EXIT Life Ready (the closest match to "Exit Box")

- No product called "Exit Box" was found. exitbox.com is a parked domain. The closest match is EXIT Life Ready from Ontario: health records, an Ontario will and power of attorney builder, a vault, legacy video and sharing with "caregivers, loved ones & your digital executor" ([App Store](https://apps.apple.com/us/app/exit-life-ready-final-wishes/id6742468952)). CAD $12.99 a month, $99.99 a year or $249.99 lifetime, with a 7-day trial ([pricing](https://exitlifeready.com/subscription-pricing/)). Android has 500+ downloads ([Google Play](https://play.google.com/store/apps/details?id=com.exitlifeready.exit)). Release rules and security claims not found.

#### My Wonderful Life

- **What it does.** Free planning of funeral wishes, life story, photos and letters, with a sign-up path "For Someone Else" ([home](https://www.mywonderfullife.com/)). Founded 2009 ([about](https://www.mywonderfullife.com/about)).
- **Price.** The homepage says "IT'S FREE". The FAQ mentions "a 30-day free trial" and a subscription, with pre-2019 members free for life ([FAQ](https://www.mywonderfullife.com/customer-service-faq)). The paid price is not shown.
- **Release.** No after-death gate. Invited people have access now. The site claims family gets "access to your wishes immediately after death" ([FAQ](https://www.mywonderfullife.com/customer-service-faq)). Its security page says access is for "a loved one whom you share your log-in credentials with", which tells users to share passwords ([security](https://www.mywonderfullife.com/security)).
- **UX and older adults.** Warm and simple. No documents ("Store important documents (coming soon!)") and no accounts ([features](https://www.mywonderfullife.com/features)).
- **Status.** Dormant. The last blog post is dated 2021-07-15 ([blog feed](https://www.mywonderfullife.com/blog?format=json)) and the homepage still shows "This is an example blog post excerpt" ([home](https://www.mywonderfullife.com/)).

#### Names in the brief that are not products

- **Prepared Hero** is an emergency-gear and self-defense store, not a planning product ([site](https://preparedhero.com)).
- **Mama Bear Legacy** is a parked domain with no archived history ([site](https://mamabearlegacy.com), [RDAP](https://rdap.verisign.com/com/v1/domain/mamabearlegacy.com)).
- **Exit Box**: see EXIT Life Ready above.

### B. Products that shut down or were absorbed

#### Cake (joincake.com)

- **What it was.** A free place to record end-of-life wishes and store a few documents, plus a large library of articles. Founded 2015. Foundation Partners Group said "over 100 million" people had used its content ([FPG](https://foundationpartners.com/fpgnews/foundation-partners-group-acquires-cake-to-meet-growing-demand-for-end-of-life-planning-tools-and-resources/)).
- **What happened.** Foundation Partners Group, the second-largest US funeral provider, bought Cake on 2024-09-05 ([FPG](https://foundationpartners.com/fpgnews/foundation-partners-group-acquires-cake-to-meet-growing-demand-for-end-of-life-planning-tools-and-resources/)). An archived notice from 2025-06-05 said Cake was "transitioning to our new online home, Afterall" on 2025-06-15 and asked users to "download it to your own device before June 15, 2025" ([EternalVault](https://eternalvault.app/blog/what-happened-to-cake-end-of-life-planning-alternatives/), [GetMemorial](https://www.getmemorial.com/blog/joincake-closed)). Both sources sell competing products. joincake.com now redirects to altogetherfuneral.com. MORTL reports that "previously shared Cake account links no longer work" and that wishes entered in Cake "may no longer be retrievable" ([MORTL](https://mortl.com/stories/what-happened-to-cake-end-of-life-planning)).
- **Lesson.** A funeral company bought the free consumer vault and closed it within about nine months. Users had weeks, not months, to save their wishes. Anyone who had died in the meantime could not save anything, and the links they had sent their families stopped working.

#### Lantern (lantern.co), including its executor tools

- **What it was.** "step-by-step guidance for individuals and families on navigating life before and after a death", covering planning and the executor checklist after a loss ([Wellthy](https://wellthy.com/blog/wellthy-acquires-innovative-end-of-life-platform-lantern)).
- **What happened.** Wellthy, a caregiving benefit sold to employers, bought Lantern in May 2023 ([OPEN MINDS](https://openminds.com/market-intelligence/bulletins/wellthy-raises-25-5-million-acquires-lantern-end-of-life-planning-support-platform/)). lantern.co now redirects to a notice: Lantern is "decommissioning on September 1" and accounts are unavailable "starting September 2." Users are told to email Wellthy support to download documents ([Wellthy notice](https://wellthy.com/lantern)). The notice gives no year. The post-loss guidance now lives inside Wellthy, which is reached through employers, not sold to families ([Wellthy](https://wellthy.com/for-families)).
- **Lesson.** Lantern's executor tools did not survive as a consumer product. They became a feature of an employer benefit.

#### Tomorrow (tomorrow.me)

- **What happened.** Ethos, the life insurer, bought Tomorrow in January 2022 ([GeekWire](https://www.geekwire.com/2022/seattle-digital-wills-and-estate-planning-startup-tomorrow-acquired-by-life-insurance-provider-ethos/)). Ethos "took over Tomorrow's will creation app and gave it a new name and colors", and the free will became $49 ([Coverager](https://coverager.com/ethos-life-has-a-new-app/)). tomorrow.me now redirects to ethos.com/plan. What happened to old Tomorrow documents was not found.

#### Fabric by Gerber Life (app retired)

- **What happened.** "As of 11/30/2026, the Fabric by Gerber Life mobile app is being retired." Wills stay reachable at meetfabric.com on the web. "ShareView will no longer be available after the mobile app is retired" ([Fabric help](https://help.meetfabric.com/en/articles/18338050-what-s-happening-with-the-fabric-by-gerber-life-mobile-app)). ShareView was the feature that let a partner see financial details ([Insure.com](https://www.insure.com/life-insurance/fabric-life-insurance-review/)). Fabric's free will is now a web page behind an insurance account. Profiled again under will platforms below.

#### Bequest (UK)

- A London life insurance and wills startup founded in 2019 that "ceased operations in 2022" ([Wikipedia](https://en.wikipedia.org/wiki/Bequest_(company))). No merger with Kwil was found.

#### Afternote (Netherlands)

- **What it was.** A free service for funeral wishes, a bucket list, social media wishes and messages, launched in 2013 ([Wayback](https://web.archive.org/web/2023/https://www.afternote.com/general/what-is-afternote-and-for-whom-is-it-intended)). A trustee started the unlock, other trustees were emailed, and "After seven hours, if nobody undertakes any action to discontinue the process, all trusted persons… will have access" ([Wayback](https://web.archive.org/web/2024/https://www.afternote.com/decease/how-do-i-get-access-to-someones-account-after-they-are-deceased)).
- **What happened.** "Afternote has decided to cease its business activities as of January 1, 2025… You had until December 31, 2024 to move your data" ([Wayback, 2026-04-11](https://web.archive.org/web/20260411045634/https://afternote.com/)). The domain still resolves, but the server does not answer.
- **Lesson.** Users who had already died could not move their data. Their trustees may never have learned that the service closed.

### C. Will and legal-document platforms

These tools make legal documents. Afterword does not. They matter because they own the "get your affairs in order" search terms, and because several now add vaults. None I checked has a tested way to release documents to survivors.

#### Trust & Will (US)

- **What it does.** State-specific wills and trusts, now sold as an "EstateOS" for consumers, advisors, attorneys and nonprofits ([home](https://trustandwill.com/)).
- **Price.** Will Plan from $199. Trust Plan from $499. Attorney Support adds $299. Complex Needs with a matched attorney from $2,500 ([pricing](https://trustandwill.com/pricing)). Membership is Basic (free) or Essentials ($49 a year). Only Essentials includes "Ongoing edits", the "Digital Safe" and the "Advanced AI Assistant" ([membership](https://trustandwill.com/membership)). So the vault and edits after purchase are a yearly fee.
- **Platforms.** Web, iOS (4.8 from 151 ratings, first listed 2025-07-09) ([App Store](https://apps.apple.com/us/app/trust-will-plan-your-legacy/id6745030762)) and Android (rating not readable) ([Google Play](https://play.google.com/store/apps/details?id=com.trustandwill.mobile)).
- **Release.** The membership page says "Safely involve family, executors, or trustees" with permissions ([membership](https://trustandwill.com/membership)). I could not find how a death is verified or how access opens; the help center blocked fetching.
- **Security.** AES-256 and a SOC 2 Type II examination ([security](https://trustandwill.com/security)).
- **Praise.** Trustpilot 4.5 from 5,909 reviews; "Very easy to navigate" ([Trustpilot](https://www.trustpilot.com/review/trustandwill.com)).
- **Complaints.** An executor: "They refused to provide access and forced a choice" (2026-05-26). "STILL have no accessible documents!" "if you want any changes you can pay for our attorneys..." ([Trustpilot, 1-star](https://www.trustpilot.com/review/trustandwill.com?stars=1)). From an older user: "This has been a very unpleasant experience and I am 83 years old" (2026-11-24), and content "hard to read on phone and I pad" ([Trustpilot](https://www.trustpilot.com/review/trustandwill.com)).
- **AI.** An "AI-Powered Estate Assistant" in iOS version 1.1.0 and voice input in 1.2.1 ([App Store](https://apps.apple.com/us/app/trust-will-plan-your-legacy/id6745030762)). Advisors get AI document extraction ([advisors](https://trustandwill.com/advisors/)). No ChatGPT app or MCP found.
- **Partners.** Banks, advisors, employers, insurers and nonprofits (see Partner channels). Advisor plans run from free to $404 a month ([advisors](https://trustandwill.com/advisors/)).
- **Status.** Active and funded. Series C of "$25M+" on 2025-03-11, led by Moderne Ventures with Northwestern Mutual, UBS and Erie ([CNBC](https://www.cnbc.com/2025/03/11/trust-will-raises-25-million-in-funding-round-ubs-invests.html)).

#### LegalZoom estate planning (US)

- **What it does.** Wills and trusts with optional attorney help, from a public company ([compare](https://www.legalzoom.com/personal/estate-planning/compare.html)).
- **Price (individual / couple).** Basic Will $129 / $229. Pro Will $149 / $249. Premium Will $299 / $399. Basic Trust $399 / $499. Premium Trust $549 / $649 ([bundle page](https://www.legalzoom.com/personal/estate-planning/estate-planning-bundle.html)). The fine print: with Pro Will, "After the 30-day period, your card will automatically be charged $25" and "the Legal Assist Plan renews automatically each month at a rate of $25/month." Premium tiers "renews at $199/year" ([compare](https://www.legalzoom.com/personal/estate-planning/compare.html)).
- **Release.** Every plan lists "Secure online document storage" with no detail on family access ([compare](https://www.legalzoom.com/personal/estate-planning/compare.html)).
- **Security.** Data "encrypted within our systems"; MFA available to all customers ([security](https://www.legalzoom.com/security)).
- **Reviews.** Trustpilot 4.6 from 34,424 reviews, mostly for business filings ([Trustpilot](https://www.trustpilot.com/review/www.legalzoom.com)). Complaints: "It took me a half hour and four customer service reps to cancel my subscription." (2026-11-20). "they said they had destroyed my documents" (2026-11-30) ([Trustpilot, 1-star](https://www.trustpilot.com/review/www.legalzoom.com?stars=1)). On a will: "he just wanted to sell me a more expensive will" ([Trustpilot](https://www.trustpilot.com/review/www.legalzoom.com)).
- **UX and older adults.** The questionnaire is fine. The danger is the auto-renewing $25 monthly plan after a $149 will. An older adult who does not watch card statements will pay for years, and the estate keeps paying after death until someone notices.
- **Status.** Public on Nasdaq (LZ). Q3 2026 revenue $195.1M ([StockAnalysis](https://stockanalysis.com/stocks/lz/)).

#### FreeWill (US)

- **What it does.** Free wills, health directives, financial powers of attorney and beneficiary forms, paid for by nonprofits that hope for a bequest ([home](https://www.freewill.com/)).
- **Price.** "100% free", with "no credit card required" ([home](https://www.freewill.com/)).
- **Platforms.** Web.
- **Release.** None. Users are told to keep the will "somewhere safe but accessible" ([home](https://www.freewill.com/)) and to "make sure the person you've chosen as your executor knows exactly where it is" ([FAQ](https://www.freewill.com/faq)).
- **Security.** Encryption at rest and in transit, AES-256 GCM backups, and a SOC 2 Type II audit by Sensiba ([security](https://www.freewill.com/legal/security)).
- **Praise.** Trustpilot 4.9 from 4,845 reviews. "At no time was i asked to give money or credit card information." A senior who says they are not good with computers called it "friendly" ([Trustpilot](https://www.trustpilot.com/review/freewill.com)).
- **Complaints.** "User BEWARE! They don't safeguard your privacy!" after a named charity was told about a gift (2026-05-05). "I didn't receive a copy of my will." "too confusing to use." ([Trustpilot, 1-star](https://www.trustpilot.com/review/freewill.com?stars=1)). FreeWill replies that charity notice is opt-in.
- **UX and older adults.** "Create your free will in just 20 minutes", with "1.6M+ Wills Created" ([home](https://www.freewill.com/)). The simplest flow in the will group. It ends at "print and sign".
- **Partners.** "2,400+ nonprofit partners" and "$15.2 billion" committed to nonprofits ([about](https://www.freewill.com/about)).
- **Status.** Active. Last funding found: $30M Series B led by Bain Capital Double Impact ([FreeWill](https://www.freewill.com/learn/freewill-raises-30-million-in-series-b-to-transform-nonprofit-fundraising-via-non-cash-giving)). 2025-2026 news not verified.

#### Willful (Canada)

- **What it does.** Online wills, powers of attorney, an estate inventory and burial wishes for all provinces, with a separate Quebec site ([home](https://www.willful.co/)).
- **Price (CAD, one time).** Legal Essentials $129. Premium Coverage $199. Premium x 2 $349. Includes "Free, unlimited updates for life" ([pricing](https://www.willful.co/pricing)).
- **Platforms.** Web only.
- **Release.** None. "Willful does not store them" and documents are "for your eyes only" ([blog](https://www.willful.co/blog/document-security-and-data-privacy)). The estate inventory "doesn't include passwords or account access information" ([features](https://www.willful.co/features)).
- **Security.** AES-256 in transit and at rest ([blog](https://www.willful.co/blog/document-security-and-data-privacy)); "SOC 2 Type 1 certified" ([home](https://www.willful.co/)).
- **Reviews.** Trustpilot 4.4 from 1,889 reviews; "clear step by step instructions". Complaints: "my experience here felt like an assembly line." "Couldn't reach anyone to talk." ([Trustpilot](https://www.trustpilot.com/review/willful.co), [1-star](https://www.trustpilot.com/review/willful.co?stars=1)).
- **Status.** Active. Says it is "trusted by 400,000 Canadians" ([about](https://www.willful.co/about)). 2025-2026 funding news not verified.

#### Ethos estate plan (US)

- **What it does.** Will, trust, power of attorney and health directive from a subsidiary of Ethos, the life insurer. Mostly a perk for policyholders ([plan](https://www.ethos.com/plan/)).
- **Price.** Free "to new policyholders", "no limits to the number of changes". Not available in LA, SD, WA or AK ([plan](https://www.ethos.com/plan/)). A third party lists a couple's will and trust as an "$898 value" ([review](https://www.willsandtrustsguide.com/reviews/tomorrow-app/)).
- **Platforms, release.** Web and iOS. No vault, sharing or death-release feature is described ([plan](https://www.ethos.com/plan/)).
- **Reviews.** Trustpilot 4.9 from 8,144, mostly about insurance. "I can't take advantage of the free will and trust add on because I live in Alaska." ([Trustpilot](https://www.trustpilot.com/review/ethoslife.com)).
- **Status.** Ethos listed on Nasdaq (LIFE) on 2026-01-29 ([StockAnalysis](https://stockanalysis.com/stocks/life/)). This is the old Tomorrow app.

#### Quicken WillMaker & Trust (Nolo)

- **What it does.** A legal interview for wills, trusts and related documents, online or as Windows and Mac software. Includes a "Letter to Survivors" and final arrangements document ([home](https://www.willmaker.com/)).
- **Price.** Starter $109. Plus $149. All Access $219, which includes a "1 Yr Subscription" to Everplans. Online access lasts one year, then $39.99 a year. The same page also promises All Access "lifetime access... regardless of membership status" ([pricing](https://www.willmaker.com/pricing)).
- **Release.** Only through Everplans, which it resells.
- **Reviews.** Trustpilot 4.4 from 545. Complaints: "can't find what I started", "It just kept prompting me to buy another program." ([Trustpilot](https://www.trustpilot.com/review/willmaker.com)).
- **UX and older adults.** The hardest of the will tools for an older user. Versions, renewals and a separate vault brand are confusing.
- **Status.** Active. Ownership news not verified (nolo.com blocked fetching).

#### Fabric by Gerber Life

- **What it does.** Term life insurance, kids' savings accounts and "100% free digital wills" for parents. A brand of Western & Southern Financial Group ([help](https://help.meetfabric.com/en/articles/6463932-how-does-fabric-by-gerber-life-work)).
- **Release.** Revoking shared will access means emailing support, and "Your account may still display the will as shared, but access has been removed" ([help](https://help.meetfabric.com/en/articles/14426463-how-do-i-revoke-access-to-my-will)). No executor or death-release feature.
- **Reviews.** Trustpilot 4.6 from 2,380. Complaints: "Customer service is unavailable." "It blocked me and couldn't even log in." ([Trustpilot, 1-star](https://www.trustpilot.com/review/meetfabric.com?stars=1)).
- **Status.** Mobile app retired 2026-11-30 (see above). Google Play listing returns 404 ([Google Play](https://play.google.com/store/apps/details?id=com.meetfabric.fabric&hl=en_US)).

#### Farewill (UK)

- **What it does.** Online and phone wills, probate, powers of attorney, cremation and funeral plans ([home](https://www.farewill.com)).
- **Price.** Online will £100 (couples £160), "Unlimited updates" £10 a year. Phone will £240 (couples £380) ([wills](https://farewill.com/wills/overview)).
- **Release.** No vault or trusted-contact feature found.
- **Security.** Database data and will PDFs "stored in an encrypted format" ([security](https://www.farewill.com/security)).
- **Reviews.** Trustpilot 4.9 from 21,141 reviews ([Trustpilot](https://uk.trustpilot.com/review/farewill.com)). Complaints: "I am unable to contact them and have received no Will documentation." (2026-08-17). "I was told I would need to pay an additional £240 for a telephone consultation" (2026-06-15) ([Trustpilot, 1-star](https://uk.trustpilot.com/review/farewill.com?stars=1)).
- **Status.** Bought by Dignity, the UK funeral group, for £12.9 million in stock, announced October 2024 ([Wikipedia, citing the LSE notice](https://en.wikipedia.org/wiki/Farewill)). The site now leads with funeral products (characterized by a competitor, [ClearLegacy](https://www.clearlegacy.co.uk/farewill-vs-online-will/)).

#### Kwil (UK)

- **What it does.** UK wills, trusts, powers of attorney, probate and executor services by phone and web. It says it "is not a law firm" ([home](https://www.kwil.co.uk/)). Not Canadian, despite the brief.
- **Price.** Phone will plus one power of attorney £170. Probate "from just £595". Executor service "fixed fee of between £999 and £2999" ([home](https://www.kwil.co.uk/), [executorship](https://www.kwil.co.uk/Executorship-Services)).
- **Reviews.** Trustpilot 2.0 from 733 reviews. Recent complaints: "I can't edit anything, phone number doesn't work, no reply to emails." (2026-09-01). "The 0800 number on their website doesn't work. AVOID." (2026-07-28) ([Trustpilot](https://uk.trustpilot.com/review/kwil.co.uk)).
- **Status.** Site live but service looks degraded. A warning case: people who stored wills with a company whose phone no longer answers.

#### Gentreo (US)

- **What it does.** Will, living trust, power of attorney, health care proxy, pet trust, plus a "Digital Family Vault" ([home](https://www.gentreo.com/home-b2c)).
- **Price.** "Complete plan for $150 first year, then $50/year" ([home](https://www.gentreo.com/home-b2c)). Credit union members pay "$50 a year" ([CU Offers](https://www.gentreo.com/cu-offers)).
- **Platforms.** Web; "no smartphone app" ([SmartAsset](https://smartasset.com/estate-planning/gentreo-review)).
- **Release.** "Store and share your documents securely with family" ([wills](https://www.gentreo.com/wills)). No death trigger found. Cancelling "deletes the documents in the digital vault" ([SmartAsset](https://smartasset.com/estate-planning/gentreo-review)).
- **Security.** The privacy policy names only SSL and third-party hosting whose "practices are ultimately beyond our control" ([privacy](https://www.gentreo.com/privacy-policy)).
- **Status.** Active. One Trustpilot review, from 2022 ([Trustpilot](https://www.trustpilot.com/review/gentreo.com)).

### D. Loss support and executor tools

#### Empathy

- **What it does.** "AI + Human care for life's hardest moments": a planning vault called LifeVault, bereavement care, leave and caregiving help ([home](https://www.empathy.com)).
- **Price.** No consumer price. The only call to action is "Book a demo" ([home](https://www.empathy.com)).
- **Release.** LifeVault lets users "give trusted contacts permission to access what they need, when they need it" ([UK launch](https://www.empathy.com/blog/empathy-brings-legacy-planning-to-the-uk)). After a loss, the family gets a "personalized Care Plan" and a "human Care Team, 24/7" ([bereavement](https://www.empathy.com/platform/bereavement-care)), with "up to five family collaborators on one account" ([Primerica](https://www.empathy.com/blog/primerica-partners-with-empathy-after-a-loss)).
- **Security.** "SOC 2 Type II" badge ([learn](https://www.empathy.com/learn)).
- **Reviews.** No public reviews. Self-reported "92% of families report feeling better" ([bereavement](https://www.empathy.com/platform/bereavement-care)).
- **AI.** "AI-guided" conversations and legacy letters ([UK launch](https://www.empathy.com/blog/empathy-brings-legacy-planning-to-the-uk)). No ChatGPT or MCP.
- **Partners.** 45 insurers, plus employers and banks (see Partner channels).
- **Status.** Active and growing. "$72M Series C" in 2025, expanded to the UK and Canada ([about](https://www.empathy.com/about)). The best-funded company in the category, and fully B2B.

#### Atticus (weareatticus.com)

- Note: atticus.com is a different company, a disability-benefits law firm ([atticus.com](https://www.atticus.com)).
- **What it does.** Tools and guidance "to help settle an estate" for executors and families ([home](https://www.weareatticus.com)). Claims 14,263 estates helped ([about](https://www.weareatticus.com/about-us)).
- **Price.** "$499", with "plans starting at $175". The estate can pay ([for families](https://www.weareatticus.com/for-families)).
- **Platforms.** Web and iOS; "working towards supporting a native Android app soon" ([FAQ](https://www.weareatticus.com/faqs)).
- **Release.** Not applicable. It starts after the death.
- **Partners.** Advisor program with revenue share and a white-label option ([advisors](https://www.weareatticus.com/advisors)); "Trusted by" logos include ATB Financial, Comerica and American Century Investments ([home](https://www.weareatticus.com)).
- **Reviews.** No Trustpilot reviews ([Trustpilot](https://www.trustpilot.com/review/weareatticus.com)).
- **Status.** Active.

#### Estateably

- **What it does.** Estate and trust administration software for lawyers, trust companies and accountants ([home](https://www.estateably.com/)).
- **Price.** Starter $279 a month, Growth $648, Pro $1,204, plus a $350 onboarding fee and per-file fees ([pricing](https://www.estateably.com/pricing)).
- **Security.** "SOC 2 Type II certified" ([home](https://www.estateably.com/)).
- **Relevance.** It sends "secure, password-protected intake forms directly to executor" ([changelog](https://www.estateably.com/changelog)). A professional who receives a clean Afterword export would save work here. An integration target, not a rival.
- **Status.** Active.

#### EstateExec

- Executor task and accounting software with optional AI reading of a will to find intended gifts ([home](https://www.estateexec.com)). Price not shown.

### E. Advisor platforms with AI

These do not sell to older adults directly. They matter because they set the bar for document AI, and because two of them already have MCP connectors.

- **Wealth.com.** Its AI, "Ester Intelligence", extracts and summarizes estate documents and tax returns ([press](https://www.wealth.com/resources/press/wealth-coms-proprietary-ai-ester-intelligence-enters-a-new-era/)). Raised a $65M Series B on 2026-04-16 and was picked by LPL for 32,000+ advisors on 2026-01-22 ([press](https://www.wealth.com/resources/press/)). Announced "estate and tax planning now inside Claude" on 2026-09-14: 18 tools in Claude and ChatGPT, for advisors only ([developer docs](https://developer.wealth.com/mcp)).
- **Vanilla.** Advisor estate platform. "VAI" summarizes wills and trusts with page citations. Clients get the "Vanilla Safe" emergency app ([home](https://www.justvanilla.com)). Price by quote ([pricing](https://www.justvanilla.com/pricing)).
- **Luminary.** Advisor and law firm platform. Auto-approves extracted data above a 95% confidence score and flags the rest. Has an MCP for Claude, ChatGPT and Copilot ([Luminary](https://www.withluminary.com/resources/luminary-ai-mcp)).
- **Snug (getsnug.com).** White-label estate documents for professionals. Starter has a $3,000 a year platform fee plus per-document fees ([pricing](https://www.getsnug.com/pricing)).
- **Simply Estate (UK).** A free, read-only MCP server with UK inheritance tax and intestacy calculators, released 2026-06-24 ([PulseMCP](https://www.pulsemcp.com/servers/estate-planning)).

### F. Platform legacy tools

Free, built in, and the thing most older adults already have. Each covers one account only.

- **Apple Legacy Contact.** Needs iOS 15.2 or later. The contact needs "both the access key and your death certificate" ([Apple](https://support.apple.com/en-us/102631)). It releases "photos, messages, notes, files, device backups, and more", but not "data stored in their iCloud Keychain (payment information, passwords, and passkeys)", and not purchased media. Access lasts "three years" from approval, then the account is deleted ([Apple](https://support.apple.com/HT212361)). "Apple can't access or replace an access key that's been lost or misplaced" ([Apple](https://support.apple.com/en-us/102678)).
- **Google Inactive Account Manager.** Fires after an inactivity period of "up to 18 months", sends chosen data to up to 10 contacts, and can delete the account ([Google blog](https://blog.google/technology/safety-security/updating-our-inactive-account-policies/), [help](https://support.google.com/accounts/answer/3036546)). Since December 2023, personal accounts unused for two years can be deleted ([Google blog](https://blog.google/technology/safety-security/updating-our-inactive-account-policies/)). For families without a plan: "we cannot share passwords or login details" and "Once a user's account has been closed, account content cannot be recovered" ([help](https://support.google.com/accounts/troubleshooter/6357590)). So a parent's Gmail and Photos can vanish two years after death if no one acts.
- **Facebook and Instagram.** A Facebook legacy contact can manage a memorialized profile but "cannot log into the account, read messages, remove friends" ([Facebook help](https://www.facebook.com/help/1568013990080948)). Instagram memorializes on proof of death and says "It's always against our policies for someone to log into another person's profile" ([Instagram help](https://www.facebook.com/help/instagram/264154560391256)).
- **1Password.** No heir feature. Its answer is the Emergency Kit PDF: "Give a copy to someone you trust" or keep it in a safe deposit box ([1Password](https://support.1password.com/emergency-kit/)). Its recovery codes need access to the account's email ([1Password](https://support.1password.com/recovery-codes/)).
- **Bitwarden Emergency Access.** Premium only ($19.80 a year; Families $47.88 a year for six) ([pricing](https://bitwarden.com/pricing/)). After a wait you set, the contact gets "view/read access to all items in your individual vault" or takeover, which replaces the master password and removes two-step login ([Bitwarden help](https://bitwarden.com/help/emergency-access/)). Bitwarden also has an official local MCP server, which warns that "credentials and vault contents may appear in AI responses" ([GitHub](https://github.com/bitwarden/mcp-server)).
- **LastPass.** Emergency Access on Premium and Families, "not available on the Free plan", after a wait you set ([LastPass](https://www.lastpass.com/pricing), [feature](https://www.lastpass.com/features/emergency-access)).

### G. Memoir and legacy-letter tools

Not planning tools, but they compete for the "letters to family" job and they show what works with older users.

- **Remento.** $99 a year including one printed book. "Works on any phone - no app or login needed." AI turns spoken answers into written stories ([home](https://www.remento.co)).
- **StoryWorth.** $69, $89 or $179. Stories can be told by phone, including a landline; "no apps or passwords" ([home](https://welcome.storyworth.com/)).
- **HereAfter AI.** The site failed to load during this research (TLS error, then a hosting error that suggests the site was unpublished). Status not verified.

## Market context

- 3,072,666 people died in the US in 2024 ([CDC](https://www.cdc.gov/nchs/fastats/deaths.htm)). There were 61.2 million adults 65+ in 2024 ([Census](https://www.census.gov/newsroom/press-releases/2025/older-adults-outnumber-children.html)).
- Cerulli expects "$124 trillion" to change hands through 2048 ([Cerulli](https://www.cerulli.com/press-releases/cerulli-anticipates-124-trillion-in-wealth-will-transfer-through-2048)). This is why advisors and banks pay for estate tools.
- Will ownership rises with age: 46% of people in their 60s, 66% in their 70s and about 80% at 80+ have one. Among parents 65+, 68% have discussed funeral wishes with their adult children ([Pew](https://www.pewresearch.org/social-trends/2025/11/06/experiences-with-estate-planning-and-discussing-end-of-life-preferences/)). Older adults often have the legal document. What they lack is the layer around it: where things are, who to call, what they want.
- I found no credible size estimate for digital end-of-life planning on its own.

## Partner channels

Who sells through whom. This shapes which doors are already taken.

- **Life insurers.** Empathy is "Embedded in the experience of 45 leading carriers" ([Empathy](https://www.empathy.com/insurance)), including MetLife, Prudential, New York Life, Guardian, The Hartford and Transamerica ([Empathy](https://www.empathy.com)), with Primerica from 2027 ([Empathy](https://www.empathy.com/blog/primerica-partners-with-empathy-after-a-loss)). Its pitch to carriers is "Stronger persistency, deeper relationships, greater lifetime value" ([Empathy](https://www.empathy.com/insurance)). Ethos and Fabric give wills away to sell policies ([Ethos](https://www.ethos.com/plan/), [Fabric](https://help.meetfabric.com/en/articles/6463932-how-does-fabric-by-gerber-life-work)). GoodTrust pitches insurers that "90% of beneficiaries aren't converted to policyholders" ([GoodTrust](https://mygoodtrust.com/business/insurance-provider)). Trust & Will offers wills as a policy rider ([Trust & Will](https://trustandwill.com/partnerships/)).
- **Financial advisors.** Wealth.com: "Trusted by over 3,000 Wealth Management firms" ([Wealth.com](https://www.wealth.com/)) and picked by LPL for 32,000+ advisors ([press](https://www.wealth.com/resources/press/)). Trust & Will: "20,000 financial advisors" ([Trust & Will](https://trustandwill.com/advisors/)). Vanilla, Luminary, Everplans (co-branded vault), Trustworthy, Willful, FreeWill (Estately), Atticus and IronClad all run advisor programs (see profiles).
- **Employers.** Empathy (AT&T and CarMax logos) ([Empathy](https://www.empathy.com/customers)), Everplans ([benefits](https://www.everplans.com/benefits2024)), Gentreo ([employers](https://www.gentreo.com/employers)), IronClad ([benefits](https://www.ironcladfamily.com/employee-benefits)), Eazewell via Paylocity ([Eazewell](https://www.eazewell.com)), and Wellthy, which absorbed Lantern ([Wellthy](https://wellthy.com/for-families)).
- **Banks and credit unions.** Fifth Third embeds Trust & Will wills in its banking app; Trust & Will says this covered "$6.7B in estate value in four months" ([Trust & Will](https://trustandwill.com/partnerships/)). Willful works with CIBC, Scotiabank and Wealthsimple ([Willful](https://www.willful.co/about)). Gentreo sells to credit unions ([Gentreo](https://www.gentreo.com/cu-offers)). SecureSafe powers a Swiss bank's vault ([SecureSafe](https://securesafe.com/case-studies)).
- **Funeral companies.** Precoa owns Everplans ([Everplans](https://www.everplans.com/blog/everplans-has-a-new-home)). Foundation Partners Group bought Cake ([FPG](https://foundationpartners.com/fpgnews/foundation-partners-group-acquires-cake-to-meet-growing-demand-for-end-of-life-planning-tools-and-resources/)). Dignity bought Farewill ([Wikipedia](https://en.wikipedia.org/wiki/Farewill)).
- **Nonprofits and charities.** FreeWill has "2,400+ nonprofit partners" ([FreeWill](https://www.freewill.com/about)) and says "One in six users include a charity in their will" ([FreeWill](https://www.freewill.com/)). Farewill works with "over 300 charities" ([Farewill](https://www.farewill.com/charities)).
- **Member groups and others.** LegalZoom with USAA ([StockAnalysis](https://stockanalysis.com/stocks/lz/)); Gentreo with Lutheran churches ([Gentreo](https://www.gentreo.com/elca)); Eazewell with hospices and senior living ([Business Wire](https://www.businesswire.com/news/home/20251001121025/en/Russell-Westbrooks-Eazewell-Debuts-Enterprise-AI-Platform-to-Help-Hospices-Senior-Living-and-Insurers-Manage-Digital-Inheritance-and-End-of-Life-Services)).

**What this means.** The companies with scale are the ones sold by someone else: Empathy, Wealth.com, Trust & Will, FreeWill. Most of the dead products were sold straight to consumers. But institutional owners also close consumer products when they stop fitting: Cake under a funeral group, Lantern under an employer benefit, the Fabric app under an insurer. A channel brings users. It does not protect them. The channels with no clear owner yet are elder-law and estate attorneys who want a client-facing organizer, hospices and senior living (Eazewell is starting there), and Area Agencies on Aging and senior centers. I found no competitor in that last group, but I did not search it directly.

## Patterns of failure

### 1. The company dies, and the data goes with it

- Evan Carroll's 2014 count: "Of the 61 companies on the list, I deactivated 26 because their website was no longer functioning or displayed that the domain name was now for sale" ([The Digital Beyond](https://www.thedigitalbeyond.com/?p=3633)). His reason: "many consumers do not see value in paying for digital afterlife planning services" (same source).
- A check of the same site's current list of 56 services, run for this research on 2026-12-09, found 25 clearly dead (no DNS, parked, suspended, or repurposed) and 4 more not answering ([list](https://www.thedigitalbeyond.com/online-services-list/)). The list marks none of them as dead, so anyone using it today would be sent to closed services.
- GhostMemo's homepage still reads: "Congratulations....you have lasted longer than GhostMemo. Unfortunately, we have decided go out of business… All personal data, messages, have been deleted" ([GhostMemo](http://www.ghostmemo.com)).
- Legacy Locker had "more than 10,000 people" in 2010 ([Washington Post repost](https://mailman.anu.edu.au/pipermail/link/2010-January/018770.html)). PasswordBox bought it in 2013 and gave users until 2014-01-20 to move, after which "all data on its servers will be 'securely destroyed'" ([The Next Web](https://thenextweb.com/news/digital-death-startup-legacy-locker-acquired-password-management-service-passwordbox)). Intel then bought PasswordBox and closed it ([TechCrunch](https://techcrunch.com/2015/11/20/passwordbox-to-close-service-to-focus-on-intels-true-key/)).
- Recent cases repeat the pattern: Cake gave about five weeks to download ([EternalVault](https://eternalvault.app/blog/what-happened-to-cake-end-of-life-planning-alternatives/)); Lantern told users to email support for their documents ([Wellthy](https://wellthy.com/lantern)); Afternote set a deadline of 2024-12-31 ([Wayback](https://web.archive.org/web/20260411045634/https://afternote.com/)).
- A shutdown notice goes to the owner's email. In this category, many owners are dead or too ill to act, and the people they named do not get the notice. Researcher Tamara Kneese: "I would be wary about signing up for any service that promises to manage anything far into the future" ([Yahoo/Guardian](https://uk.finance.yahoo.com/news/tech-platforms-haven-t-designed-150018880.html)). A Hackaday commenter: "Any system developed today will have changed by the time I'm likely to die" ([Hackaday](https://hackaday.com/2026/02/20/ask-hackaday-do-you-have-a-dead-mans-switch)).
- Only one live product I found states a wind-down rule: Final Wishes Vault's "90 days to export" ([pricing](https://finalwishesvault.com/pricing)). Even that relies on someone living to act on it.

### 2. The subscription lapses after death

The owner dies, the card is cancelled, and the plan is locked or deleted. I did not find a first-person complaint about this exact event, but the policies make it likely:

- SecureSafe: "If your SecureSafe subscription has lapsed, the inheritance process cannot be initiated for that account" ([help](https://help.securesafe.com/faq-data-inheritance-subscription-has-expired)).
- GoodTrust: on the free plan "your Will will no longer be available to download" ([help](https://support.mygoodtrust.com/support/solutions/articles/66000503686-what-is-your-refund-policy-)).
- Gentreo: cancelling "deletes the documents in the digital vault" ([SmartAsset](https://smartasset.com/estate-planning/gentreo-review)).
- IronClad: on cancel, "Your account and everything in it is permanently deleted" ([FAQ](https://www.ironcladfamily.com/faq)).
- Trustworthy: after a lapse "you'll need to resubscribe to access your account" ([FAQ](https://www.trustworthy.com/faq)).
- Everplans: a cancelled account is "downgraded to the Freemium Services", which hold 3 items ([terms](https://www.everplans.com/terms-of-service)).
- Ethos, Tomorrow's successor: "Ethos Estate Planning has no obligation to store any of the User Content" ([terms](https://www.ethos.com/tomorrow-terms/)).

The reverse also happens. LegalZoom's will add-ons renew at $25 a month or $199 a year ([compare](https://www.legalzoom.com/personal/estate-planning/compare.html)), and cancelling took one customer "a half hour and four customer service reps" ([Trustpilot](https://www.trustpilot.com/review/www.legalzoom.com?stars=1)). An estate can keep paying for a dead person's legal plan.

### 3. Release that never fires, fires late, or fires wrong

Each release model has a known failure:

- **Someone reports the death, the owner can veto** (Everplans, SecureSafe, Afternote). It fails if the named person does not know the product exists, loses the code, or the feature was never turned on. SecureSafe's inheritance "is turned off by default" ([Wayback](https://web.archive.org/web/20231001125024/https://www.securesafe.com/en/data-inheritance)) and uses a code "divided into six parts" ([help](https://help.securesafe.com/data-inheritance-activators-beneficiaries)).
- **Staff check a death certificate** (Trustworthy, FinalPeace, Apple). Safe but slow, and it depends on a code or account the family may not have. "Apple can't access or replace an access key that's been lost or misplaced" ([Apple](https://support.apple.com/en-us/102678)). Trustworthy asks the survivor for an SSN, photo ID and "A smart phone that can receive SMS" ([help](https://help.trustworthy.com/en/articles/11103297)).
- **Inactivity switches** (GoodTrust, Google, deadmansswitch.net, Final Wishes Vault). They are too slow for the first need. A funeral happens within days or weeks. deadmansswitch.net sends messages "60 days after your last checkin" ([site](https://www.deadmansswitch.net/)). Google's switch runs up to 18 months ([Google](https://blog.google/technology/safety-security/updating-our-inactive-account-policies/)). Funeral wishes delivered after the funeral are useless. Email-based switches also misfire for older adults who stop checking email after a move to care. And nobody can test them: "if your system is totally passive, you have problem of knowing whether it's even working" ([Hackaday](https://hackaday.com/2026/02/20/ask-hackaday-do-you-have-a-dead-mans-switch)).
- **No release at all** (FreeWill, Willful, Ethos, Farewill, LegalZoom in practice). The family must find the paper. A Trust & Will executor wrote: "They refused to provide access and forced a choice" ([Trustpilot](https://www.trustpilot.com/review/trustandwill.com?stars=1)).

Without any plan, platforms hold the data. A widow needed a court order for her husband's Google Drive honeymoon photos: "They're just floating out there in Google" ([NBC Connecticut](https://www.nbcconnecticut.com/investigations/nbc-ct-responds/digital-assets-after-death-guilford-widow-needs-court-order-to-get-honeymoon-pictures/3137169/)). After another death: "no one knew her mobile phone code", and "we could not access Janey's emails, which largely controlled the bills" ([Wendy Frew](https://wendyfrew.substack.com/p/our-digital-afterlife)). A Bogleheads member: "I couldn't get access to my late wife's email when she passed, and that caused no end of havoc" ([Bogle Center](https://boglecenter.net/bogleheads-chapter-series-documenting-financial-information-for-surviving-spouse-executor/)).

### 4. Plans that are started and never finished

No vendor publishes completion rates. The nearest evidence: 43% of adults without a will "just haven't gotten around to it" ([Caring.com](https://www.caring.com/caregivers/estate-planning/wills-survey/)). Empathy found 62% have discussed inheritance but "only 20% have reached clear decisions" ([Empathy](https://www.empathy.com/resources/research/what-we-leave-behind)). Lists go stale: "it's been three years since my husband died and I still struggle with his password system" ([comment](https://alicekuipers.substack.com/p/to-do-list-before-your-death/comments)). Product scope makes this worse. Trustworthy is a "household OS". Everplans has 10 areas. Will tools add insurance, trusts and attorney calls. A long checklist with no end is clutter for a 78-year-old.

### 5. Upsell to legal documents and insurance

GoodTrust started as a digital-legacy service at $6 a month in 2021 ([Fortune](https://fortune.com/2021/07/21/death-tech-funerals-digital-legacy-startup/)) and now leads with "Start my Will" ([GoodTrust](https://mygoodtrust.com/)). WillMaker users: "It just kept prompting me to buy another program" ([Trustpilot](https://www.trustpilot.com/review/willmaker.com)). LegalZoom: "he just wanted to sell me a more expensive will" ([Trustpilot](https://www.trustpilot.com/review/www.legalzoom.com)). Everplans: "False advertising on their site to try to upsell you to buy a book" ([Trustpilot](https://www.trustpilot.com/review/everplans.com)). The free tools are paid for by insurers (Ethos, Fabric, Empathy) and charities (FreeWill, Farewill). The planner is often not the customer.

### 6. Older users hit walls the products did not design for

"Because I am 78 and need large type and display. The Trustworthy app does not work for me" ([App Store](https://apps.apple.com/us/app/trustworthy-the-family-os/id1544087640)). "This has been a very unpleasant experience and I am 83 years old" and content "hard to read on phone and I pad" ([Trustpilot](https://www.trustpilot.com/review/trustandwill.com)). Everplans' iPad app "forces an iPhone size" ([App Store](https://apps.apple.com/us/app/everplans/id1590237847)). FreeWill: "too confusing to use" ([Trustpilot](https://www.trustpilot.com/review/freewill.com?stars=1)). Security features add more walls: mandatory 2FA (Trustworthy), a passphrase plus recovery card (Final Wishes Vault), and SecureSafe login failures ([Trustpilot](https://www.trustpilot.com/review/securesafe.com)).

## What nobody does well

1. **Outliving the company.** No product offers a credible plan for its own death that reaches the people a dead user named.
2. **Release on the right timeline.** Funeral wishes are needed in days, accounts in weeks, letters on dates. Every product uses one trigger for all of it.
3. **Surviving a lapsed subscription.** Most products tie access after death to a payment that stops at death.
4. **Reading paper.** Trustworthy reads typed documents and IDs ([help](https://help.trustworthy.com/en/articles/12714177)). Advisor tools read typed wills and trusts. No one I found reads handwriting. Microsoft retired Lens, a free general scanner, in 2026 ([Microsoft](https://support.microsoft.com/office/microsoft-lens-for-ios-fbdca5f4-1b1b-4391-a931-dc1c2582397b)).
5. **The phone and two-factor problem.** Apple's Legacy Contact excludes Keychain passwords ([Apple](https://support.apple.com/HT212361)). Willful's inventory "doesn't include passwords" ([Willful](https://www.willful.co/features)). 1Password has no heir feature ([1Password](https://support.1password.com/emergency-kit/)). The phone passcode and the 2FA phone number are the keys to everything else, and no planning product walks users through handing them on.
6. **Connecting the free platform tools.** Apple, Google, Facebook and Bitwarden each have a legacy feature. No planning product I found guides users through setting them up and records that it was done.
7. **Serving both people.** The planner is old; the person who uses the plan is usually an adult child or executor. Atticus and Empathy serve the survivor. Everplans and GoodTrust serve the planner. Lantern tried both and was shut down.

## Testing the founder's hypothesis

### 1. Real intuitiveness for older users: agree, with a caveat

**For.** The complaints above come from users aged 78 and 83, and from iPad users. Everyone markets ease, but I found no rival that shows evidence of testing with people over 75. Pew finds 79% of adults 65+ own a smartphone ([Pew](https://www.pewresearch.org/internet/fact-sheet/mobile/)), so a well-made web app can reach them. Tools that work for older adults share traits: Remento "Works on any phone - no app or login needed" ([Remento](https://www.remento.co)); StoryWorth accepts stories by landline ([StoryWorth](https://welcome.storyworth.com/)); FinalPeace asks one question at a time and mails paper ([FinalPeace](https://finalpeace.co)); FreeWill earns praise from a senior who is not good with computers ([Trustpilot](https://www.trustpilot.com/review/freewill.com)).

**Against.** "Easy" is the claim every rival already makes ("GoodTrust gave me the easy button", [Trustpilot](https://www.trustpilot.com/review/mygoodtrust.com)). Ease alone is not a moat. Many plans are set up with help from an adult child, so the buyer and helper may be younger. Intuitiveness wins only if it is shown, for example tested with users 75+ and visible in reviews.

### 2. Paper capture: agree, this is open

**For.** No end-of-life or vault product I found claims to read handwriting. Trustworthy shows that photo-to-structured-entry works for typed documents, and users praise it as "superb" ([Trustpilot](https://www.trustpilot.com/review/trustworthy.com)). Paper is where older adults keep this information. People describe binders, printed spreadsheets and "three spiral notebooks" ([The End Game](https://theendgame.substack.com/p/helping-your-heirs-get-whats-theirs)). A UK probate executor was "so, so grateful" for a father's handwritten list updated each year ([Mumsnet](https://www.mumsnet.com/talk/money-matters/4869755-where-do-you-store-your-financial-information)). Nokbox, a paper kit, claims "500,000+ families organized" ([Nokbox](https://www.thenokbox.com/)).

**Against or unproven.** I found no review in which a user asks for handwriting capture. Demand is inferred from where the data lives, not from requests. Older handwriting is hard to read, so errors are likely. The pattern that works is extraction plus human review: Luminary auto-approves only above 95% confidence ([Luminary](https://www.withluminary.com/resources/luminary-ai-mcp)) and Trustworthy makes every field editable ([help](https://help.trustworthy.com/en/articles/13970881)).

### 3. AI assistant access via MCP: disagree that it is a differentiator

**Against.** It is not unique. FinalPeace already has a consumer Claude connector into its vault ([FinalPeace](https://finalpeace.co/docs/mcp)). Wealth.com ([docs](https://developer.wealth.com/mcp)) and Luminary ([Luminary](https://www.withluminary.com/resources/luminary-ai-mcp)) offer MCP for advisors in Claude and ChatGPT. Most target users do not use chatbots: 23% of adults 65+ have ever used one, against 61% of those aged 30 to 49. Of non-users, 79% worry about how their personal information is used ([Pew](https://www.pewresearch.org/short-reads/2026/10/09/why-dont-some-people-use-chatbots/)). In 2025 only 10% of people 65+ had used ChatGPT ([Pew](https://www.pewresearch.org/short-reads/2025/06/25/34-of-us-adults-have-used-chatgpt-about-double-the-share-in-2023/)). A vault of passwords and account numbers exposed to an AI also raises risk: Bitwarden's own MCP server warns that "credentials and vault contents may appear in AI responses" ([GitHub](https://github.com/bitwarden/mcp-server)).

**For.** The adult children and executors who use the plan are chatbot users (42% to 61% by age band, same Pew source). For them, asking an assistant "what did Mom want for the service?" or "which accounts still need closing?" is useful. Talking instead of typing also helps entry: Final Wishes Vault's "Tell it your way" sorts speech into fields ([help](https://finalwishesvault.com/help)). Keep MCP as a feature for helpers and data entry. Do not lead with it, and never expose secrets through it.

### The bigger gap

The founder's three ideas are about getting information in. The category's failures are about getting it out. The evidence points to a product whose promise is: your plan reaches the right people, on time, even if you stopped paying, and even if we close.

## Gaps Afterword can own, ranked by strength of evidence

1. **A plan that outlives the company and the subscription.** Strongest evidence: a 42% death rate by 2014, 25 of 56 listed services dead today, GhostMemo deleting all data, Cake, Lantern, Afternote, Clocr and the Fabric app, plus lapse rules at SecureSafe, GoodTrust, Gentreo and IronClad (all cited above). What owning it looks like: access after a verified death never depends on payment; a printed and exported copy the family holds; a published shutdown rule that delivers each plan to its named people instead of deleting it, backed by a third party such as an escrow agent or law firm.
2. **Release matched to the timeline, and tested.** Strong evidence: each release model fails in a known way, and inactivity switches cannot deliver funeral wishes in time (section 3 above). What owning it looks like: urgent items (funeral wishes, who to call, where the will is) open in days after a death is reported and checked; sensitive items open after verification; the family can do a dry run while the owner is alive, so the named people know Afterword exists.
3. **Proven ease for people over 75, and for the adult child helping them.** Strong on the problem, weaker on the solution, since everyone claims it. Large type, iPad layouts, no forced app, no passphrase to lose, phone help, and a helper mode where an adult child can enter data on the parent's behalf with the parent's consent.
4. **Paper in and paper out.** Moderate evidence: no rival reads handwriting, and families keep binders and handwritten lists. Pair photo capture with a printed "family copy" for the binder, which also helps gap 1. Trustworthy's printable "Family Brief" (2026-09) shows rivals moving toward paper output ([product updates](https://www.trustworthy.com/topics/product-updates)).
5. **The phone, passwords and platform tools.** Moderate evidence: the lockout stories and the gaps in Apple, Willful and 1Password above. A guided step that records the phone passcode location, the 2FA number, and whether Apple Legacy Contact, Google Inactive Account Manager and Bitwarden or LastPass emergency access are set up. No rival does this.
6. **No upsell.** Moderate evidence from complaints. Most rivals earn their money from wills, insurance or bequests. A plain yearly price with no legal or insurance upsell is a trust signal against them.
7. **AI assistant access.** Weak as a differentiator (see above). Useful for helpers and entry.

## Sources

Most sources are linked inline. These are the main ones, grouped.

- **Category history and failure:** [The Digital Beyond 2014](https://www.thedigitalbeyond.com/?p=3633), [The Digital Beyond list](https://www.thedigitalbeyond.com/online-services-list/), [GhostMemo](http://www.ghostmemo.com), [The Next Web on Legacy Locker](https://thenextweb.com/news/digital-death-startup-legacy-locker-acquired-password-management-service-passwordbox), [TechCrunch on PasswordBox](https://techcrunch.com/2015/11/20/passwordbox-to-close-service-to-focus-on-intels-true-key/), [Kneese interview](https://uk.finance.yahoo.com/news/tech-platforms-haven-t-designed-150018880.html), [Hackaday](https://hackaday.com/2026/02/20/ask-hackaday-do-you-have-a-dead-mans-switch), [NBC Connecticut](https://www.nbcconnecticut.com/investigations/nbc-ct-responds/digital-assets-after-death-guilford-widow-needs-court-order-to-get-honeymoon-pictures/3137169/), [Wendy Frew](https://wendyfrew.substack.com/p/our-digital-afterlife), [Bogle Center](https://boglecenter.net/bogleheads-chapter-series-documenting-financial-information-for-surviving-spouse-executor/), [Mumsnet](https://www.mumsnet.com/talk/money-matters/4869755-where-do-you-store-your-financial-information), [The End Game](https://theendgame.substack.com/p/helping-your-heirs-get-whats-theirs), [Fortune 2021](https://fortune.com/2021/07/21/death-tech-funerals-digital-legacy-startup/).
- **Shutdowns and acquisitions:** [Wellthy Lantern notice](https://wellthy.com/lantern), [OPEN MINDS](https://openminds.com/market-intelligence/bulletins/wellthy-raises-25-5-million-acquires-lantern-end-of-life-planning-support-platform/), [FPG buys Cake](https://foundationpartners.com/fpgnews/foundation-partners-group-acquires-cake-to-meet-growing-demand-for-end-of-life-planning-tools-and-resources/), [MORTL on Cake](https://mortl.com/stories/what-happened-to-cake-end-of-life-planning), [EternalVault on Cake](https://eternalvault.app/blog/what-happened-to-cake-end-of-life-planning-alternatives/), [Afternote notice](https://web.archive.org/web/20260411045634/https://afternote.com/), [Everplans new home](https://www.everplans.com/blog/everplans-has-a-new-home), [Fabric app retirement](https://help.meetfabric.com/en/articles/18338050-what-s-happening-with-the-fabric-by-gerber-life-mobile-app), [Coverager on Tomorrow](https://coverager.com/ethos-life-has-a-new-app/), [Farewill](https://en.wikipedia.org/wiki/Farewill), [Bequest](https://en.wikipedia.org/wiki/Bequest_(company)).
- **Pricing pages (checked 2026-12-09):** [Everplans](https://www.everplans.com/pricing), [Trustworthy](https://www.trustworthy.com/pricing), [GoodTrust](https://mygoodtrust.com/pricing), [FinalPeace](https://finalpeace.co), [IronClad](https://www.ironcladfamily.com/plans-and-pricing), [SecureSafe](https://securesafe.com/pricing-personal), [Final Wishes Vault](https://finalwishesvault.com/pricing), [Trust & Will](https://trustandwill.com/pricing), [LegalZoom](https://www.legalzoom.com/personal/estate-planning/compare.html), [Willful](https://www.willful.co/pricing), [WillMaker](https://www.willmaker.com/pricing), [Farewill](https://farewill.com/wills/overview), [Kwil](https://www.kwil.co.uk/), [Gentreo](https://www.gentreo.com/home-b2c), [Atticus](https://www.weareatticus.com/for-families), [Estateably](https://www.estateably.com/pricing), [Bitwarden](https://bitwarden.com/pricing/), [EXIT Life Ready](https://exitlifeready.com/subscription-pricing/).
- **Release and security documentation:** [Everplans 2018](https://www.everplans.com/blog/keep-things-private-until-after-youre-gone), [Everplans security](https://www.everplans.com/security), [Trustworthy legacy](https://help.trustworthy.com/en/articles/11497025), [Trustworthy security](https://www.trustworthy.com/security), [GoodTrust switch](https://support.mygoodtrust.com/support/solutions/articles/66000503696-what-is-the-dead-man-switch-and-how-does-it-work-), [SecureSafe lapse rule](https://help.securesafe.com/faq-data-inheritance-subscription-has-expired), [IronClad FAQ](https://www.ironcladfamily.com/faq), [FinalPeace MCP](https://finalpeace.co/docs/mcp), [Apple Legacy Contact](https://support.apple.com/HT212361), [Google inactive accounts](https://blog.google/technology/safety-security/updating-our-inactive-account-policies/), [Facebook legacy contact](https://www.facebook.com/help/1568013990080948), [1Password Emergency Kit](https://support.1password.com/emergency-kit/), [Bitwarden Emergency Access](https://bitwarden.com/help/emergency-access/), [deadmansswitch.net](https://www.deadmansswitch.net/).
- **Reviews:** Trustpilot pages for [Trustworthy](https://www.trustpilot.com/review/trustworthy.com), [GoodTrust](https://www.trustpilot.com/review/mygoodtrust.com), [Trust & Will](https://www.trustpilot.com/review/trustandwill.com), [LegalZoom](https://www.trustpilot.com/review/www.legalzoom.com), [FreeWill](https://www.trustpilot.com/review/freewill.com), [Willful](https://www.trustpilot.com/review/willful.co), [WillMaker](https://www.trustpilot.com/review/willmaker.com), [Fabric](https://www.trustpilot.com/review/meetfabric.com), [Farewill](https://uk.trustpilot.com/review/farewill.com), [Kwil](https://uk.trustpilot.com/review/kwil.co.uk), [SecureSafe](https://www.trustpilot.com/review/securesafe.com), [Everplans](https://www.trustpilot.com/review/everplans.com); App Store pages for [Everplans](https://apps.apple.com/us/app/everplans/id1590237847), [Trustworthy](https://apps.apple.com/us/app/trustworthy-the-family-os/id1544087640), [Trust & Will](https://apps.apple.com/us/app/trust-will-plan-your-legacy/id6745030762), [SecureSafe](https://apps.apple.com/us/app/securesafe-password-manager/id359102857).
- **AI and MCP:** [Wealth.com MCP](https://developer.wealth.com/mcp), [Wealth.com press](https://www.wealth.com/resources/press/), [Luminary MCP](https://www.withluminary.com/resources/luminary-ai-mcp), [Simply Estate MCP](https://www.pulsemcp.com/servers/estate-planning), [Bitwarden MCP](https://github.com/bitwarden/mcp-server), [Eazewell and LegalZoom](https://www.businesswire.com/news/home/20250617080827/en/Russell-Westbrook-Backed-Eazewell-Partners-With-LegalZoom-to-Reinvent-End-of-Life-Planning-With-AI), [Trustworthy Next](https://www.trustworthy.com/blog/trustworthy-next), [Microsoft Lens retirement](https://support.microsoft.com/office/microsoft-lens-for-ios-fbdca5f4-1b1b-4391-a931-dc1c2582397b).
- **Demographics and surveys:** [Pew chatbot use 2026](https://www.pewresearch.org/short-reads/2026/10/09/why-dont-some-people-use-chatbots/), [Pew ChatGPT 2025](https://www.pewresearch.org/short-reads/2025/06/25/34-of-us-adults-have-used-chatgpt-about-double-the-share-in-2023/), [Pew estate planning 2025](https://www.pewresearch.org/social-trends/2025/11/06/experiences-with-estate-planning-and-discussing-end-of-life-preferences/), [Pew mobile fact sheet](https://www.pewresearch.org/internet/fact-sheet/mobile/), [Caring.com wills survey](https://www.caring.com/caregivers/estate-planning/wills-survey/), [Empathy research](https://www.empathy.com/resources/research/what-we-leave-behind), [CDC deaths](https://www.cdc.gov/nchs/fastats/deaths.htm), [Census 65+](https://www.census.gov/newsroom/press-releases/2025/older-adults-outnumber-children.html), [Cerulli wealth transfer](https://www.cerulli.com/press-releases/cerulli-anticipates-124-trillion-in-wealth-will-transfer-through-2048), [Nokbox](https://www.thenokbox.com/).
