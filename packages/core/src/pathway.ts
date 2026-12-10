/**
 * What makes an entry count outside Afterword, and the steps to get there
 * (docs/research/08-legal-pathways.md, sections 4 and 5).
 *
 * Every step is general information written the same for everyone: Afterword never drafts,
 * pre-fills or chooses, never says a document is valid, and never prepares a deed. Where a rule
 * differs by state the step says so and points to the state's own form or a lawyer; state detail
 * comes from dated data, never from a guess. Progress is the person's own report ("You told us:
 * done on 3 May 2026"), kept sealed with the entry, and shown as ticks, never a score.
 *
 * Pure: no I/O, no clock. Dates come in as arguments.
 */

import type { RuleTopic } from "./state-rules";

/** The fixed vocabulary of steps. */
export const STEP_KINDS = [
  "choose_form",
  "see_professional",
  "sign",
  "witnesses",
  "notary",
  "agent_accepts",
  "clinician_signs",
  "record",
  "institution_form",
  "provider_tool",
  "register",
  "copies",
  "store_original",
  "review",
] as const;
export type StepKind = (typeof STEP_KINDS)[number];

export interface Link {
  label: string;
  url: string;
}

export interface PathwayStep {
  /** Stable within the kind; progress is keyed by it. */
  key: string;
  kind: StepKind;
  /** Plain words, the same for every person. */
  label: string;
  /** More, when it helps: still general, never about this person's situation. */
  detail?: string;
  /** The rule differs by state: the step says so and sends them to their state's own form. */
  byState?: boolean;
  /** Which rule in the state table (state-rules.ts) this step shows, when the state is known. */
  stateRule?: RuleTopic;
  /** The person may mark it "not needed" (for example, spousal consent when unmarried). */
  optional?: boolean;
  links?: readonly Link[];
}

export interface Pathway {
  /** What makes it count, one sentence. */
  makesItCount: string;
  /** Who does it: shown, never decided for the person. */
  who: string;
  steps: readonly PathwayStep[];
  /** General information shown to everyone with this kind of entry. */
  notes?: readonly string[];
}

/** Free and low-cost legal help, shown wherever a legal step appears. */
export const LEGAL_HELP: readonly Link[] = [
  {
    label: "Free legal help for older adults (Eldercare Locator)",
    url: "https://eldercare.acl.gov/",
  },
  {
    label: "Find free legal aid near you (Legal Services Corporation)",
    url: "https://www.lsc.gov/what-legal-aid/find-legal-aid",
  },
  {
    label: "Find a lawyer through your state bar",
    url: "https://www.americanbar.org/groups/legal_services/flh-home/flh-bar-directories-and-lawyer-finders/",
  },
];

/** Shown, in full, wherever a pathway appears (Texas Gov't Code 81.101(c) wording, and more). */
export const NOT_ADVICE =
  "Afterword isn't a law firm and doesn't give legal advice. These steps are general information, the same for everyone, and are not a substitute for the advice of an attorney. For your own situation, ask a lawyer.";

const CARING_INFO: Link = {
  label: "Your state's advance directive form (CaringInfo)",
  url: "https://www.caringinfo.org/planning/advance-directives/by-state/",
};

const review = (detail: string): PathwayStep => ({
  key: "review",
  kind: "review",
  label: "Look at it again when life changes",
  detail,
});

