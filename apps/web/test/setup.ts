/** Every test process gets the shared database (as the app's role) and fixed, fake settings. */
import { afterAll, inject } from "vitest";
import { closeDb } from "../src/server/db";

process.env.DATABASE_URL = inject("databaseUrl");
process.env.PUBLIC_ORIGIN = "http://localhost:3570";
process.env.CODE_SECRET = "test-code-secret-that-is-long-enough-for-zod";
process.env.AFTERWORD_MASTER_KEY = Buffer.alloc(32, 7).toString("base64");
process.env.CRON_SECRET = "test-cron-secret";
process.env.RESEND_API_KEY = "re_test";
process.env.MAIL_FROM = "Afterword <hello@example.com>";
process.env.MAIL_DIR = inject("mailDir");
process.env.STORAGE_DIR = inject("storageDir");
delete process.env.VERCEL;
process.env.AFTERWORD_READER = "standin";
process.env.RESEND_INBOUND_KEY = "re_inbound_test";
process.env.RESEND_WEBHOOK_SECRET = `whsec_${Buffer.alloc(24, 3).toString("base64")}`;
delete process.env.ANTHROPIC_API_KEY;
// Tests never reach the real Admission: billing.test.ts uses a fake (test/fake-admission.ts).
delete process.env.ADMISSION_KEY;
delete process.env.ADMISSION_URL;
for (const k of [
  "OVERLOOK_INGEST_URL",
  "OVERLOOK_KEY",
  "OVERLOOK_BEAT_RELEASE",
  "OVERLOOK_BEAT_MAINTAIN",
])
  delete process.env[k];

afterAll(async () => {
  await closeDb();
});
