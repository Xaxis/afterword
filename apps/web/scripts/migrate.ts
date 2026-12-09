/**
 * Applies migrations to production as the schema owner (DATABASE_URL_ADMIN, the session pooler),
 * then grants the app's own role what it needs. Its password is set to AFTERWORD_APP_DB_PASSWORD
 * only when DATABASE_URL no longer signs in with it. Run: pnpm db:migrate
 */
import { migrateDatabase } from "../src/server/db/migrate";

const url = process.env.DATABASE_URL_ADMIN ?? process.env.DATABASE_URL_SESSION;
if (!url) throw new Error("DATABASE_URL_ADMIN is not set");
const appPassword = process.env.AFTERWORD_APP_DB_PASSWORD;
if (!appPassword) throw new Error("AFTERWORD_APP_DB_PASSWORD is not set");
const r = await migrateDatabase(url, { appPassword, appUrl: process.env.DATABASE_URL });
console.log(
  `Migrated: ${r.applied.length ? r.applied.join(", ") : "nothing new"}; ${r.tables} tables in schema afterword.`,
);
