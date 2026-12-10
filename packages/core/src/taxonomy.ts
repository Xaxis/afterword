/**
 * The shape of a plan: its sections, the kinds of entry in each, their fields, who sees them by
 * default, and which ones matter most. One source for the data model, the guided start, "what's
 * still missing", the printed binder and the connector's tools (docs/product/taxonomy.md; the
 * evidence is docs/research/01-domain.md).
 *
 * Written for the person filling it in: labels are plain words, every prompt is a question they
 * can answer yes or no, and nothing asks for a secret. Account numbers are kept as their last four
 * digits, which is all a family needs to find an account; passwords, PINs, full Social Security
 * numbers and recovery phrases are never asked for, and are warned about if typed
 * (sensitive.ts).
 */
import type { Field } from "./fields";
import type { Sharing } from "./sharing";

/** The ways of answering a question without writing anything down. */
export type SkipAnswer = "doesnt_apply" | "not_sure";

export interface Kind {
  key: string;
  section: SectionKey;
  /** "Bank account". */
  label: string;
  /** "Bank accounts". */
  plural: string;
  /** The guided start's question: "Do you have a bank account?" */
  prompt: string;
  /** Why it matters, in one sentence, from the family's side. */
  why: string;
  /** What the family has once it's written down, said to the planner after saving one. */
  kept: string;
  /**
   * The ways of not answering that make sense for it. Everyone has a name, so "This doesn't
   * apply to me" is nonsense there; most things can apply or not. Both, when left out.
   */
  answers?: readonly SkipAnswer[];
  fields: readonly Field[];
  /** The field whose value names an entry in lists, and what to call it when empty. */
  titleField: string;
  /** Several of these (accounts), or one (funeral wishes). */
  many: boolean;
  /** Part of the essentials: what matters most if someone only does a little. */
  essential: boolean;
  /** Default sharing for a new entry of this kind. */
  sharing: Sharing;
  /** A short note on where Afterword's job ends and a professional's begins. */
  professional?: string;
  /** Steps a person takes outside Afterword, each with a link to the official page. */
  steps?: readonly { label: string; url: string }[];
  /** What never to write here, said before they start. */
  caution?: string;
}

export const SECTION_KEYS = [
  "about",
  "people",
  "health",
  "papers",
  "money",
  "home",
  "online",
  "farewell",
  "keepsakes",
] as const;
export type SectionKey = (typeof SECTION_KEYS)[number];

export interface Section {
  key: SectionKey;
  /** As the contents page lists it. */
  title: string;
  /** One sentence under the title, to the planner. */
  intro: string;
  /** The same sentence to anyone else, with {name} for the planner's first name. */
  introOf: string;
}

/** A chapter's sentence for whoever reads it: the planner ("you"), or someone else ("June"). */
export function sectionIntro(s: Section, owner?: string): string {
  return owner ? s.introOf.replaceAll("{name}", owner) : s.intro;
}

export const SECTIONS: readonly Section[] = [
  {
    key: "about",
    title: "About me",
    intro:
      "The basics your family will be asked for, and where your important cards and papers are kept.",
    introOf:
      "The basics {name}'s family will be asked for, and where {name}'s important cards and papers are kept.",
  },
  {
    key: "people",
    title: "My people",
    intro: "Who should be told, who helps you, and who depends on you, pets included.",
    introOf: "Who should be told, who helps {name}, and who depends on {name}, pets included.",
  },
  {
    key: "health",
    title: "Health and care",
    intro: "Your doctors, medicines and the care you would want if you couldn't say so yourself.",
    introOf:
      "{name}'s doctors, medicines and the care {name} would want if {name} couldn't say so.",
  },
  {
    key: "papers",
    title: "Legal papers",
    intro:
      "Your will and the other documents that speak for you, and where the signed originals are.",
    introOf:
      "{name}'s will and the other documents that speak for {name}, and where the signed originals are.",
  },
  {
    key: "money",
    title: "Money and property",
    intro: "Accounts, insurance, property and debts, so nothing is missed or lost.",
    introOf: "Accounts, insurance, property and debts, so nothing is missed or lost.",
  },
  {
    key: "home",
    title: "Home and everyday",
    intro: "Keys, bills, services and the small things only you know about the house.",
    introOf: "Keys, bills, services and the small things only {name} knows about the house.",
  },
  {
    key: "online",
    title: "Phone, computer and online",
    intro: "How to get into your devices and accounts, and what should happen to them.",
    introOf: "How to get into {name}'s devices and accounts, and what should happen to them.",
  },
  {
    key: "farewell",
    title: "Farewell wishes",
    intro: "The service, burial or cremation, and the words you'd like said.",
    introOf: "The service, burial or cremation, and the words {name} would like said.",
  },
  {
    key: "keepsakes",
    title: "Letters and keepsakes",
    intro: "Messages to the people you love, your stories, recipes, and who gets what.",
    introOf: "Messages to the people {name} loves, {name}'s stories, recipes, and who gets what.",
  },
];

// ---------------------------------------------------------------------------------------------
// Default sharing, by what kind of thing it is.

/** Practical facts the family needs once you're gone: helpers see them now. */
const PRACTICAL: Sharing = { now: "helpers", after: "circle", people: [], incapacity: false };
/**
 * Money: only the planner now (money details are what people who exploit older adults look for,
 * docs/research/03-trust-release-security.md), the executor after, and helpers and executor if the
 * planner can't manage.
 */
const MONEY: Sharing = { now: "me", after: "executor", people: [], incapacity: true };
/** Health: helpers now, and open to helpers and executor if you can't speak for yourself. */
const HEALTH: Sharing = { now: "helpers", after: "circle", people: [], incapacity: true };
/** Wishes everyone may know now. */
const OPEN: Sharing = { now: "circle", after: "circle", people: [], incapacity: true };
/** Personal: just you now, to the people you choose after. */
const PERSONAL: Sharing = { now: "me", after: "people", people: [], incapacity: false };

const NOTES: Field = { key: "notes", label: "Anything else to know", type: "long", more: true };
const WHERE: Field = {
  key: "where",
  label: "Where is it kept?",
  type: "text",
  hint: 'Where someone would find the paper or card, like "the blue folder in the desk".',
};

const k = (kind: Kind): Kind => kind;

/**
 * A kind's name or add words ("People who depend on me", "Add your will") as anyone but the
 * planner reads them ("People who depend on June", "Add June's will"). Only for these short
 * names, whose every case a test checks; sentences need their own words (`introOf`).
 */
