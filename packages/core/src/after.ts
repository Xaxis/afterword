/**
 * What to do now, after a death: the executor's and family's list, built from what the planner
 * wrote down, in the order the work comes (docs/research/01-domain.md, section 8, with its
 * sources). Each task says what to do and why in a sentence or two, and points to the official
 * route; it never gives legal advice, and never asks anyone to sign in as the person who died.
 * Pure: the caller passes the entries its reader can see.
 */

export type AfterPhase = "days" | "weeks" | "months" | "year";

export const AFTER_PHASES: readonly { key: AfterPhase; title: string }[] = [
  { key: "days", title: "In the first days" },
  { key: "weeks", title: "In the first weeks" },
  { key: "months", title: "In the first months" },
  { key: "year", title: "Within the year" },
];

export interface AfterEntry {
  id: string;
  kind: string;
  title: string;
  values: Record<string, string | undefined>;
}

export interface AfterTask {
  /** Stable across visits: "ssa", or "acct:i_..." for one entry. */
  key: string;
  phase: AfterPhase;
  title: string;
  detail: string;
  /** The entry it's about, when there is one. */
  entryId?: string;
  /** An official page, when one helps. */
  link?: { label: string; url: string };
}

/** Kinds whose company usually keeps a certified copy of the death certificate. */
const CERTIFIED = new Set([
  "bank_account",
  "retirement",
  "pension",
  "life_insurance",
  "long_term_care",
  "property",
  "vehicle",
  "safe_deposit",
  "business",
  "debt",
]);

const ACCOUNT_DETAIL: Record<string, string> = {
  bank_account:
    "Tell them about the death and ask about any joint or payable-on-death names. Leave a checking account open until Social Security has taken back anything it's owed.",
  retirement:
    "Ask how the beneficiary named on the account makes a claim. The account goes to that person, whatever the will says.",
  pension: "Tell them to stop payments, and ask whether a survivor is owed anything.",
  life_insurance: "Start the claim. They'll want a certified copy of the death certificate.",
  long_term_care: "Tell them, and ask whether anything is still owed for care already given.",
  debt: "Tell them about the death. Debts are paid from the estate, not by family personally.",
  safe_deposit: "Ask the bank how it can be opened. It may need the executor's court papers.",
};

const val = (e: AfterEntry | undefined, k: string) => e?.values[k]?.trim() || undefined;

