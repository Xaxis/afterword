/**
 * What an assistant can do with a plan over the connector (docs/research/04-mcp.md, section 6):
 * read what the person could read on the site, and add or change entries, which then wait as
 * "needs checking" until a person looks at them. Every plan is opened through openPlan(), as the
 * person behind the connection, so the assistant sees exactly what they would and nothing more.
 *
 * There is no tool here, and no code path, for the circle, sharing, the release, deleting, or
 * anything that sends. Those stay on the site, with the planner.
 */
import {
  describeSharing,
  KIND_KEYS,
  KINDS,
  type Kind,
  kindOf,
  NOT_ADVICE,
  pathwayOf,
  pathwayProgress,
  progress,
  type RuleTopic,
  ruleFor,
  SECTION_KEYS,
  SECTIONS,
  sections as sectionStates,
  stateName,
} from "@afterword/core";
import { z } from "zod";
import { env } from "../env";
import type { Actor } from "../events";
import { AppError } from "../http";
import { firstName, homeState, listPlans, type OpenPlan, openPlan } from "../plan/access";
import { listMembers, memberNames } from "../plan/circle";
import { listEntryFiles } from "../plan/entry-files";
import {
  addItem,
  countKinds,
  getItem,
  type Item,
  listItems,
  skipsOf,
  updateItem,
} from "../plan/items";
import { stepsOf } from "../plan/steps";

const PlanId = z
  .string()
  .regex(/^p_[0-9A-Za-z]{14}$/, "A plan_id looks like p_ and 14 letters and numbers.")
  .optional()
  .describe("Which plan, from list_plans. Leave it out when the person has only one plan.");
const EntryId = z
  .string()
  .regex(/^i_[0-9A-Za-z]{14}$/, "An entry_id looks like i_ and 14 letters and numbers.")
  .describe("The entry, from list_entries or plan_overview.");
const Values = z
  .record(z.string().max(60), z.string().max(4000))
  .describe(
    'Field keys from entry_kinds, each with its value as text, e.g. {"bank": "Arvest Bank", "kind": "Checking", "last4": "4417"}.',
  );

export const Inputs = {
  list_plans: {},
  plan_overview: { plan_id: PlanId },
  entry_kinds: {
    section: z
      .enum(SECTION_KEYS)
      .optional()
      .describe("Only the kinds in this section. Leave it out for every kind."),
  },
  list_entries: {
    plan_id: PlanId,
    section: z.enum(SECTION_KEYS).optional().describe("Only entries in this section."),
    kind: z
      .enum(KIND_KEYS as [string, ...string[]])
      .optional()
      .describe("Only entries of this kind."),
    detail: z
      .enum(["titles", "full"])
      .default("titles")
      .describe("titles: each entry's name and kind. full: every field's value too."),
    limit: z.number().int().min(1).max(100).default(40),
    cursor: z.number().int().min(0).default(0).describe("Where to start, from next_cursor."),
  },
  get_entry: { plan_id: PlanId, entry_id: EntryId },
  add_entries: {
    plan_id: PlanId,
    entries: z
      .array(
        z.object({
          kind: z
            .enum(KIND_KEYS as [string, ...string[]])
            .describe("The kind's key, from entry_kinds."),
          values: Values,
        }),
      )
      .min(1)
      .max(20)
      .describe("One to twenty entries to add."),
  },
  change_entry: {
    plan_id: PlanId,
    entry_id: EntryId,
    values: Values.describe(
      'Only the fields to change, by key. An empty string clears a field. e.g. {"phone": "918-555-0199"}.',
    ),
    rev: z
      .number()
      .int()
      .optional()
      .describe("The entry's rev from get_entry, so a change made meanwhile isn't overwritten."),
  },
} as const;

type Args<K extends keyof typeof Inputs> = z.infer<z.ZodObject<(typeof Inputs)[K]>>;

export interface Caller {
  actor: Actor;
  userId: string;
}

const origin = () => env().PUBLIC_ORIGIN;
const entryLink = (planId: string, id: string) => `${origin()}/plan/${planId}/e/${id}`;

/** The plan named, or the person's only plan. */
async function open(c: Caller, planId: string | undefined): Promise<OpenPlan> {
  if (planId) return openPlan(c.actor, c.userId, planId);
  const plans = await listPlans(c.userId);
  if (plans.length === 1) return openPlan(c.actor, c.userId, plans[0]!.id);
  if (!plans.length) {
    throw new AppError(
      404,
      "no_plans",
      "This person has no plan in Afterword yet. They can start one at afterword.diy.",
    );
  }
  throw new AppError(
    400,
    "which_plan",
    `This person is in ${plans.length} plans. Ask which one, then pass its plan_id: ${plans
      .map((p) => `${p.title} (${p.id})`)
      .join(", ")}.`,
  );
}

