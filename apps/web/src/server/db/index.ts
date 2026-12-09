/**
 * The database: one small node-postgres pool per instance, through Supabase's transaction pooler
 * as the app's own role (afterword_app). Queries are plain SQL through the tagged helper in sql.ts.
 */
import pgLib from "pg";
import { env } from "../env";
import { createSql, type Sql } from "./sql";
import { sslFor } from "./tls";

declare global {
  // Reused across hot reloads in dev and across invocations of a warm function.
  var __afterwordPool: pgLib.Pool | undefined;
  var __afterwordSql: Sql | undefined;
}

const types = {
  getTypeParser: ((oid: number, format?: "text" | "binary") => {
    // bigint as a number: counts and revisions stay far below 2^53.
    if (oid === 20) return (v: string) => Number(v);
    // A date stays the string it is.
    if (oid === 1082) return (v: string) => v;
    return pgLib.types.getTypeParser(oid, format);
  }) as typeof pgLib.types.getTypeParser,
};

function pool(): pgLib.Pool {
  globalThis.__afterwordPool ??= new pgLib.Pool({
    // node-postgres, never postgres.js, which hangs behind the transaction pooler under load.
    connectionString: env().DATABASE_URL,
    ssl: sslFor(env().DATABASE_URL),
    max: 5,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
    application_name: "afterword",
    types,
  });
  return globalThis.__afterwordPool;
}

/** Plain SQL: pg()`select …`, and pg().begin(async (tx) => …) for a transaction. */
export function pg(): Sql {
  globalThis.__afterwordSql ??= createSql(pool());
  return globalThis.__afterwordSql;
}

export type { Sql };

export async function closeDb(): Promise<void> {
  const p = globalThis.__afterwordPool;
  globalThis.__afterwordPool = undefined;
  globalThis.__afterwordSql = undefined;
  await p?.end();
}