export const PATHWAYS: Readonly<Record<string, Pathway>> = {
  will: {
    makesItCount:
      "A will counts once it is signed the way your state requires, usually with two witnesses.",
    who: "You and your witnesses; a lawyer, or your state's own will form if it has one.",
    steps: [
      {
        key: "choose_form",
        kind: "choose_form",
        label: "Have a lawyer write it, or use your state's own will form if it has one",
        byState: true,
      },
      { key: "sign", kind: "sign", label: "Sign it at the end" },
      {
        key: "witnesses",
        kind: "witnesses",
        label: "Sign in front of witnesses, who sign too",
        detail:
          "Most states ask for two adult witnesses who get nothing under the will. A few accept a notary instead, and Louisiana asks for both.",
        byState: true,
        stateRule: "will",
      },
      {
        key: "notary",
        kind: "notary",
        label: "Add a self-proving page, signed in front of a notary",
        detail: "It saves your family from finding the witnesses later. Not every state has one.",
        byState: true,
        optional: true,
      },
      {
        key: "store_original",
        kind: "store_original",
        label: "Keep the original where your executor can reach it, and say where",
      },
      {
        key: "copies",
        kind: "copies",
        label: "Tell your executor where it is. A copy is not the will.",
      },
      review("After a marriage, divorce, birth, death, or a move to another state."),
    ],
  },
  trust: {
    makesItCount:
      "A living trust only works for what is put into it: the house, accounts and other things have to be moved into the trust's name.",
    who: "You and the lawyer who wrote the trust; your bank and the county for each thing you move in.",
    steps: [
      {
        key: "see_professional",
        kind: "see_professional",
        label: "Have a lawyer write and sign the trust with you",
      },
      {
        key: "fund_home",
        kind: "record",
        label: "Move your home into the trust with a new deed, recorded with the county",
        detail:
          "The trust is signed first. The deed then names the trustee and the trust's date, uses the legal description from your current deed, is signed in front of a notary, and is recorded. Many lawyers do this with the trust. The home's entry has the steps.",
        byState: true,
        stateRule: "trustDeed",
        optional: true,
      },
      {
        key: "fund_accounts",
        kind: "institution_form",
        label: "Retitle bank and investment accounts into the trust, on each company's own form",
        optional: true,
      },
      {
        key: "store_original",
        kind: "store_original",
        label: "Keep the signed trust where your successor trustee can find it",
      },
      {
        key: "copies",
        kind: "copies",
        label: "Tell your successor trustee where it is and what it holds",
      },
      review("After a move, a sale, or buying anything new that should go into it."),
    ],
  },
  poa_financial: {
    makesItCount:
      "A financial power of attorney counts once it is signed in front of a notary, with witnesses where your state requires them.",
    who: "You and a notary; your state's own form, or a lawyer.",
    steps: [
      {
        key: "choose_form",
        kind: "choose_form",
        label: "Use your state's own form, or have a lawyer write it",
        byState: true,
      },
      { key: "sign", kind: "sign", label: "Sign it" },
      {
        key: "notary",
        kind: "notary",
        label: "Sign in front of a notary",
        detail: "Banks rely on a notarized power of attorney, and many states require it.",
        byState: true,
        stateRule: "financialPoa",
      },
      {
        key: "witnesses",
        kind: "witnesses",
        label: "Witnesses too, where your state asks for them",
        byState: true,
        optional: true,
      },
      {
        key: "agent_accepts",
        kind: "agent_accepts",
        label: "The person you named signs to accept, where your state asks for it",
        byState: true,
        optional: true,
      },
      {
        key: "copies",
        kind: "copies",
        label: "Give the person you named the original or a certified copy",
      },
      review("If the person you named can no longer do it, or you move to another state."),
    ],
  },
  advance_directive: {
    makesItCount: "Your state's own form, signed the way its signing page says.",
    who: "You, and witnesses or a notary as your state's form says.",
    steps: [
      {
        key: "choose_form",
        kind: "choose_form",
        label: "Get your state's own form",
        byState: true,
        links: [CARING_INFO],
      },
      { key: "sign", kind: "sign", label: "Sign it" },
      {
        key: "witnesses",
        kind: "witnesses",
        label: "Sign in front of witnesses or a notary, as the form's signing page says",
        detail: "The signing page also says who may not be a witness.",
        byState: true,
        stateRule: "healthAgent",
      },
      {
        key: "copies",
        kind: "copies",
        label: "Give copies to the person you named, your backup, your doctor and your hospital",
      },
      {
        key: "store_original",
        kind: "store_original",
        label: "Keep the original somewhere easy to find",
      },
      review("If you move to another state, sign a new one on that state's form."),
    ],
  },
  care_wishes: {
    makesItCount:
      "Wishes written here guide your family. To make them count with doctors, put them in your state's advance directive form.",
    who: "You; see Legal papers for the advance directive.",
    steps: [
      {
        key: "choose_form",
        kind: "choose_form",
        label: "Put these wishes into your state's advance directive form",
        links: [CARING_INFO],
      },
      {
        key: "copies",
        kind: "copies",
        label: "Talk them through with the person who would speak for you",
      },
    ],
  },
  polst: {
    makesItCount:
      "A POLST is a doctor's order on your state's form, signed by you and a clinician.",
    who: "Your doctor, nurse practitioner or physician assistant, with you.",
    steps: [
      {
        key: "see_professional",
        kind: "see_professional",
        label: "Ask your doctor whether a POLST is right for you",
        detail:
          "It's for people who are very sick or very frail. Some states have no statewide form; ask about your state's out-of-hospital do-not-resuscitate form instead.",
        byState: true,
        links: [{ label: "Your state's POLST program", url: "https://polst.org/state-programs/" }],
      },
      {
        key: "clinician_signs",
        kind: "clinician_signs",
        label: "You and the clinician sign it",
      },
      {
        key: "store_original",
        kind: "store_original",
        label: "Keep it where paramedics will see it, like on the fridge or by the bed",
      },
      { key: "copies", kind: "copies", label: "Tell the person who speaks for you where it is" },
      review("When your health changes."),
    ],
  },
  organ_donation: {
    makesItCount: "Your own registration counts. No witness or notary is needed.",
    who: "You.",
    steps: [
      {
        key: "register",
        kind: "register",
        label: "Sign up on your state's donor registry, or at the motor vehicle office",
        links: [{ label: "Register as a donor (RegisterMe.org)", url: "https://registerme.org/" }],
      },
      { key: "copies", kind: "copies", label: "Tell your family" },
      review("Make sure your advance directive says the same thing."),
    ],
  },
  property: {
    makesItCount:
      "A home passes by its deed, not by your will alone: a transfer-on-death deed, a deed into your trust, or the way it's owned decides who gets it.",
    who: "You, a notary and the county recorder; a lawyer or title company is the safe way.",
    steps: [
      {
        key: "see_professional",
        kind: "see_professional",
        label: "Decide with a lawyer how the home should pass",
        detail:
          "The usual ways are owning it jointly, a transfer-on-death deed (many states have one), or a deed into your living trust. Afterword doesn't choose for you.",
        byState: true,
        stateRule: "todDeed",
      },
      {
        key: "choose_form",
        kind: "choose_form",
        label: "Get the deed form for your state and county, or have the lawyer prepare it",
        detail:
          "Any new deed copies the legal description from your current deed exactly, never just the street address.",
        byState: true,
      },
      { key: "notary", kind: "notary", label: "Sign the new deed in front of a notary" },
      {
        key: "witnesses",
        kind: "witnesses",
        label: "Witnesses too, where your state asks for them",
        byState: true,
        stateRule: "deedSigning",
        optional: true,
      },
      {
        key: "record",
        kind: "record",
        label: "Record it with the county recorder",
        detail:
          "A transfer-on-death deed does nothing unless it is recorded before death. Some states set a deadline. The county may also ask for a transfer-tax form.",
        byState: true,
        stateRule: "trustDeed",
      },
      {
        key: "after_record",
        kind: "copies",
        label: "After recording, tell the people who need to know",
        detail:
          "Write to your mortgage company. Ask your title insurance company whether your policy still covers you, and your home insurer to add the trust to your policy. Ask the county assessor whether your homestead or senior exemption needs a new application.",
        optional: true,
      },
      {
        key: "store_original",
        kind: "store_original",
        label: "Keep the recorded deed, and say where it is",
      },
      {
        key: "copies",
        kind: "copies",
        label: "Tell your executor or successor trustee, and your home insurer",
      },
      review("A will can't undo a recorded deed: to change it, record a new one."),
    ],
    notes: [
      "If there's a mortgage, federal law (the Garn-St Germain Act) generally lets you move your home into your own living trust without the bank calling the loan, while you live there.",
      "That protection doesn't cover a reverse mortgage. If you have one, call the company before you sign any deed.",
      "A living trust doesn't protect your home from nursing home costs. If that's the goal, talk to an elder law attorney first.",
    ],
  },
  bank_account: {
    makesItCount:
      "A payable-on-death name on the account decides who gets it, whatever your will says.",
    who: "You, on the bank's own form.",
    steps: [
      {
        key: "institution_form",
        kind: "institution_form",
        label: "Ask the bank for its payable-on-death form, and name a first and a backup person",
        optional: true,
      },
      {
        key: "store_original",
        kind: "store_original",
        label: "Keep the bank's written confirmation",
      },
      review("After a marriage, divorce, birth or death."),
    ],
  },
  retirement: {
    makesItCount:
      "The company's own beneficiary form decides who gets it. Your will does not change it.",
    who: "You, on the company's form.",
    steps: [
      {
        key: "institution_form",
        kind: "institution_form",
        label: "Fill in the company's beneficiary form, with a first and a backup beneficiary",
      },
      {
        key: "spouse_consent",
        kind: "notary",
        label: "Spouse's consent, signed in front of a notary or plan representative",
        detail:
          "For a workplace plan, if you're married and name someone other than your husband or wife.",
        optional: true,
      },
      {
        key: "store_original",
        kind: "store_original",
        label: "Keep the company's written confirmation",
      },
      review(
        "After a marriage, divorce, birth or death. On a workplace plan, a divorce doesn't remove an ex-spouse.",
      ),
    ],
  },
  life_insurance: {
    makesItCount:
      "The beneficiary named with the insurer decides who gets it. Your will does not change it.",
    who: "You, on the insurer's form.",
    steps: [
      {
        key: "institution_form",
        kind: "institution_form",
        label: "Check the beneficiary with the insurer, and name a backup",
      },
      {
        key: "store_original",
        kind: "store_original",
        label: "Keep the policy and the insurer's confirmation, and say where",
      },
      { key: "copies", kind: "copies", label: "Tell the people you named that the policy exists" },
      review("After a marriage, divorce, birth or death."),
    ],
  },
  vehicle: {
    makesItCount:
      "In many states you can name a transfer-on-death owner on the title; otherwise the car passes through your estate.",
    who: "You, at your motor vehicle office.",
    steps: [
      {
        key: "institution_form",
        kind: "institution_form",
        label: "Ask your motor vehicle office whether you can name a transfer-on-death owner",
        byState: true,
        optional: true,
      },
      { key: "store_original", kind: "store_original", label: "Keep the title, and say where" },
    ],
  },
  funeral: {
    makesItCount:
      "Your state has its own way to name the person who decides about your funeral: a form, a signed paper, your health care power of attorney, or your will.",
    who: "You, and witnesses or a notary as your state requires; the person you name.",
    steps: [
      {
        key: "choose_form",
        kind: "choose_form",
        label: "Use your state's way of naming the person who decides",
        byState: true,
        stateRule: "funeralAgent",
      },
      {
        key: "witnesses",
        kind: "witnesses",
        label: "Sign it, with witnesses or a notary if your state asks",
        byState: true,
        optional: true,
      },
      {
        key: "agent_accepts",
        kind: "agent_accepts",
        label: "The person you named signs to accept, where your state asks for it",
        byState: true,
        optional: true,
      },
      {
        key: "copies",
        kind: "copies",
        label: "Give copies to the person you named and your funeral home",
      },
      {
        key: "store_original",
        kind: "store_original",
        label: "Keep the original somewhere easy to reach, not only in a safe deposit box",
      },
    ],
  },
  prepaid: {
    makesItCount: "A prepaid funeral contract counts once your family can find it.",
    who: "You and the funeral home.",
    steps: [
      { key: "store_original", kind: "store_original", label: "Keep the contract, and say where" },
      { key: "copies", kind: "copies", label: "Tell your family which funeral home holds it" },
    ],
  },
  device: {
    makesItCount: "The phone maker's own setting counts, and it beats a will.",
    who: "You, in your phone's settings.",
    steps: [
      {
        key: "provider_tool",
        kind: "provider_tool",
        label: "iPhone: add a Legacy Contact. Android: set up Google's Inactive Account Manager.",
        links: [
          { label: "iPhone: add a Legacy Contact", url: "https://support.apple.com/en-us/102631" },
          {
            label: "Google: Inactive Account Manager",
            url: "https://myaccount.google.com/inactive",
          },
        ],
      },
      {
        key: "store_original",
        kind: "store_original",
        label: "Keep Apple's printed access key with your will, or tell your contact where it is",
        optional: true,
      },
      {
        key: "copies",
        kind: "copies",
        label: "Tell someone you trust your passcode, or where it's written",
        detail: "No company can unlock a phone without it.",
      },
      review("When you get a new phone."),
    ],
  },
  password_manager: {
    makesItCount: "The password manager's own emergency access, or a kit kept with your will.",
    who: "You, in the password manager.",
    steps: [
      {
        key: "provider_tool",
        kind: "provider_tool",
        label:
          "Name an emergency contact in your password manager, or keep its emergency kit with your will",
      },
      { key: "copies", kind: "copies", label: "Tell the person you named" },
    ],
  },
  online_account: {
    makesItCount: "Each company's own legacy setting counts, and it beats a will.",
    who: "You, in each account's settings.",
    steps: [
      {
        key: "provider_tool",
        kind: "provider_tool",
        label: "Set the account's legacy contact, where it has one",
        links: [
          {
            label: "Facebook: choose a legacy contact",
            url: "https://www.facebook.com/help/1070665206293088",
          },
          {
            label: "Instagram: choose a legacy contact",
            url: "https://www.facebook.com/help/instagram/2936528529862624",
          },
          {
            label: "Google: Inactive Account Manager",
            url: "https://myaccount.google.com/inactive",
          },
        ],
        optional: true,
      },
      {
        key: "copies",
        kind: "copies",
        label: "For accounts with no such setting, share or copy what matters now",
        optional: true,
      },
    ],
  },
  dependent: {
    makesItCount: "A guardian for a child is named in a will, and a court confirms it later.",
    who: "You and a lawyer; the person you name.",
    steps: [
      {
        key: "see_professional",
        kind: "see_professional",
        label: "Name a guardian and a backup in your will",
      },
      {
        key: "copies",
        kind: "copies",
        label: "Ask the person you named, and make sure they agree",
      },
      review("As the child grows, or if the person you named can no longer do it."),
    ],
    notes: [
      "Only a parent can name who raises a child. Anyone can name who looks after money they leave a child. A court makes the final decision, in the child's best interests.",
    ],
  },
  pet: {
    makesItCount:
      "A caregiver who has agreed, and, if you like, money set aside for your pet's care.",
    who: "You and the person who will take your pet; a lawyer for a pet trust.",
    steps: [
      {
        key: "copies",
        kind: "copies",
        label: "Ask the person who will take your pet, and a backup, and make sure they agree",
      },
      {
        key: "see_professional",
        kind: "see_professional",
        label:
          "To leave money for your pet's care, ask a lawyer about a pet trust or a gift in your will",
        detail: "Every state allows a pet trust.",
        optional: true,
      },
      {
        key: "store_original",
        kind: "store_original",
        label: "Say where the vet records are, and who has a key on the first day",
      },
    ],
  },
  long_term_care: {
    makesItCount:
      "A policy pays only when someone files a claim, and only while the premiums are paid.",
    who: "You, the person who will help you, and the insurer.",
    steps: [
      {
        key: "copies",
        kind: "copies",
        label: "Tell the person who would help you that the policy exists, and how to claim",
      },
      {
        key: "institution_form",
        kind: "institution_form",
        label: "Name someone the insurer will warn if a premium is missed",
        detail: "Many insurers let you name a person to be told before a policy lapses.",
        optional: true,
      },
      { key: "store_original", kind: "store_original", label: "Keep the policy, and say where" },
    ],
  },
  military: {
    makesItCount:
      "Veterans can ask the VA now whether they can be buried in a national cemetery, so the family doesn't have to prove it later.",
    who: "You, with the VA.",
    steps: [
      {
        key: "register",
        kind: "register",
        label: "Ask the VA for a burial eligibility decision before it's needed",
        links: [
          {
            label: "Pre-need burial eligibility (VA)",
            url: "https://www.va.gov/burials-memorials/pre-need-eligibility/",
          },
        ],
        optional: true,
      },
      { key: "store_original", kind: "store_original", label: "Keep your DD-214, and say where" },
    ],
  },
};