/** Field keys a kind doesn't have would be dropped without a word: say so, and which it has. */
function knownFields(kind: Kind, values: Record<string, string>): void {
  const unknown = Object.keys(values).filter((k) => !kind.fields.some((f) => f.key === k));
  if (unknown.length) {
    throw new AppError(
      400,
      "unknown_field",
      `${kind.label} has no field ${unknown.map((k) => `"${k}"`).join(" or ")}. Its fields are: ${kind.fields
        .map((f) => f.key)
        .join(", ")}.`,
    );
  }
}

const ROLE_WORDS = {
  planner: "the planner: it's their own plan",
  helper: "a helper: they can add and change what the planner shares with helpers",
  trusted: "a trusted contact: they can read what is shared with them, and change nothing",
} as const;

const STATE_WORDS = {
  none: "In use. Nothing has been passed on.",
  incapacity:
    "Opened for incapacity: the planner's helpers and executor can see what the planner marked for that.",
  death: "Passed on after the planner's death. It is kept as it was and can't be changed.",
} as const;

function entryShort(i: Item) {
  return {
    entry_id: i.id,
    kind: i.kind.key,
    title: i.title,
    ...(i.status === "draft" ? { needs_checking: true } : {}),
  };
}

async function entryFull(p: OpenPlan, i: Item, names?: Map<string, string>) {
  const known = names ?? (await memberNames(p));
  const sharing = describeSharing(
    i.sharing,
    (ids) => ids.map((id) => known.get(id) ?? "someone no longer in the circle").join(" and "),
    p.isPlanner ? undefined : firstName(p.name),
  );
  return {
    ...entryShort(i),
    kind_label: i.kind.label,
    fields: i.kind.fields
      .filter((f) => i.values[f.key])
      .map((f) => ({ key: f.key, label: f.label, value: i.values[f.key] })),
    sharing: [sharing.now, sharing.after, sharing.incapacity].filter(Boolean).join(" "),
    can_change: i.canEdit,
    rev: i.rev,
    link: entryLink(p.plan.id, i.id),
  };
}

export async function list_plans(c: Caller) {
  const plans = await listPlans(c.userId);
  return {
    plans: plans.map((p) => ({
      plan_id: p.id,
      title: p.title,
      their_role: p.role,
      ...(p.executor ? { executor: true } : {}),
      state: STATE_WORDS[p.state],
    })),
  };
}

export async function plan_overview(c: Caller, a: Args<"plan_overview">) {
  const p = await open(c, a.plan_id);
  const [counts, skips, waiting, members] = await Promise.all([
    countKinds(p),
    skipsOf(p),
    listItems(p, { includeDrafts: true }).then((all) => all.filter((i) => i.status === "draft")),
    listMembers(p),
  ]);
  const tally = { counts, ...skips };
  const prog = progress(tally);
  return {
    plan_id: p.plan.id,
    title: p.isPlanner ? "Your plan" : `${firstName(p.name)}'s plan`,
    planner: p.name,
    you_are: ROLE_WORDS[p.role],
    state: STATE_WORDS[p.state],
    // Progress and what's missing are the planner's: someone who sees part of the plan would be
    // asked about things the planner already wrote down, as on the site.
    ...(p.isPlanner
      ? {
          essentials: `${prog.done} of ${prog.of} essentials done`,
          missing: prog.missing.map((k) => ({
            kind: k.key,
            label: k.label,
            why: k.why,
            ask: k.prompt,
          })),
          // The planner said "I'm not sure": help them find out, never answer for them.
          ...(prog.unsure.length
            ? {
                not_sure_yet: prog.unsure.map((k) => ({
                  kind: k.key,
                  label: k.label,
                  ask: k.prompt,
                })),
              }
            : {}),
        }
      : {}),
    sections: sectionStates(tally).map((s) => ({
      section: s.key,
      title: s.title,
      entries: s.entries,
      ...(p.isPlanner ? { essentials: `${s.essentialsDone} of ${s.essentialsOf}` } : {}),
    })),
    needs_checking: waiting.map(entryShort),
    circle: members
      .filter((m) => m.status === "joined")
      .map((m) => ({
        name: m.name,
        role: m.role,
        ...(m.relationship ? { relationship: m.relationship } : {}),
        ...(m.executor ? { executor: true } : {}),
        ...(m.isYou ? { this_is_who_you_are_talking_with: true } : {}),
      })),
    link: `${origin()}/plan/${p.plan.id}`,
  };
}

