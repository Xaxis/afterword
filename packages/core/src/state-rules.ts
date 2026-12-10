/**
 * The rules that most often differ from state to state, as dated data
 * (docs/research/08-legal-pathways.md, section 6, and 09 and 10 for deeds).
 *
 * A cell is either known, with the source it was read from, or unknown. Unknown is never filled
 * from a neighboring state, from "most states", or from a secondary source. Every known cell is
 * shown with its source and the date it was read, because state law changes (three states changed
 * their health care signing rules in 2025 to 2027).
 *
 * Pure: no clock. A rule with a start date is chosen by ruleFor(), which takes the date.
 */

import { DEED_SIGNING } from "./deed-signing";
import { type StateCode, stateName } from "./states";
import { TRUST_DEED } from "./trust-deed";

/** When every cell in this table was read from its source. */
export const RULES_READ_ON = "2026-12-09";

export const RULE_TOPICS = [
  "will",
  "healthAgent",
  "financialPoa",
  "funeralAgent",
  "todDeed",
  "trustDeed",
  "deedSigning",
] as const;
export type RuleTopic = (typeof RULE_TOPICS)[number];

export interface Source {
  /** Plain words: "Texas law, section 251.051". */
  label: string;
  url: string;
  /** Read on a copy of the statute (FindLaw, public.law), not the state's own site. */
  copy?: true;
}

type Says = string | ((name: string) => string);

interface KnownCell {
  says: Says;
  source: Source;
  /** A rule that takes over on a date: Oklahoma's one-witness rule from 2027-07-01. */
  later?: { from: string; says: Says };
  /** The state's own forms for it. */
  links?: readonly { label: string; url: string }[];
}

/** null: not confirmed from a primary source. */
export type Cell = KnownCell | null;

export type Rule =
  | {
      known: true;
      says: string;
      source: Source;
      readOn: string;
      links?: readonly { label: string; url: string }[];
    }
  | { known: false };

/** Deeds have their own tables (trust-deed.ts, deed-signing.ts). */
type Row = Record<Exclude<RuleTopic, "trustDeed" | "deedSigning">, Cell>;

// Sources --------------------------------------------------------------------------------------

const law = (state: string, section: string, url: string): Source => ({
  label: `${state} law, ${section}`,
  url,
});
const copy = (state: string, section: string, url: string): Source => ({
  label: `${state} law, ${section}`,
  url,
  copy: true,
});
const named = (label: string, url: string): Source => ({ label, url });

// Wording, the same for everyone in a state ----------------------------------------------------

const WILL_2W = "Sign in front of two witnesses, who watch you sign and sign it too.";
const WILL_2W_OR_N =
  "Sign in front of two witnesses, who sign it too, or sign in front of a notary instead.";

const HEALTH = {
  "2W": "The form that names your health care agent is signed in front of two witnesses.",
  "2W|N":
    "The form that names your health care agent is signed in front of two witnesses or a notary.",
  "1W": "The form that names your health care agent is signed in front of one witness.",
  "1W|N":
    "The form that names your health care agent is signed in front of one witness or a notary.",
  "2W+N":
    "The form that names your health care agent is signed in front of two witnesses and a notary.",
  none: "The form that names your health care agent needs only your signature. No witness or notary is required.",
} as const;

const POA = {
  N: "A financial power of attorney is signed in front of a notary.",
  "N+1W": "A financial power of attorney is signed in front of a notary and one witness.",
  "N+2W": "A financial power of attorney is signed in front of a notary and two witnesses.",
  "2W|N": "A financial power of attorney is signed in front of a notary or two witnesses.",
  sig: "The law asks only for your signature, but banks and county recorders look for a notary's stamp.",
  durable:
    "A notary is needed for it to keep working if you can no longer decide for yourself, and banks look for one anyway.",
} as const;

const TOD_YES = (called?: string, more = "") =>
  ((n: string) =>
    `${n} has a transfer-on-death deed${called ? ` (called a ${called})` : ""}. It names who gets the home at your death, and only works if it is recorded with the county before then.${more ? ` ${more}` : ""}`) satisfies Says;
const TOD_NO = (
  more = "A deed into a living trust, or how the home is owned, are the usual other ways.",
) => ((n: string) => `${n} has no transfer-on-death deed. ${more}`) satisfies Says;

const FORM_IN_LAW = (signing: string, more = "") =>
  ((n: string) =>
    `${n}'s law sets out a form to name the person who decides about your funeral. It is signed ${signing}.${more ? ` ${more}` : ""}`) satisfies Says;
const SIGNED_PAPER = (signing: string) =>
  ((n: string) =>
    `In ${n}, a paper you sign naming the person who decides about your funeral counts${signing ? `, ${signing}` : ""}.`) satisfies Says;
const VIA = (doc: string) =>
  ((n: string) =>
    `${n} has no separate form. You name the person who decides about your funeral in your ${doc}.`) satisfies Says;

// The table --------------------------------------------------------------------------------------