export function forOthers(text: string, owner: string): string {
  const of = `${owner}'s`;
  return text
    .replace(/\bWhat I've learned\b/g, `What ${owner} has learned`)
    .replace(/\bwhat you've learned\b/g, `what ${owner} has learned`)
    .replace(/\b(depends?) on (me|you)\b/g, `$1 on ${owner}`)
    .replace(/\b[Mm]y\b/g, of)
    .replace(/\b[Yy]our\b/g, of);
}

/** How a question may be answered without an entry: both ways, unless the kind says fewer. */
export function answersFor(kind: Kind): readonly SkipAnswer[] {
  return kind.answers ?? ["doesnt_apply", "not_sure"];
}

export const KINDS: readonly Kind[] = [
  // ---------------------------------------------------------------- About me
  k({
    key: "me",
    section: "about",
    label: "My details",
    plural: "My details",
    prompt: "Shall we start with your full name, and when and where you were born?",
    why: "Almost every form after a death asks for these, exactly as on official records.",
    kept: "Your family will have your name and birth date exactly as the forms ask for them.",
    answers: [],
    titleField: "legal_name",
    many: false,
    essential: true,
    sharing: OPEN,
    fields: [
      {
        key: "legal_name",
        label: "Full legal name",
        type: "text",
        hint: "As it appears on your birth certificate or passport.",
      },
      { key: "born_on", label: "Date of birth", type: "date" },
      { key: "born_in", label: "Place of birth", type: "text", hint: "Town, state or country." },
      // The first form anyone fills in: three things, the rest behind "More details".
      {
        key: "other_names",
        label: "Other names you've gone by",
        type: "text",
        hint: "A maiden name, a nickname, a former married name.",
        more: true,
      },
      { key: "address", label: "Home address", type: "long", more: true },
      { key: "phone", label: "Phone", type: "phone", more: true },
      {
        key: "marital",
        label: "Married or single",
        type: "choice",
        options: ["Married", "Partnered", "Single", "Divorced", "Widowed"],
        more: true,
      },
      NOTES,
    ],
  }),
  k({
    key: "certificate",
    section: "about",
    label: "Facts for the death certificate",
    plural: "Facts for the death certificate",
    prompt: "Shall we note the facts a death certificate asks for, like your parents' names?",
    why: "The funeral home asks for these within a day or two, and families often don't know them. Some are also security questions, so they stay private until they're needed.",
    kept: "The funeral home will have what the death certificate needs, without your family guessing.",
    answers: ["not_sure"],
    titleField: "father",
    many: false,
    essential: true,
    sharing: { now: "me", after: "circle", people: [], incapacity: false },
    fields: [
      { key: "father", label: "Father's full name", type: "text" },
      {
        key: "mother",
        label: "Mother's full name, including her name before marriage",
        type: "text",
      },
      {
        key: "ssn_last4",
        label: "Social Security number, last four digits",
        type: "last4",
        hint: "Only the last four. Your family can find the rest on your card or tax papers.",
      },
      {
        key: "education",
        label: "Highest schooling",
        type: "text",
        hint: 'Like "high school" or "two years of college".',
      },
      {
        key: "occupation",
        label: "Usual work over your life",
        type: "text",
        hint: 'Like "teacher" or "homemaker".',
      },
      { key: "industry", label: "What kind of business or field", type: "text", more: true },
      {
        key: "spouse",
        label: "Husband's or wife's full name",
        type: "text",
        hint: "For a spouse who died first, or a former spouse, the name they had then.",
        more: true,
      },
      NOTES,
    ],
  }),
  k({
    key: "id_document",
    section: "about",
    label: "Card or certificate",
    plural: "Cards and certificates",
    prompt:
      "Do you know where your birth certificate, Social Security card, passport and Medicare card are?",
    why: "Your family will need originals or copies, and searching a house for them is hard at a sad time.",
    kept: "Your family will know where your cards and certificates are, without searching the house.",
    answers: ["not_sure"],
    titleField: "what",
    many: true,
    essential: true,
    sharing: PRACTICAL,
    caution: "Write where it is, not the full number.",
    fields: [
      {
        key: "what",
        label: "Which one",
        type: "choice",
        options: [
          "Birth certificate",
          "Social Security card",
          "Passport",
          "Driver's license or state ID",
          "Medicare card",
          "Marriage certificate",
          "Divorce papers",
          "Citizenship or naturalization papers",
          "Military discharge (DD-214)",
          "Other",
        ],
      },
      WHERE,
      { key: "expires", label: "Expires", type: "date", more: true },
      NOTES,
    ],
  }),
  k({
    key: "military",
    section: "about",
    label: "Military service",
    plural: "Military service",
    prompt: "Did you serve in the military?",
    why: "Veterans can have burial benefits, a flag and honors at the service, and the discharge papers (DD-214) are needed to claim them.",
    kept: "Your family can ask for the honors and benefits your service earned.",
    titleField: "branch",
    many: false,
    essential: false,
    sharing: OPEN,
    steps: [
      { label: "Veterans burial benefits (VA)", url: "https://www.va.gov/burials-memorials/" },
      {
        label: "Request a copy of your DD-214",
        url: "https://www.archives.gov/veterans/military-service-records",
      },
    ],
    fields: [
      {
        key: "branch",
        label: "Branch",
        type: "choice",
        options: [
          "Army",
          "Navy",
          "Air Force",
          "Marine Corps",
          "Coast Guard",
          "Space Force",
          "National Guard",
          "Reserves",
          "Other",
        ],
      },
      {
        key: "served",
        label: "When you served",
        type: "text",
        hint: "Years are enough, like 1966 to 1970.",
      },
      { key: "dd214", label: "Where your DD-214 is kept", type: "text" },
      {
        key: "honors",
        label: "Would you like military honors at your service?",
        type: "choice",
        options: ["Yes", "No", "Let my family decide"],
      },
      NOTES,
    ],
  }),

  // ---------------------------------------------------------------- My people
  k({
    key: "contact",
    section: "people",
    label: "Person to tell",
    plural: "People to tell",
    prompt: "Who should be told first when you die?",
    why: "In the first hours your family has to call people, and nobody else knows who matters or how to reach them.",
    kept: "Your family will know who to call first.",
    answers: ["not_sure"],
    titleField: "name",
    many: true,
    essential: true,
    sharing: OPEN,
    fields: [
      { key: "name", label: "Name", type: "text" },
      {
        key: "relationship",
        label: "Who they are to you",
        type: "text",
        hint: "Daughter, neighbor, best friend from church.",
      },
      { key: "phone", label: "Phone", type: "phone" },
      { key: "email", label: "Email", type: "email" },
      {
        key: "when",
        label: "When to tell them",
        type: "choice",
        options: [
          "Right away",
          "In the first few days",
          "When there's news of the service",
          "Later",
        ],
      },
      { key: "address", label: "Address", type: "long", more: true },
      NOTES,
    ],
  }),
  k({
    key: "advisor",
    section: "people",
    label: "Professional",
    plural: "Lawyer, accountant and other professionals",
    prompt: "Do you have a lawyer, accountant, financial advisor or insurance agent?",
    why: "They hold papers and know things your family doesn't, and calling them early saves weeks.",
    kept: "Your family will know which professionals to call, and what each one does for you.",
    titleField: "name",
    many: true,
    essential: false,
    sharing: PRACTICAL,
    fields: [
      { key: "name", label: "Name", type: "text" },
      {
        key: "role",
        label: "What they do for you",
        type: "choice",
        options: [
          "Lawyer",
          "Accountant or tax preparer",
          "Financial advisor",
          "Insurance agent",
          "Banker",
          "Clergy",
          "Other",
        ],
      },
      { key: "firm", label: "Firm or office", type: "text" },
      { key: "phone", label: "Phone", type: "phone" },
      { key: "email", label: "Email", type: "email" },
      NOTES,
    ],
  }),
  k({
    key: "dependent",
    section: "people",
    label: "Someone who depends on me",
    plural: "People who depend on me",
    prompt: "Does anyone depend on you for care or money, like a child, grandchild or relative?",
    why: "If you care for someone, they need a plan the day you die or can't care for them, before anything else.",
    kept: "The people who depend on you won't be overlooked.",
    titleField: "name",
    many: true,
    essential: true,
    sharing: PRACTICAL,
    professional:
      "To name a guardian for a child, that has to be written into a will or a guardianship nomination. A lawyer can help.",
    fields: [
      { key: "name", label: "Name", type: "text" },
      { key: "relationship", label: "Who they are to you", type: "text" },
      {
        key: "needs",
        label: "What they need from you",
        type: "long",
        hint: "Daily care, rides, money each month, medicines.",
      },
      { key: "who_steps_in", label: "Who should step in", type: "text" },
      NOTES,
    ],
  }),
  k({
    key: "pet",
    section: "people",
    label: "Pet",
    plural: "Pets",
    prompt: "Do you have pets?",
    why: "Pets are often forgotten for days. A name, a vet and who will take them makes all the difference.",
    kept: "Your pets will have someone ready to look after them.",
    titleField: "name",
    many: true,
    essential: true,
    sharing: OPEN,
    fields: [
      { key: "name", label: "Name", type: "text" },
      { key: "animal", label: "What kind of animal", type: "text" },
      { key: "caretaker", label: "Who should take them", type: "text" },
      { key: "vet", label: "Vet and phone", type: "text" },
      { key: "care", label: "Food, medicines and habits", type: "long" },
      NOTES,
    ],
  }),

  // ---------------------------------------------------------------- Health and care
  k({
    key: "care_wishes",
    section: "health",
    label: "My wishes for care",
    plural: "My wishes for care",
    prompt: "If you were very ill and couldn't speak for yourself, what would matter most to you?",
    why: "Families who knew a person's wishes say the hardest decisions felt lighter. This is not a legal form, but it helps the people who decide.",
    kept: "The people beside you will know what matters most to you.",
    answers: ["not_sure"],
    titleField: "matters",
    many: false,
    essential: true,
    sharing: HEALTH,
    professional:
      "To make your wishes legally binding, sign an advance directive for your state (see Legal papers). Your doctor can also fill in a POLST form if you are seriously ill.",
    steps: [
      {
        label: "Free advance directive forms for every state (AARP)",
        url: "https://www.aarp.org/caregiving/financial-legal/free-printable-advance-directives/",
      },
      {
        label: "The Conversation Project starter kit",
        url: "https://theconversationproject.org/get-started/",
      },
    ],
    fields: [
      {
        key: "matters",
        label: "What matters most to me",
        type: "long",
        hint: "Being at home, being free of pain, knowing the people around me, my faith.",
      },
      {
        key: "life_support",
        label: "Machines to keep me alive",
        type: "choice",
        options: [
          "Try everything",
          "Try for a while, then stop if there's no hope of recovery",
          "Comfort only, no machines",
          "Let the person I chose decide",
        ],
      },
      {
        key: "where",
        label: "Where I would like to be cared for at the end",
        type: "choice",
        options: ["At home", "In a hospice", "In a hospital", "Wherever is best at the time"],
      },
      { key: "spiritual", label: "Faith, clergy or rituals", type: "long", more: true },
      { key: "visitors", label: "Who I'd like with me", type: "long", more: true },
      NOTES,
    ],
  }),
  k({
    key: "doctor",
    section: "health",
    label: "Doctor",
    plural: "Doctors",
    prompt: "Who are your doctors?",
    why: "In an emergency, your family will be asked for your doctor's name, and a doctor signs the death certificate.",
    kept: "Your family will know which doctors to call.",
    titleField: "name",
    many: true,
    essential: true,
    sharing: HEALTH,
    fields: [
      { key: "name", label: "Name", type: "text" },
      {
        key: "specialty",
        label: "What they see you for",
        type: "text",
        hint: "Family doctor, heart, eyes.",
      },
      { key: "practice", label: "Practice or hospital", type: "text" },
      { key: "phone", label: "Phone", type: "phone" },
      NOTES,
    ],
  }),
  k({
    key: "medication",
    section: "health",
    label: "Medicine",
    plural: "Medicines",
    prompt: "Which medicines do you take?",
    why: "A current list is the first thing paramedics and hospitals ask for.",
    kept: "Your family can tell any doctor what you take.",
    titleField: "name",
    many: true,
    essential: true,
    sharing: HEALTH,
    fields: [
      { key: "name", label: "Medicine", type: "text" },
      {
        key: "dose",
        label: "How much and how often",
        type: "text",
        hint: 'Like "one tablet each morning".',
      },
      { key: "for", label: "What it's for", type: "text" },
      { key: "prescriber", label: "Who prescribes it", type: "text", more: true },
      { key: "pharmacy", label: "Pharmacy", type: "text", more: true },
      NOTES,
    ],
  }),
  k({
    key: "condition",
    section: "health",
    label: "Health condition or allergy",
    plural: "Health conditions and allergies",
    prompt: "Do you have health conditions, allergies or a device like a pacemaker?",
    why: "Allergies and devices matter in an emergency, and a pacemaker must be removed before a cremation.",
    kept: "Your family can tell a doctor what to watch for.",
    titleField: "name",
    many: true,
    essential: true,
    sharing: HEALTH,
    fields: [
      { key: "name", label: "Condition, allergy or device", type: "text" },
      {
        key: "kind",
        label: "Which is it",
        type: "choice",
        options: ["Condition", "Allergy", "Implanted device", "Other"],
      },
      { key: "detail", label: "What to know", type: "long" },
      NOTES,
    ],
  }),
  k({
    key: "health_insurance",
    section: "health",
    label: "Health insurance",
    plural: "Health insurance",
    prompt: "What health insurance do you have, like Medicare or a supplement?",
    why: "Your family will need to call each insurer, and some policies pay benefits they may not know about.",
    kept: "Your family will know which insurance covers you.",
    titleField: "insurer",
    many: true,
    essential: false,
    sharing: HEALTH,
    caution: "Write where your card is kept rather than your full Medicare number.",
    fields: [
      {
        key: "insurer",
        label: "Insurer or plan",
        type: "text",
        hint: "Medicare, AARP Medigap, Aetna.",
      },
      {
        key: "kind",
        label: "Kind",
        type: "choice",
        options: [
          "Medicare",
          "Medicare Advantage",
          "Medicare supplement (Medigap)",
          "Drug plan (Part D)",
          "Medicaid",
          "Long-term care",
          "Employer or retiree plan",
          "Dental or vision",
          "Other",
        ],
      },
      { key: "member_last4", label: "Member number, last four", type: "last4", more: true },
      { key: "phone", label: "Phone on the card", type: "phone" },
      WHERE,
      NOTES,
    ],
  }),
  k({
    key: "long_term_care",
    section: "health",
    label: "Long-term care insurance",
    plural: "Long-term care insurance",
    prompt: "Do you have long-term care insurance?",
    why: "It can pay for help at home, assisted living or a nursing home, but only if someone knows it exists and starts a claim.",
    kept: "Your family will know the policy is there, so it can pay when you need care.",
    titleField: "insurer",
    many: true,
    essential: true,
    sharing: HEALTH,
    steps: [
      {
        label: "What long-term care insurance covers (U.S. Administration for Community Living)",
        url: "https://acl.gov/ltc/costs-and-who-pays/what-is-long-term-care-insurance",
      },
      {
        label: "Long-term care insurance guide (NAIC)",
        url: "https://content.naic.org/insurance-topics/long-term-care-insurance",
      },
    ],
    fields: [
      { key: "insurer", label: "Insurance company", type: "text" },
      { key: "policy", label: "Policy number", type: "text" },
      {
        key: "pays",
        label: "What it pays",
        type: "text",
        hint: "Like $200 a day, or $6,000 a month.",
      },
      {
        key: "waiting",
        label: "How long before it starts paying",
        type: "text",
        hint: "Often 90 days. The policy may call it the elimination period.",
        more: true,
      },
      {
        key: "lasts",
        label: "How long it pays for",
        type: "text",
        hint: "Like 3 years, or for life.",
        more: true,
      },
      {
        key: "premium",
        label: "How the premium is paid",
        type: "text",
        hint: "If payments stop, the cover can end. Say who pays and from which account.",
      },
      {
        key: "claim",
        label: "How to start a claim",
        type: "long",
        hint: "The claims phone number, and what they ask for, like a doctor's note that help is needed every day.",
        more: true,
      },
      { key: "agent", label: "Agent or advisor, and phone", type: "text", more: true },
      WHERE,
      NOTES,
    ],
  }),
  k({
    key: "organ_donation",
    section: "health",
    label: "Organ and body donation",
    plural: "Organ and body donation",
    prompt: "Would you like to be an organ donor, or donate your body to science?",
    why: "Donation decisions are made within hours. Knowing your wish spares your family a hard guess.",
    kept: "Your family will know your wishes when it matters.",
    titleField: "wish",
    many: false,
    essential: false,
    sharing: OPEN,
    steps: [{ label: "Register as a donor (US)", url: "https://www.organdonor.gov/sign-up" }],
    fields: [
      {
        key: "wish",
        label: "My wish",
        type: "choice",
        options: [
          "Yes, donate any organs and tissue",
          "Only some organs",
          "Donate my body to science",
          "No",
          "Let my family decide",
        ],
      },
      { key: "registered", label: "Have you signed up on your state's registry?", type: "yesno" },
      { key: "program", label: "Body donation program, if any", type: "text", more: true },
      NOTES,
    ],
  }),

  // ---------------------------------------------------------------- Legal papers
  k({
    key: "will",
    section: "papers",
    label: "Will",
    plural: "Will",
    prompt: "Do you have a will?",
    why: "The will names who handles your estate and who receives what. Your family needs the signed original, not a copy.",
    kept: "Your family will know about your will, and where to find it.",
    titleField: "signed_on",
    many: false,
    essential: true,
    sharing: PRACTICAL,
    professional:
      "Afterword keeps track of your will. It doesn't write one. Wills must be signed with witnesses under your state's rules, so a lawyer, or at least a reputable state-specific form, is the safe way.",
    steps: [
      {
        label: "Find a lawyer through your state bar",
        url: "https://www.americanbar.org/groups/legal_services/flh-home/flh-bar-directories-and-lawyer-finders/",
      },
      {
        label: "Free legal help for older adults (Eldercare Locator)",
        url: "https://eldercare.acl.gov/",
      },
    ],
    fields: [
      {
        key: "status",
        label: "Where things stand",
        type: "choice",
        options: ["Signed", "Being written", "I want to make one", "I don't want one"],
      },
      { key: "signed_on", label: "When it was signed", type: "date" },
      {
        key: "where",
        label: "Where the signed original is",
        type: "text",
        hint: "A safe at home, my lawyer's office, the courthouse.",
      },
      {
        key: "drafted_by",
        label: "Who wrote it",
        type: "text",
        hint: 'A lawyer\'s name, or "I did, with a kit".',
      },
      { key: "executor", label: "Executor named in it", type: "text" },
      NOTES,
    ],
  }),
  k({
    key: "trust",
    section: "papers",
    label: "Trust",
    plural: "Trusts",
    prompt: "Do you have a living trust or another trust?",
    why: "Property in a trust passes outside probate, and the successor trustee needs to know where the papers are.",
    kept: "Your family will know about the trust, and where its papers are.",
    titleField: "name",
    many: true,
    essential: false,
    sharing: PRACTICAL,
    professional:
      "Trusts are set up by lawyers. Afterword keeps where the papers are and who the trustees are.",
    fields: [
      { key: "name", label: "Name of the trust", type: "text" },
      { key: "trustee", label: "Successor trustee", type: "text" },
      WHERE,
      { key: "drafted_by", label: "Lawyer who set it up", type: "text" },
      NOTES,
    ],
  }),
  k({
    key: "poa_financial",
    section: "papers",
    label: "Financial power of attorney",
    plural: "Financial power of attorney",
    prompt: "Have you named someone to handle your money if you can't?",
    why: "Without one, your family may need a court to pay your bills while you're alive but unable to act.",
    kept: "Your family will know who can handle your money if you can't.",
    titleField: "agent",
    many: false,
    essential: true,
    sharing: MONEY,
    professional:
      "A power of attorney must follow your state's rules and is usually notarized. A lawyer or your state's official form is the safe way.",
    fields: [
      {
        key: "status",
        label: "Where things stand",
        type: "choice",
        options: ["Signed", "Being written", "I want to make one", "I don't want one"],
      },
      { key: "agent", label: "Who I named", type: "text" },
      { key: "backup", label: "Backup if they can't", type: "text", more: true },
      { key: "where", label: "Where the signed original is", type: "text" },
      { key: "signed_on", label: "When it was signed", type: "date", more: true },
      NOTES,
    ],
  }),
  k({
    key: "advance_directive",
    section: "papers",
    label: "Healthcare power of attorney and advance directive",
    plural: "Healthcare power of attorney and advance directive",
    prompt: "Have you named someone to make medical decisions if you can't?",
    why: "Doctors will ask who speaks for you. The signed form is what lets that person do it.",
    kept: "Your doctors and family will know who speaks for you.",
    titleField: "agent",
    many: false,
    essential: true,
    sharing: HEALTH,
    professional:
      "Each state has its own form, and some need witnesses or a notary. AARP keeps free forms for every state.",
    steps: [
      {
        label: "Free advance directive forms for every state (AARP)",
        url: "https://www.aarp.org/caregiving/financial-legal/free-printable-advance-directives/",
      },
    ],
    fields: [
      {
        key: "status",
        label: "Where things stand",
        type: "choice",
        options: ["Signed", "Being written", "I want to make one", "I don't want one"],
      },
      { key: "agent", label: "Who speaks for me", type: "text" },
      { key: "backup", label: "Backup if they can't", type: "text" },
      { key: "where", label: "Where the signed original is", type: "text" },
      { key: "doctor_has_copy", label: "Does your doctor have a copy?", type: "yesno", more: true },
      { key: "signed_on", label: "When it was signed", type: "date", more: true },
      NOTES,
    ],
  }),
  k({
    key: "polst",
    section: "papers",
    label: "POLST or MOLST form",
    plural: "POLST or MOLST form",
    prompt: "Has a doctor filled in a POLST (or MOLST) form with you?",
    why: "For people who are seriously ill, it's a medical order paramedics follow. It should be on the fridge or by the bed.",
    kept: "Your family will know where the form is, so it can be followed.",
    titleField: "where",
    many: false,
    essential: false,
    sharing: HEALTH,
    steps: [{ label: "About POLST", url: "https://polst.org/" }],
    fields: [WHERE, { key: "signed_on", label: "When it was signed", type: "date" }, NOTES],
  }),
  k({
    key: "legal_other",
    section: "papers",
    label: "Other legal paper",
    plural: "Other legal papers",
    prompt:
      "Are there other legal papers, like a prenuptial agreement, a deed, or guardianship papers?",
    why: "Your executor has to find every paper that could affect your estate.",
    kept: "Your family will know about this paper, and where it is.",
    titleField: "what",
    many: true,
    essential: false,
    sharing: PRACTICAL,
    fields: [
      { key: "what", label: "What it is", type: "text" },
      WHERE,
      { key: "signed_on", label: "Date", type: "date", more: true },
      NOTES,
    ],
  }),

  // ---------------------------------------------------------------- Money and property
  k({
    key: "bank_account",
    section: "money",
    label: "Bank account",
    plural: "Bank accounts",
    prompt: "Which banks or credit unions do you have accounts with?",
    why: "Accounts nobody knows about end up as unclaimed money, sometimes for years.",
    kept: "Your family will know where your money is.",
    titleField: "bank",
    many: true,
    essential: true,
    sharing: MONEY,
    caution: "Only the last four digits of the account number. Never a PIN or password.",
    fields: [
      { key: "bank", label: "Bank or credit union", type: "text" },
      {
        key: "kind",
        label: "Kind of account",
        type: "choice",
        options: ["Checking", "Savings", "Money market", "CD", "Other"],
      },
      { key: "last4", label: "Last four digits", type: "last4" },
      {
        key: "joint",
        label: "Joint with someone, or payable on death to someone?",
        type: "text",
        hint: 'Like "joint with Robert" or "payable on death to Sarah".',
      },
      {
        key: "automatic",
        label: "Payments that come in or go out automatically",
        type: "long",
        more: true,
      },
      NOTES,
    ],
  }),
  k({
    key: "retirement",
    section: "money",
    label: "Retirement or investment account",
    plural: "Retirement and investment accounts",
    prompt:
      "Do you have retirement or investment accounts, like an IRA, 401(k) or brokerage account?",
    why: "These go to whoever is named as beneficiary on the account, even if your will says otherwise, so the names matter.",
    kept: "Your family will know about this account, so nothing is left unclaimed.",
    titleField: "firm",
    many: true,
    essential: true,
    sharing: MONEY,
    caution: "Only the last four digits of the account number.",
    fields: [
      {
        key: "firm",
        label: "Company",
        type: "text",
        hint: "Fidelity, Vanguard, an employer's plan.",
      },
      {
        key: "kind",
        label: "Kind",
        type: "choice",
        options: ["IRA", "Roth IRA", "401(k) or 403(b)", "Brokerage", "Annuity", "Other"],
      },
      { key: "last4", label: "Last four digits", type: "last4" },
      { key: "beneficiary", label: "Beneficiary on the account", type: "text" },
      { key: "advisor", label: "Advisor, if any", type: "text", more: true },
      NOTES,
    ],
  }),
  k({
    key: "pension",
    section: "money",
    label: "Pension or regular income",
    plural: "Pensions and regular income",
    prompt: "Do you get a pension, Social Security or other regular income?",
    why: "Payments after a death often must be returned, and a spouse may be owed survivor benefits.",
    kept: "Your family will know which payments to tell about a death.",
    titleField: "source",
    many: true,
    essential: true,
    sharing: MONEY,
    steps: [{ label: "Social Security survivor benefits", url: "https://www.ssa.gov/survivor" }],
    fields: [
      {
        key: "source",
        label: "Who pays it",
        type: "text",
        hint: "Social Security, a former employer, the VA.",
      },
      { key: "amount", label: "About how much, how often", type: "text" },
      { key: "survivor", label: "Does a spouse or partner get anything after?", type: "text" },
      { key: "phone", label: "Phone", type: "phone", more: true },
      NOTES,
    ],
  }),
  k({
    key: "life_insurance",
    section: "money",
    label: "Life insurance",
    plural: "Life insurance",
    prompt: "Do you have life insurance, including through a past employer or a bank?",
    why: "Policies go unclaimed when families don't know they exist. The policy number is what the insurer asks for.",
    kept: "Your family will know to claim it, so it isn't left unclaimed.",
    titleField: "insurer",
    many: true,
    essential: true,
    sharing: MONEY,
    steps: [
      {
        label: "Find a lost policy (NAIC policy locator)",
        url: "https://content.naic.org/life-insurance-policy-locator",
      },
    ],
    fields: [
      { key: "insurer", label: "Insurance company", type: "text" },
      { key: "policy", label: "Policy number", type: "text" },
      { key: "beneficiary", label: "Beneficiary", type: "text" },
      { key: "amount", label: "About how much it pays", type: "money", more: true },
      WHERE,
      NOTES,
    ],
  }),
  k({
    key: "property",
    section: "money",
    label: "Home or land",
    plural: "Homes and land",
    prompt: "Do you own a home or land?",
    why: "Your executor will need the deed, the mortgage, the insurance and the taxes, and someone has to look after the place.",
    kept: "Your family will know what you own, and where the deed is.",
    titleField: "address",
    many: true,
    essential: true,
    sharing: MONEY,
    fields: [
      { key: "address", label: "Address", type: "text" },
      {
        key: "owned",
        label: "How it's owned",
        type: "text",
        hint: "In my name, jointly with my husband, in a trust, with a transfer-on-death deed.",
      },
      { key: "mortgage", label: "Mortgage lender, if any", type: "text" },
      { key: "insurer", label: "Home insurance", type: "text" },
      { key: "deed", label: "Where the deed is", type: "text", more: true },
      NOTES,
    ],
  }),
  k({
    key: "vehicle",
    section: "money",
    label: "Car or other vehicle",
    plural: "Cars and other vehicles",
    prompt: "Do you own a car, truck, boat or other vehicle?",
    why: "The title is needed to sell or pass it on, and the insurance must be kept up until then.",
    kept: "Your family will know where the title is.",
    titleField: "what",
    many: true,
    essential: false,
    sharing: MONEY,
    fields: [
      { key: "what", label: "Which vehicle", type: "text", hint: 'Like "2014 Ford F-150, blue".' },
      { key: "title", label: "Where the title is", type: "text" },
      { key: "loan", label: "Loan, if any", type: "text", more: true },
      { key: "goes_to", label: "Who should get it", type: "text" },
      NOTES,
    ],
  }),
  k({
    key: "debt",
    section: "money",
    label: "Debt or credit card",
    plural: "Debts and credit cards",
    prompt: "Do you have credit cards, loans or other debts?",
    why: "Debts are paid from the estate, not by your family personally, but someone has to know about them to close them.",
    kept: "Your family will know what's owed, and won't be surprised by it.",
    titleField: "lender",
    many: true,
    essential: true,
    sharing: MONEY,
    steps: [
      {
        label: "Are family members responsible for debts? (CFPB)",
        url: "https://www.consumerfinance.gov/ask-cfpb/am-i-responsible-for-my-spouses-debts-after-they-die-en-1489/",
      },
    ],
    fields: [
      { key: "lender", label: "Who it's with", type: "text" },
      {
        key: "kind",
        label: "Kind",
        type: "choice",
        options: [
          "Credit card",
          "Mortgage",
          "Car loan",
          "Personal loan",
          "Medical bill",
          "Owed to a person",
          "Other",
        ],
      },
      { key: "last4", label: "Last four digits", type: "last4", more: true },
      NOTES,
    ],
  }),
  k({
    key: "safe_deposit",
    section: "money",
    label: "Safe deposit box or safe",
    plural: "Safe deposit boxes and safes",
    prompt: "Do you have a safe deposit box, or a safe at home?",
    why: "People keep wills and deeds in them, and a box can be hard to open after a death without knowing it's there.",
    kept: "Your family will know where it is, and who has the key.",
    titleField: "where",
    many: true,
    essential: false,
    sharing: MONEY,
    caution: "Write where the key or combination is kept, not the combination itself.",
    fields: [
      { key: "where", label: "Which bank and branch, or where in the house", type: "text" },
      { key: "key", label: "Where the key or combination is kept", type: "text" },
      { key: "others", label: "Who else can open it", type: "text" },
      { key: "inside", label: "What's inside", type: "long" },
      NOTES,
    ],
  }),
  k({
    key: "business",
    section: "money",
    label: "Business",
    plural: "Businesses",
    prompt: "Do you own all or part of a business?",
    why: "A business can't wait for probate. Someone needs to know who to call and what keeps it running.",
    kept: "Your partners and family will know what to do next.",
    titleField: "name",
    many: true,
    essential: false,
    sharing: MONEY,
    fields: [
      { key: "name", label: "Business name", type: "text" },
      { key: "share", label: "What you own of it", type: "text" },
      { key: "partners", label: "Partners or key people", type: "long" },
      { key: "papers", label: "Where the agreements are", type: "text", more: true },
      NOTES,
    ],
  }),
  k({
    key: "crypto",
    section: "money",
    label: "Cryptocurrency",
    plural: "Cryptocurrency",
    prompt: "Do you have any Bitcoin or other cryptocurrency?",
    why: "Crypto is lost forever if nobody knows it exists and how to reach it.",
    kept: "Your family will know it's there. Without that, it's often lost for good.",
    titleField: "where",
    many: true,
    essential: false,
    sharing: { now: "me", after: "executor", people: [], incapacity: false },
    caution:
      "Never write a recovery phrase, seed words or private key here. Write where they are kept, and how your executor should get help.",
    fields: [
      {
        key: "where",
        label: "Where it is held",
        type: "text",
        hint: "An exchange like Coinbase, or a hardware wallet.",
      },
      {
        key: "access",
        label: "How your executor can get to it",
        type: "long",
        hint: "Where the recovery words are stored, or who holds a backup. Not the words themselves.",
      },
      NOTES,
    ],
  }),
  k({
    key: "valuable",
    section: "money",
    label: "Something valuable",
    plural: "Valuables",
    prompt: "Are there valuable things, like jewelry, art, collections or guns?",
    why: "Valuables need to be found, kept safe and often appraised. Guns may have rules about who can receive them.",
    kept: "Your family will know what's valuable, and where it is.",
    titleField: "what",
    many: true,
    essential: false,
    sharing: PRACTICAL,
    fields: [
      { key: "what", label: "What it is", type: "text" },
      WHERE,
      { key: "worth", label: "About what it's worth", type: "money", more: true },
      NOTES,
    ],
  }),
  k({
    key: "taxes",
    section: "money",
    label: "Taxes",
    plural: "Taxes",
    prompt: "Who does your taxes, and where are past returns kept?",
    why: "A final tax return is due for the year of death. The last few returns show income your family may not know about.",
    kept: "Your family will know who to ask about your taxes, and where past returns are.",
    titleField: "preparer",
    many: false,
    essential: false,
    sharing: MONEY,
    fields: [
      { key: "preparer", label: "Who prepares them", type: "text" },
      { key: "returns", label: "Where past returns are", type: "text" },
      NOTES,
    ],
  }),

  // ---------------------------------------------------------------- Home and everyday
  k({
    key: "bill",
    section: "home",
    label: "Bill or regular payment",
    plural: "Bills and regular payments",
    prompt: "Which bills do you pay each month, like electricity, phone and insurance?",
    why: "Some bills must keep being paid (the house insurance, the heat), and others should be stopped.",
    kept: "Your family will know what to pay, and what to stop.",
    titleField: "who",
    many: true,
    essential: true,
    sharing: PRACTICAL,
    fields: [
      { key: "who", label: "Who it's paid to", type: "text" },
      { key: "for", label: "What for", type: "text" },
      {
        key: "how",
        label: "How it's paid",
        type: "choice",
        options: [
          "Automatically from the bank",
          "On a credit card",
          "By check",
          "Online",
          "In person",
        ],
      },
      {
        key: "keep",
        label: "After I'm gone",
        type: "choice",
        options: ["Keep paying until the house is settled", "Cancel", "Let my executor decide"],
      },
      NOTES,
    ],
  }),
  k({
    key: "house_notes",
    section: "home",
    label: "Note about the house",
    plural: "Notes about the house",
    prompt:
      "Is there anything only you know about the house, like spare keys, the alarm, or the water shut-off?",
    why: "Small things, like where the spare key is, become urgent the first day someone else has to look after the house.",
    kept: "Your family will know what only you knew about the house.",
    titleField: "about",
    many: true,
    essential: false,
    sharing: PRACTICAL,
    caution: "Write where an alarm code is kept rather than the code itself.",
    fields: [
      {
        key: "about",
        label: "What it's about",
        type: "text",
        hint: "Spare keys, alarm, water shut-off, the furnace.",
      },
      { key: "detail", label: "What to know", type: "long" },
    ],
  }),
  k({
    key: "service",
    section: "home",
    label: "Someone who helps around the house",
    plural: "People who help around the house",
    prompt: "Do people help around the house, like a cleaner, gardener, handyman or neighbor?",
    why: "They may need to be told, paid, or asked to keep an eye on the place.",
    kept: "Your family will know who to thank, pay or tell.",
    titleField: "name",
    many: true,
    essential: false,
    sharing: PRACTICAL,
    fields: [
      { key: "name", label: "Name", type: "text" },
      { key: "does", label: "What they do", type: "text" },
      { key: "phone", label: "Phone", type: "phone" },
      NOTES,
    ],
  }),

  // ---------------------------------------------------------------- Phone, computer and online
  k({
    key: "device",
    section: "online",
    label: "Phone, computer or tablet",
    plural: "Phones, computers and tablets",
    prompt: "Which phone, computer or tablet do you use?",
    why: "Your phone holds the photos, contacts and the codes that open everything else. If nobody can unlock it, much is lost.",
    kept: "Your family will know which phones and computers are yours.",
    titleField: "what",
    many: true,
    essential: true,
    sharing: PRACTICAL,
    caution:
      "Don't write your passcode here. Write where it's kept, or set up the phone's own legacy feature below.",
    steps: [
      { label: "iPhone: add a Legacy Contact", url: "https://support.apple.com/en-us/102631" },
      {
        label:
          "Android and Google: set up Inactive Account Manager (choose 12 or 18 months, so a long hospital stay doesn't set it off)",
        url: "https://myaccount.google.com/inactive",
      },
    ],
    fields: [
      {
        key: "what",
        label: "Which device",
        type: "text",
        hint: 'Like "iPhone 13" or "HP laptop".',
      },
      {
        key: "unlock",
        label: "How someone could unlock it",
        type: "text",
        hint: '"My daughter knows the code" or "The code is in the envelope in my desk".',
      },
      {
        key: "legacy",
        label: "Legacy contact set up?",
        type: "choice",
        options: ["Yes", "No", "Not sure"],
        hint: "Apple and Google let you name someone in advance.",
      },
      NOTES,
    ],
  }),
  k({
    key: "password_manager",
    section: "online",
    label: "Passwords",
    plural: "Passwords",
    prompt: "Where do you keep your passwords?",
    why: "Afterword never stores passwords. It's safer to keep them in a password manager or a notebook, and to tell your family where.",
    kept: "Your family will know where to find your passwords, without them ever being written here.",
    titleField: "how",
    many: false,
    essential: true,
    sharing: PRACTICAL,
    caution: "Never write passwords here. Say where they are kept.",
    steps: [
      {
        label: "1Password: print your Emergency Kit and keep it with your will",
        url: "https://support.1password.com/emergency-kit/",
      },
      { label: "Bitwarden: emergency access", url: "https://bitwarden.com/help/emergency-access/" },
      {
        label: "LastPass: emergency access",
        url: "https://www.lastpass.com/features/emergency-access",
      },
      {
        label: "Keeper: emergency access",
        url: "https://docs.keeper.io/en/user-guides/emergency-access",
      },
      { label: "Proton Pass: emergency access", url: "https://proton.me/support/emergency-access" },
      {
        label: "Apple Passwords: share passwords with family",
        url: "https://support.apple.com/guide/iphone/share-passwords-iphe6b2b7043/ios",
      },
    ],
    fields: [
      {
        key: "how",
        label: "How you keep them",
        type: "choice",
        options: [
          "A password app",
          "My phone or browser remembers them",
          "A notebook",
          "In my head",
          "Someone else keeps them",
        ],
      },
      {
        key: "where",
        label: "Where, or which app",
        type: "text",
        hint: '"The red notebook in the kitchen drawer" or "1Password".',
      },
      {
        key: "emergency",
        label: "Can someone get in if you can't?",
        type: "text",
        hint: "Who has emergency access, or knows where the notebook is.",
      },
      NOTES,
    ],
  }),
  k({
    key: "online_account",
    section: "online",
    label: "Email or online account",
    plural: "Email and online accounts",
    prompt: "Which email and online accounts matter, like email, Facebook or Amazon?",
    why: "Your email is how your family will reset everything else, and each service has its own process after a death.",
    kept: "Your family will know which accounts to close, and which to keep.",
    titleField: "service",
    many: true,
    essential: false,
    sharing: PRACTICAL,
    caution: "The name of the service and your username are enough. Never the password.",
    steps: [
      {
        label: "Facebook: choose a legacy contact",
        url: "https://www.facebook.com/help/1568013990080948",
      },
      {
        label: "Instagram: choose a legacy contact",
        url: "https://www.facebook.com/help/instagram/2936528529862624",
      },
      { label: "Google: Inactive Account Manager", url: "https://myaccount.google.com/inactive" },
    ],
    fields: [
      { key: "service", label: "Service", type: "text", hint: "Gmail, Facebook, Amazon." },
      { key: "username", label: "Username or email used", type: "text" },
      {
        key: "wish",
        label: "What should happen to it",
        type: "choice",
        options: [
          "Close it",
          "Keep it as a memorial",
          "Download what's in it, then close it",
          "Let my family decide",
        ],
      },
      NOTES,
    ],
  }),
  k({
    key: "subscription",
    section: "online",
    label: "Subscription",
    plural: "Subscriptions",
    prompt: "Do you pay for subscriptions, like streaming, newspapers or memberships?",
    why: "Subscriptions keep charging after a death until someone cancels them.",
    kept: "Your family will know what to cancel.",
    titleField: "service",
    many: true,
    essential: false,
    sharing: PRACTICAL,
    fields: [
      { key: "service", label: "Service", type: "text" },
      { key: "paid_with", label: "Paid with", type: "text", hint: "Which card or account." },
      NOTES,
    ],
  }),

  // ---------------------------------------------------------------- Farewell wishes
  k({
    key: "funeral",
    section: "farewell",
    label: "Funeral and service wishes",
    plural: "Funeral and service wishes",
    prompt: "Have you thought about what kind of service you'd like?",
    why: "Families make dozens of choices in a few days. Your wishes, even rough ones, take the guessing away.",
    kept: "Your family won't have to guess the service you'd like.",
    titleField: "body",
    many: false,
    essential: true,
    sharing: OPEN,
    steps: [
      {
        label: "Your rights when buying funeral services (FTC Funeral Rule)",
        url: "https://consumer.ftc.gov/articles/shopping-funeral-services",
      },
    ],
    fields: [
      {
        key: "body",
        label: "Burial, cremation or something else",
        type: "choice",
        options: [
          "Burial",
          "Cremation",
          "Green or natural burial",
          "Donation to science",
          "Let my family decide",
        ],
      },
      {
        key: "service",
        label: "Kind of service",
        type: "choice",
        options: [
          "Religious service",
          "Celebration of life",
          "Graveside only",
          "Small and private",
          "No service",
          "Let my family decide",
        ],
      },
      {
        key: "place",
        label: "Where",
        type: "text",
        hint: "A church, a funeral home, a favorite place.",
      },
      { key: "funeral_home", label: "Funeral home, if you have one in mind", type: "text" },
      { key: "music", label: "Music, readings or prayers", type: "long" },
      { key: "ashes", label: "What to do with ashes", type: "long", more: true },
      { key: "flowers", label: "Flowers, or donations instead", type: "text", more: true },
      { key: "dress", label: "What you'd like to wear", type: "text", more: true },
      { key: "spend", label: "What you'd like it to cost", type: "text", more: true },
      NOTES,
    ],
  }),
  k({
    key: "prepaid",
    section: "farewell",
    label: "Prepaid funeral plan or cemetery plot",
    plural: "Prepaid plans and cemetery plots",
    prompt: "Have you paid ahead for a funeral, or bought a cemetery plot?",
    why: "Families often pay twice because nobody found the contract.",
    kept: "Your family won't pay twice for what you've already arranged.",
    titleField: "provider",
    many: true,
    essential: false,
    sharing: OPEN,
    fields: [
      { key: "provider", label: "Funeral home or cemetery", type: "text" },
      { key: "what", label: "What's covered", type: "long" },
      { key: "contract", label: "Where the contract is", type: "text" },
      NOTES,
    ],
  }),
  k({
    key: "obituary",
    section: "farewell",
    label: "Obituary notes",
    plural: "Obituary notes",
    prompt: "Is there anything you'd like said about your life in an obituary?",
    why: "An obituary written in a rush can miss what mattered most. A few notes from you help a lot.",
    kept: "Your family will have your own words to start from.",
    titleField: "draft",
    many: false,
    essential: false,
    sharing: OPEN,
    fields: [
      {
        key: "draft",
        label: "What you'd like said",
        type: "long",
        hint: "Where you grew up, work you were proud of, the people you love.",
      },
      { key: "photo", label: "Which photo to use", type: "text", more: true },
      { key: "papers", label: "Newspapers or websites to put it in", type: "text", more: true },
    ],
  }),

  // ---------------------------------------------------------------- Letters and keepsakes
  k({
    key: "letter",
    section: "keepsakes",
    label: "Letter",
    plural: "Letters",
    prompt: "Is there someone you'd like to leave a letter for?",
    why: "Of everything people leave, families say a few words written to them are what they keep longest.",
    kept: "Your letter is kept, and reaches them when you've chosen.",
    titleField: "to",
    many: true,
    essential: true,
    sharing: PERSONAL,
    fields: [
      { key: "to", label: "Who it's for", type: "text" },
      { key: "body", label: "The letter", type: "long" },
      {
        key: "when",
        label: "When they should read it",
        type: "choice",
        options: ["After I'm gone", "On a special day", "Whenever they need it"],
        more: true,
      },
    ],
  }),
  k({
    key: "heirloom",
    section: "keepsakes",
    label: "Something to pass on",
    plural: "Things to pass on",
    prompt: "Are there things you'd like particular people to have?",
    why: "Who gets the ring or the truck causes more hurt in families than money does. Saying it now helps.",
    kept: "Your family will know who you wanted to have it.",
    titleField: "what",
    many: true,
    essential: false,
    sharing: { now: "me", after: "circle", people: [], incapacity: false },
    professional:
      "This list tells your family your wishes, but on its own it isn't legally binding. In many states a will can point to a signed list of personal items, which can make it binding, so if you have a will, tell your lawyer about it.",
    fields: [
      { key: "what", label: "What it is", type: "text" },
      { key: "to", label: "Who should have it", type: "text" },
      { key: "story", label: "Its story", type: "long" },
      WHERE,
    ],
  }),
  k({
    key: "story",
    section: "keepsakes",
    label: "Story or memory",
    plural: "Stories and memories",
    prompt: "Is there a story you'd like your family to keep?",
    why: "Stories go with us unless they're written down.",
    kept: "Your story is kept for your family.",
    titleField: "title",
    many: true,
    essential: false,
    sharing: { now: "circle", after: "circle", people: [], incapacity: false },
    fields: [
      { key: "title", label: "What it's about", type: "text" },
      { key: "body", label: "The story", type: "long" },
    ],
  }),
  k({
    key: "recipe",
    section: "keepsakes",
    label: "Recipe",
    plural: "Recipes",
    prompt: "Are there family recipes only you know how to make?",
    why: "A recipe in your own words is a way of still being at the table.",
    kept: "Your family can still make it.",
    titleField: "name",
    many: true,
    essential: false,
    sharing: { now: "circle", after: "circle", people: [], incapacity: false },
    fields: [
      { key: "name", label: "Dish", type: "text" },
      { key: "ingredients", label: "Ingredients", type: "long" },
      { key: "method", label: "How to make it", type: "long" },
      { key: "story", label: "Its story", type: "long", more: true },
    ],
  }),
  k({
    key: "values",
    section: "keepsakes",
    label: "What I've learned",
    plural: "What I've learned",
    prompt: "Would you like to write down what you've learned, and what you hope for your family?",
    why: "Sometimes called an ethical will: not about things, but about what you'd want them to carry on.",
    kept: "Your family will have this in your own words.",
    titleField: "body",
    many: false,
    essential: false,
    sharing: { now: "me", after: "circle", people: [], incapacity: false },
    fields: [{ key: "body", label: "In your own words", type: "long" }],
  }),
];

export const KIND_KEYS = KINDS.map((kind) => kind.key);

const BY_KEY = new Map(KINDS.map((kind) => [kind.key, kind]));

export function kindOf(key: string): Kind | undefined {
  return BY_KEY.get(key);
}

export function sectionOf(key: string): Section | undefined {
  return SECTIONS.find((s) => s.key === key);
}

export function kindsIn(section: SectionKey): Kind[] {
  return KINDS.filter((kind) => kind.section === section);
}

/** How a button asks to add one of a kind: the label alone often reads wrongly after "a" or "your". */
const ADD: Record<string, [first: string, more?: string]> = {
  me: ["Add your details"],
  certificate: ["Add the facts for the death certificate"],
  military: ["Add your military service"],
  care_wishes: ["Add your wishes for care"],
  organ_donation: ["Add your wishes about organ donation"],
  will: ["Add your will"],
  poa_financial: ["Add your financial power of attorney"],
  advance_directive: ["Add your healthcare power of attorney"],
  polst: ["Add your POLST or MOLST form"],
  taxes: ["Add how your taxes are done"],
  password_manager: ["Say where your passwords are kept"],
  funeral: ["Add your funeral wishes"],
  obituary: ["Add notes for your obituary"],
  values: ["Write down what you've learned"],
  dependent: ["Add someone who depends on you", "Add someone else who depends on you"],
  service: ["Add someone who helps around the house", "Add someone else who helps"],
  valuable: ["Add something valuable", "Add something else valuable"],
  heirloom: ["Add something to pass on", "Add something else to pass on"],
  legal_other: ["Add a legal paper", "Add another legal paper"],
  health_insurance: ["Add a health insurance plan", "Add another health insurance plan"],
  life_insurance: ["Add a life insurance policy", "Add another life insurance policy"],
  crypto: ["Add cryptocurrency", "Add more cryptocurrency"],
  property: ["Add a home or piece of land", "Add another home or piece of land"],
  contact: ["Add a person to tell", "Add another person to tell"],
};

/** "Add a bank account", "Add another bank account", "Add someone who depends on you". */
export function addWords(kind: Kind, another = false): string {
  const [first, more] = ADD[kind.key] ?? [];
  if (another) return more ?? `Add another ${kind.label.toLowerCase()}`;
  if (first) return first;
  const noun = kind.label.toLowerCase();
  return kind.many ? `Add ${/^[aeiou]/.test(noun) ? "an" : "a"} ${noun}` : `Add your ${noun}`;
}

/**
 * What an entry is called in lists. A kind with one entry per plan is called by the kind ("Will",
 * "Facts for the death certificate"), never by a field that only makes sense beside its label (a
 * date, a father's name); only "My details" takes the person's name.
 */
export function entryTitle(kind: Kind, values: Record<string, string>): string {
  if (!kind.many && kind.key !== "me") return kind.label;
  const v = values[kind.titleField]?.trim();
  if (!v) return kind.label;
  const line = v.split("\n")[0]!;
  return line.length > 80 ? `${line.slice(0, 77)}…` : line;
}
