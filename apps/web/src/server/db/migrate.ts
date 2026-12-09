/**
 * Applies migrations/ in order as the schema's owner, once each (recorded in
 * afterword.migrations), then:
 * - makes sure the app's own role `afterword_app` exists, and grants it exactly what it needs:
 *   rows of the working tables, and only select and insert on the event log, so even the running
 *   app can't rewrite what happened. The password is set only when the role is new or the given
 *   one no longer signs in: setting it again gives it a new salt, and Supabase's pooler then
 *   refuses new connections with the one it cached (seen on Overhead, 2026-11-18);
 * - turns row level security on everywhere, with one policy letting afterword_app in, so
 *   Supabase's API roles (anon, authenticated) see nothing;
 * - on Supabase, takes every right in the schema away from those API roles.
 */
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import pgLib from "pg";
import { sslFor } from "./tls";

const FOLDER = fileURLToPath(new URL("../../../migrations", import.meta.url));

/** The app may add to these and read them, never change or delete. */
const APPEND_ONLY = ["events"];
/** The migrator's own bookkeeping: nothing for the app. */
const HIDDEN = ["migrations"];

async function signsIn(url: string): Promise<boolean> {
  const c = new pgLib.Client({ connectionString: url, ssl: sslFor(url) });
  try {
    await c.connect();
    await c.query("select 1");
    return true;
  } catch {
    return false;
  } finally {
    await c.end().catch(() => {});
  }
}

export async function migrateDatabase(
  url: string,
  opts: { appPassword?: string; appUrl?: string } = {},
): Promise<{ applied: string[]; tables: number }> {
  const client = new pgLib.Client({ connectionString: url, ssl: sslFor(url) });
  await client.connect();
  const applied: string[] = [];
  try {
    await client.query("set client_min_messages = warning");
    await client.query("create schema if not exists afterword");
    await client.query(
      "create table if not exists afterword.migrations (name text primary key, at timestamptz not null default now())",
    );
    const done = new Set(
      (await client.query<{ name: string }>("select name from afterword.migrations")).rows.map(
        (r) => r.name,
      ),
    );
    const files = readdirSync(FOLDER)
      .filter((f) => /^\d{4}_[a-z0-9_]+\.sql$/.test(f))
      .sort();
    for (const f of files) {
      if (done.has(f)) continue;
      const text = readFileSync(`${FOLDER}/${f}`, "utf8");
      await client.query("begin");
      try {
        await client.query(text);
        await client.query("insert into afterword.migrations (name) values ($1)", [f]);
        await client.query("commit");
        applied.push(f);
      } catch (e) {
        await client.query("rollback");
        throw new Error(`${f}: ${e instanceof Error ? e.message : String(e)}`);
      }
    }

    if (opts.appPassword) {
      // Role DDL takes no parameters, so the password goes in as a literal: it is ours (base62).
      if (!/^[A-Za-z0-9]{24,}$/.test(opts.appPassword)) {
        throw new Error("the app role's password must be base62, 24 characters or more");
      }
      const exists = await client.query("select 1 from pg_roles where rolname = 'afterword_app'");
      if (!exists.rowCount) {
        await client.query(`create role afterword_app login password '${opts.appPassword}'`);
      } else if (!opts.appUrl || !(await signsIn(opts.appUrl))) {
        await client.query(`alter role afterword_app login password '${opts.appPassword}'`);
      }
    }
    const role = await client.query("select 1 from pg_roles where rolname = 'afterword_app'");
    const tables = (
      await client.query<{ t: string }>(
        "select table_name as t from information_schema.tables where table_schema = 'afterword' and table_type = 'BASE TABLE'",
      )
    ).rows.map((r) => r.t);
    if (role.rowCount) {
      await client.query("begin");
      await client.query("grant usage on schema afterword to afterword_app");
      await client.query(
        "grant usage, select on all sequences in schema afterword to afterword_app",
      );
      await client.query("grant execute on function afterword.erase_plan(text) to afterword_app");
      for (const t of tables) {
        await client.query(`revoke all on afterword."${t}" from afterword_app`);
        if (HIDDEN.includes(t)) continue;
        await client.query(
          APPEND_ONLY.includes(t)
            ? `grant select, insert on afterword."${t}" to afterword_app`
            : `grant select, insert, update, delete on afterword."${t}" to afterword_app`,
        );
      }
      await client.query("commit");
    }
    for (const t of tables) {
      await client.query(`alter table afterword."${t}" enable row level security`);
      if (!role.rowCount) continue;
      const has = await client.query(
        "select 1 from pg_policies where schemaname = 'afterword' and tablename = $1 and policyname = 'app_access'",
        [t],
      );
      if (!has.rowCount) {
        await client.query(
          `create policy app_access on afterword."${t}" to afterword_app using (true) with check (true)`,
        );
      }
    }
    const api = await client.query(
      "select count(*)::int as n from pg_roles where rolname in ('anon', 'authenticated')",
    );
    if (api.rows[0].n === 2) {
      // Supabase grants its API roles broad defaults; nothing in this schema is for them.
      await client.query(`
        revoke all on schema afterword from anon, authenticated;
        revoke all on all tables in schema afterword from anon, authenticated;
        revoke all on all sequences in schema afterword from anon, authenticated;
        revoke all on all functions in schema afterword from anon, authenticated;
        alter default privileges in schema afterword revoke all on tables from anon, authenticated;
        alter default privileges in schema afterword revoke all on sequences from anon, authenticated;
        alter default privileges in schema afterword revoke all on functions from anon, authenticated;
      `);
    }
    return { applied, tables: tables.length };
  } finally {
    await client.end();
  }
}
