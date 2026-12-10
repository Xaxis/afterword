# Deed signing, state by state

Research document 09. Prepared 2026-12-09. Status: research for review. Not legal advice.

Afterword wants to prepare a quitclaim deed that moves a person's home into their own revocable living trust ("funding the trust"). The person reviews the proposal, signs it before a notary, and records it with the county. The person prepares their own deed with the software's help, as with Nolo or LegalZoom, and Afterword gives no individual legal advice. This document covers what the **signing** needs in each of the 50 states and DC: the notary's certificate of acknowledgment, witnesses, remote online notarization, and when a spouse must sign. The per-state data, including every certificate line by line, is in [data/deed-signing.json](data/deed-signing.json).

**The short version:**

- **Every state records a deed acknowledged before a notary.** Only California demands exact wording ([Civ. Code 1189](https://notary.cdn.sos.ca.gov/forms/notary-handbook-current.pdf), with its boxed notice). Everywhere else the statutory form is "sufficient", "substantially" required, or one choice among others.
- **Three families of short form cover 32 jurisdictions.** 22 use the RULONA form ("This record was acknowledged before me on (date) by (name)"), 7 the older Uniform Recognition of Acknowledgments Act form ("The foregoing instrument was acknowledged before me this (date) by (name)"), and 3 the 1982 uniform act form ("This instrument was acknowledged before me on (date) by (name)"). The other 19 have their own wording, or none.
- **Five states need witnesses on a deed:** Connecticut, Florida, Georgia, Louisiana and South Carolina, two each. The notary may be one in Connecticut and Florida, is one (the "official witness") in Georgia, is never one in Louisiana, and is unverified in South Carolina. Florida also wants each witness's printed name and post office address.
- **A spouse who is not on title often must sign.** 18 states require it for a homestead, the community property states require it for community property, and several more need it in practice to release dower or similar rights.
- **Remote online notarization is legal in most states but not everywhere,** and three states bar it for trust papers. California (until 2030 at the latest), Mississippi and South Carolina have none; Georgia's is unsettled; Alabama has only remote ink signing.
- **Surprises worth designing for.** West Virginia since July 2025 voids a no-consideration quitclaim deed unless the grantee also signs and acknowledges it. Kentucky's deed needs a sworn consideration certificate signed by the grantee too. Arkansas since April 2025 makes a grantor who records their own deed show photo ID. California's notary takes a thumbprint for a deed.

**Method and limits.** Six research passes ran in parallel, one per group of states, then I checked their work. Statute text was downloaded with curl from the official legislature sites and turned into plain text, so wording is copied, not paraphrased by a summarizing tool. I re-read the downloaded text for Florida, Texas, New York, Louisiana, Vermont, Nevada and Missouri and found the forms copied correctly. Some official sites refuse automated reading (California, Alabama, Arkansas and Tennessee publish only through a vendor or a script-driven site; West Virginia's code site did not answer). For those I used the secretary of state's notary handbook, the enrolled bill, a county recorder's page, or a public mirror, and say so in the row. The Uniform Law Commission's enactment map loads by script and could not be read, so RULONA status comes from each statute's own title and text. "check" means not verified; nothing here is filled in from memory.

---

## 1. The certificate of acknowledgment

### 1.1 What the certificate is

The grantor signs the deed and then declares to the notary that the signature is theirs. The notary completes a certificate under the signature. Every state requires an acknowledged deed for recording, or accepts proof by a witness as a rarely used alternative (for example [N.Y. RPL 291](https://www.nysenate.gov/legislation/laws/RPP/291), [Ind. Code 32-21-1-13](https://iga.in.gov/ic/2026/Title_32.html)). Georgia is the exception in form: its deed is "attested" by the notary rather than acknowledged (section 2).

The certificate follows the law of the place where the notary acts, and the recording state accepts it. California, for example, accepts an acknowledgment taken in another place under that place's law ([Civ. Code 1189(b)](https://notary.cdn.sos.ca.gov/forms/notary-handbook-current.pdf)). So the form Afterword prints should match **where the person will sign**, which is almost always the state where the home is.

### 1.2 How the JSON stores a form

Each form is an array of lines as the statute lays them out. Only the blanks for these five items are replaced: `{state}`, `{county}`, `{date}`, `{signers}`, `{notary_name}`. Everything else is kept word for word, including parentheticals such as "(Seal, if any)". Other blanks are `________`. Where the statute prints the state's name ("State of California"), it stays printed. Where the statute splits the date into day, month and year blanks (Arkansas, Louisiana, Maryland, Massachusetts, Michigan, Missouri, New York, Rhode Island, South Dakota, Tennessee, Utah), the line keeps the blanks and has no `{date}`; the notary fills them in on the day anyway. Where a statute prints a caption under a blank ("Date", "Name(s) of individual(s)"), the caption is folded into the placeholder.

### 1.3 Exact wording or substantially similar

- **Exact wording: California only.** "A certificate of acknowledgment taken within this state shall be in the following form", with the consumer notice at the top in an enclosed box ([Notary Public Handbook, quoting Civ. Code 1189](https://notary.cdn.sos.ca.gov/forms/notary-handbook-current.pdf)). The notice reads: "A notary public or other officer completing this certificate verifies only the identity of the individual who signed the document to which this certificate is attached, and not the truthfulness, accuracy, or validity of that document."
- **"Sufficient" short forms.** The RULONA states say their short forms "are sufficient for the purposes indicated, if completed with the information required by" the certificate-content section (for example [RCW 42.45.140](https://app.leg.wa.gov/RCW/default.aspx?cite=42.45.140), [A.R.S. 41-265](https://www.azleg.gov/ars/41/00265.htm)). The older uniform act states add that the forms "may be used" and that their authorization "does not preclude the use of other forms" (for example [Conn. Gen. Stat. 1-62](https://www.cga.ct.gov/current/pub/chap_008.htm), [Ohio R.C. 147.55](https://codes.ohio.gov/ohio-revised-code/section-147.55)).
- **"Substantially" required.** New York's form "must conform substantially" ([RPL 309-a](https://www.nysenate.gov/legislation/laws/RPP/309-A)); Massachusetts notaries use "substantially the following form" ([c. 222, s. 15](https://malegislature.gov/Laws/GeneralLaws/PartIII/TitleI/Chapter222/Section15)); Missouri's notary "shall use a certificate in substantially the following form" ([RSMo 486.750](https://revisor.mo.gov/main/OneSection.aspx?section=486.750)).
- **No set form at all.** Rhode Island's acknowledgment "need not be in any set form" but must express listed ideas ([R.I. Gen. Laws 34-12-1](https://webserver.rilegislature.gov/Statutes/TITLE34/34-12/34-12-1.htm)); Tennessee says "no specific form or wording be required" ([T.C.A. 66-22-114(b), as quoted by CTAS](https://www.knoxcounty.org/clerk/pdfs/NotaryPublicHandbook.pdf)); Michigan has no statutory short form since 2019 and the Secretary of State prescribes one ([MCL 55.285(9)](https://www.legislature.mi.gov/Laws/MCL?objectName=mcl-55-286b)).
- **Fixed content inside a free form.** Florida's form has two boxes, "physical presence" or "online notarization", and asks how the signer was identified ([Fla. Stat. 695.25](http://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0600-0699/0695/Sections/0695.25.html)). A remote notarization certificate must say so in most states, often in the words "This notarial act involved the use of communication technology" (for example [Idaho Code 51-114A](https://legislature.idaho.gov/statutesrules/idstat/Title51/T51CH1/SECT51-114A)).

### 1.4 The form families

**RULONA short form (22):** Arizona, Colorado, Delaware, DC, Idaho, Iowa, Kansas, Maine, Maryland, Minnesota, Mississippi, Montana, New Jersey, New Mexico, North Dakota, Oregon, Pennsylvania, Vermont, Washington, West Virginia, Wisconsin, Wyoming. Washington's, verbatim ([RCW 42.45.140(1)](https://app.leg.wa.gov/RCW/default.aspx?cite=42.45.140)):

```
State of .......
County of .......
This record was acknowledged before me on (date) by (name(s) of individuals).
. . . .
(Signature of notary public)
(Stamp)
. . . .
(Title of office)
My commission expires:
. . . .
(date)
```

States vary the tail: a bracketed "[My commission expires: ____]", "Title of office", a printed-name line. Minnesota keeps "This instrument" for "This record" ([Minn. Stat. 358.66](https://www.revisor.mn.gov/statutes/cite/358.66)). Kansas sets its short forms by Secretary of State rule ([K.S.A. 53-5a17](https://www.ksrevisor.gov/statutes/chapters/ch53/053_005a_0017.html); the form here is from the [Kansas Notary Handbook](https://sos.ks.gov/general-services/notary_public/NotaryHandbook.pdf)). Kentucky (2019) and Rhode Island (2018) rewrote their notary laws along RULONA lines but kept other acknowledgment forms; Indiana's notary law follows RULONA in part without its name.

**Uniform Recognition of Acknowledgments Act short form (7):** Alaska, Connecticut, Kentucky, Nebraska, Ohio, South Carolina, Virginia. Ohio's, verbatim ([R.C. 147.55(A)](https://codes.ohio.gov/ohio-revised-code/section-147.55)): "State of ____ / County of ____ / The foregoing instrument was acknowledged before me this (date) by (name of person acknowledging). / (Signature of person taking acknowledgment) / (Title or rank)". Alaska has no counties, so its venue line is "________ Judicial District (or County of ________ or Municipality of ________)" ([AS 09.63.100](https://www.akleg.gov/basis/statutes.asp?media=print&secStart=09.63.010&secEnd=09.63.130)). Illinois, Colorado and Utah also keep this form as an alternative.

**1982 Uniform Law on Notarial Acts short form (3):** Nevada, New Hampshire, Oklahoma: "This instrument was acknowledged before me on (date) by (name(s) of person(s))", then "(Signature of notarial officer)", "(Seal, if any)", "Title (and Rank)" ([NRS 240.166](https://www.leg.state.nv.us/NRS/NRS-240.html)). Texas's short form has the same body with "State of Texas" printed ([CPRC 121.008](https://tcss.legis.texas.gov/resources/CP/htm/CP.121.htm)).

**Their own wording (19):** Alabama (check), Arkansas, California, Florida, Hawaii, Illinois, Indiana, Louisiana, Massachusetts, Michigan, Missouri, New York, North Carolina, Rhode Island, South Dakota, Tennessee, Texas, Utah; and Georgia, which has no statutory certificate. Each is in the appendix.

### 1.5 Per-state summary

"Spouse must sign" means a spouse who is not on title. "Remote" is remote online notarization, the year of the law, and whether the recorder "shall" or "may" take a remote deed (usually as a paper copy the notary certifies). Each cell links to its source.

| State | Form | Certificate | Witnesses | Spouse must sign | Remote |
|---|---|---|---|---|---|
| Alabama | check | [Ala. Code 35-4-29 (check)](https://alaleg.gov/code-of-alabama?section=35-4-29) | check | check | [Remote ink only](https://arc-sos.state.al.us/ucp/L2121895.AI1.pdf) |
| Alaska | URAA | [AS 09.63.100(a)(1)](https://www.akleg.gov/basis/statutes.asp?media=print&secStart=09.63.010&secEnd=09.63.130) | [0](https://www.akleg.gov/basis/statutes.asp?media=print&secStart=34.15.010&secEnd=34.15.160) | [Yes, family home](https://www.akleg.gov/basis/statutes.asp?media=print&secStart=34.15.010&secEnd=34.15.160) | [Yes; recorder may](https://www.akleg.gov/basis/statutes.asp?media=print&secStart=44.50.010&secEnd=44.50.200) |
| Arizona | RULONA | [A.R.S. 41-265(1)](https://www.azleg.gov/ars/41/00265.htm) | [0](https://www.azleg.gov/ars/33/00401.htm) | [Yes, community property](https://www.azleg.gov/ars/33/00452.htm) | [Yes; recorder shall](https://www.azleg.gov/ars/41/00263.htm) |
| Arkansas | Own | [SoS suggested form](https://www.sos.arkansas.gov/uploads/Affidavit_Acknowledgement.pdf) | [0](https://media.ark.org/pulaskiclerk/RERecordingRequirementsStatute-1.pdf) | check | [Yes (2021); paper copy suffices](https://arkleg.state.ar.us/Home/FTPDocument?path=%2FACTS%2F2021R%2FPublic%2FACT1047.pdf) |
| California | Own, exact | [Civ. Code 1189(a)(1)](https://notary.cdn.sos.ca.gov/forms/notary-handbook-current.pdf) | [0](https://california.public.law/codes/ca_gov't_code_section_27287) | [Yes, community property](https://california.public.law/codes/ca_fam_code_section_1102) | [No, until 2030 at the latest](https://notary.cdn.sos.ca.gov/forms/notary-handbook-current.pdf) |
| Colorado | RULONA | [C.R.S. 24-21-516(1)(a)](https://www.coloradosos.gov/pubs/info_center/laws/RULONA.pdf) | [0](https://colorado.public.law/statutes/crs_38-35-101) | [Only if homestead recorded](https://colorado.public.law/statutes/crs_38-41-202) | [Yes (2020), electronic records only](https://www.coloradosos.gov/pubs/notary/FAQ/remote.html) |
| Connecticut | URAA | [C.G.S. 1-62(1)](https://www.cga.ct.gov/current/pub/chap_008.htm) | [2; notary may be one](https://www.cga.ct.gov/current/pub/chap_821.htm) | [No](https://www.cga.ct.gov/current/pub/chap_815e.htm) | [Yes (2023); not for trusts or closings](https://www.cga.ct.gov/current/pub/chap_033.htm) |
| Delaware | RULONA | [29 Del. C. 4329(1)](https://delcode.delaware.gov/title29/c043/sc02/index.html) | [0](https://delcode.delaware.gov/title25/c001/sc02/index.html) | [No rule found](https://delcode.delaware.gov/title12/c005/index.html) | [Yes (2023); recorder may](https://delcode.delaware.gov/title29/c043/sc02/index.html) |
| District of Columbia | RULONA | [D.C. Code 1-1231.15(1)](https://code.dccouncil.gov/us/dc/council/code/sections/1-1231.15) | [0](https://code.dccouncil.gov/us/dc/council/code/sections/42-401) | [No rule found](https://code.dccouncil.gov/us/dc/council/code/sections/19-102) | [Yes (2022); recorder may](https://code.dccouncil.gov/us/dc/council/code/sections/1-1231.13a) |
| Florida | Own | [Fla. Stat. 695.25(1)](http://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0600-0699/0695/Sections/0695.25.html) | [2; notary may be one](http://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0600-0699/0689/Sections/0689.01.html) | [Yes, homestead](http://www.leg.state.fl.us/statutes/index.cfm?submenu=3) | [Yes (2020); clerk records certified printout](http://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0600-0699/0695/Sections/0695.28.html) |
| Georgia | None (attested) | [O.C.G.A. 44-5-30](https://law.resource.org/pub/us/code/ga/gov.ga.ocga.2019.08.21.release.73.zip) | [2; notary is the official one](https://law.resource.org/pub/us/code/ga/gov.ga.ocga.2019.08.21.release.73.zip) | [No rule found](https://law.resource.org/pub/us/code/ga/gov.ga.ocga.2019.08.21.release.73.zip) | [check (2026 bills)](https://www.legis.ga.gov/api/legislation/document/20252026/247222) |
| Hawaii | Own | [HRS 502-41](https://data.capitol.hawaii.gov/hrscurrent/Vol12_Ch0501-0588/HRS0502/HRS_0502-0041.htm) | [0](https://data.capitol.hawaii.gov/hrscurrent/Vol12_Ch0501-0588/HRS0502/HRS_0502-0041.htm) | [No rule found](https://data.capitol.hawaii.gov/hrscurrent/Vol12_Ch0501-0588/HRS0533/HRS_0533-.htm) | [Yes (2020); bureau may](https://data.capitol.hawaii.gov/hrscurrent/Vol10_Ch0436-0474/HRS0456/HRS_0456-0023.htm) |
| Idaho | RULONA | [Idaho Code 51-116(1)](https://legislature.idaho.gov/statutesrules/idstat/Title51/T51CH1/SECT51-116) | [0](https://legislature.idaho.gov/statutesrules/idstat/Title55/T55CH6/SECT55-601) | [Yes, community property](https://legislature.idaho.gov/statutesrules/idstat/Title32/T32CH9/SECT32-912) | [Yes (2020); recorder shall](https://legislature.idaho.gov/statutesrules/idstat/Title51/T51CH1/SECT51-114A) |
| Illinois | Own | [765 ILCS 5/26](https://ftp.ilga.gov/ILCS/Ch%200765/Act%200005/076500050K26.html) | [0](https://ftp.ilga.gov/ILCS/Ch%200765/Act%200005/076500050K20.html) | [Yes, to release homestead](https://ftp.ilga.gov/ILCS/Ch%200735/Act%200005/073500050K12-904.html) | [Yes (2023); recorder shall](https://ftp.ilga.gov/ILCS/Ch%200005/Act%200312/000503120K6-102.5.html) |
| Indiana | Own | [IC 32-21-2-7(a)(3)](https://iga.in.gov/ic/2026/Title_32.html) | [0](https://iga.in.gov/ic/2026/Title_32.html) | [No rule found](https://iga.in.gov/ic/2025/Title_29.html) | [Yes (2020); recorder shall](https://iga.in.gov/ic/2026/Title_33.html) |
| Iowa | RULONA | [Iowa Code 9B.16(1)](https://www.legis.iowa.gov/docs/code/9B.16.pdf) | [0](https://www.legis.iowa.gov/docs/code/558.20.pdf) | [Yes, homestead](https://www.legis.iowa.gov/docs/code/561.13.pdf) | [Yes (2020); recorder may](https://www.legis.iowa.gov/docs/code/9B.14A.pdf) |
| Kansas | RULONA | [K.S.A. 53-5a17 (handbook)](https://sos.ks.gov/general-services/notary_public/NotaryHandbook.pdf) | [0](https://www.ksrevisor.gov/statutes/chapters/ch58/058_022_0009.html) | [Yes, homestead](https://www.ksrevisor.gov/kanconst/093_015_0009.html) | [Yes (2022); register may](https://www.ksrevisor.gov/statutes/chapters/ch53/053_005a_0015.html) |
| Kentucky | URAA | [KRS 423.160(1)](https://apps.legislature.ky.gov/law/statutes/statute.aspx?id=18237) | [0](https://apps.legislature.ky.gov/law/statutes/statute.aspx?id=35592) | [In practice (dower, curtesy)](https://apps.legislature.ky.gov/law/statutes/statute.aspx?id=57666) | [Yes (2020); clerk shall](https://apps.legislature.ky.gov/law/statutes/statute.aspx?id=49520) |
| Louisiana | Own | [La. R.S. 35:511(1)](https://legis.la.gov/legis/LawPrint.aspx?d=92667) | [2 plus the notary](https://legis.la.gov/legis/LawPrint.aspx?d=109075) | [Yes, community property](https://legis.la.gov/legis/LawPrint.aspx?d=109417) | [Yes (2022); not for trust instruments](https://legis.la.gov/legis/LawPrint.aspx?d=1187597) |
| Maine | RULONA | [4 M.R.S. 1917(1)](https://legislature.maine.gov/statutes/4/title4sec1917.html) | [0](https://legislature.maine.gov/statutes/33/title33sec203.html) | [No rule found](https://legislature.maine.gov/statutes/18-C/title18-Csec2-111.html) | [Yes (2023); register may](https://legislature.maine.gov/statutes/4/title4sec1915.html) |
| Maryland | RULONA | [State Gov't 18-216(b)](https://mgaleg.maryland.gov/mgawebsite/Laws/StatuteText?article=gsg&section=18-216&enactments=false) | [0](https://mgaleg.maryland.gov/mgawebsite/Laws/StatuteText?article=grp&section=4-101&enactments=false) | [No rule found](https://mgaleg.maryland.gov/mgawebsite/Laws/StatuteText?article=get&section=3-202&enactments=false) | [Yes (2020); clerk shall](https://mgaleg.maryland.gov/mgawebsite/Laws/StatuteText?article=gsg&section=18-214&enactments=false) |
| Massachusetts | Own | [c. 222, s. 15(b)](https://malegislature.gov/Laws/GeneralLaws/PartIII/TitleI/Chapter222/Section15) | [0](https://malegislature.gov/Laws/GeneralLaws/PartII/TitleI/Chapter183/Section29) | [In practice (homestead)](https://malegislature.gov/Laws/GeneralLaws/PartII/TitleI/Chapter188/Section10) | [Yes (2024); attorney notary for home closings](https://malegislature.gov/Laws/GeneralLaws/PartIII/TitleI/Chapter222/Section28) |
| Michigan | Own (SoS) | [MCL 55.285(9), SoS example](https://www.michigan.gov/sos/-/media/Project/Websites/sos/Notary/Acknowledgement.pdf?rev=971b55c8f4274f49af05a3687ce8694d&hash=DB1A8245455B9F92F0D06116474EF988) | [0](https://www.legislature.mi.gov/Laws/MCL?objectName=mcl-565-8) | [No rule found](https://www.legislature.mi.gov/Laws/MCL?objectName=mcl-558-30) | [Yes (2018); register may](https://www.legislature.mi.gov/Laws/MCL?objectName=mcl-55-286b) |
| Minnesota | RULONA | [Minn. Stat. 358.66(a)(1)](https://www.revisor.mn.gov/statutes/cite/358.66) | [0](https://www.revisor.mn.gov/statutes/cite/507.24) | [Yes, homestead](https://www.revisor.mn.gov/statutes/cite/507.02) | [Yes (2019); recorder shall](https://www.revisor.mn.gov/statutes/cite/358.645) |
| Mississippi | RULONA | [Miss. Code 89-3-7(2)(a)](https://billstatus.ls.state.ms.us/documents/2020/pdf/HB/1100-1199/HB1156SG.pdf) | [0](https://billstatus.ls.state.ms.us/documents/2020/pdf/HB/1100-1199/HB1156SG.pdf) | [Yes, homestead](https://billstatus.ls.state.ms.us/documents/2018/pdf/HB/1300-1399/HB1308IN.pdf) | [No](https://billstatus.ls.state.ms.us/2025/pdf/history/HB/HB1154.xml) |
| Missouri | Own | [RSMo 486.750](https://revisor.mo.gov/main/OneSection.aspx?section=486.750) | [0](https://revisor.mo.gov/main/OneSection.aspx?section=442.130) | [In practice (marital rights)](https://revisor.mo.gov/main/OneSection.aspx?section=474.150) | [Yes (2020); recorder may e-record](https://revisor.mo.gov/main/OneSection.aspx?section=486.1140) |
| Montana | RULONA | [Mont. Code 1-5-610(1)](https://leg.mt.gov/bills/mca/title_0010/chapter_0050/part_0060/section_0100/0010-0050-0060-0100.html) | [0](https://leg.mt.gov/bills/mca/title_0700/chapter_0210/part_0020/section_0030/0700-0210-0020-0030.html) | [Yes, declared homestead](https://leg.mt.gov/bills/mca/title_0700/chapter_0320/part_0030/section_0010/0700-0320-0030-0010.html) | [Yes (2019); clerk shall](https://leg.mt.gov/bills/mca/title_0010/chapter_0050/part_0060/section_0030/0010-0050-0060-0030.html) |
| Nebraska | URAA | [Neb. Rev. Stat. 64-206(1)](https://nebraskalegislature.gov/laws/statutes.php?statute=64-206) | [0](https://nebraskalegislature.gov/laws/statutes.php?statute=76-211) | [Yes, homestead](https://nebraskalegislature.gov/laws/statutes.php?statute=40-104) | [Yes (2020); recorder: check](https://nebraskalegislature.gov/laws/statutes.php?statute=64-418) |
| Nevada | ULONA 1982 | [NRS 240.166](https://www.leg.state.nv.us/NRS/NRS-240.html) | [0](https://www.leg.state.nv.us/NRS/NRS-111.html) | [Yes, community property](https://www.leg.state.nv.us/NRS/NRS-123.html) | [Yes; e-recording where county elects](https://www.leg.state.nv.us/NRS/NRS-240.html) |
| New Hampshire | ULONA 1982 | [RSA 456-B:8, I](https://www.gencourt.state.nh.us/rsa/html/XLII/456-B/456-B-mrg.htm) | [0](https://www.gencourt.state.nh.us/rsa/html/XLVIII/477/477-mrg.htm) | [Yes, homestead](https://www.gencourt.state.nh.us/rsa/html/XLIX/480/480-mrg.htm) | [Yes (2022); registry: check](https://www.gencourt.state.nh.us/rsa/html/XLII/456-B/456-B-mrg.htm) |
| New Jersey | RULONA | [N.J.S.A. 52:7-10.12(a)](https://lis.njleg.state.nj.us/nxt/gateway.dll/statutes/1/46893/47088?f=templates$fn=document-frame.htm$3.0$vid=Publish:10.1048/Enu) | [0](https://lis.njleg.state.nj.us/nxt/gateway.dll/statutes/1/44323/44838?f=templates$fn=document-frame.htm$3.0$vid=Publish:10.1048/Enu) | [In practice (joint possession)](https://lis.njleg.state.nj.us/nxt/gateway.dll/statutes/1/3736/4466?f=templates$fn=document-frame.htm$3.0$vid=Publish:10.1048/Enu) | [Yes (2021); county: check](https://pub.njleg.gov/bills/2020/PL21/179_.PDF) |
| New Mexico | RULONA | [NMSA 14-14A-15(A)](https://nmonesource.com/nmos/nmsa/en/4383/1/document.do) | [0](https://nmonesource.com/nmos/nmsa/en/4408/1/document.do) | [Yes, community property](https://nmonesource.com/nmos/nmsa/en/4375/1/document.do) | [Yes (2022); county: check](https://nmonesource.com/nmos/nmsa/en/4383/1/document.do) |
| New York | Own | [RPL 309-a(1)](https://www.nysenate.gov/legislation/laws/RPP/309-A) | [0](https://www.nysenate.gov/legislation/laws/RPP/291) | [No rule found](https://www.nysenate.gov/legislation/laws/RPP/190) | [Yes; clerk shall](https://www.nysenate.gov/legislation/laws/EXC/135-C) |
| North Carolina | Own | [G.S. 10B-41(a)](https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/BySection/Chapter_10B/GS_10B-41.html) | [0](https://www.ncleg.gov/EnactedLegislation/Statutes/PDF/BySection/Chapter_47/GS_47-14.pdf) | [In practice (elective life estate)](https://www.ncleg.gov/EnactedLegislation/Statutes/PDF/BySection/Chapter_39/GS_39-7.pdf) | [Yes (2024); not for trust instruments](https://www.ncleg.gov/EnactedLegislation/Statutes/PDF/ByChapter/Chapter_10B.pdf) |
| North Dakota | RULONA | [N.D.C.C. 44-06.1-19(1)](https://www.ndlegis.gov/cencode/t44c06-1.pdf) | [0](https://www.ndlegis.gov/cencode/t47c19.pdf) | [Yes, homestead](https://www.ndlegis.gov/cencode/t47c18.pdf) | [Yes; recorder: check](https://www.ndlegis.gov/cencode/t44c06-1.pdf) |
| Ohio | URAA | [R.C. 147.55(A)](https://codes.ohio.gov/ohio-revised-code/section-147.55) | [0](https://codes.ohio.gov/ohio-revised-code/section-5301.01) | [In practice (dower)](https://codes.ohio.gov/ohio-revised-code/section-2103.02) | [Yes (2019); recorder shall](https://codes.ohio.gov/ohio-revised-code/section-147.591) |
| Oklahoma | ULONA 1982 | [49 O.S. 119(1)](https://www.oscn.net/applications/oscn/DeliverDocument.asp?CiteID=80037) | [0](https://www.oscn.net/applications/oscn/DeliverDocument.asp?CiteID=66325) | [Yes, homestead](https://www.oscn.net/applications/oscn/DeliverDocument.asp?CiteID=66327) | [Yes (2020); paper copy suffices](https://www.oscn.net/applications/oscn/DeliverDocument.asp?CiteID=484517) |
| Oregon | RULONA | [ORS 194.285(1)](https://www.oregonlegislature.gov/bills_laws/ors/ors194.html) | [0](https://www.oregonlegislature.gov/bills_laws/ors/ors093.html) | [No rule found](https://www.oregonlegislature.gov/bills_laws/ors/ors112.html) | [Yes (2020); clerk may](https://www.oregonlegislature.gov/bills_laws/ors/ors194.html) |
| Pennsylvania | RULONA | [57 Pa.C.S. 316(1)](https://www.palegis.us/statutes/consolidated/view-statute?txtType=PDF&ttl=57&div=0&chpt=003.&subchpt=000.) | [0](https://www.phila.gov/records/DocumentRecording/Deeds.html) | [No rule found](https://www.palegis.us/statutes/consolidated/view-statute?txtType=PDF&ttl=20&div=0&chpt=021.&subchpt=000.) | [Yes (2020); recorder may](https://www.palegis.us/statutes/consolidated/view-statute?txtType=PDF&ttl=57&div=0&chpt=003.&subchpt=000.) |
| Rhode Island | Own (Dept. of State) | [Standards 3(f)(i); G.L. 34-12-1](https://docs.sos.ri.gov/documents/BusinessServices/notary-standards-of-conduct-for-notaries-amended.pdf) | [0](https://webserver.rilegislature.gov/Statutes/TITLE34/34-11/34-11-1.htm) | [No rule found](https://webserver.rilegislature.gov/Statutes/TITLE33/33-25/33-25-2.htm) | [Yes (2022); may e-record](https://webserver.rilegislature.gov/Statutes/TITLE42/42-30.1/42-30.1-12.1.htm) |
| South Carolina | URAA | [S.C. Code 26-3-70(1)](https://www.scstatehouse.gov/code/t26c003.php) | [2; notary as one: check](https://www.scstatehouse.gov/code/t27c007.php) | [No rule found](https://www.scstatehouse.gov/code/t15c041.php) | [No](https://www.scstatehouse.gov/code/t26c002.php) |
| South Dakota | Own | [SDCL 18-5-8](https://sdlegislature.gov/api/Statutes/18-5-8.html) | [0](https://sdlegislature.gov/api/Statutes/43-28-8.html) | [Yes, homestead](https://sdlegislature.gov/api/Statutes/43-31-17.html) | [Yes (2024); register shall](https://sdlegislature.gov/api/Statutes/18-1-11.2.html) |
| Tennessee | Own | [T.C.A. 66-22-114 (CTAS)](https://www.knoxcounty.org/clerk/pdfs/NotaryPublicHandbook.pdf) | [0](https://register.shelby.tn.us/filing-guidelines) | check | [Yes (2019); county practice varies](https://sos.tn.gov/businesses/guides/how-to-become-an-online-notary-public) |
| Texas | Own | [CPRC 121.008(b)(1)](https://tcss.legis.texas.gov/resources/CP/htm/CP.121.htm) | [0](https://tcss.legis.texas.gov/resources/PR/htm/PR.12.htm) | [Yes, homestead](https://tcss.legis.texas.gov/resources/FA/htm/FA.5.htm) | [Yes (2018); clerk shall](https://tcss.legis.texas.gov/resources/GV/htm/GV.406.htm) |
| Utah | Own | [Utah Code 46-1-6.5(3)](https://le.utah.gov/xcode/Title46/Chapter1/C46-1-S6.5_2019051420191101.html) | [0](https://le.utah.gov/xcode/Title57/Chapter3/C57-3-S101_2025110620251206.html) | [No rule found](https://le.utah.gov/xcode/Title75/Chapter2/C75-2-S112_1800010118000101.html) | [Yes (2019); e-recording](https://le.utah.gov/xcode/Title46/Chapter1/C46-1-S3.6_2026050620260506.html) |
| Vermont | RULONA | [26 V.S.A. 5368(1)](https://legislature.vermont.gov/statutes/fullchapter/26/103) | [0](https://legislature.vermont.gov/statutes/section/27/005/00341) | [Yes, homestead](https://legislature.vermont.gov/statutes/section/27/003/00141) | [Yes (2022); recorder may](https://legislature.vermont.gov/statutes/fullchapter/26/103) |
| Virginia | URAA | [Va. Code 55.1-621(1)](https://law.lis.virginia.gov/vacodefull/title55.1/chapter6/) | [0](https://law.lis.virginia.gov/vacodefull/title55.1/chapter6/) | [No rule found](https://law.lis.virginia.gov/vacodefull/title55.1/chapter1/) | [Yes (2011); copy certified by submitter](https://law.lis.virginia.gov/vacode/title17.1/chapter2/section17.1-223/) |
| Washington | RULONA | [RCW 42.45.140(1)](https://app.leg.wa.gov/RCW/default.aspx?cite=42.45.140) | [0](https://app.leg.wa.gov/RCW/default.aspx?cite=64.04&full=true) | [Yes, community property and homestead](https://app.leg.wa.gov/RCW/default.aspx?cite=26.16.030) | [Yes (2020), electronic records only until 2027](https://app.leg.wa.gov/RCW/default.aspx?cite=42.45&full=true) |
| West Virginia | RULONA | [W. Va. Code 39-4-16](https://www.wvlegislature.gov/Bill_Text_HTML/2014_SESSIONS/RS/bills/HB4012%20SUB%20ENR.pdf) | [0](https://www.wvlegislature.gov/Bill_Text_HTML/2025_SESSIONS/RS/bills/sb102%20sub1%20enr.pdf) | check | [Yes per SoS; details check](https://sos.wv.gov/licensing/notary-public/e-notarization-electronic-notarization) |
| Wisconsin | RULONA | [Wis. Stat. 140.16(1)](https://docs.legis.wisconsin.gov/document/statutes/140.16) | [0](https://docs.legis.wisconsin.gov/document/statutes/706.05) | [Yes, homestead](https://docs.legis.wisconsin.gov/document/statutes/706.02) | [Yes (2020); register may](https://docs.legis.wisconsin.gov/document/statutes/140.145) |
| Wyoming | RULONA | [W.S. 32-3-115(a)(i)](https://wyoleg.gov/statutes/compress/title32.pdf) | [0](https://wyoleg.gov/statutes/compress/title34.pdf) | [Yes, homestead](https://wyoleg.gov/statutes/compress/title34.pdf) | [Yes (2021); recorder may](https://wyoleg.gov/statutes/compress/title32.pdf) |

## 2. Witnesses

### 2.1 The five witness states

| State | Rule | Notary as a witness | Form details |
|---|---|---|---|
| Connecticut | Conveyances must be "attested to by two witnesses with their own hands" ([C.G.S. 47-5(a)(4)](https://www.cga.ct.gov/current/pub/chap_821.htm)). A deed lacking them has been held invalid (annotation to 47-5). | **Yes.** "Persons who only witness the signing of a document are not considered to be signatories and, therefore, may also perform notarial acts in connection with documents they have witnessed" ([Notary Public Manual, Rev. 2026-1, s. 4.16](https://portal.ct.gov/-/media/sots/business-services/notary/state_of_connecticut_notary_public_manual_rev2023)). | Statutory deed forms end "Witnessed by:" with two lines; the deed also gives the grantee's mailing address (47-5(b)). |
| Florida | Signed "in the presence of two subscribing witnesses" ([Fla. Stat. 689.01(1)](http://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0600-0699/0689/Sections/0689.01.html)). | **Yes,** "providing that the document does not require the notarization of the witnesses' signatures, the notary may be one of the two subscribing witnesses" ([Governor's notary FAQ](https://www.flgov.com/eog/sites/default/files/notary/notary-faq.pdf), citing *Walker v. City of Jacksonville*, 360 So. 2d 52). | Each witness's name printed, typed or stamped under the signature with the witness's post office address ([695.26](http://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0600-0699/0695/Sections/0695.26.html)); a 3 by 3 inch blank top right of page one. Witnesses may appear by audio-video in an online notarization (689.01(2)). |
| Georgia | "Signed by the maker, attested by an officer as provided in Code Section 44-2-15, and attested by one other witness" (O.C.G.A. 44-5-30, [2019 official code release](https://law.resource.org/pub/us/code/ga/gov.ga.ocga.2019.08.21.release.73.zip)). | **The notary is the official witness** and may not also be the unofficial one: to "Can I sign as a witness in addition to acting as a notary on a document?" the clerks' authority answers "No" ([GSCCCA](https://www.gsccca.org/notary-and-apostilles/notaries/georgia-notary-law)). | No date is needed in the notary's attestation of a real property instrument (45-17-8.1(b)). The return name and address go at the top of page one (44-2-14(b)). |
| Louisiana | A transfer of immovables is an authentic act (before a notary and two witnesses, [C.C. 1833](https://legis.la.gov/legis/LawPrint.aspx?d=109075)) or an act under private signature acknowledged before a notary "in the presence of two witnesses" (C.C. 1836). | **No.** The two witnesses are in addition to the notary; the notary may be a witness only for an instrument signed outside Louisiana (R.S. 13:3720). | Printed names of witnesses and notary under their signatures, parties' full names and mailing addresses, the notary's ID or bar number ([R.S. 35:12](https://legis.la.gov/legis/LawPrint.aspx?d=92667)). A trust holding immovables also needs the trust or an extract of it recorded in the parish (R.S. 9:2092). |
| South Carolina | Valid "if it shall be executed in the presence of and be subscribed by two or more credible witnesses" ([S.C. Code 27-7-10](https://www.scstatehouse.gov/code/t27c007.php)). To record, one witness swears an affidavit ("probate") before an officer, or the grantor acknowledges (30-5-30). | **check.** No statute or official page read says. The probate witness cannot be the officer who takes the oath, and the [Greenville County probate form](https://greenvillecountysc.gov/ROD/pdf/SCProbate.pdf) has the witness swear that "(s)he, with the other witness subscribed above, witnessed the execution thereof." | The Secretary of State's manual says "an attorney must conduct all real estate and mortgage loan closings" ([Notary Public Reference Manual](https://www.sos.sc.gov/sites/sos/files/Documents/Mail%20In%20Service/Notaries/Notary%20Public%20Reference%20Manual%202023.pdf)); a legal check is needed before offering self-prepared deeds there. |

### 2.2 Everywhere else: no witnesses

The other 45 jurisdictions need no witness on an acknowledged deed (Alabama is unverified). Some recording statutes still allow "proof" by a subscribing witness instead of an acknowledgment, which is a different thing. A few still print witness lines in their statutory deed forms without requiring them ([25 Del. C. 121](https://delcode.delaware.gov/title25/c001/sc02/index.html)). Wisconsin says no instrument "shall be denied acceptance for record because of the absence of venue, seals, witnesses or other matter of form" ([Wis. Stat. 706.05(6)](https://docs.legis.wisconsin.gov/document/statutes/706.05)).

**States that dropped a witness rule.** Michigan on March 4, 2002 ([MCL 565.8](https://www.legislature.mi.gov/Laws/MCL?objectName=mcl-565-8)); Ohio on February 1, 2002 ([R.C. 5301.01](https://codes.ohio.gov/ohio-revised-code/section-5301.01)); New Hampshire on August 15, 1981 ([RSA 477:3](https://www.gencourt.state.nh.us/rsa/html/XLVIII/477/477-mrg.htm)); Vermont in 2004 ([27 V.S.A. 341](https://legislature.vermont.gov/statutes/section/27/005/00341)); Alaska long ago (its statute validates deeds made before March 12, 1953 "without two witnesses", [AS 34.15.150](https://www.akleg.gov/basis/statutes.asp?media=print&secStart=34.15.010&secEnd=34.15.160)); Minnesota apparently in 1973. Georgia went from "at least two witnesses" to one official and one unofficial in 2015. Old deeds in these states may show witness lines; new ones do not need them.

## 3. Remote online notarization

Most states now let a notary take an acknowledgment from a person on video, with identity proofing and a recording kept for years. The column "Remote" in section 1.5 has each state's law. What matters for Afterword:

- **No remote online notarization:** California, until the Secretary of State certifies its system or January 1, 2030, whichever is earlier ([Notary Public Handbook](https://notary.cdn.sos.ca.gov/forms/notary-handbook-current.pdf)); Mississippi, where bills died in 2022, 2024 and 2025 ([HB 1154 history](https://billstatus.ls.state.ms.us/2025/pdf/history/HB/HB1154.xml)); South Carolina, whose electronic notary law needs the signer "in person" ([S.C. Code 26-2](https://www.scstatehouse.gov/code/t26c002.php)). Alabama allows only remote ink signing, with the wet-signed paper going to the notary ([Ala. Code 36-20-73.1](https://arc-sos.state.al.us/ucp/L2121895.AI1.pdf)). Georgia's code as read has none; 2026 bills would add it ([SB 8 substitute](https://www.legis.ga.gov/api/legislation/document/20252026/247222)), but SB 8 is not on the [Governor's 2026 signed list](https://gov.georgia.gov/executive-action/legislation/signed-legislation/2026), so its status is check.
- **Barred for trust papers.** Connecticut's remote notarization excludes "a will, codicil, trust or trust instrument" and a "real estate closing" ([C.G.S. 3-95b(i)](https://www.cga.ct.gov/current/pub/chap_033.htm)). Louisiana's excludes trust instruments and acknowledgments of them, and cannot make an authentic act ([R.S. 35:623](https://legis.la.gov/legis/LawPrint.aspx?d=1187597)). North Carolina's excludes revocable or irrevocable trusts other than a certification of trust ([G.S. 10B-134.3(c)(2)](https://www.ncleg.gov/EnactedLegislation/Statutes/PDF/ByChapter/Chapter_10B.pdf)). Whether a deed into a trust counts as a "trust instrument" is not settled in the sources read.
- **Attorney involvement.** Massachusetts lets only an attorney notary, or a notary the closing attorney supervises, notarize remotely at a closing on a 1 to 4 family home ([c. 222, s. 28(o)](https://malegislature.gov/Laws/GeneralLaws/PartIII/TitleI/Chapter222/Section28)).
- **Recorders.** Recorders take remote deeds by electronic recording, or as a paper copy the notary certifies. Many statutes say the recorder "shall" accept the certified paper copy (Arizona, Idaho, Illinois, Indiana, Kentucky, Maryland, Minnesota, Montana, New York, Ohio, South Dakota, Texas); others say "may" (Alaska, Delaware, DC, Iowa, Kansas, Maine, Oregon, Pennsylvania, Vermont, Wisconsin, Wyoming). Virginia wants the copy certified by the submitter, not the notary ([Va. Code 17.1-223(C)](https://law.lis.virginia.gov/vacode/title17.1/chapter2/section17.1-223/)). Nebraska, New Hampshire, New Jersey, New Mexico, North Dakota and West Virginia are check.

A deed signed in person in front of a local notary works in every state. Remote signing is an option to add later, state by state.

## 4. When a spouse must sign

Even when only one spouse holds title, many states make the other spouse sign a deed of the family home. The sources read rarely speak to a deed into the owner's own revocable trust; where they do, it is noted.

- **Homestead states (the spouse signs a deed of the home):** Alaska ([AS 34.15.010(b)](https://www.akleg.gov/basis/statutes.asp?media=print&secStart=34.15.010&secEnd=34.15.160)), Florida ([Const. art. X, s. 4(c)](http://www.leg.state.fl.us/statutes/index.cfm?submenu=3)), Illinois ([735 ILCS 5/12-904](https://ftp.ilga.gov/ILCS/Ch%200735/Act%200005/073500050K12-904.html)), Iowa ([561.13](https://www.legis.iowa.gov/docs/code/561.13.pdf)), Kansas ([Const. art. 15, s. 9](https://www.ksrevisor.gov/kanconst/093_015_0009.html)), Minnesota ([507.02](https://www.revisor.mn.gov/statutes/cite/507.02)), Mississippi (89-1-29, [read in a 2018 bill](https://billstatus.ls.state.ms.us/documents/2018/pdf/HB/1300-1399/HB1308IN.pdf)), Montana for a declared homestead ([70-32-301](https://leg.mt.gov/bills/mca/title_0700/chapter_0320/part_0030/section_0010/0700-0320-0030-0010.html)), Nebraska ([40-104](https://nebraskalegislature.gov/laws/statutes.php?statute=40-104)), New Hampshire ([RSA 480:5-a](https://www.gencourt.state.nh.us/rsa/html/XLIX/480/480-mrg.htm)), North Dakota ([47-18-05](https://www.ndlegis.gov/cencode/t47c18.pdf)), Oklahoma ([16 O.S. 4](https://www.oscn.net/applications/oscn/DeliverDocument.asp?CiteID=66327)), South Dakota ([43-31-17](https://sdlegislature.gov/api/Statutes/43-31-17.html)), Texas ([Fam. Code 5.001](https://tcss.legis.texas.gov/resources/FA/htm/FA.5.htm)), Vermont ([27 V.S.A. 141](https://legislature.vermont.gov/statutes/section/27/003/00141)), Washington ([RCW 6.13.060](https://app.leg.wa.gov/RCW/default.aspx?cite=6.13.060)), Wisconsin ([706.02(1)(f)](https://docs.legis.wisconsin.gov/document/statutes/706.02)), Wyoming, with a release of homestead clause in the deed ([34-2-121](https://wyoleg.gov/statutes/compress/title34.pdf)). Colorado only if a homestead was recorded ([38-41-202](https://colorado.public.law/statutes/crs_38-41-202)).
- **Community property states (both spouses join for community property):** Arizona ([33-452](https://www.azleg.gov/ars/33/00452.htm)), California ([Fam. Code 1102](https://california.public.law/codes/ca_fam_code_section_1102)), Idaho ([32-912](https://legislature.idaho.gov/statutesrules/idstat/Title32/T32CH9/SECT32-912)), Louisiana ([C.C. 2347](https://legis.la.gov/legis/LawPrint.aspx?d=109417)), Nevada ([NRS 123.230](https://www.leg.state.nv.us/NRS/NRS-123.html)), New Mexico ([40-3-13](https://nmonesource.com/nmos/nmsa/en/4375/1/document.do)), Washington ([RCW 26.16.030](https://app.leg.wa.gov/RCW/default.aspx?cite=26.16.030)).
- **In practice, to release a marital right:** Kentucky, dower and curtesy ([KRS 392.020](https://apps.legislature.ky.gov/law/statutes/statute.aspx?id=57666)); Ohio, dower ([R.C. 2103.02](https://codes.ohio.gov/ohio-revised-code/section-2103.02)); North Carolina, the elective life estate ([G.S. 39-7](https://www.ncleg.gov/EnactedLegislation/Statutes/PDF/BySection/Chapter_39/GS_39-7.pdf)); Missouri, where a conveyance without the spouse is presumed in fraud of marital rights ([RSMo 474.150](https://revisor.mo.gov/main/OneSection.aspx?section=474.150)); New Jersey, the right of joint possession of the marital home ([N.J.S.A. 3B:28-3](https://lis.njleg.state.nj.us/nxt/gateway.dll/statutes/1/3736/4466?f=templates$fn=document-frame.htm$3.0$vid=Publish:10.1048/Enu)); Massachusetts, a spouse's homestead estate ([c. 188, s. 10](https://malegislature.gov/Laws/GeneralLaws/PartII/TitleI/Chapter188/Section10)).
- **Trust-specific provisions found.** New Hampshire: a deed to trustees of a revocable trust does not lose homestead rights unless it expressly releases them ([RSA 480:9](https://www.gencourt.state.nh.us/rsa/html/XLIX/480/480-mrg.htm)). Massachusetts: a deed to a trustee of a trust for the grantor's benefit does not end the grantor's homestead (c. 188, s. 10). Texas: a home in a "qualifying trust" keeps its homestead status ([Prop. Code 41.0021](https://tcss.legis.texas.gov/resources/PR/htm/PR.41.htm)). Montana: a homestead may be selected from property in the settlor's revocable trust (70-32-103(2)). Virginia: entirety property moved into the spouses' revocable trusts keeps its creditor protection ([Va. Code 55.1-136(C)](https://law.lis.virginia.gov/vacodefull/title55.1/chapter1/)).
- **No joinder rule found** for a home titled in one spouse alone: Connecticut, Delaware, DC, Georgia, Hawaii, Indiana, Maine, Maryland, Michigan, New York, Oregon, Pennsylvania, Rhode Island, South Carolina, Utah, Virginia. In Indiana, Maryland and Virginia, a home held by both spouses as tenants by the entirety needs both.
- **check:** Alabama (lead: Ala. Code 6-10-3), Arkansas (dower, curtesy, homestead), Tennessee, West Virginia (dower and curtesy were abolished in 1992 per [W. Va. Code 43-1-1](https://code.wvlegislature.gov/43-1-1/), not read directly).

## 5. Rules that reach the trustee or the recording

These are not witness or acknowledgment rules, but they change who signs:

- **West Virginia.** Since July 11, 2025 the clerk "shall not admit to record any quitclaim deed without consideration ... unless the instrument has been signed by the grantee thereon and acknowledged by the grantee", except deeds between spouses, parents and children, grandparents and grandchildren, and transfer on death deeds. "Any deed recorded in violation of this section is void" ([SB 102 (2025), W. Va. Code 39-1-2(b)(2)](https://www.wvlegislature.gov/Bill_Text_HTML/2025_SESSIONS/RS/bills/sb102%20sub1%20enr.pdf)). A deed into one's own trust is not in the exceptions, so the trustee signs and acknowledges too.
- **Kentucky.** The deed carries a sworn consideration certificate signed by grantor and grantee, which for a gift states the estimated fair cash value ([KRS 382.135](https://apps.legislature.ky.gov/law/statutes/statute.aspx?id=47942)).
- **Arkansas.** A grantor who presents their own deed must appear with photo ID, or mail a copy of it; attorneys, agents and title companies are exempt ([Act 752 of 2025](https://arkleg.state.ar.us/Home/FTPDocument?path=%2FACTS%2F2025R%2FPublic%2FACT752.pdf)).
- **California.** For a deed or quitclaim deed the notary takes the signer's right thumbprint in the journal (Gov. Code 8206, per the [Notary Public Handbook](https://notary.cdn.sos.ca.gov/forms/notary-handbook-current.pdf)).
- **Missouri.** The deed must state whether each person signing is married ([RSMo 442.130](https://revisor.mo.gov/main/OneSection.aspx?section=442.130)).
- **Pennsylvania.** Philadelphia's recorder recommends "that you do not prepare a deed on your own" ([Department of Records](https://www.phila.gov/records/DocumentRecording/Deeds.html)). Not a legal rule, but the tone Afterword's users may meet at the counter.

## 6. What this means for Afterword

1. **Print the certificate from the data file** for the state where the person will sign, with the five placeholders filled where known and the notary's parts left blank. California's needs the boxed notice exactly.
2. **Add witness lines only in the five witness states,** with printed name and address lines in Florida and Louisiana, the official and unofficial witness lines in Georgia, and the probate affidavit page in South Carolina. Tell the person plainly how many people to bring and that they cannot be the person signing.
3. **Ask about marriage.** In the homestead, community property and marital-right states, add a signature and acknowledgment line for the spouse, even if the spouse is not on title. Missouri's deed also states marital status.
4. **Add a trustee signature in West Virginia and Kentucky,** with its own acknowledgment.
5. **Default to an in-person notary.** Offer remote notarization only state by state, never in California, Mississippi or South Carolina, and not for trust-related deeds in Connecticut, Louisiana or North Carolina until a lawyer reads those exclusions.
6. **Get a lawyer's read before launch in South Carolina** (attorney closings) and before relying on any "check" row.

### Still to verify

- **Alabama:** the form (35-4-29), witnesses (35-4-20) and spouse rule (6-10-3). The code site refuses automated reading; its `witnesses` value is `null` in the JSON.
- **Arkansas:** the statutory form (16-47-207) and spouse joinder. **Tennessee:** the statute text itself (the form here is from the CTAS handbook) and spouse joinder. **West Virginia:** spouse joinder; remote notarization effective date.
- **South Carolina:** whether the notary may be the second witness.
- **Georgia:** whether 2026's SB 8 became law; any change to O.C.G.A. 44-5-30 since the 2019 release.
- **Pennsylvania:** the witness rule rests on Philadelphia's recorder page, not the statute.
- **Recorder acceptance of remote deeds** in Nebraska, New Hampshire, New Jersey, New Mexico and North Dakota.
- Mirrors used instead of official sites: California's Gov. Code 27287 and Fam. Code 1102 (california.public.law), Colorado's Title 38 (colorado.public.law), Mississippi's code (read from enacted bills).

## Appendix: the individual certificate, state by state

Each block is the `acknowledgment` array from the data file, one line per line. Placeholders are in braces.

**Alabama (AL).** [Ala. Code 35-4-29 (check)](https://alaleg.gov/code-of-alabama?section=35-4-29).

check: not verified.

**Alaska (AK).** [AS 09.63.100(a)(1)](https://www.akleg.gov/basis/statutes.asp?media=print&secStart=09.63.010&secEnd=09.63.130).

```
State of {state}
________ Judicial District (or County of ________ or Municipality of ________)
The foregoing instrument was acknowledged before me this {date} by {signers}.
Signature of Person Taking Acknowledgment
Title or Rank
Serial Number, if any
```

**Arizona (AZ).** [A.R.S. 41-265(1)](https://www.azleg.gov/ars/41/00265.htm).

```
State of {state}
(County) of {county}
This record was acknowledged before me on {date}
by {signers}
________________________
Signature of notarial officer
Stamp
(________________________)
Title of office
(My commission expires: ________)
```

**Arkansas (AR).** [SoS suggested form](https://www.sos.arkansas.gov/uploads/Affidavit_Acknowledgement.pdf).

```
State of Arkansas
County of {county}
On this the ________ day of ________, 20____, before me, {notary_name}, the undersigned notary, personally appeared {signers} known to me (or satisfactorily proven) to be the person whose name(s) is/are subscribed to the within instrument and acknowledged that he/she/they executed the same for the purposes therein contained.
In witness whereof I hereunto set my hand and official seal.
________________________________
Signature of Notary Public
[Seal of Office]
My commission expires:________
```

**California (CA).** [Civ. Code 1189(a)(1)](https://notary.cdn.sos.ca.gov/forms/notary-handbook-current.pdf). Exact wording required.

```
A notary public or other officer completing this certificate verifies only the identity of the individual who signed the document to which this certificate is attached, and not the truthfulness, accuracy, or validity of that document.
State of California
County of {county}
On {date} before me, {notary_name}, Notary Public, personally appeared {signers}, who proved to me on the basis of satisfactory evidence to be the person(s) whose name(s) is/are subscribed to the within instrument and acknowledged to me that he/she/they executed the same in his/her/their authorized capacity(ies), and that by his/her/their signature(s) on the instrument the person(s), or the entity upon behalf of which the person(s) acted, executed the instrument.
I certify under PENALTY OF PERJURY under the laws of the State of California that the foregoing paragraph is true and correct.
WITNESS my hand and official seal.
Signature ________________________ (Seal)
```

**Colorado (CO).** [C.R.S. 24-21-516(1)(a)](https://www.coloradosos.gov/pubs/info_center/laws/RULONA.pdf).

```
State of {state}
County of {county}
This record was acknowledged before me on {date} by {signers}
________________________
Signature of notarial officer
Stamp
(________________________ (Title of office))
My commission expires: ________
```

**Connecticut (CT).** [C.G.S. 1-62(1)](https://www.cga.ct.gov/current/pub/chap_008.htm).

```
State of {state}
County of {county}
The foregoing instrument was acknowledged before me this {date} by {signers}.
(Signature of person taking acknowledgment)
(Title or rank)
(Serial number, if any)
```

**Delaware (DE).** [29 Del. C. 4329(1)](https://delcode.delaware.gov/title29/c043/sc02/index.html).

```
State of {state}
County of {county}
This record was acknowledged before me on {date} by {signers}
________________________________
Signature of notarial officer
Stamp
[________________________________ Title of office]
[My commission expires: ________________]
```

**District of Columbia (DC).** [D.C. Code 1-1231.15(1)](https://code.dccouncil.gov/us/dc/council/code/sections/1-1231.15).

```
District of Columbia
This record was acknowledged before me on {date} by {signers}
__________________________________
Signature of notarial officer
[Seal]
[__________________________________]
Title of office
[My commission expires: _________]
```

**Florida (FL).** [Fla. Stat. 695.25(1)](http://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0600-0699/0695/Sections/0695.25.html).

```
STATE OF {state}
COUNTY OF {county}
The foregoing instrument was acknowledged before me by means of ☐ physical presence or ☐ online notarization, this {date} by {signers}, who is personally known to me or who has produced (type of identification) as identification.
(Signature of person taking acknowledgment)
(Name typed, printed or stamped)
(Title or rank)
(Serial number, if any)
```

**Georgia (GA).** [O.C.G.A. 44-5-30](https://law.resource.org/pub/us/code/ga/gov.ga.ocga.2019.08.21.release.73.zip).

No statutory certificate. The notary signs as the official witness, with signature and seal, beside one unofficial witness (O.C.G.A. 44-5-30, 44-2-15).

**Hawaii (HI).** [HRS 502-41](https://data.capitol.hawaii.gov/hrscurrent/Vol12_Ch0501-0588/HRS0502/HRS_0502-0041.htm).

```
State of {state} ) ss.
County of {county} )
On {date}, before me personally appeared {signers}, to me known to be the person or persons described in and who executed the foregoing instrument, and acknowledged that the person or persons executed the same as the person's or persons' free act and deed.
```

**Idaho (ID).** [Idaho Code 51-116(1)](https://legislature.idaho.gov/statutesrules/idstat/Title51/T51CH1/SECT51-116).

```
State of {state}
County of {county}
This record was acknowledged before me on {date} by {signers}
________
Signature of notary public
(Stamp)
My commission expires: ________
```

**Illinois (IL).** [765 ILCS 5/26](https://ftp.ilga.gov/ILCS/Ch%200765/Act%200005/076500050K26.html).

```
State of {state}, )
) ss.
County of {county}.)
I {notary_name}, Notary Public certify that {signers} personally known to me to be the same person whose name is (or are) subscribed to the foregoing instrument, appeared before me this day in person, and acknowledged that he (she or they) signed and delivered the instrument as his (her or their) free and voluntary act, for the uses and purposes therein set forth.
Dated {date}.
(Signature of officer).
(Seal).
```

**Indiana (IN).** [IC 32-21-2-7(a)(3)](https://iga.in.gov/ic/2026/Title_32.html).

```
Before me, {notary_name}, a _________________ (describe the notarial officer type) this {date}, {signers} acknowledged the execution of the foregoing or annexed _______________ (describe the type of instrument).
```

**Iowa (IA).** [Iowa Code 9B.16(1)](https://www.legis.iowa.gov/docs/code/9B.16.pdf).

```
State of {state}
[County] of {county}
This record was acknowledged before me on {date}
by {signers}
________
Signature of notarial officer
Stamp
[________]
Title of office
[My commission expires: ________]
```

**Kansas (KS).** [K.S.A. 53-5a17 (handbook)](https://sos.ks.gov/general-services/notary_public/NotaryHandbook.pdf).

```
State of {state}
County of {county}
This record was acknowledged before me on {date} by {signers}
________
Signature of notarial officer
Official Stamp
________
Title of office
My commission expires: ________
```

**Kentucky (KY).** [KRS 423.160(1)](https://apps.legislature.ky.gov/law/statutes/statute.aspx?id=18237).

```
State of {state}
County of {county}
The foregoing instrument was acknowledged before me this {date} by {signers}.
(Signature of person taking acknowledgment)
(Title or rank)
(Serial number, if any)
```

**Louisiana (LA).** [La. R.S. 35:511(1)](https://legis.la.gov/legis/LawPrint.aspx?d=92667).

```
On this ________ day of ________, 20__, ________ before me personally appeared {signers}, to me known to be the person (or persons) described in and who executed the foregoing instrument, and acknowledged that he (or they) executed it as his (or their) free act and deed.
```

**Maine (ME).** [4 M.R.S. 1917(1)](https://legislature.maine.gov/statutes/4/title4sec1917.html).

```
State of {state}
County of {county}
This record was acknowledged before me on {date} by {signers}
________
Signature of notarial officer
Stamp or printed name {notary_name}
[________]
Title of office
[My commission expires: ________]
```

**Maryland (MD).** [State Gov't 18-216(b)](https://mgaleg.maryland.gov/mgawebsite/Laws/StatuteText?article=gsg&section=18-216&enactments=false).

```
State of {state} County of {county}
This record was acknowledged before me on the ________ day of ________, 20________ by {signers}
________
Signature of notarial officer
Title of office
Stamp
My commission expires: ________
```

**Massachusetts (MA).** [c. 222, s. 15(b)](https://malegislature.gov/Laws/GeneralLaws/PartIII/TitleI/Chapter222/Section15).

```
On this ________ day of ________, 20________, before me, the undersigned notary public, {signers} personally appeared, proved to me through satisfactory evidence of identification, which were ________, to be the person whose name is signed on the preceding or attached document, and acknowledged to me that (he) (she) signed it voluntarily for its stated purpose.
________ (official signature and seal of notary public)
```

**Michigan (MI).** [MCL 55.285(9), SoS example](https://www.michigan.gov/sos/-/media/Project/Websites/sos/Notary/Acknowledgement.pdf?rev=971b55c8f4274f49af05a3687ce8694d&hash=DB1A8245455B9F92F0D06116474EF988).

```
Acknowledged by {signers} before me on the ________ day of ________, ________
Signature ________
Printed name {notary_name}
Notary public, State of Michigan, County of ________
My commission expires ________
Acting in the County of ________ (Included when performing a notarial act outside of the Notary's county of commission)
```

**Minnesota (MN).** [Minn. Stat. 358.66(a)(1)](https://www.revisor.mn.gov/statutes/cite/358.66).

```
State of {state}
County of {county}
This instrument was acknowledged before me on {date} by {signers}.
________
(Signature of notarial officer)
(Stamp)
________
Title (and Rank)
My commission expires: ________
```

**Mississippi (MS).** [Miss. Code 89-3-7(2)(a)](https://billstatus.ls.state.ms.us/documents/2020/pdf/HB/1100-1199/HB1156SG.pdf).

```
STATE OF {state}
COUNTY OF {county}
This record was acknowledged before me on {date} by {signers}.
________
(Signature of notarial officer)
________
(Title of office)
My commission expires:
________
(Affix official seal, if applicable)
```

**Missouri (MO).** [RSMo 486.750](https://revisor.mo.gov/main/OneSection.aspx?section=486.750).

```
State of Missouri
County (and/or City) of {county}
On this ________ day of ________, 20________, before me, the undersigned notary, personally appeared {signers}, (personally known to me)(proved to me through identification documents, which were ________,) (proved to me on the oath or affirmation of ________, who is personally known to me and stated to me that (he)(she) personally knows the document signer and is unaffected by the document,) (proved to me on the oath or affirmation of ________ and ________, whose identities have been proven to me through identification documents and who have stated to me that they personally know the document signer and are unaffected by the document,) to be the person whose name is signed on the preceding or attached document, and acknowledged to me that (he)(she) signed it voluntarily for its stated purpose(.)
________ (official signature and seal of notary)
```

**Montana (MT).** [Mont. Code 1-5-610(1)](https://leg.mt.gov/bills/mca/title_0010/chapter_0050/part_0060/section_0100/0010-0050-0060-0100.html).

```
State of {state}
County of {county}
This record was acknowledged before me on {date} by {signers}
________
(Signature of notarial officer)
(Official Stamp)
{notary_name}, Notary Public
Printed name and title of officer (if not shown in stamp)
```

**Nebraska (NE).** [Neb. Rev. Stat. 64-206(1)](https://nebraskalegislature.gov/laws/statutes.php?statute=64-206).

```
State of {state}
County of {county}
The foregoing instrument was acknowledged before me this {date} by {signers}.
(Signature of Person Taking Acknowledgment)
(Title or Rank)
(Serial Number, if any)
```

**Nevada (NV).** [NRS 240.166](https://www.leg.state.nv.us/NRS/NRS-240.html).

```
State of Nevada
County of {county}
This instrument was acknowledged before me on {date} by {signers}.
________
(Signature of notarial officer)
(Seal, if any)
________
(Title and rank (optional))
```

**New Hampshire (NH).** [RSA 456-B:8, I](https://www.gencourt.state.nh.us/rsa/html/XLII/456-B/456-B-mrg.htm).

```
State of {state}
(County) of {county}
This instrument was acknowledged before me on {date} by {signers}
________
(Signature of notarial officer)
(Seal, if any)
________
Title (and Rank)
[My commission expires: ________]
```

**New Jersey (NJ).** [N.J.S.A. 52:7-10.12(a)](https://lis.njleg.state.nj.us/nxt/gateway.dll/statutes/1/46893/47088?f=templates$fn=document-frame.htm$3.0$vid=Publish:10.1048/Enu).

```
State of {state}
County of {county}
This record was acknowledged before me on {date} by {signers}
________
Signature of notarial officer
Stamp
________
Title of office
(My commission expires: ________)
```

**New Mexico (NM).** [NMSA 14-14A-15(A)](https://nmonesource.com/nmos/nmsa/en/4383/1/document.do).

```
State of {state}
[County] of {county}
This record was acknowledged before me on {date}
by {signers}.
________
Signature of notarial officer
Stamp
[________]
Title of office
[New Mexico state bar identification number, judicial district or area, county or notary public commission number and date of commission expiration: ________]
```

**New York (NY).** [RPL 309-a(1)](https://www.nysenate.gov/legislation/laws/RPP/309-A).

```
State of New York }ss.:
County of {county} }
On the ________ day of ________ in the year ________ before me, the undersigned, personally appeared {signers}, personally known to me or proved to me on the basis of satisfactory evidence to be the individual(s) whose name(s) is (are) subscribed to the within instrument and acknowledged to me that he/she/they executed the same in his/her/their capacity(ies), and that by his/her/their signature(s) on the instrument, the individual(s), or the person upon behalf of which the individual(s) acted, executed the instrument.
(Signature and office of individual taking acknowledgement.)
```

**North Carolina (NC).** [G.S. 10B-41(a)](https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/BySection/Chapter_10B/GS_10B-41.html).

```
{county} County, North Carolina
I certify that the following person(s) personally appeared before me this day, each acknowledging to me that he or she signed the foregoing document: {signers}.
Date: {date}
Official Signature of Notary
{notary_name}, Notary Public
(Official Seal)
My commission expires: ________
```

**North Dakota (ND).** [N.D.C.C. 44-06.1-19(1)](https://www.ndlegis.gov/cencode/t44c06-1.pdf).

```
State of {state}
[County] of {county}
This record was acknowledged before me on {date} by {signers}
________
Signature of notarial officer
Stamp
[________]
Title of office
[My commission expires: ________.]
```

**Ohio (OH).** [R.C. 147.55(A)](https://codes.ohio.gov/ohio-revised-code/section-147.55).

```
State of {state}
County of {county}
The foregoing instrument was acknowledged before me this {date} by {signers}.
(Signature of person taking acknowledgment)
(Title or rank)
```

**Oklahoma (OK).** [49 O.S. 119(1)](https://www.oscn.net/applications/oscn/DeliverDocument.asp?CiteID=80037).

```
State of {state}
County of {county}
This instrument was acknowledged before me on {date} by {signers}.
________
(Signature of notarial officer)
(Seal, if any)
________
Title (and Rank)
(My commission expires: ________)
```

**Oregon (OR).** [ORS 194.285(1)](https://www.oregonlegislature.gov/bills_laws/ors/ors194.html).

```
State of {state}
County of {county}
This record was acknowledged before me on {date} by {signers}.
Signature of notarial officer: ________
Stamp (if required):
Title of office: ________
My commission expires: ________
```

**Pennsylvania (PA).** [57 Pa.C.S. 316(1)](https://www.palegis.us/statutes/consolidated/view-statute?txtType=PDF&ttl=57&div=0&chpt=003.&subchpt=000.).

```
State of {state}
County of {county}
This record was acknowledged before me on
{date}
by {signers}
________
Signature of notarial officer ________
Stamp
________
Title of office ________
My commission expires: ________
```

**Rhode Island (RI).** [Standards 3(f)(i); G.L. 34-12-1](https://docs.sos.ri.gov/documents/BusinessServices/notary-standards-of-conduct-for-notaries-amended.pdf).

```
State of {state}
County of {county}
On this ________ day of ________, 20__, before me, the undersigned notary public, personally appeared {signers}, and provided to me, through satisfactory evidence of the identification, which was ________ to be the person whose name is signed on the preceding or attached document, and acknowledged that s/he signed the document voluntarily for its stated purpose.
Notary Public
{notary_name}
[Notary ID Number]
My commission expires: ________
```

**South Carolina (SC).** [S.C. Code 26-3-70(1)](https://www.scstatehouse.gov/code/t26c003.php).

```
State of {state}
County of {county}
The foregoing instrument was acknowledged before me this {date} by {signers}.
(Signature of Person Taking Acknowledgment)
(Title or Rank)
(Serial Number, if any)
```

**South Dakota (SD).** [SDCL 18-5-8](https://sdlegislature.gov/api/Statutes/18-5-8.html).

```
State of {state}
County of {county}
On this the ________ day of ________, 20__, before me, {notary_name}, the undersigned officer, personally appeared {signers}, known to me or satisfactorily proven to be the person whose name ________ subscribed to the within instrument and acknowledged that -- he -- executed the same for the purposes therein contained.
In witness whereof I hereunto set my hand and official seal.
________
________
Title of officer.
```

**Tennessee (TN).** [T.C.A. 66-22-114 (CTAS)](https://www.knoxcounty.org/clerk/pdfs/NotaryPublicHandbook.pdf).

```
State of {state}
County of {county}
Personally appeared before me, {notary_name}, Notary Public, {signers}, with whom I am personally acquainted, and who acknowledged that he or she executed the within instrument for the purposes therein contained
Witness my hand, at office,
This ________ day of ________, 20________.
```

**Texas (TX).** [CPRC 121.008(b)(1)](https://tcss.legis.texas.gov/resources/CP/htm/CP.121.htm).

```
State of Texas
County of {county}
This instrument was acknowledged before me on {date} by {signers}.
(Signature of officer)
(Title of officer)
My commission expires: ________
```

**Utah (UT).** [Utah Code 46-1-6.5(3)](https://le.utah.gov/xcode/Title46/Chapter1/C46-1-S6.5_2019051420191101.html).

```
State of Utah
§
County of {county}
On this ________ day of ________, in the year ________, before me {notary_name}, a notary public, personally appeared {signers}, proved on the basis of satisfactory evidence to be the person(s) whose name(s) (is/are) subscribed to in this document, and acknowledged (he/she/they) executed the same.
(Notary's Official Seal)
________
Notary Signature
```

**Vermont (VT).** [26 V.S.A. 5368(1)](https://legislature.vermont.gov/statutes/fullchapter/26/103).

```
State of Vermont [County] of {county}
This record was acknowledged before me on {date} by {signers}
Signature of notary public ________
Stamp ________ [________]
Title of office ________ [My commission expires: ________]
```

**Virginia (VA).** [Va. Code 55.1-621(1)](https://law.lis.virginia.gov/vacodefull/title55.1/chapter6/).

```
State of {state}
County or city of {county}
The foregoing instrument was acknowledged before me this {date} by {signers}.
(Signature of Person Taking Acknowledgment)
(Title or Rank)
(Serial Number, if any)
```

**Washington (WA).** [RCW 42.45.140(1)](https://app.leg.wa.gov/RCW/default.aspx?cite=42.45.140).

```
State of {state}
County of {county}
This record was acknowledged before me on {date} by {signers}.
________
(Signature of notary public)
(Stamp)
________
(Title of office)
My commission expires:
________
(date)
```

**West Virginia (WV).** [W. Va. Code 39-4-16](https://www.wvlegislature.gov/Bill_Text_HTML/2014_SESSIONS/RS/bills/HB4012%20SUB%20ENR.pdf).

```
State of {state}
County of {county}
This record was acknowledged before me on {date} by {signers}
________
Signature of notarial officer
Stamp
________
Title of office
My commission expires: ________
```

**Wisconsin (WI).** [Wis. Stat. 140.16(1)](https://docs.legis.wisconsin.gov/document/statutes/140.16).

```
State of {state}
County of {county}
This record was acknowledged before me on {date} by {signers}.
________ (Signature of notarial officer)
Stamp
________ (Title of office)
[My commission expires: ________]
```

**Wyoming (WY).** [W.S. 32-3-115(a)(i)](https://wyoleg.gov/statutes/compress/title32.pdf).

```
State of {state}
County of {county}
This record was acknowledged before me on {date} by {signers}.
________
(Stamp) (Signature of notarial officer)
________
Title (and Rank)
[My commission expires: ________]
```