export function afterTasks(entries: readonly AfterEntry[], owner: string): AfterTask[] {
  const of = (kind: string) => entries.filter((e) => e.kind === kind);
  const tasks: AfterTask[] = [];
  const funeral = of("funeral")[0];
  const will = of("will")[0];
  const certified = entries.filter((e) => CERTIFIED.has(e.kind)).length;

  // In the first days.
  tasks.push(
    funeral
      ? {
          key: "funeral",
          phase: "days",
          title: val(funeral, "funeral_home")
            ? `Call ${val(funeral, "funeral_home")}`
            : "Choose a funeral home",
          detail: `${owner} wrote down wishes for the service: read them first. Ask any funeral home for its written price list before agreeing to anything.`,
          entryId: funeral.id,
        }
      : {
          key: "funeral",
          phase: "days",
          title: "Choose a funeral home",
          detail:
            "Ask for its written price list before agreeing to anything: every funeral home must give one.",
          link: {
            label: "The FTC's guide to funeral costs",
            url: "https://consumer.ftc.gov/articles/shopping-funeral-services",
          },
        },
  );
  tasks.push({
    key: "certificates",
    phase: "days",
    title: certified
      ? `Order about ${certified + 3} certified copies of the death certificate`
      : "Order certified copies of the death certificate",
    detail: certified
      ? `One for each bank, insurer, pension and agency in ${owner}'s plan that keeps one (${certified}), one for a credit bureau, and two spares. The funeral home usually orders the first copies.`
      : "One for each bank, insurer and agency that keeps one, and a few spares. The funeral home usually orders the first copies.",
    link: { label: "Where to order, by state", url: "https://www.cdc.gov/nchs/w2w/index.htm" },
  });
  tasks.push({
    key: "ssa",
    phase: "days",
    title: "Make sure Social Security is told",
    detail: `The funeral home usually does it: give them ${owner}'s Social Security number. If not, call 1-800-772-1213. A payment for the month of death or later goes back, so leave ${owner}'s checking account open for now.`,
    link: {
      label: "Social Security: when someone dies",
      url: "https://www.ssa.gov/personal-record/when-someone-dies",
    },
  });
  if (will) {
    tasks.push({
      key: "will",
      phase: "days",
      title: "Find the original will",
      detail: val(will, "where")
        ? `${owner} wrote that it's kept: ${val(will, "where")}. The original matters, not a copy.`
        : "The original matters, not a copy. The will names the executor, whom the court appoints.",
      entryId: will.id,
    });
  }
  const contacts = of("contact");
  if (contacts.length) {
    tasks.push({
      key: "tell",
      phase: "days",
      title: `Tell the people on ${owner}'s list`,
      detail: `${contacts.length === 1 ? "One person" : `${contacts.length} people`}, with how to reach them and when ${owner} wanted them told.`,
    });
  }
  for (const e of [...of("pet"), ...of("dependent")]) {
    tasks.push({
      key: `care:${e.id}`,
      phase: "days",
      title: `Make sure ${e.title} is looked after`,
      detail: val(e, e.kind === "pet" ? "caretaker" : "who_steps_in")
        ? `${owner} wrote down who would: ${val(e, e.kind === "pet" ? "caretaker" : "who_steps_in")}.`
        : `${owner} wrote down what's needed.`,
      entryId: e.id,
    });
  }
  if (of("property").length) {
    tasks.push({
      key: "home",
      phase: "days",
      title: "Lock up, and keep the home insured",
      detail:
        "Tell the home insurer, ask what the policy needs if the house will sit empty, and keep paying it.",
    });
  }

  // In the first weeks.
  for (const e of entries.filter((x) => ACCOUNT_DETAIL[x.kind])) {
    tasks.push({
      key: `acct:${e.id}`,
      phase: "weeks",
      title: `Tell ${e.title}`,
      detail: ACCOUNT_DETAIL[e.kind]!,
      entryId: e.id,
    });
  }
  tasks.push({
    key: "credit",
    phase: "weeks",
    title: "Tell one credit bureau",
    detail: `It tells the other two, and marks ${owner}'s file so nobody can open credit in that name. They'll want a copy of the death certificate.`,
    link: {
      label: "Experian: reporting a death",
      url: "https://www.experian.com/blogs/ask-experian/reporting-death-of-relative/",
    },
  });
  const bills = [...of("bill"), ...of("subscription")];
  if (bills.length) {
    tasks.push({
      key: "bills",
      phase: "weeks",
      title: "Cancel or move the bills and subscriptions",
      detail: `${bills.length === 1 ? "One is" : `${bills.length} are`} written down, with how each is paid. Most have to be cancelled one by one.`,
    });
  }
  for (const e of of("military")) {
    tasks.push({
      key: `va:${e.id}`,
      phase: "weeks",
      title: "Tell the VA",
      detail: "Call 800-827-1000 about burial and survivor benefits, and to stop any payments.",
      entryId: e.id,
      link: { label: "VA burials and memorials", url: "https://www.va.gov/burials-memorials/" },
    });
  }
  tasks.push({
    key: "government",
    phase: "weeks",
    title: "Cancel the driver's license, voter registration and passport",
    detail: "The state motor vehicle office, the local election office, and the State Department.",
    link: { label: "USA.gov: report a death", url: "https://www.usa.gov/report-a-death" },
  });

  // In the first months.
  tasks.push({
    key: "probate",
    phase: "months",
    title: "Find out whether probate is needed",
    detail:
      "Many states have a simpler path for small estates. The county court's self-help center, or a probate lawyer, can say which applies. Don't sell or give away anything until you have the authority to.",
  });
  tasks.push({
    key: "ein",
    phase: "months",
    title: "Get the estate its own tax number",
    detail: "It's free on IRS.gov and issued at once. Never pay a website for it.",
    link: {
      label: "IRS: get an EIN",
      url: "https://www.irs.gov/businesses/small-businesses-self-employed/get-an-employer-identification-number",
    },
  });

  // Within the year.
  tasks.push({
    key: "taxes",
    phase: "year",
    title: `File ${owner}'s final tax return`,
    detail: "Usually due April 15 of the year after the death.",
    link: {
      label: "IRS: a deceased person's final return",
      url: "https://www.irs.gov/individuals/file-the-final-income-tax-returns-of-a-deceased-person",
    },
  });
  return tasks;
}

/** What not to do, said once on the page (research 01, section 8, "What not to do"). */
export const AFTER_DONT: readonly string[] = [
  "Don't pay debts from your own money. They're paid from the estate.",
  "Don't hand out money or belongings before debts and taxes are settled.",
  "Don't close the checking account too early: Social Security takes back late payments through it.",
  "Don't let insurance lapse on an empty house or a parked car.",
  "Don't put the birth date, address or mother's maiden name in an obituary.",
];
