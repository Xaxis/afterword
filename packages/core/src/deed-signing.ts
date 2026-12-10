/**
 * Signing a deed, state by state: witnesses beside the notary, and when a spouse must sign too
 * (docs/research/09-deed-signing.md and docs/research/data/deed-signing.json). Alabama's code
 * could not be read, so it stays unknown. Data only: state-rules.ts reads it.
 */
import type { Cell } from "./state-rules";
import type { StateCode } from "./states";

export const DEED_SIGNING: Readonly<Record<StateCode, Cell>> = {
  AL: null,
  AK: {
    says: "A deed in Alaska is signed in front of a notary. No witnesses are needed. If you're married, your spouse signs the deed of your home too, even if they aren't on it.",
    source: {
      label: "Alaska law",
      url: "https://www.akleg.gov/basis/statutes.asp?media=print&secStart=34.15.010&secEnd=34.15.160",
    },
  },
  AZ: {
    says: "A deed in Arizona is signed in front of a notary. No witnesses are needed. If you're married and the home is community property, you both sign.",
    source: { label: "Arizona law", url: "https://www.azleg.gov/ars/33/00401.htm" },
  },
  AR: {
    says: "A deed in Arkansas is signed in front of a notary. No witnesses are needed.",
    source: {
      label: "Pulaski County Clerk, recording requirements",
      url: "https://media.ark.org/pulaskiclerk/RERecordingRequirementsStatute-1.pdf",
    },
  },
  CA: {
    says: "A deed in California is signed in front of a notary. No witnesses are needed. The notary takes your thumbprint in their journal. If you're married and the home is community property, you both sign.",
    source: {
      label: "California law",
      url: "https://california.public.law/codes/ca_gov't_code_section_27287",
      copy: true,
    },
  },
  CO: {
    says: "A deed in Colorado is signed in front of a notary. No witnesses are needed.",
    source: {
      label: "Colorado law",
      url: "https://colorado.public.law/statutes/crs_38-35-101",
      copy: true,
    },
  },
  CT: {
    says: "A deed in Connecticut is signed in front of a notary and two witnesses. The notary may be one of them.",
    source: { label: "Connecticut law", url: "https://www.cga.ct.gov/current/pub/chap_821.htm" },
  },
  DE: {
    says: "A deed in Delaware is signed in front of a notary. No witnesses are needed.",
    source: {
      label: "Delaware law",
      url: "https://delcode.delaware.gov/title25/c001/sc02/index.html",
    },
  },
  DC: {
    says: "A deed in DC is signed in front of a notary. No witnesses are needed.",
    source: {
      label: "DC law",
      url: "https://code.dccouncil.gov/us/dc/council/code/sections/42-401",
    },
  },
  FL: {
    says: "A deed in Florida is signed in front of a notary and two witnesses, whose names and addresses are printed under their signatures. The notary may be one of them. If you're married, your spouse signs the deed of your home too, even if they aren't on it.",
    source: {
      label: "Florida law",
      url: "http://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0600-0699/0689/Sections/0689.01.html",
    },
  },
  GA: {
    says: "A deed in Georgia is signed in front of a notary, who is the official witness, and one more witness.",
    source: {
      label: "Georgia law",
      url: "https://law.resource.org/pub/us/code/ga/gov.ga.ocga.2019.08.21.release.73.zip",
      copy: true,
    },
  },
  HI: {
    says: "A deed in Hawaii is signed in front of a notary. No witnesses are needed.",
    source: {
      label: "Hawaii law",
      url: "https://data.capitol.hawaii.gov/hrscurrent/Vol12_Ch0501-0588/HRS0502/HRS_0502-0041.htm",
    },
  },
  ID: {
    says: "A deed in Idaho is signed in front of a notary. No witnesses are needed. If you're married and the home is community property, you both sign.",
    source: {
      label: "Idaho law",
      url: "https://legislature.idaho.gov/statutesrules/idstat/Title55/T55CH6/SECT55-601",
    },
  },
  IL: {
    says: "A deed in Illinois is signed in front of a notary. No witnesses are needed. If you're married, your spouse signs the deed of your home too, even if they aren't on it.",
    source: {
      label: "Illinois law",
      url: "https://ftp.ilga.gov/ILCS/Ch%200765/Act%200005/076500050K20.html",
    },
  },
  IN: {
    says: "A deed in Indiana is signed in front of a notary. No witnesses are needed. The county also asks for a statement of who prepared the deed and that Social Security numbers were left off.",
    source: { label: "Indiana law", url: "https://iga.in.gov/ic/2026/Title_32.html" },
  },
  IA: {
    says: "A deed in Iowa is signed in front of a notary. No witnesses are needed. If you're married, your spouse signs the deed of your home too, even if they aren't on it.",
    source: { label: "Iowa law", url: "https://www.legis.iowa.gov/docs/code/558.20.pdf" },
  },
  KS: {
    says: "A deed in Kansas is signed in front of a notary. No witnesses are needed. If you're married, your spouse signs the deed of your home too, even if they aren't on it.",
    source: {
      label: "Kansas law",
      url: "https://www.ksrevisor.gov/statutes/chapters/ch58/058_022_0009.html",
    },
  },
  KY: {
    says: "A deed in Kentucky is signed in front of a notary. No witnesses are needed. The trustee also signs the deed's consideration certificate in front of a notary. If you're married, your spouse signs too, to give up their rights in the home, even if they aren't on the deed.",
    source: {
      label: "Kentucky law",
      url: "https://apps.legislature.ky.gov/law/statutes/statute.aspx?id=35592",
    },
  },
  LA: {
    says: "A deed in Louisiana is signed in front of a notary and two more witnesses, with their names printed under their signatures.",
    source: { label: "Louisiana law", url: "https://legis.la.gov/legis/LawPrint.aspx?d=109075" },
  },
  ME: {
    says: "A deed in Maine is signed in front of a notary. No witnesses are needed.",
    source: {
      label: "Maine law",
      url: "https://legislature.maine.gov/statutes/33/title33sec203.html",
    },
  },
  MD: {
    says: "A deed in Maryland is signed in front of a notary. No witnesses are needed. The deed must say who prepared it.",
    source: {
      label: "Maryland law",
      url: "https://mgaleg.maryland.gov/mgawebsite/Laws/StatuteText?article=grp&section=4-101&enactments=false",
    },
  },
  MA: {
    says: "A deed in Massachusetts is signed in front of a notary. No witnesses are needed. If you're married and your spouse lives there, their homestead rights stay unless they sign to release them.",
    source: {
      label: "Massachusetts law",
      url: "https://malegislature.gov/Laws/GeneralLaws/PartII/TitleI/Chapter183/Section29",
    },
  },
  MI: {
    says: "A deed in Michigan is signed in front of a notary. No witnesses are needed.",
    source: {
      label: "Michigan law",
      url: "https://www.legislature.mi.gov/Laws/MCL?objectName=mcl-565-8",
    },
  },
  MN: {
    says: "A deed in Minnesota is signed in front of a notary. No witnesses are needed. If you're married, your spouse signs the deed of your home too, even if they aren't on it.",
    source: { label: "Minnesota law", url: "https://www.revisor.mn.gov/statutes/cite/507.24" },
  },
  MS: {
    says: "A deed in Mississippi is signed in front of a notary. No witnesses are needed. If you're married, your spouse signs the deed of your home too, even if they aren't on it.",
    source: {
      label: "Mississippi bill text",
      url: "https://billstatus.ls.state.ms.us/documents/2020/pdf/HB/1100-1199/HB1156SG.pdf",
    },
  },
  MO: {
    says: "A deed in Missouri is signed in front of a notary. No witnesses are needed. The deed says whether you're married, and if you are, your spouse signs too.",
    source: {
      label: "Missouri law",
      url: "https://revisor.mo.gov/main/OneSection.aspx?section=442.130",
    },
  },
  MT: {
    says: "A deed in Montana is signed in front of a notary. No witnesses are needed. If you're married and the home is a declared homestead, you both sign.",
    source: {
      label: "Montana law",
      url: "https://leg.mt.gov/bills/mca/title_0700/chapter_0210/part_0020/section_0030/0700-0210-0020-0030.html",
    },
  },
  NE: {
    says: "A deed in Nebraska is signed in front of a notary. No witnesses are needed. If you're married, your spouse signs the deed of your home too, even if they aren't on it.",
    source: {
      label: "Nebraska law",
      url: "https://nebraskalegislature.gov/laws/statutes.php?statute=76-211",
    },
  },
  NV: {
    says: "A deed in Nevada is signed in front of a notary. No witnesses are needed. If you're married and the home is community property, you both sign.",
    source: { label: "Nevada law", url: "https://www.leg.state.nv.us/NRS/NRS-111.html" },
  },
  NH: {
    says: "A deed in New Hampshire is signed in front of a notary. No witnesses are needed. If you're married, your spouse signs the deed of your home too, even if they aren't on it. A deed into your own revocable trust keeps your homestead rights unless it says otherwise.",
    source: {
      label: "New Hampshire law",
      url: "https://www.gencourt.state.nh.us/rsa/html/XLVIII/477/477-mrg.htm",
    },
  },
  NJ: {
    says: "A deed in New Jersey is signed in front of a notary. No witnesses are needed. If you're married, your spouse usually signs too, because their right to live in the home survives the deed otherwise.",
    source: {
      label: "New Jersey law",
      url: "https://lis.njleg.state.nj.us/nxt/gateway.dll/statutes/1/44323/44838?f=templates$fn=document-frame.htm$3.0$vid=Publish:10.1048/Enu",
    },
  },
  NM: {
    says: "A deed in New Mexico is signed in front of a notary. No witnesses are needed. If you're married and the home is community property, you both sign.",
    source: {
      label: "New Mexico law",
      url: "https://nmonesource.com/nmos/nmsa/en/4408/1/document.do",
    },
  },
  NY: {
    says: "A deed in New York is signed in front of a notary. No witnesses are needed.",
    source: { label: "New York law", url: "https://www.nysenate.gov/legislation/laws/RPP/291" },
  },
  NC: {
    says: "A deed in North Carolina is signed in front of a notary. No witnesses are needed. If you're married, your spouse signs too, to give up their rights in the home, even if they aren't on the deed.",
    source: {
      label: "North Carolina law",
      url: "https://www.ncleg.gov/EnactedLegislation/Statutes/PDF/BySection/Chapter_47/GS_47-14.pdf",
    },
  },
  ND: {
    says: "A deed in North Dakota is signed in front of a notary. No witnesses are needed. If you're married, your spouse signs the deed of your home too, even if they aren't on it.",
    source: { label: "North Dakota law", url: "https://www.ndlegis.gov/cencode/t47c19.pdf" },
  },
  OH: {
    says: "A deed in Ohio is signed in front of a notary. No witnesses are needed. If you're married, your spouse signs too, to give up their rights in the home, even if they aren't on the deed.",
    source: { label: "Ohio law", url: "https://codes.ohio.gov/ohio-revised-code/section-5301.01" },
  },
  OK: {
    says: "A deed in Oklahoma is signed in front of a notary. No witnesses are needed. If you're married, your spouse signs the deed of your home too, even if they aren't on it.",
    source: {
      label: "Oklahoma law",
      url: "https://www.oscn.net/applications/oscn/DeliverDocument.asp?CiteID=66325",
    },
  },
  OR: {
    says: "A deed in Oregon is signed in front of a notary. No witnesses are needed.",
    source: {
      label: "Oregon law",
      url: "https://www.oregonlegislature.gov/bills_laws/ors/ors093.html",
    },
  },
  PA: {
    says: "A deed in Pennsylvania is signed in front of a notary. No witnesses are needed.",
    source: {
      label: "Philadelphia Records Department, deeds",
      url: "https://www.phila.gov/records/DocumentRecording/Deeds.html",
    },
  },
  RI: {
    says: "A deed in Rhode Island is signed in front of a notary. No witnesses are needed.",
    source: {
      label: "Rhode Island law",
      url: "https://webserver.rilegislature.gov/Statutes/TITLE34/34-11/34-11-1.htm",
    },
  },
  SC: {
    says: "A deed in South Carolina is signed in front of two witnesses, and one of them later swears to it, or you acknowledge it before a notary, before it is recorded.",
    source: { label: "South Carolina law", url: "https://www.scstatehouse.gov/code/t27c007.php" },
  },
  SD: {
    says: "A deed in South Dakota is signed in front of a notary. No witnesses are needed. If you're married, your spouse signs the deed of your home too, even if they aren't on it.",
    source: {
      label: "South Dakota law",
      url: "https://sdlegislature.gov/api/Statutes/43-28-8.html",
    },
  },
  TN: {
    says: "A deed in Tennessee is signed in front of a notary. No witnesses are needed.",
    source: {
      label: "Shelby County Register, filing guidelines",
      url: "https://register.shelby.tn.us/filing-guidelines",
    },
  },
  TX: {
    says: "A deed in Texas is signed in front of a notary. No witnesses are needed. If you're married, your spouse signs the deed of your home too, even if they aren't on it. A home in your own revocable trust keeps its homestead status.",
    source: { label: "Texas law", url: "https://tcss.legis.texas.gov/resources/PR/htm/PR.12.htm" },
  },
  UT: {
    says: "A deed in Utah is signed in front of a notary. No witnesses are needed.",
    source: {
      label: "Utah law",
      url: "https://le.utah.gov/xcode/Title57/Chapter3/C57-3-S101_2025110620251206.html",
    },
  },
  VT: {
    says: "A deed in Vermont is signed in front of a notary. No witnesses are needed. If you're married, your spouse signs the deed of your home too, even if they aren't on it.",
    source: {
      label: "Vermont law",
      url: "https://legislature.vermont.gov/statutes/section/27/005/00341",
    },
  },
  VA: {
    says: "A deed in Virginia is signed in front of a notary. No witnesses are needed.",
    source: {
      label: "Virginia law",
      url: "https://law.lis.virginia.gov/vacodefull/title55.1/chapter6/",
    },
  },
  WA: {
    says: "A deed in Washington is signed in front of a notary. No witnesses are needed. If you're married and the home is community property or your homestead, you both sign.",
    source: {
      label: "Washington law",
      url: "https://app.leg.wa.gov/RCW/default.aspx?cite=64.04&full=true",
    },
  },
  WV: {
    says: "A deed in West Virginia is signed in front of a notary. No witnesses are needed. Since July 2025, a deed with nothing paid for it must also be signed by the person receiving it (for a trust, the trustee) in front of a notary, or it is void.",
    source: {
      label: "West Virginia bill text",
      url: "https://www.wvlegislature.gov/Bill_Text_HTML/2025_SESSIONS/RS/bills/sb102%20sub1%20enr.pdf",
    },
  },
  WI: {
    says: "A deed in Wisconsin is signed in front of a notary. No witnesses are needed. If you're married, your spouse signs the deed of your home too, even if they aren't on it.",
    source: {
      label: "Wisconsin law",
      url: "https://docs.legis.wisconsin.gov/document/statutes/706.05",
    },
  },
  WY: {
    says: "A deed in Wyoming is signed in front of a notary. No witnesses are needed. If you're married, your spouse signs the deed of your home too, even if they aren't on it.",
    source: { label: "Wyoming law", url: "https://wyoleg.gov/statutes/compress/title34.pdf" },
  },
};