const RULES: Readonly<Record<StateCode, Row>> = {
  AL: {
    will: null,
    healthAgent: null,
    todDeed: null,
    funeralAgent: {
      says: "Alabama's Board of Funeral Service has an affidavit to name the person who decides about your funeral, signed in front of a notary.",
      source: named(
        "Alabama Board of Funeral Service, authorizing agent affidavit",
        "https://fsb.alabama.gov/wp-content/uploads/2024/11/AUTHORIZING-AGENT-AFFIDAVIT25.pdf",
      ),
      links: [
        {
          label: "Alabama's authorizing agent affidavit",
          url: "https://fsb.alabama.gov/wp-content/uploads/2024/11/AUTHORIZING-AGENT-AFFIDAVIT25.pdf",
        },
      ],
    },
    financialPoa: {
      says: POA.sig,
      source: law(
        "Alabama",
        "section 26-1A-105",
        "https://alaleg.gov/code-of-alabama?section=26-1A-105",
      ),
    },
  },
  AK: {
    will: {
      says: WILL_2W,
      source: law(
        "Alaska",
        "section 13.12.502",
        "https://www.akleg.gov/basis/statutes.asp?media=print&secStart=13.12.502&secEnd=13.12.504",
      ),
    },
    healthAgent: {
      says: HEALTH["2W|N"],
      source: law(
        "Alaska",
        "section 13.52.010",
        "https://www.akleg.gov/basis/statutes.asp#13.52.010",
      ),
    },
    todDeed: {
      says: TOD_YES(),
      source: law(
        "Alaska",
        "chapter 13.48",
        "https://www.akleg.gov/basis/statutes.asp?media=print&secStart=13.48.010&secEnd=13.48.195",
      ),
    },
    funeralAgent: {
      says: FORM_IN_LAW("in front of a notary", "The person you name signs to accept."),
      source: law(
        "Alaska",
        "chapter 13.75",
        "https://www.akleg.gov/basis/statutes.asp?media=print&secStart=13.75.010&secEnd=13.75.250",
      ),
    },
    financialPoa: {
      says: POA.N,
      source: law(
        "Alaska",
        "section 13.26.600",
        "https://www.akleg.gov/basis/statutes.asp?media=print&secStart=13.26.600&secEnd=13.26.695",
      ),
    },
  },
  AZ: {
    will: {
      says: WILL_2W,
      source: law("Arizona", "section 14-2502", "https://www.azleg.gov/ars/14/02502.htm"),
    },
    healthAgent: {
      says: HEALTH["1W|N"],
      source: law("Arizona", "section 36-3221", "https://www.azleg.gov/ars/36/03221.htm"),
    },
    todDeed: {
      says: TOD_YES("beneficiary deed"),
      source: law("Arizona", "section 33-405", "https://www.azleg.gov/ars/33/00405.htm"),
    },
    funeralAgent: {
      says: VIA("health care power of attorney or durable power of attorney"),
      source: law("Arizona", "section 36-831", "https://www.azleg.gov/ars/36/00831.htm"),
    },
    financialPoa: {
      says: POA["N+1W"],
      source: law("Arizona", "section 14-5501", "https://www.azleg.gov/ars/14/05501.htm"),
    },
  },
  AR: {
    will: null,
    healthAgent: null,
    todDeed: {
      says: TOD_YES("beneficiary deed"),
      source: copy(
        "Arkansas",
        "section 18-12-608",
        "https://codes.findlaw.com/ar/title-18-property/ar-code-sect-18-12-608/",
      ),
    },
    funeralAgent: {
      says: SIGNED_PAPER("when two witnesses sign it too"),
      source: copy(
        "Arkansas",
        "section 20-17-102",
        "https://codes.findlaw.com/ar/title-20-public-health-and-welfare/ar-code-sect-20-17-102/",
      ),
    },
    financialPoa: {
      says: POA.sig,
      source: copy(
        "Arkansas",
        "section 28-68-105",
        "https://codes.findlaw.com/ar/title-28-wills-estates-and-fiduciary-relationships/ar-code-sect-28-68-105/",
      ),
    },
  },
  CA: {
    will: {
      says: WILL_2W,
      source: copy(
        "California",
        "Probate Code 6110",
        "https://california.public.law/codes/ca_prob_code_section_6110",
      ),
    },
    healthAgent: {
      says: `${HEALTH["2W|N"]} If you sign it electronically, it needs a notary.`,
      source: copy(
        "California",
        "Probate Code 4673",
        "https://california.public.law/codes/ca_prob_code_section_4673",
      ),
    },
    todDeed: {
      says: TOD_YES(
        undefined,
        "It is signed in front of a notary and two witnesses, and recorded within 60 days of signing.",
      ),
      source: copy(
        "California",
        "Probate Code 5624",
        "https://california.public.law/codes/ca_prob_code_section_5624",
      ),
    },
    funeralAgent: {
      says: VIA("advance health care directive"),
      source: copy(
        "California",
        "Health and Safety Code 7100",
        "https://california.public.law/codes/ca_health_and_safety_code_section_7100",
      ),
    },
    financialPoa: {
      says: "A financial power of attorney is signed in front of a notary or two witnesses. California's own short form needs a notary.",
      source: copy(
        "California",
        "Probate Code 4121",
        "https://codes.findlaw.com/ca/probate-code/prob-sect-4121/",
      ),
    },
  },
  CO: {
    will: {
      says: WILL_2W_OR_N,
      source: copy(
        "Colorado",
        "section 15-11-502",
        "https://colorado.public.law/statutes/crs_15-11-502",
      ),
    },
    healthAgent: {
      says: "Colorado's law sets no witness rule for a medical durable power of attorney. A living will is signed in front of two witnesses or a notary.",
      source: copy(
        "Colorado",
        "section 15-18-106",
        "https://colorado.public.law/statutes/crs_15-18-106",
      ),
    },
    todDeed: {
      says: TOD_YES("beneficiary deed"),
      source: copy(
        "Colorado",
        "section 15-15-404",
        "https://colorado.public.law/statutes/crs_15-15-404",
      ),
    },
    funeralAgent: {
      says: SIGNED_PAPER(""),
      source: copy(
        "Colorado",
        "section 15-19-104",
        "https://colorado.public.law/statutes/crs_15-19-104",
      ),
    },
    financialPoa: {
      says: POA.sig,
      source: law(
        "Colorado",
        "title 15",
        "https://leg.colorado.gov/sites/default/files/images/olls/crs2024-title-15.pdf",
      ),
    },
  },
  CT: {
    will: {
      says: WILL_2W,
      source: law(
        "Connecticut",
        "chapter 802a",
        "https://www.cga.ct.gov/current/pub/chap_802a.htm",
      ),
    },
    healthAgent: {
      says: HEALTH["2W"],
      source: law(
        "Connecticut",
        "chapter 368w",
        "https://www.cga.ct.gov/current/pub/chap_368w.htm",
      ),
    },
    todDeed: {
      says: TOD_NO(),
      source: named(
        "Connecticut bill HB 5266 (2026)",
        "https://www.cga.ct.gov/asp/cgabillstatus/cgabillstatus.asp?selBillType=Bill&bill_num=HB05266&which_year=2026",
      ),
    },
    funeralAgent: {
      says: FORM_IN_LAW("in front of two witnesses"),
      source: law(
        "Connecticut",
        "chapter 802b",
        "https://www.cga.ct.gov/current/pub/chap_802b.htm",
      ),
    },
    financialPoa: {
      says: "A financial power of attorney is signed in front of two witnesses. Connecticut's own short form also needs a notary.",
      source: law("Connecticut", "chapter 15c", "https://www.cga.ct.gov/current/pub/chap_015c.htm"),
    },
  },
  DE: {
    will: {
      says: WILL_2W,
      source: law(
        "Delaware",
        "title 12, section 202",
        "https://delcode.delaware.gov/title12/c002/sc01/index.html",
      ),
    },
    healthAgent: {
      says: HEALTH["1W"],
      source: law(
        "Delaware",
        "title 16, chapter 25",
        "https://delcode.delaware.gov/title16/c025/index.html",
      ),
    },
    todDeed: {
      says: TOD_YES(undefined, "It is signed in front of a notary and two witnesses."),
      source: law(
        "Delaware",
        "title 25, chapter 2",
        "https://delcode.delaware.gov/title25/c002/index.html",
      ),
    },
    funeralAgent: {
      says: FORM_IN_LAW("by you", "A notary is optional."),
      source: law(
        "Delaware",
        "title 12, section 265",
        "https://delcode.delaware.gov/title12/c002/sc03/index.html",
      ),
    },
    financialPoa: {
      says: `${POA["N+1W"]} The person you name signs a statement too.`,
      source: law(
        "Delaware",
        "title 12, section 49A-105",
        "https://delcode.delaware.gov/title12/c049a/sc01/index.html",
      ),
    },
  },
  DC: {
    will: {
      says: WILL_2W,
      source: law(
        "DC",
        "section 18-103",
        "https://code.dccouncil.gov/us/dc/council/code/sections/18-103",
      ),
    },
    healthAgent: {
      says: HEALTH["2W"],
      source: law(
        "DC",
        "section 21-2205",
        "https://code.dccouncil.gov/us/dc/council/code/sections/21-2205",
      ),
    },
    todDeed: {
      says: TOD_YES(),
      source: law(
        "DC",
        "section 19-604.09",
        "https://code.dccouncil.gov/us/dc/council/code/sections/19-604.09",
      ),
    },
    funeralAgent: {
      says: SIGNED_PAPER("with your signature alone"),
      source: law(
        "DC",
        "section 3-413",
        "https://code.dccouncil.gov/us/dc/council/code/sections/3-413",
      ),
    },
    financialPoa: {
      says: POA.N,
      source: law(
        "DC",
        "section 21-2601.05",
        "https://code.dccouncil.gov/us/dc/council/code/sections/21-2601.05",
      ),
    },
  },
  FL: {
    will: {
      says: WILL_2W,
      source: law(
        "Florida",
        "section 732.502",
        "http://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0700-0799/0732/Sections/0732.502.html",
      ),
    },
    healthAgent: {
      says: HEALTH["2W"],
      source: law(
        "Florida",
        "chapter 765",
        "http://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0700-0799/0765/0765.html",
      ),
    },
    todDeed: {
      says: TOD_NO("Some people use a life estate deed instead."),
      source: law(
        "Florida",
        "section 732.4017",
        "https://www.flsenate.gov/Laws/Statutes/2025/732.4017",
      ),
    },
    funeralAgent: {
      says: "Florida has no way to name an agent for this. Your own signed directions come first, and a prepaid funeral contract counts too.",
      source: law(
        "Florida",
        "section 497.005",
        "http://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0400-0499/0497/Sections/0497.005.html",
      ),
    },
    financialPoa: {
      says: `${POA["N+2W"]} In Florida it starts when signed; it can't be set to start later.`,
      source: law(
        "Florida",
        "chapter 709",
        "http://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0700-0799/0709/0709.html",
      ),
    },
  },
  GA: {
    will: null,
    healthAgent: {
      says: HEALTH["2W"],
      source: copy(
        "Georgia",
        "section 31-32-5",
        "https://codes.findlaw.com/ga/title-31-health/ga-code-sect-31-32-5/",
      ),
    },
    todDeed: {
      says: TOD_YES(),
      source: named(
        "Georgia SB 420 (2024)",
        "https://gov.georgia.gov/document/2024-signed-legislation/sb-420/download",
      ),
    },
    funeralAgent: {
      says: "In Georgia you name the person who decides about your funeral in your advance directive for health care, or on an affidavit signed in front of a notary.",
      source: copy(
        "Georgia",
        "section 31-21-7",
        "https://codes.findlaw.com/ga/title-31-health/ga-code-sect-31-21-7/",
      ),
    },
    financialPoa: {
      says: POA["N+1W"],
      source: copy(
        "Georgia",
        "section 10-6B-5",
        "https://codes.findlaw.com/ga/title-10-commerce-and-trade/ga-code-sect-10-6b-5/",
      ),
    },
  },
  HI: {
    will: null,
    healthAgent: {
      says: HEALTH["2W|N"],
      source: law(
        "Hawaii",
        "section 327E-3",
        "https://data.capitol.hawaii.gov/hrscurrent/Vol06_Ch0321-0344/HRS0327E/HRS_0327E-0003.htm",
      ),
    },
    todDeed: {
      says: TOD_YES(),
      source: law(
        "Hawaii",
        "section 527-9",
        "https://data.capitol.hawaii.gov/hrscurrent/Vol12_Ch0501-0588/HRS0527/HRS_0527-0009.htm",
      ),
    },
    funeralAgent: {
      says: FORM_IN_LAW("in front of a notary"),
      source: law(
        "Hawaii",
        "section 531B-5",
        "https://data.capitol.hawaii.gov/hrscurrent/Vol12_Ch0501-0588/HRS0531B/HRS_0531B-0005.htm",
      ),
    },
    financialPoa: {
      says: POA.sig,
      source: law(
        "Hawaii",
        "section 551E-3",
        "https://data.capitol.hawaii.gov/hrscurrent/Vol12_Ch0501-0588/HRS0551E/HRS_0551E-0003.htm",
      ),
    },
  },
  ID: {
    will: {
      says: WILL_2W,
      source: law(
        "Idaho",
        "section 15-2-502",
        "https://legislature.idaho.gov/statutesrules/idstat/title15/t15ch2/sect15-2-502/",
      ),
    },
    healthAgent: {
      says: HEALTH.none,
      source: law(
        "Idaho",
        "section 39-4510",
        "https://legislature.idaho.gov/statutesrules/idstat/Title39/T39CH45/SECT39-4510/",
      ),
    },
    todDeed: {
      says: TOD_NO(),
      source: named(
        "Idaho bill S1399 (2026)",
        "https://legislature.idaho.gov/sessioninfo/2026/legislation/S1399",
      ),
    },
    funeralAgent: {
      says: SIGNED_PAPER("when it is notarized"),
      source: law(
        "Idaho",
        "section 54-1142",
        "https://legislature.idaho.gov/statutesrules/idstat/title54/t54ch11/sect54-1142/",
      ),
    },
    financialPoa: {
      says: POA.sig,
      source: law(
        "Idaho",
        "section 15-12-105",
        "https://legislature.idaho.gov/statutesrules/idstat/title15/t15ch12/sect15-12-105/",
      ),
    },
  },
  IL: {
    will: {
      says: WILL_2W,
      source: law(
        "Illinois",
        "755 ILCS 5/4-3",
        "https://www.ilga.gov/legislation/ilcs/fulltext.asp?DocName=075500050K4-3",
      ),
    },
    healthAgent: {
      says: "The health care power of attorney is signed in front of one witness. A living will is signed in front of two.",
      source: copy(
        "Illinois",
        "755 ILCS 45/4-5.1",
        "https://codes.findlaw.com/il/chapter-755-estates/il-st-sect-755-45-4-5-1/",
      ),
    },
    todDeed: {
      says: TOD_YES(
        "transfer on death instrument",
        "It is signed in front of two witnesses and a notary.",
      ),
      source: copy(
        "Illinois",
        "755 ILCS 27/40",
        "https://codes.findlaw.com/il/chapter-755-estates/il-st-sect-755-27-40/",
      ),
    },
    funeralAgent: {
      says: FORM_IN_LAW("in front of a notary", "The person you name signs to accept."),
      source: law(
        "Illinois",
        "755 ILCS 65/10",
        "https://ftp.ilga.gov/ILCS/Ch%200755/Act%200065/075500650K10.html",
      ),
    },
    financialPoa: {
      says: POA["N+1W"],
      source: law(
        "Illinois",
        "755 ILCS 45/3-3",
        "https://www.ilga.gov/Documents/legislation/ilcs/documents/075500450K3-3.htm",
      ),
    },
  },
  IN: {
    will: {
      says: WILL_2W,
      source: law("Indiana", "title 29", "https://iga.in.gov/ic/2025/Title_29.pdf"),
    },
    healthAgent: {
      says: HEALTH["2W|N"],
      source: copy(
        "Indiana",
        "section 16-36-7-28",
        "https://codes.findlaw.com/in/title-16-health/in-code-sect-16-36-7-28/",
      ),
    },
    todDeed: {
      says: TOD_YES(),
      source: copy(
        "Indiana",
        "section 32-17-14-11",
        "https://codes.findlaw.com/in/title-32-property/in-code-sect-32-17-14-11/",
      ),
    },
    funeralAgent: {
      says: FORM_IN_LAW("in front of two witnesses"),
      source: copy(
        "Indiana",
        "section 29-2-19-8",
        "https://codes.findlaw.com/in/title-29-probate/in-code-sect-29-2-19-8/",
      ),
    },
    financialPoa: {
      says: POA["2W|N"],
      source: copy(
        "Indiana",
        "section 30-5-4-1",
        "https://codes.findlaw.com/in/title-30-trusts-and-fiduciaries/in-code-sect-30-5-4-1/",
      ),
    },
  },
  IA: {
    will: {
      says: WILL_2W,
      source: law("Iowa", "section 633.279", "https://www.legis.iowa.gov/docs/code/633.279.pdf"),
    },
    healthAgent: {
      says: HEALTH["2W|N"],
      source: law("Iowa", "section 144B.3", "https://www.legis.iowa.gov/docs/code/144B.3.pdf"),
    },
    todDeed: {
      says: TOD_NO(),
      source: law("Iowa", "chapter 633D", "https://www.legis.iowa.gov/docs/code/633D.pdf"),
    },
    funeralAgent: {
      says: FORM_IN_LAW("in front of two witnesses or a notary"),
      source: law("Iowa", "chapter 144C", "https://www.legis.iowa.gov/docs/code/144C.pdf"),
    },
    financialPoa: {
      says: POA.N,
      source: law("Iowa", "chapter 633B", "https://www.legis.iowa.gov/docs/code/633B.pdf"),
    },
  },
  KS: {
    will: {
      says: WILL_2W,
      source: law(
        "Kansas",
        "section 59-606",
        "https://www.ksrevisor.org/statutes/chapters/ch59/059_006_0006.html",
      ),
    },
    healthAgent: {
      says: HEALTH["2W|N"],
      source: law(
        "Kansas",
        "section 58-629",
        "https://www.ksrevisor.gov/statutes/chapters/ch58/058_006_0029.html",
      ),
    },
    todDeed: {
      says: TOD_YES(),
      source: law(
        "Kansas",
        "section 59-3501",
        "https://ksrevisor.gov/statutes/chapters/ch59/059_035_0001.html",
      ),
    },
    funeralAgent: {
      says: VIA("durable power of attorney for health care"),
      source: law(
        "Kansas",
        "section 65-1734",
        "https://ksrevisor.gov/statutes/chapters/ch65/065_017_0034.html",
      ),
    },
    financialPoa: {
      says: POA.durable,
      source: law(
        "Kansas",
        "section 58-652",
        "https://www.kslegislature.gov/b2025_26/laws/058_000_0000_chapter/058_006_0000_article/058_006_0052_section/058_006_0052_k/",
      ),
    },
  },
  KY: {
    will: {
      says: WILL_2W,
      source: law(
        "Kentucky",
        "section 394.040",
        "https://apps.legislature.ky.gov/law/statutes/statute.aspx?id=36237",
      ),
    },
    healthAgent: {
      says: HEALTH["2W|N"],
      source: law(
        "Kentucky",
        "section 311.625",
        "https://apps.legislature.ky.gov/law/statutes/statute.aspx?id=42591",
      ),
    },
    todDeed: {
      says: TOD_NO(),
      source: named(
        "Kentucky bill SB 34 (2026)",
        "https://apps.legislature.ky.gov/record/26rs/sb34.html",
      ),
    },
    funeralAgent: {
      says: "Kentucky uses the Attorney General's form FPD-1, signed in front of two witnesses and a notary. It doesn't count if it is put inside a will.",
      source: law(
        "Kentucky",
        "section 367.93103",
        "https://apps.legislature.ky.gov/law/statutes/statute.aspx?id=48287",
      ),
    },
    financialPoa: {
      says: POA.sig,
      source: law(
        "Kentucky",
        "section 457.050",
        "https://apps.legislature.ky.gov/law/statutes/statute.aspx?id=50153",
      ),
    },
  },
  LA: {
    will: {
      says: "Louisiana's usual will is signed in front of a notary and two witnesses. A will written, dated and signed entirely in your own hand also counts.",
      source: law(
        "Louisiana",
        "Civil Code article 1576",
        "https://legis.la.gov/legis/Law.aspx?d=108901",
      ),
    },
    healthAgent: null,
    todDeed: null,
    funeralAgent: {
      says: "In Louisiana, a paper you sign naming the person who decides about your funeral counts when it is notarized. You can also name them in a notarial will.",
      source: law("Louisiana", "section 8:655", "https://legis.la.gov/legis/Law.aspx?d=106436"),
    },
    financialPoa: null,
  },
  ME: {
    will: {
      says: WILL_2W,
      source: law(
        "Maine",
        "title 18-C, section 2-502",
        "https://legislature.maine.gov/statutes/18-C/title18-Csec2-502.html",
      ),
    },
    healthAgent: {
      says: `${HEALTH["2W"]} The witnesses must be there in person.`,
      source: law(
        "Maine",
        "title 18-C, section 5-803",
        "https://legislature.maine.gov/statutes/18-C/title18-Csec5-803.html",
      ),
    },
    todDeed: {
      says: TOD_YES(),
      source: law(
        "Maine",
        "title 18-C, section 6-409",
        "https://legislature.maine.gov/statutes/18-C/title18-Csec6-409.html",
      ),
    },
    funeralAgent: {
      says: SIGNED_PAPER("with your signature alone"),
      source: law(
        "Maine",
        "title 22, section 2843-A",
        "https://legislature.maine.gov/statutes/22/title22sec2843-A.html",
      ),
    },
    financialPoa: {
      says: `${POA.N} Maine's law requires notices that are part of the form.`,
      source: law(
        "Maine",
        "title 18-C, section 5-905",
        "https://legislature.maine.gov/statutes/18-C/title18-Csec5-905.html",
      ),
    },
  },
  MD: {
    will: {
      says: WILL_2W,
      source: law(
        "Maryland",
        "Estates and Trusts 4-102",
        "https://mgaleg.maryland.gov/mgawebsite/Laws/StatuteText?article=get&section=4-102&enactments=false",
      ),
    },
    healthAgent: {
      says: HEALTH["2W"],
      source: law(
        "Maryland",
        "Health-General 5-602",
        "https://mgaleg.maryland.gov/2026RS/Statute_Web/ghg/5-602.pdf",
      ),
    },
    todDeed: {
      says: TOD_YES(),
      source: named(
        "Maryland 2026 chapter 751",
        "https://mgaleg.maryland.gov/2026RS/Chapters_noln/CH_751_hb0738e.pdf",
      ),
    },
    funeralAgent: {
      says: SIGNED_PAPER("when one witness signs it too"),
      source: law(
        "Maryland",
        "Health-General 5-509",
        "https://mgaleg.maryland.gov/mgawebsite/Laws/StatuteText?article=ghg&section=5-509&enactments=false",
      ),
    },
    financialPoa: {
      says: POA["N+2W"],
      source: law(
        "Maryland",
        "Estates and Trusts 17-110",
        "https://mgaleg.maryland.gov/mgawebsite/Laws/StatuteText?article=get&section=17-110&enactments=false",
      ),
    },
  },
  MA: {
    will: {
      says: WILL_2W,
      source: law(
        "Massachusetts",
        "chapter 190B, section 2-502",
        "https://malegislature.gov/Laws/GeneralLaws/PartII/TitleII/Chapter190B/Section2-502",
      ),
    },
    healthAgent: {
      says: HEALTH["2W"],
      source: law(
        "Massachusetts",
        "chapter 201D, section 2",
        "https://malegislature.gov/Laws/GeneralLaws/PartII/TitleII/Chapter201D/Section2",
      ),
    },
    todDeed: {
      says: TOD_NO(),
      source: named(
        "Massachusetts bill search",
        "https://malegislature.gov/Bills/Search?SearchTerms=%22transfer%20on%20death%22%20deed",
      ),
    },
    funeralAgent: {
      says: "Massachusetts has no law for naming this person. The executor named in your will can make the arrangements.",
      source: law(
        "Massachusetts",
        "chapter 190B, section 3-701",
        "https://malegislature.gov/Laws/GeneralLaws/PartII/TitleII/Chapter190B/ArticleIII/Section3-701",
      ),
    },
    financialPoa: {
      says: "Your signature is enough, as long as it says it keeps working if you can no longer decide for yourself. Banks look for a notary's stamp anyway.",
      source: law(
        "Massachusetts",
        "chapter 190B, section 5-501",
        "https://malegislature.gov/Laws/GeneralLaws/PartII/TitleII/Chapter190B/Section5-501",
      ),
    },
  },
  MI: {
    will: {
      says: WILL_2W,
      source: law(
        "Michigan",
        "section 700.2502",
        "https://www.legislature.mi.gov/Laws/MCL?objectName=mcl-700-2502",
      ),
    },
    healthAgent: {
      says: `${HEALTH["2W"]} The person you name (Michigan calls them your patient advocate) signs an acceptance before they can act.`,
      source: law(
        "Michigan",
        "section 700.5506",
        "https://legislature.mi.gov/documents/mcl/pdf/MCL-700-5506.pdf",
      ),
    },
    todDeed: null,
    funeralAgent: {
      says: SIGNED_PAPER("when it is signed in front of two witnesses or a notary"),
      source: law(
        "Michigan",
        "section 700.3206",
        "https://www.legislature.mi.gov/Laws/MCL?objectName=mcl-700-3206",
      ),
    },
    financialPoa: {
      says: POA["2W|N"],
      source: law(
        "Michigan",
        "section 556.205",
        "https://www.legislature.mi.gov/documents/mcl/pdf/mcl-556-205.pdf",
      ),
    },
  },
  MN: {
    will: {
      says: WILL_2W,
      source: law(
        "Minnesota",
        "section 524.2-502",
        "https://www.revisor.mn.gov/statutes/cite/524.2-502",
      ),
    },
    healthAgent: {
      says: HEALTH["2W|N"],
      source: law(
        "Minnesota",
        "section 145C.03",
        "https://www.revisor.mn.gov/statutes/cite/145C.03",
      ),
    },
    todDeed: {
      says: TOD_YES(),
      source: law(
        "Minnesota",
        "section 507.071",
        "https://www.revisor.mn.gov/statutes/cite/507.071",
      ),
    },
    funeralAgent: {
      says: "In Minnesota, a paper you sign naming the person who decides about your funeral counts, and so does naming them in your health care directive.",
      source: law(
        "Minnesota",
        "section 149A.80",
        "https://www.revisor.mn.gov/statutes/cite/149A.80",
      ),
    },
    financialPoa: {
      says: `${POA.sig} Minnesota's own short form needs a notary.`,
      source: law("Minnesota", "section 523.01", "https://www.revisor.mn.gov/statutes/cite/523.01"),
    },
  },
  MS: {
    will: null,
    healthAgent: {
      says: HEALTH["2W|N"],
      source: copy(
        "Mississippi",
        "section 41-41-205",
        "https://codes.findlaw.com/ms/title-41-public-health/ms-code-sect-41-41-205/",
      ),
    },
    todDeed: {
      says: TOD_YES(),
      source: copy(
        "Mississippi",
        "section 91-27-1",
        "https://codes.findlaw.com/ms/title-91-trusts-and-estates/ms-code-sect-91-27-1/",
      ),
    },
    funeralAgent: null,
    financialPoa: {
      says: POA.sig,
      source: copy(
        "Mississippi",
        "section 87-3-101",
        "https://codes.findlaw.com/ms/title-87-contracts-and-contractual-relations/ms-code-sect-87-3-101/",
      ),
    },
  },
  MO: {
    will: {
      says: WILL_2W,
      source: law(
        "Missouri",
        "section 474.320",
        "https://revisor.mo.gov/main/OneSection.aspx?section=474.320",
      ),
    },
    healthAgent: {
      says: "The health care power of attorney is signed in front of a notary. A living will is signed in front of two witnesses.",
      source: law(
        "Missouri",
        "section 459.015",
        "https://revisor.mo.gov/main/OneSection.aspx?section=459.015",
      ),
    },
    todDeed: {
      says: TOD_YES("beneficiary deed"),
      source: law(
        "Missouri",
        "section 461.025",
        "https://revisor.mo.gov/main/OneSection.aspx?section=461.025",
      ),
    },
    funeralAgent: {
      says: VIA("durable power of attorney"),
      source: law(
        "Missouri",
        "section 194.119",
        "https://revisor.mo.gov/main/OneSection.aspx?section=194.119",
      ),
    },
    financialPoa: {
      says: POA.durable,
      source: law(
        "Missouri",
        "section 404.705",
        "https://revisor.mo.gov/main/OneSection.aspx?section=404.705",
      ),
    },
  },
  MT: {
    will: {
      says: WILL_2W,
      source: law(
        "Montana",
        "section 72-2-522",
        "https://archive.legmt.gov/bills/mca/title_0720/chapter_0020/part_0050/section_0220/0720-0020-0050-0220.html",
      ),
    },
    healthAgent: {
      says: "Montana's law sets no witness rule for naming a health care agent. A living will declaration is signed in front of two witnesses.",
      source: law(
        "Montana",
        "section 50-9-103",
        "https://mca.legmt.gov/bills/mca/title_0500/chapter_0090/part_0010/section_0030/0500-0090-0010-0030.html",
      ),
    },
    todDeed: {
      says: TOD_YES(),
      source: law(
        "Montana",
        "title 72, chapter 6, part 4",
        "https://mca.legmt.gov/bills/mca/title_0720/chapter_0060/part_0040/sections_index.html",
      ),
    },
    funeralAgent: {
      says: FORM_IN_LAW("in front of a notary"),
      source: law(
        "Montana",
        "section 37-19-904",
        "https://mca.legmt.gov/bills/mca/title_0370/chapter_0190/part_0090/section_0040/0370-0190-0090-0040.html",
      ),
    },
    financialPoa: {
      says: POA.sig,
      source: law(
        "Montana",
        "section 72-31-305",
        "https://mca.legmt.gov/bills/mca/title_0720/chapter_0310/part_0030/section_0050/0720-0310-0030-0050.html",
      ),
    },
  },
  NE: {
    will: {
      says: WILL_2W,
      source: law(
        "Nebraska",
        "section 30-2327",
        "https://nebraskalegislature.gov/laws/statutes.php?statute=30-2327",
      ),
    },
    healthAgent: {
      says: HEALTH["2W|N"],
      source: law(
        "Nebraska",
        "section 30-3405",
        "https://nebraskalegislature.gov/laws/statutes.php?statute=30-3405",
      ),
    },
    todDeed: {
      says: TOD_YES(
        undefined,
        "It is signed in front of two witnesses and a notary, and recorded within 30 days of signing.",
      ),
      source: law(
        "Nebraska",
        "section 76-3409",
        "https://nebraskalegislature.gov/laws/statutes.php?statute=76-3409",
      ),
    },
    funeralAgent: {
      says: FORM_IN_LAW("in front of a notary"),
      source: law(
        "Nebraska",
        "section 30-2223",
        "https://nebraskalegislature.gov/laws/statutes.php?statute=30-2223",
      ),
    },
    financialPoa: {
      says: POA.N,
      source: law(
        "Nebraska",
        "section 30-4005",
        "https://nebraskalegislature.gov/laws/statutes.php?statute=30-4005",
      ),
    },
  },
  NV: {
    will: {
      says: WILL_2W,
      source: law("Nevada", "chapter 133", "https://www.leg.state.nv.us/nrs/nrs-133.html"),
    },
    healthAgent: {
      says: "The health care power of attorney is signed in front of two witnesses or a notary. A living will declaration is signed in front of two witnesses.",
      source: law("Nevada", "chapter 162A", "https://www.leg.state.nv.us/nrs/NRS-162A.html"),
    },
    todDeed: {
      says: TOD_YES("deed upon death"),
      source: law("Nevada", "chapter 111", "https://www.leg.state.nv.us/nrs/nrs-111.html"),
    },
    funeralAgent: {
      says: "Nevada lets you name the person who decides about your funeral in your will, a power of attorney, or an affidavit on the state's form signed in front of a notary.",
      source: law("Nevada", "chapter 451", "https://www.leg.state.nv.us/nrs/nrs-451.html"),
    },
    financialPoa: {
      says: POA.N,
      source: law("Nevada", "chapter 162A", "https://www.leg.state.nv.us/NRS/NRS-162A.html"),
    },
  },
  NH: {
    will: {
      says: WILL_2W,
      source: law("New Hampshire", "section 551:2", "https://gc.nh.gov/rsa/html/LVI/551/551-2.htm"),
    },
    healthAgent: {
      says: `${HEALTH["2W|N"]} You read the state's disclosure statement first.`,
      source: law(
        "New Hampshire",
        "section 137-J:14",
        "https://gc.nh.gov/rsa/html/X/137-J/137-J-14.htm",
      ),
    },
    todDeed: {
      says: TOD_YES(undefined, "It is recorded within 60 days of signing."),
      source: law(
        "New Hampshire",
        "section 563-D:9",
        "https://gc.nh.gov/rsa/html/LVI/563-D/563-D-9.htm",
      ),
    },
    funeralAgent: {
      says: SIGNED_PAPER("with your signature alone"),
      source: law(
        "New Hampshire",
        "chapter 290",
        "https://gc.nh.gov/rsa/html/XXVI/290/290-mrg.htm",
      ),
    },
    financialPoa: {
      says: `${POA.N} It is signed in ink, and the person you name signs too.`,
      source: law(
        "New Hampshire",
        "section 564-E:105",
        "https://gc.nh.gov/rsa/html/LVI/564-E/564-E-105.htm",
      ),
    },
  },
  NJ: {
    will: null,
    healthAgent: {
      says: HEALTH["2W|N"],
      source: copy(
        "New Jersey",
        "section 26:2H-56",
        "https://codes.findlaw.com/nj/title-26-health-and-vital-statistics/nj-st-sect-26-2h-56/",
      ),
    },
    todDeed: {
      says: TOD_NO(),
      source: named(
        "New Jersey bill S3679 (2026)",
        "https://www.njleg.state.nj.us/api/billDetail/billHistory/S3679/2026",
      ),
    },
    funeralAgent: {
      says: "New Jersey's Cemetery Board has a form to name the person who decides about your funeral, signed in front of two witnesses and a notary.",
      source: named(
        "New Jersey Cemetery Board form",
        "https://dca.njoag.gov/cem/wp-content/uploads/sites/34/2026/10/Appointment-of-Agent-to-Control-the-Funeral-and-Disposition-Remains.pdf",
      ),
      links: [
        {
          label: "New Jersey's appointment of agent form",
          url: "https://dca.njoag.gov/cem/wp-content/uploads/sites/34/2026/10/Appointment-of-Agent-to-Control-the-Funeral-and-Disposition-Remains.pdf",
        },
      ],
    },
    financialPoa: {
      says: POA.N,
      source: named("New Jersey P.L.2000, c.109", "https://pub.njleg.gov/Bills/2000/PL00/109_.HTM"),
    },
  },
  NM: {
    will: null,
    healthAgent: {
      says: HEALTH.none,
      source: copy(
        "New Mexico",
        "section 24-7A-2",
        "https://codes.findlaw.com/nm/chapter-24-health-and-safety/nm-st-sect-24-7a-2/",
      ),
    },
    todDeed: {
      says: TOD_YES(),
      source: named(
        "New Mexico Aging and Long-Term Services Department form",
        "https://www.aging.nm.gov/wp-content/uploads/2026/03/ADA_Transfer_on_Death_Deed.pdf",
      ),
      links: [
        {
          label: "New Mexico's transfer on death deed form",
          url: "https://www.aging.nm.gov/wp-content/uploads/2026/03/ADA_Transfer_on_Death_Deed.pdf",
        },
      ],
    },
    funeralAgent: null,
    financialPoa: {
      says: POA.sig,
      source: named(
        "New Mexico 2007 HB 231",
        "https://www.nmlegis.gov/Sessions/07%20Regular/final/HB0231.html",
      ),
    },
  },
  NY: {
    will: {
      says: WILL_2W,
      source: copy(
        "New York",
        "EPTL 3-2.1",
        "https://newyork.public.law/laws/n.y._estates,_powers_and_trusts_law_section_3-2.1",
      ),
    },
    healthAgent: {
      says: HEALTH["2W"],
      source: law(
        "New York",
        "Public Health Law 2981",
        "https://www.nysenate.gov/legislation/laws/PBH/2981",
      ),
    },
    todDeed: {
      says: TOD_YES(undefined, "It is signed in front of two witnesses and a notary."),
      source: law(
        "New York",
        "Real Property Law 424",
        "https://www.nysenate.gov/legislation/laws/RPP/424",
      ),
    },
    funeralAgent: {
      says: FORM_IN_LAW("in front of two witnesses", "The person you name signs it too."),
      source: law(
        "New York",
        "Public Health Law 4201",
        "https://www.nysenate.gov/legislation/laws/PBH/4201",
      ),
    },
    financialPoa: {
      says: `${POA["N+2W"]} The person you name signs too.`,
      source: law(
        "New York",
        "General Obligations Law 5-1501B",
        "https://www.nysenate.gov/legislation/laws/GOB/5-1501B",
      ),
    },
  },
  NC: {
    will: {
      says: WILL_2W,
      source: law(
        "North Carolina",
        "G.S. 31-3.3",
        "https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/BySection/Chapter_31/GS_31-3.3.html",
      ),
    },
    healthAgent: {
      says: HEALTH["2W+N"],
      source: law(
        "North Carolina",
        "G.S. 32A-16",
        "https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/BySection/Chapter_32A/GS_32A-16.html",
      ),
    },
    todDeed: {
      says: TOD_NO(),
      source: law(
        "North Carolina",
        "chapter 39",
        "https://www.ncleg.gov/Laws/GeneralStatuteSections/Chapter39",
      ),
    },
    funeralAgent: {
      says: "North Carolina has no separate form. You name the person who decides about your funeral in your health care power of attorney, signed in front of two witnesses and a notary.",
      source: law(
        "North Carolina",
        "G.S. 130A-420",
        "https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/BySection/Chapter_130A/GS_130A-420.html",
      ),
    },
    financialPoa: {
      says: POA.N,
      source: law(
        "North Carolina",
        "G.S. 32C-1-105",
        "https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/BySection/Chapter_32C/GS_32C-1-105.html",
      ),
    },
  },
  ND: {
    will: {
      says: WILL_2W_OR_N,
      source: law("North Dakota", "section 30.1-08-02", "https://ndlegis.gov/cencode/t30-1c08.pdf"),
    },
    healthAgent: {
      says: HEALTH["2W|N"],
      source: law(
        "North Dakota",
        "chapter 23-06.5",
        "https://www.ndlegis.gov/cencode/t23c06-5.pdf",
      ),
    },
    todDeed: {
      says: TOD_YES(),
      source: law(
        "North Dakota",
        "chapter 30.1-32.1",
        "https://ndlegis.gov/cencode/t30-1c32-1.pdf",
      ),
    },
    funeralAgent: {
      says: SIGNED_PAPER("with your signature alone"),
      source: law("North Dakota", "chapter 23-06", "https://www.ndlegis.gov/cencode/t23c06.pdf"),
    },
    financialPoa: {
      says: "Your signature is enough, as long as it says it keeps working if you can no longer decide for yourself. Banks look for a notary's stamp anyway.",
      source: law(
        "North Dakota",
        "chapter 30.1-30",
        "https://www.ndlegis.gov/cencode/t30-1c30.pdf",
      ),
    },
  },
  OH: {
    will: {
      says: WILL_2W,
      source: law(
        "Ohio",
        "section 2107.03",
        "https://codes.ohio.gov/ohio-revised-code/section-2107.03",
      ),
    },
    healthAgent: {
      says: HEALTH["2W|N"],
      source: law(
        "Ohio",
        "section 1337.12",
        "https://codes.ohio.gov/ohio-revised-code/section-1337.12",
      ),
    },
    todDeed: {
      says: "Ohio does this with a transfer-on-death designation affidavit. It names who gets the home at your death, and only works if it is recorded with the county before then.",
      source: law(
        "Ohio",
        "section 5302.22",
        "https://codes.ohio.gov/ohio-revised-code/section-5302.22",
      ),
    },
    funeralAgent: {
      says: FORM_IN_LAW("in front of a notary or two witnesses"),
      source: law(
        "Ohio",
        "section 2108.72",
        "https://codes.ohio.gov/ohio-revised-code/section-2108.72",
      ),
    },
    financialPoa: {
      says: POA.sig,
      source: law(
        "Ohio",
        "section 1337.25",
        "https://codes.ohio.gov/ohio-revised-code/section-1337.25",
      ),
    },
  },
  OK: {
    will: {
      says: WILL_2W,
      source: law(
        "Oklahoma",
        "title 84, section 55",
        "https://www.oscn.net/applications/oscn/DeliverDocument.asp?CiteID=72959",
      ),
    },
    healthAgent: {
      says: HEALTH["2W"],
      later: { from: "2027-07-01", says: HEALTH["1W"] },
      source: law(
        "Oklahoma",
        "title 63",
        "https://www.oklegislature.gov/OK_Statutes/CompleteTitles/os63.rtf",
      ),
    },
    todDeed: {
      says: TOD_YES(
        undefined,
        "After the death, the person who gets the home has 9 months to record an affidavit.",
      ),
      source: law(
        "Oklahoma",
        "title 58, section 1252",
        "https://www.oscn.net/applications/oscn/DeliverDocument.asp?CiteID=452363",
      ),
    },
    funeralAgent: {
      says: "Oklahoma has no official form. A sworn affidavit, or a paper signed in front of witnesses, naming the person who decides about your funeral counts.",
      source: law(
        "Oklahoma",
        "title 21, section 1151",
        "https://www.oscn.net/applications/oscn/DeliverDocument.asp?CiteID=69619",
      ),
    },
    financialPoa: {
      says: POA.sig,
      source: law(
        "Oklahoma",
        "title 58, section 3005",
        "https://www.oscn.net/applications/oscn/DeliverDocument.asp?CiteID=489378",
      ),
    },
  },
  OR: {
    will: {
      says: WILL_2W,
      source: copy("Oregon", "section 112.235", "https://oregon.public.law/statutes/ors_112.235"),
    },
    healthAgent: {
      says: `Oregon's own form is required. ${HEALTH["2W|N"]}`,
      source: law(
        "Oregon",
        "chapter 127",
        "https://www.oregonlegislature.gov/bills_laws/ors/ors127.html",
      ),
    },
    todDeed: {
      says: TOD_YES(),
      source: law(
        "Oregon",
        "chapter 93",
        "https://www.oregonlegislature.gov/bills_laws/ors/ors093.html",
      ),
    },
    funeralAgent: {
      says: FORM_IN_LAW("in front of a notary or two witnesses"),
      source: law(
        "Oregon",
        "chapter 97",
        "https://www.oregonlegislature.gov/bills_laws/ors/ors097.html",
      ),
    },
    financialPoa: {
      says: POA.sig,
      source: law(
        "Oregon",
        "chapter 127",
        "https://www.oregonlegislature.gov/bills_laws/ors/ors127.html",
      ),
    },
  },
  PA: {
    will: {
      says: "Pennsylvania asks for no witnesses when you sign. Two people prove the signature later, at probate.",
      source: law(
        "Pennsylvania",
        "title 20, section 2502",
        "https://www.legis.state.pa.us/WU01/LI/LI/CT/HTM/20/00.025.002.000..HTM",
      ),
    },
    healthAgent: {
      says: HEALTH["2W"],
      source: law(
        "Pennsylvania",
        "title 20, chapter 54",
        "https://www.palegis.us/statutes/consolidated/view-statute?txtType=PDF&ttl=20&div=0&chpt=054.&subchpt=000.",
      ),
    },
    todDeed: {
      says: TOD_NO(),
      source: named(
        "Pennsylvania bill HB 2124",
        "https://www.palegis.us/legislation/bills/2025/hb2124",
      ),
    },
    funeralAgent: {
      says: "Pennsylvania has no law for naming this person. You can name them in your will.",
      source: law(
        "Pennsylvania",
        "title 20, section 305",
        "https://www.palegis.us/statutes/consolidated/view-statute?txtType=PDF&ttl=20&div=0&chapter=3&section=5&subsctn=0",
      ),
    },
    financialPoa: {
      says: `${POA["N+2W"]} The person you name signs too.`,
      source: law(
        "Pennsylvania",
        "title 20, chapter 56",
        "https://www.palegis.us/statutes/consolidated/view-statute?txtType=HTM&ttl=20&div=0&chapter=56",
      ),
    },
  },
  RI: {
    will: {
      says: WILL_2W,
      source: law(
        "Rhode Island",
        "section 33-5-5",
        "https://webserver.rilegislature.gov/Statutes/TITLE33/33-5/33-5-5.htm",
      ),
    },
    healthAgent: {
      says: "The health care power of attorney is signed in front of two witnesses or a notary. A living will declaration is signed in front of two witnesses.",
      source: law(
        "Rhode Island",
        "section 23-4.10-2",
        "https://webserver.rilegislature.gov/Statutes/TITLE23/23-4.10/23-4.10-2.htm",
      ),
    },
    todDeed: {
      says: TOD_NO(),
      source: named(
        "Rhode Island bill S 2050 (2026)",
        "https://webserver.rilegislature.gov/BillText26/SenateText26/S2050.htm",
      ),
    },
    funeralAgent: {
      says: "Rhode Island's Department of Health has a form to name the person who decides about your funeral, signed in front of a notary. The person you name signs it too.",
      source: law(
        "Rhode Island",
        "section 5-33.3-3",
        "https://webserver.rilegislature.gov/Statutes/TITLE5/5-33.3/5-33.3-3.htm",
      ),
      links: [
        {
          label: "Rhode Island's funeral planning agent form",
          url: "https://health.ri.gov/forms/legal/FuneralPlanningDesignation.pdf",
        },
      ],
    },
    financialPoa: {
      says: `${POA.sig} Rhode Island's own short form needs a notary.`,
      source: law(
        "Rhode Island",
        "section 34-22-6.1",
        "https://webserver.rilegislature.gov/Statutes/TITLE34/34-22/34-22-6.1.htm",
      ),
    },
  },
  SC: {
    will: {
      says: WILL_2W,
      source: law(
        "South Carolina",
        "section 62-2-502",
        "https://www.scstatehouse.gov/code/t62c002.php",
      ),
    },
    healthAgent: {
      says: "The health care power of attorney is signed in front of two witnesses. A living will declaration is signed in front of two witnesses and a notary.",
      source: law(
        "South Carolina",
        "section 62-5-504",
        "https://www.scstatehouse.gov/code/t62c005.php",
      ),
    },
    todDeed: {
      says: TOD_NO(),
      source: named(
        "South Carolina bill S. 49",
        "https://www.scstatehouse.gov/sess126_2025-2026/bills/49.htm",
      ),
    },
    funeralAgent: null,
    financialPoa: {
      says: `${POA["N+2W"]} To be used after you can no longer decide for yourself, it is recorded with the county first.`,
      source: law(
        "South Carolina",
        "chapter 62-8",
        "https://www.scstatehouse.gov/code/t62c008.php",
      ),
    },
  },
  SD: {
    will: {
      says: `${WILL_2W} A will written and signed in your own hand also counts.`,
      source: law(
        "South Dakota",
        "section 29A-2-502",
        "https://sdlegislature.gov/api/Statutes/29A-2-502.html",
      ),
    },
    healthAgent: {
      says: HEALTH["2W|N"],
      source: law(
        "South Dakota",
        "section 34-12D-2",
        "https://sdlegislature.gov/api/Statutes/34-12D-2.html",
      ),
    },
    todDeed: {
      says: TOD_YES(),
      source: law(
        "South Dakota",
        "section 29A-6-408",
        "https://sdlegislature.gov/api/Statutes/29A-6-408.html",
      ),
    },
    funeralAgent: {
      says: FORM_IN_LAW("in front of a notary"),
      source: law(
        "South Dakota",
        "section 34-26-77",
        "https://sdlegislature.gov/api/Statutes/34-26-77.html?all=true",
      ),
    },
    financialPoa: {
      says: POA.N,
      source: law(
        "South Dakota",
        "section 59-12-4",
        "https://sdlegislature.gov/api/Statutes/59-12-4.html",
      ),
    },
  },
  TN: {
    will: null,
    healthAgent: {
      says: HEALTH["2W|N"],
      source: copy(
        "Tennessee",
        "section 68-11-1803",
        "https://codes.findlaw.com/tn/title-68-health-safety-and-environmental-protection/tn-code-sect-68-11-1803/",
      ),
    },
    todDeed: {
      says: TOD_NO(),
      source: named(
        "Tennessee bill SB 2029",
        "https://wapp.capitol.tn.gov/apps/BillInfo/Default.aspx?BillNumber=SB2029&GA=114",
      ),
    },
    funeralAgent: {
      says: VIA("durable power of attorney for health care"),
      source: copy(
        "Tennessee",
        "section 62-5-703",
        "https://codes.findlaw.com/tn/title-62-professions-businesses-and-trades/tn-code-sect-62-5-703/",
      ),
    },
    financialPoa: {
      says: POA.sig,
      source: copy(
        "Tennessee",
        "section 34-6-102",
        "https://codes.findlaw.com/tn/title-34-guardianship/tn-code-sect-34-6-102.html",
      ),
    },
  },
  TX: {
    will: {
      says: `${WILL_2W} Each witness must be at least 14.`,
      source: copy(
        "Texas",
        "Estates Code 251.051",
        "https://texas.public.law/statutes/tex._est._code_section_251.051",
      ),
    },
    healthAgent: {
      says: HEALTH["2W|N"],
      source: copy(
        "Texas",
        "Health and Safety Code 166.003",
        "https://texas.public.law/statutes/tex._health_and_safety_code_section_166.003",
      ),
    },
    todDeed: {
      says: TOD_YES(),
      source: copy(
        "Texas",
        "Estates Code 114.055",
        "https://texas.public.law/statutes/tex._est._code_section_114.055",
      ),
    },
    funeralAgent: {
      says: FORM_IN_LAW("in front of a notary", "The person you name signs to accept."),
      source: copy(
        "Texas",
        "Health and Safety Code 711.002",
        "https://texas.public.law/statutes/tex._health_and_safety_code_section_711.002",
      ),
    },
    financialPoa: {
      says: POA.N,
      source: copy(
        "Texas",
        "Estates Code 751.0021",
        "https://texas.public.law/statutes/tex._est._code_section_751.0021",
      ),
    },
  },
  UT: {
    will: {
      says: WILL_2W,
      source: law(
        "Utah",
        "section 75-2-502",
        "https://le.utah.gov/xcode/Title75/Chapter2/C75-2-S502_1800010118000101.html",
      ),
    },
    healthAgent: {
      says: HEALTH["1W"],
      source: law(
        "Utah",
        "section 75A-9-107",
        "https://le.utah.gov/xcode/Title75A/Chapter9/C75A-9-S107_2026010120250507.html",
      ),
    },
    todDeed: {
      says: TOD_YES(),
      source: copy(
        "Utah",
        "section 75-6-409",
        "https://codes.findlaw.com/ut/title-75-utah-uniform-probate-code/ut-code-sect-75-6-409/",
      ),
    },
    funeralAgent: {
      says: SIGNED_PAPER("when it is notarized, or signed the way a will is"),
      source: law(
        "Utah",
        "section 58-9-602",
        "https://le.utah.gov/xcode/Title58/Chapter9/C58-9-S602_2024090120240501.html",
      ),
    },
    financialPoa: {
      says: POA.N,
      source: law(
        "Utah",
        "chapter 75A-2",
        "https://le.utah.gov/xcode/Title75A/Chapter2/C75A-2_2024090120240501.xml",
      ),
    },
  },
  VT: {
    will: {
      says: WILL_2W,
      source: law(
        "Vermont",
        "title 14, section 5",
        "https://legislature.vermont.gov/statutes/section/14/001/00005",
      ),
    },
    healthAgent: {
      says: HEALTH["2W"],
      source: law(
        "Vermont",
        "title 18, section 9703",
        "https://legislature.vermont.gov/statutes/section/18/231/09703",
      ),
    },
    todDeed: {
      says: TOD_NO("Its law has a life estate deed that some people use instead."),
      source: law(
        "Vermont",
        "title 27, chapter 6",
        "https://legislature.vermont.gov/statutes/fullchapter/27/006",
      ),
    },
    funeralAgent: {
      says: "Vermont has no separate form. You name the person who decides about your funeral in your advance directive, signed in front of two witnesses.",
      source: law(
        "Vermont",
        "title 18, section 9702",
        "https://legislature.vermont.gov/statutes/section/18/231/09702",
      ),
    },
    financialPoa: {
      says: POA.sig,
      source: law(
        "Vermont",
        "title 14, chapter 127",
        "https://legislature.vermont.gov/statutes/fullchapter/14/127",
      ),
    },
  },
  VA: {
    will: {
      says: WILL_2W,
      source: law(
        "Virginia",
        "section 64.2-403",
        "https://law.lis.virginia.gov/vacode/title64.2/chapter4/section64.2-403/",
      ),
    },
    healthAgent: {
      says: HEALTH["2W"],
      source: law(
        "Virginia",
        "section 54.1-2982",
        "https://law.lis.virginia.gov/vacode/title54.1/chapter29/section54.1-2982/",
      ),
    },
    todDeed: {
      says: TOD_YES(),
      source: law(
        "Virginia",
        "title 64.2, chapter 6, article 5",
        "https://law.lis.virginia.gov/vacodefull/title64.2/chapter6/article5/",
      ),
    },
    funeralAgent: {
      says: SIGNED_PAPER("when it is notarized, and the person you name signs to accept"),
      source: law(
        "Virginia",
        "section 54.1-2825",
        "https://law.lis.virginia.gov/vacode/title54.1/chapter28/section54.1-2825/",
      ),
    },
    financialPoa: {
      says: POA.sig,
      source: law(
        "Virginia",
        "section 64.2-1603",
        "https://law.lis.virginia.gov/vacode/title64.2/chapter16/section64.2-1603/",
      ),
    },
  },
  WA: {
    will: {
      says: WILL_2W,
      source: law(
        "Washington",
        "RCW 11.12.020",
        "https://app.leg.wa.gov/RCW/default.aspx?cite=11.12.020",
      ),
    },
    healthAgent: {
      says: HEALTH["2W|N"],
      source: law(
        "Washington",
        "RCW 11.125.050",
        "https://app.leg.wa.gov/RCW/default.aspx?cite=11.125.050",
      ),
    },
    todDeed: {
      says: TOD_YES(),
      source: law(
        "Washington",
        "RCW 64.80",
        "https://app.leg.wa.gov/RCW/default.aspx?cite=64.80&full=true",
      ),
    },
    funeralAgent: {
      says: SIGNED_PAPER("when one witness signs it too"),
      source: law(
        "Washington",
        "RCW 68.50.160",
        "https://app.leg.wa.gov/RCW/default.aspx?cite=68.50.160",
      ),
    },
    financialPoa: {
      says: POA["2W|N"],
      source: law(
        "Washington",
        "RCW 11.125.050",
        "https://app.leg.wa.gov/RCW/default.aspx?cite=11.125.050",
      ),
    },
  },
  WV: {
    will: null,
    healthAgent: {
      says: HEALTH["2W+N"],
      source: copy(
        "West Virginia",
        "section 16-30-4",
        "https://codes.findlaw.com/wv/chapter-16-public-health/wv-code-sect-16-30-4/",
      ),
    },
    todDeed: {
      says: TOD_YES(),
      source: copy(
        "West Virginia",
        "section 36-12-9",
        "https://codes.findlaw.com/wv/chapter-36-estates-and-property/wv-code-sect-36-12-9/",
      ),
    },
    funeralAgent: null,
    financialPoa: {
      says: POA.N,
      source: copy(
        "West Virginia",
        "section 39B-1-105",
        "https://codes.findlaw.com/wv/chapter-39b-uniform-power-of-attorney-act/wv-code-sect-39b-1-105.html",
      ),
    },
  },
  WI: {
    will: {
      says: WILL_2W,
      source: law(
        "Wisconsin",
        "section 853.03",
        "https://docs.legis.wisconsin.gov/document/statutes/853.03",
      ),
    },
    healthAgent: {
      says: HEALTH["2W"],
      source: law(
        "Wisconsin",
        "section 155.10",
        "https://docs.legis.wisconsin.gov/statutes/statutes/155/10",
      ),
    },
    todDeed: {
      says: TOD_YES(),
      source: law(
        "Wisconsin",
        "section 705.15",
        "https://docs.legis.wisconsin.gov/document/statutes/705.15",
      ),
    },
    funeralAgent: {
      says: "Wisconsin uses the Department of Health Services form F-00086, signed in front of two witnesses or a notary.",
      source: law(
        "Wisconsin",
        "chapter 154",
        "https://docs.legis.wisconsin.gov/statutes/statutes/154.pdf",
      ),
      links: [
        {
          label: "Wisconsin's authorization for final disposition (F-00086)",
          url: "https://www.dhs.wisconsin.gov/forms/advdirectives/f00086.pdf",
        },
      ],
    },
    financialPoa: {
      says: POA.sig,
      source: law(
        "Wisconsin",
        "chapter 244",
        "https://docs.legis.wisconsin.gov/statutes/statutes/244.pdf",
      ),
    },
  },
  WY: {
    will: {
      says: WILL_2W,
      source: law("Wyoming", "title 2", "https://wyoleg.gov/statutes/compress/title02.pdf"),
    },
    healthAgent: {
      says: HEALTH["2W|N"],
      source: law("Wyoming", "title 35", "https://wyoleg.gov/statutes/compress/title35.pdf"),
    },
    todDeed: {
      says: TOD_YES(),
      source: law("Wyoming", "title 2", "https://www.wyoleg.gov/statutes/compress/title02.pdf"),
    },
    funeralAgent: {
      says: SIGNED_PAPER("and the law sets no witness rule"),
      source: law("Wyoming", "title 2", "https://wyoleg.gov/statutes/compress/title02.pdf"),
    },
    financialPoa: {
      says: POA.sig,
      source: law("Wyoming", "title 3", "https://wyoleg.gov/statutes/compress/title03.pdf"),
    },
  },
};

const said = (s: Says, name: string): string => (typeof s === "function" ? s(name) : s);

/**
 * A state's rule for one topic on a given date (YYYY-MM-DD), worded the same for everyone.
 * Unknown when the cell was not confirmed from a primary source, or the state is unknown.
 */
export function ruleFor(state: StateCode | null, topic: RuleTopic, onDate: string): Rule {
  if (!state) return { known: false };
  const cell =
    topic === "trustDeed"
      ? TRUST_DEED[state]
      : topic === "deedSigning"
        ? DEED_SIGNING[state]
        : RULES[state][topic];
  if (!cell) return { known: false };
  // "DC has a transfer-on-death deed" reads better than "District of Columbia has".
  const name = state === "DC" ? "DC" : stateName(state);
  const says = cell.later && onDate >= cell.later.from ? cell.later.says : cell.says;
  return {
    known: true,
    says: said(says, name),
    source: cell.source,
    readOn: RULES_READ_ON,
    ...(cell.links ? { links: cell.links } : {}),
  };
}