export async function entry_kinds(_c: Caller, a: Args<"entry_kinds">) {
  return {
    sections: SECTIONS.filter((s) => !a.section || s.key === a.section).map((s) => ({
      section: s.key,
      title: s.title,
      kinds: KINDS.filter((k) => k.section === s.key).map((k) => ({
        kind: k.key,
        label: k.label,
        ...(k.many ? {} : { only_one: true }),
        why: k.why,
        ...(k.caution ? { caution: k.caution } : {}),
        fields: k.fields.map((f) => ({
          key: f.key,
          label: f.label,
          type: f.type,
          ...(f.options ? { options: f.options } : {}),
          ...(f.hint ? { hint: f.hint } : {}),
        })),
      })),
    })),
  };
}

export async function list_entries(c: Caller, a: Args<"list_entries">) {
  const p = await open(c, a.plan_id);
  const all = await listItems(p, { section: a.section, kind: a.kind, includeDrafts: true });
  const page = all.slice(a.cursor, a.cursor + a.limit);
  const names = a.detail === "full" ? await memberNames(p) : undefined;
  return {
    plan_id: p.plan.id,
    total: all.length,
    entries:
      a.detail === "full"
        ? await Promise.all(page.map((i) => entryFull(p, i, names)))
        : page.map(entryShort),
    ...(a.cursor + a.limit < all.length ? { next_cursor: a.cursor + a.limit } : {}),
  };
}

export async function get_entry(c: Caller, a: Args<"get_entry">) {
  const p = await open(c, a.plan_id);
  const item = await getItem(p, a.entry_id);
  const files = await listEntryFiles(p, item.id);
  const pathway = pathwayOf(item.kind.key);
  const planState = homeState(p);
  const today = new Date().toISOString().slice(0, 10);
  const stateSays = (topic: RuleTopic) => {
    const rule = ruleFor(planState, topic, today);
    return rule.known
      ? {
          rule: rule.says,
          source: rule.source.url,
          as_of: rule.readOn,
          ...(rule.links ? { forms: rule.links } : {}),
        }
      : { rule: "not confirmed yet: follow the state's official form, or ask a lawyer" };
  };
  return {
    ...(await entryFull(p, item)),
    // Names only: the files themselves open on Afterword's site, for whoever may see the entry.
    ...(files.length ? { papers_kept_with_it: files.map((f) => f.name) } : {}),
    // What makes it count, and the person's own report of each step. Read only: a person marks
    // steps on the site. General information, never a judgement that the document works.
    ...(pathway
      ? {
          make_it_count: {
            what_makes_it_count: pathway.makesItCount,
            ...(planState ? { state: stateName(planState) } : {}),
            steps: pathwayProgress(pathway, await stepsOf(p, item.id)).map(({ step, state }) => ({
              step: step.label,
              ...(step.byState ? { differs_by_state: true } : {}),
              ...(step.stateRule && planState ? { in_this_state: stateSays(step.stateRule) } : {}),
              status:
                state.status === "done"
                  ? `the person marked it done on ${state.on}`
                  : state.status === "not_needed"
                    ? "the person marked it not needed"
                    : "not marked",
            })),
            note: NOT_ADVICE,
          },
        }
      : {}),
  };
}

export async function add_entries(c: Caller, a: Args<"add_entries">) {
  const p = await open(c, a.plan_id);
  const results = [];
  for (const e of a.entries) {
    const kind = kindOf(e.kind)!;
    try {
      knownFields(kind, e.values);
      const had = kind.many
        ? null
        : (await listItems(p, { kind: kind.key, includeDrafts: true }))[0];
      const { item } = await addItem(p, {
        kind: kind.key,
        values: e.values,
        status: "draft",
        source: "assistant",
        refuseSecrets: true,
      });
      results.push({
        saved: true,
        ...(had ? { updated_the_one_already_there: true } : {}),
        ...entryShort(item),
        link: entryLink(p.plan.id, item.id),
      });
    } catch (err) {
      if (!(err instanceof AppError)) throw err;
      results.push({ saved: false, kind: kind.key, reason: err.message });
    }
  }
  return {
    plan_id: p.plan.id,
    results,
    say: "Everything saved waits as 'needs checking' until the person looks at it in Afterword. Tell them, and give them the links.",
  };
}

export async function change_entry(c: Caller, a: Args<"change_entry">) {
  const p = await open(c, a.plan_id);
  knownFields((await getItem(p, a.entry_id)).kind, a.values);
  const item = await updateItem(p, a.entry_id, {
    values: a.values,
    rev: a.rev,
    status: "draft",
    refuseSecrets: true,
  });
  return {
    ...(await entryFull(p, item)),
    say: "The change waits as 'needs checking' until the person looks at it in Afterword.",
  };
}

/** Each tool's code, by its name. */
export const RUN = {
  list_plans,
  plan_overview,
  entry_kinds,
  list_entries,
  get_entry,
  add_entries,
  change_entry,
} satisfies Record<keyof typeof Inputs, unknown>;
