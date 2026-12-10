/**
 * Moving a home into the owner's own revocable living trust: the transfer tax and the forms that go
 * with the deed, state by state (docs/research/10-deeds-into-trust.md, sections 4 and 7, and
 * docs/research/data/deed-recording.json). A state whose tax answer rests only on a budget table
 * (NCSL) and that needs no form is left unknown. Data only: state-rules.ts reads it.
 */
import type { Cell } from "./state-rules";
import type { StateCode } from "./states";

const EXEMPT = "A deed into your own living trust, with nothing paid for it, owes no transfer tax.";

const form = (label: string, url: string) => ({ label, url });

export const TRUST_DEED: Readonly<Record<StateCode, Cell>> = {
  AL: {
    says: "Alabama charges its deed tax on the home's value, even on a deed into your own trust. The county also asks for Form RT-1, unless the deed states the home's value.",
    source: {
      label: "Alabama law, section 40-22-1",
      url: "https://codes.findlaw.com/al/title-40-revenue-and-taxation/al-code-sect-40-22-1.html",
      copy: true,
    },
    links: [
      form(
        "Alabama Form RT-1",
        "https://www.revenue.alabama.gov/wp-content/uploads/2021/10/RT-1.pdf",
      ),
    ],
  },
  AK: null,
  AZ: {
    says: "Arizona has no transfer tax on a deed into your own living trust. A deed to a trustee must also name the trust's beneficiaries and their addresses (Arizona law, section 33-404).",
    source: {
      label: "Arizona constitution, article 9, section 24",
      url: "https://www.azleg.gov/const/9/24.htm",
    },
  },
  AR: {
    says: `${EXEMPT} Arkansas asks for its Affidavit of Compliance with the deed, claiming "consideration of $100 or less."`,
    source: {
      label: "Arkansas Department of Finance and Administration",
      url: "https://www.dfa.arkansas.gov/office/taxes/excise-tax-administration/miscellaneous-tax/arkansas-miscellaneous-tax-laws/real-property-transfer/",
    },
    links: [
      form(
        "Arkansas Affidavit of Compliance",
        "https://www.dfa.arkansas.gov/wp-content/uploads/realestatecertificate_1.pdf",
      ),
    ],
  },
  CA: {
    says: `${EXEMPT} The deed states why (Revenue and Taxation Code 11930), and a Preliminary Change of Ownership Report goes with it. The home isn't reassessed while the trust can be changed.`,
    source: {
      label: "California law, Revenue and Taxation Code 11930",
      url: "https://california.public.law/codes/ca_rev_and_tax_code_section_11930",
      copy: true,
    },
    links: [
      form(
        "Preliminary Change of Ownership Report (Los Angeles County's copy; your county has its own)",
        "https://www.lavote.gov/docs/rrcc/documents/PCOR.pdf",
      ),
    ],
  },
  CO: {
    says: EXEMPT,
    source: {
      label: "Colorado law, section 39-13-102",
      url: "https://colorado.public.law/statutes/crs_39-13-102",
      copy: true,
    },
  },
  CT: {
    says: `${EXEMPT} Connecticut asks for its conveyance tax return, Form OP-236, with the exemption code, and Schedule B, which lists the trust's beneficiaries.`,
    source: {
      label: "Connecticut law, chapter 223",
      url: "https://www.cga.ct.gov/current/pub/chap_223.htm",
    },
    links: [
      form(
        "Connecticut Form OP-236 and Schedule B",
        "https://portal.ct.gov/drs/drs-forms/current-year-forms/real-estate-tax-forms",
      ),
    ],
  },
  DE: {
    says: `${EXEMPT} Delaware asks for its Realty Transfer Tax Affidavit (RTT-TAX), with Part D filled in.`,
    source: {
      label: "Delaware law, title 30, chapter 54",
      url: "https://delcode.delaware.gov/title30/c054/sc01/index.html",
    },
    links: [
      form(
        "Delaware Form RTT-TAX (Sussex County's copy)",
        "https://sussexcountyde.gov/sites/default/files/forms/RTT-TAX.pdf",
      ),
    ],
  },
  DC: {
    says: `${EXEMPT} DC asks for Form FP 7/C, with a copy of the trust or a certification of trust.`,
    source: {
      label: "DC law, section 42-1102",
      url: "https://code.dccouncil.gov/us/dc/council/code/sections/42-1102",
    },
    links: [
      form(
        "DC Form FP 7/C",
        "https://otr.cfo.dc.gov/sites/default/files/dc/sites/otr/publication/attachments/ROD%201%20-%20Real%20Property%20Recordation%20and%20Transfer%20Tax%20%28Form%20FP%207C%29.pdf",
      ),
      form(
        "What DC asks for to claim the exemption (ROD-4)",
        "https://otr.cfo.dc.gov/sites/default/files/dc/sites/otr/documents/ROD-4%20Documentation%20Required%20for%20Claiming%20Exemption_0.pdf",
      ),
    ],
  },
  FL: {
    says: "A deed into your own living trust, with nothing paid for it, owes no documentary stamp tax. If you're married and your spouse isn't on the deed, your spouse must sign it too.",
    source: {
      label: "Florida rule 12B-4.013",
      url: "https://www.law.cornell.edu/regulations/florida/Fla-Admin-Code-Ann-R-12B-4-013",
      copy: true,
    },
  },
  GA: {
    says: `${EXEMPT} Georgia still asks for Form PT-61, filed online with an exemption code.`,
    source: {
      label: "Georgia law, section 48-6-2",
      url: "https://codes.findlaw.com/ga/title-48-revenue-and-taxation/ga-code-sect-48-6-2.html",
      copy: true,
    },
    links: [form("File Georgia's PT-61 online", "http://apps.gsccca.org/pt61efiling/")],
  },
  HI: {
    says: `${EXEMPT} Hawaii asks for Form P-64B, Part IV, filed with the deed.`,
    source: {
      label: "Hawaii Department of Taxation, Form P-64B instructions",
      url: "https://files.hawaii.gov/tax/forms/current/p64bins.pdf",
    },
    links: [form("Hawaii Form P-64B", "https://files.hawaii.gov/tax/forms/current/p64b.pdf")],
  },
  ID: null,
  IL: {
    says: `${EXEMPT} In Cook County, an exempt deed also needs a Grantor/Grantee Affidavit.`,
    source: {
      label: "Illinois law, 35 ILCS 200/31-45",
      url: "https://www.ilga.gov/legislation/ilcs/fulltext.asp?DocName=003502000K31-45",
    },
    links: [
      form(
        "Cook County recording forms",
        "https://www.cookcountyclerkil.gov/recordings/forms-recording",
      ),
    ],
  },
  IN: null,
  IA: {
    says: EXEMPT,
    source: {
      label: "Iowa law, section 428A.1",
      url: "https://www.legis.iowa.gov/docs/code/428A.1.pdf",
    },
  },
  KS: null,
  KY: {
    says: `${EXEMPT} Kentucky's deed itself carries a consideration certificate, sworn in front of a notary and signed by you and the trustee.`,
    source: {
      label: "Kentucky law, section 142.050",
      url: "https://apps.legislature.ky.gov/law/statutes/statute.aspx?id=43160",
    },
    links: [
      form(
        "Kentucky law on the consideration certificate (section 382.135)",
        "https://apps.legislature.ky.gov/law/statutes/statute.aspx?id=47942",
      ),
    ],
  },
  LA: {
    says: "In Louisiana a home goes into a trust by an act signed in front of a notary and two witnesses, and the trust or an extract of it is recorded in the parish. This is one to do with a lawyer.",
    source: {
      label: "Louisiana law, section 9:2092",
      url: "https://legis.la.gov/Legis/Law.aspx?d=106918",
    },
  },
  ME: {
    says: `${EXEMPT} Maine still asks for its Real Estate Transfer Tax Declaration, with exemption code 22 (a deed to a trustee).`,
    source: {
      label: "Maine law, title 36, section 4641-C",
      url: "https://legislature.maine.gov/statutes/36/title36sec4641-C.html",
    },
    links: [
      form(
        "Maine Real Estate Transfer Tax Declaration",
        "https://www.maine.gov/revenue/sites/maine.gov.revenue/files/2024-10/RETT_declaration_form.pdf",
      ),
    ],
  },
  MD: {
    says: `${EXEMPT} Maryland asks for a Land Instrument Intake Sheet, and the deed must say who prepared it: a Maryland lawyer, or a person named in the deed.`,
    source: {
      label: "Maryland law, Real Property 3-104",
      url: "https://mgaleg.maryland.gov/mgawebsite/Laws/StatuteText?article=grp&section=3-104&enactments=false",
    },
    links: [
      form(
        "Maryland Land Instrument Intake Sheet",
        "https://www.mdcourts.gov/sites/default/files/court-forms/courtforms/circuit/intakesheet_download.pdf/intakesheet_download.pdf",
      ),
    ],
  },
  MA: {
    says: EXEMPT,
    source: {
      label: "Massachusetts law, chapter 64D, section 1",
      url: "https://malegislature.gov/Laws/GeneralLaws/PartI/TitleIX/Chapter64D/Section1",
    },
  },
  MI: {
    says: `${EXEMPT} Within 45 days, the new owner files a Property Transfer Affidavit (Form 2766) with the city or township assessor and ticks the trust box. The home isn't reassessed.`,
    source: {
      label: "Michigan law, section 207.526",
      url: "https://www.legislature.mi.gov/Laws/MCL?objectName=mcl-207-526",
    },
    links: [
      form(
        "Michigan Property Transfer Affidavit (Form 2766)",
        "https://www.michigan.gov/taxes/-/media/Project/Websites/treasury/Forms/Local-Government/2766.pdf",
      ),
    ],
  },
  MN: {
    says: "Minnesota charges its minimum deed tax of $1.65 on a deed into your own trust. Afterward, apply again for your homestead with the county, or it ends the next year.",
    source: {
      label: "Minnesota law, section 287.21",
      url: "https://www.revisor.mn.gov/statutes/cite/287.21",
    },
  },
  MS: null,
  MO: {
    says: "Missouri has no transfer tax on deeds.",
    source: {
      label: "Missouri constitution, article X, section 25",
      url: "https://revisor.mo.gov/main/PageSelect.aspx?section=X%20%20%20%2025&bid=32062&constit=y",
    },
  },
  MT: {
    says: "Montana has no transfer tax on deeds. It asks for a Realty Transfer Certificate with the deed.",
    source: {
      label: "Montana constitution, article VIII, section 17",
      url: "https://leg.mt.gov/bills/mca/title_0000/article_0080/part_0010/section_0170/0000-0080-0010-0170.html",
    },
    links: [
      form(
        "Montana Realty Transfer Certificate",
        "https://revenuefiles.mt.gov/files/Forms/Realty_Transfer_Certificate_Form_RTC.pdf",
      ),
    ],
  },
  NE: {
    says: `${EXEMPT} Nebraska asks for its Real Estate Transfer Statement, Form 521.`,
    source: {
      label: "Nebraska Department of Revenue, deeds to trustees",
      url: "https://revenue.nebraska.gov/sites/revenue.nebraska.gov/files/doc/pad/legal/dir_12-2_deeds_to_trustees.pdf",
    },
    links: [
      form(
        "Nebraska Form 521",
        "https://revenue.nebraska.gov/sites/default/files/doc/pad/forms/521_Real_Estate_Transfer_Statement.pdf",
      ),
    ],
  },
  NV: {
    says: `${EXEMPT} Nevada asks for a Declaration of Value claiming exemption 7.`,
    source: {
      label: "Nevada law, section 375.090",
      url: "https://www.leg.state.nv.us/nrs/nrs-375.html#NRS375Sec090",
    },
    links: [
      form(
        "Nevada Declaration of Value (Clark County's copy)",
        "https://www.clarkcountynv.gov/assets/documents/government/elected_officials/county_recorder/dv-packet-2025.pdf",
      ),
    ],
  },
  NH: {
    says: `${EXEMPT} Within 30 days after recording, New Hampshire asks for Forms CD-57-S, CD-57-P and PA-34.`,
    source: {
      label: "New Hampshire law, section 78-B:2",
      url: "https://gc.nh.gov/rsa/html/V/78-B/78-B-2.htm",
    },
    links: [
      form(
        "Form CD-57-S",
        "https://www.revenue.nh.gov/sites/g/files/ehbemt736/files/documents/cd-57-s.pdf",
      ),
      form(
        "Form CD-57-P",
        "https://www.revenue.nh.gov/sites/g/files/ehbemt736/files/documents/cd-57-p.pdf",
      ),
      form(
        "Form PA-34",
        "https://www.revenue.nh.gov/sites/g/files/ehbemt736/files/documents/pa-34-inventory-property-transfer-form.pdf",
      ),
    ],
  },
  NJ: {
    says: "New Jersey's realty transfer fee rules for a deed into a trust are unsettled, and a remaining mortgage can count toward the fee. This is one to do with a lawyer.",
    source: {
      label: "New Jersey Treasury, realty transfer fee questions",
      url: "https://www.nj.gov/treasury/taxation/lpt/rtffaqs.shtml",
    },
  },
  NM: null,
  NY: {
    says: `${EXEMPT} New York asks for Form TP-584 and, outside New York City, Form RP-5217. New York City has its own forms.`,
    source: {
      label: "New York law, Tax Law 1405",
      url: "https://www.nysenate.gov/legislation/laws/TAX/1405",
    },
    links: [
      form(
        "New York Form TP-584",
        "https://www.tax.ny.gov/pdf/current_forms/property/tp584_fill_in.pdf",
      ),
      form(
        "Filing Form RP-5217",
        "https://www.tax.ny.gov/pit/property/new-homebuyers/filing-rp5217.htm",
      ),
      form(
        "New York City's transfer tax",
        "https://www.nyc.gov/site/finance/property/property-real-property-transfer-tax-rptt.page",
      ),
    ],
  },
  NC: {
    says: EXEMPT,
    source: {
      label: "North Carolina law, G.S. 105-228.29",
      url: "https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/BySection/Chapter_105/GS_105-228.29.html",
    },
  },
  ND: {
    says: "In North Dakota the deed itself states the exemption that applies, certified by the trustee, and the county auditor certifies on it that the taxes are paid.",
    source: {
      label: "North Dakota law, chapter 11-18",
      url: "https://www.ndlegis.gov/cencode/t11c18.pdf",
    },
  },
  OH: {
    says: `${EXEMPT} Ohio asks for a statement of why the deed is exempt from the conveyance fee (Form DTE 100EX).`,
    source: {
      label: "Ohio law, section 319.54",
      url: "https://codes.ohio.gov/ohio-revised-code/section-319.54",
    },
  },
  OK: {
    says: EXEMPT,
    source: {
      label: "Oklahoma law, title 68, section 3202",
      url: "https://www.oscn.net/applications/oscn/DeliverDocument.asp?CiteID=93208",
    },
  },
  OR: {
    says: `${EXEMPT} In Washington County only, file Form J.13 within 15 days of recording.`,
    source: {
      label: "Oregon law, section 306.815",
      url: "https://oregon.public.law/statutes/ors_306.815",
      copy: true,
    },
    links: [
      form(
        "Washington County Form J.13",
        "https://washingtoncountyor.gov/at/recording/documents/j13-exemption-form-under-13999/download",
      ),
    ],
  },
  PA: {
    says: `${EXEMPT} Pennsylvania asks for Form REV-183 with a complete copy of the trust. Philadelphia has its own statement of value for deeds from January 1, 2027.`,
    source: {
      label: "Pennsylvania rule 91.156",
      url: "https://www.pacodeandbulletin.gov/Display/pacode?file=/secure/pacode/data/061/chapter91/s91.156.html",
    },
    links: [
      form(
        "Pennsylvania Form REV-183",
        "https://www.pa.gov/content/dam/copapwp-pagov/en/revenue/documents/formsandpublications/formsforindividuals/rtt/documents/rev-183.pdf",
      ),
      form(
        "Philadelphia statement of value",
        "https://www.phila.gov/media/20261201114819/Philadelphia-Realty-Transfer-Tax-Statement-of-Value.pdf",
      ),
    ],
  },
  RI: {
    says: EXEMPT,
    source: {
      label: "Rhode Island law, section 44-25-1",
      url: "http://webserver.rilegislature.gov/Statutes/TITLE44/44-25/44-25-1.htm",
    },
  },
  SC: {
    says: `${EXEMPT} South Carolina asks for an affidavit saying why the deed is exempt.`,
    source: {
      label: "South Carolina law, section 12-24-70",
      url: "https://www.scstatehouse.gov/code/t12c024.php",
    },
    links: [
      form(
        "Deed affidavit (Greenville County's copy)",
        "https://www.greenvillecounty.org/ROD/pdf/Affidavit_ff.pdf",
      ),
    ],
  },
  SD: {
    says: `${EXEMPT} South Dakota asks for a certificate of value with the deed.`,
    source: {
      label: "South Dakota law, section 43-4-22",
      url: "https://sdlegislature.gov/api/Statutes/43-4-22.html",
    },
  },
  TN: {
    says: `${EXEMPT} Tennessee needs no oath of consideration for an exempt deed.`,
    source: {
      label: "Shelby County Register, filing guidelines",
      url: "https://register.shelby.tn.us/filing-guidelines",
    },
  },
  TX: {
    says: "Texas keeps your homestead exemption only if the trust or the deed says you may live in the home rent free. Texas sources also warn against a quitclaim deed for this.",
    source: {
      label: "Texas law, Tax Code 11.13",
      url: "https://texas.public.law/statutes/tex._tax_code_section_11.13",
      copy: true,
    },
  },
  UT: null,
  VT: {
    says: `${EXEMPT} Vermont still asks for its Property Transfer Tax Return (PTT-172), with the exemption number, delivered with the deed to the town clerk.`,
    source: {
      label: "Vermont law, title 32, section 9603",
      url: "https://legislature.vermont.gov/statutes/section/32/231/09603",
    },
    links: [
      form(
        "Vermont Form PTT-172 instructions",
        "https://tax.vermont.gov/sites/tax/files/documents/PTT-172%20Instr.pdf",
      ),
    ],
  },
  VA: {
    says: `${EXEMPT} The clerk may ask for a cover sheet (Form A); Fairfax County has its own.`,
    source: {
      label: "Virginia law, section 58.1-811",
      url: "https://law.lis.virginia.gov/vacode/title58.1/chapter8/section58.1-811/",
    },
    links: [
      form("Virginia cover sheet (Form A)", "https://www.vacourts.gov/forms/circuit/cc1570.pdf"),
      form(
        "Fairfax County cover sheet",
        "https://www.fairfaxcounty.gov/circuit/land-records/cover-sheet",
      ),
    ],
  },
  WA: {
    says: `${EXEMPT} Washington asks for its Real Estate Excise Tax Affidavit (Form 84 0001A), citing WAC 458-61A-211(2)(g).`,
    source: {
      label: "Washington rule WAC 458-61A-211",
      url: "https://app.leg.wa.gov/WAC/default.aspx?cite=458-61A-211",
    },
    links: [
      form(
        "Washington Form 84 0001A",
        "https://dor.wa.gov/sites/default/files/2025-11/840001a_Single_blank_Jan2026.pdf",
      ),
    ],
  },
  WV: {
    says: `${EXEMPT} West Virginia asks for its Sales Listing Form (STC 12:39). Since July 2025, a deed with no transfer tax paid must also be signed by the trustee in front of a notary, or it is void.`,
    source: {
      label: "Jefferson County Clerk, recording",
      url: "https://www.jeffersoncountywv.org/county-government/elected-officials/county-clerk/recording-indexing",
    },
    links: [
      form(
        "West Virginia Form STC 12:39",
        "https://tax.wv.gov/Documents/PropertyTax/stc1239.SalesListingForm.pdf",
      ),
    ],
  },
  WI: {
    says: `${EXEMPT} Wisconsin asks for an electronic transfer return (eRETR), claiming exemption 77.25(16), at or before recording.`,
    source: {
      label: "Wisconsin law, section 77.25",
      url: "https://docs.legis.wisconsin.gov/document/statutes/77.25",
    },
    links: [form("Wisconsin eRETR", "https://www.revenue.wi.gov/Pages/RETR/home.aspx")],
  },
  WY: {
    says: "Wyoming asks for a Statement of Consideration, sworn by the person receiving the home.",
    source: {
      label: "Laramie County, Statement of Consideration",
      url: "https://www.laramiecountywy.gov/files/assets/public/v/1/assessor/documents/statement-of-consideration.pdf",
    },
  },
};