export function pathwayOf(kindKey: string): Pathway | undefined {
  return PATHWAYS[kindKey];
}

// ------------------------------------------------------------------------------------- Progress

export type StepStatus =
  | { status: "not_started" }
  | { status: "done"; on: string }
  | { status: "not_needed" };

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** A step's stored value: "done:2026-05-03", "not_needed", or nothing. */
export function readStep(raw: string | undefined): StepStatus {
  if (raw === "not_needed") return { status: "not_needed" };
  if (raw?.startsWith("done:") && DATE.test(raw.slice(5)))
    return { status: "done", on: raw.slice(5) };
  return { status: "not_started" };
}

export function writeStep(s: StepStatus): string | null {
  if (s.status === "done") return `done:${s.on}`;
  if (s.status === "not_needed") return "not_needed";
  return null;
}

/** The person's stored step values, read against the kind's pathway: unknown keys are ignored. */
export function pathwayProgress(
  pathway: Pathway,
  stored: Readonly<Record<string, string>>,
): { step: PathwayStep; state: StepStatus }[] {
  return pathway.steps.map((step) => ({ step, state: readStep(stored[step.key]) }));
}

/** The first step not done and not marked not needed: "Next: give a copy to your doctor". */
export function nextStep(
  pathway: Pathway,
  stored: Readonly<Record<string, string>>,
): PathwayStep | null {
  return (
    pathwayProgress(pathway, stored).find((x) => x.state.status === "not_started")?.step ?? null
  );
}

/** Whether a step may be set to a status: "not needed" only where the step allows it. */
export function canSetStep(step: PathwayStep, s: StepStatus): boolean {
  if (s.status === "not_needed") return !!step.optional;
  if (s.status === "done") return DATE.test(s.on);
  return true;
}
