/**
 * The record of what happened: who did what, in which plan, through what (the site, an assistant
 * over the connector, or Afterword itself). The app can add to it and read it, never change or
 * delete it (the grants in db/migrate.ts). Details carry ids and field names, never the sealed
 * content itself, so the record can be shown to a plan's planner in full.
 */
import { pg, type Sql } from "./db";

export type Via = "site" | "assistant" | "system";

/** Who a change is by. */
export interface Actor {
  /** `user:u_…`, `grant:og_…`, `token:tok_…`, `system:<job>`. */
  id: string;
  /** What to call them: a name or address, or the assistant's name. */
  label: string;
  via: Via;
  /** The person behind it, when there is one. */
  userId: string | null;
}

export function systemActor(job: string): Actor {
  return { id: `system:${job}`, label: "Afterword", via: "system", userId: null };
}

export interface Event {
  planId?: string | null;
  action: string;
  target?: string | null;
  detail?: Record<string, unknown>;
}

/** Adds one event, in the given transaction when there is one, so it rolls back with the change. */
export async function logEvent(actor: Actor, e: Event, tx?: Sql): Promise<void> {
  const sql = tx ?? pg();
  await sql`
    insert into afterword.events (plan_id, actor_id, actor_label, via, action, target, detail)
    values (${e.planId ?? null}, ${actor.id}, ${actor.label}, ${actor.via}, ${e.action},
            ${e.target ?? null}, ${sql.json(e.detail ?? {})})`;
}
