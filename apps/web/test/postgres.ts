/**
 * A real Postgres for tests and local dev, with no Docker: embedded-postgres runs the server
 * binaries from npm under a directory of our choosing.
 */
import { mkdirSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import EmbeddedPostgres from "embedded-postgres";

export interface LocalPostgres {
  url: string;
  stop(): Promise<void>;
}

export async function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const s = createServer();
    s.once("error", reject);
    s.listen(0, "127.0.0.1", () => {
      const addr = s.address();
      s.close(() => resolve(typeof addr === "object" && addr ? addr.port : 0));
    });
  });
}

export async function startPostgres(opts: {
  dir: string;
  port: number;
  persistent: boolean;
}): Promise<LocalPostgres> {
  const fresh = !opts.persistent;
  if (fresh) rmSync(opts.dir, { recursive: true, force: true });
  mkdirSync(opts.dir, { recursive: true });
  const pg = new EmbeddedPostgres({
    databaseDir: opts.dir,
    user: "postgres",
    password: "postgres",
    port: opts.port,
    persistent: opts.persistent,
    onLog: () => {},
    onError: () => {},
  });
  try {
    await pg.initialise();
  } catch (e) {
    // An existing persistent cluster is already initialised.
    if (fresh) throw e;
  }
  await pg.start();
  const url = `postgres://postgres:postgres@127.0.0.1:${opts.port}/postgres`;
  return { url, stop: () => pg.stop() };
}
