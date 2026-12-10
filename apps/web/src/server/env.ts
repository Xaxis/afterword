/**
 * Server settings, parsed once at the edge. Anything missing fails loudly on first use with the
 * setting's name, never later as an undefined deep inside a request. `.env.example` says where
 * each value comes from.
 */
import { z } from "zod";

const key32 = z
  .string()
  .refine((s) => Buffer.from(s, "base64").length === 32, "must be 32 bytes, base64");

const schema = z.object({
  PUBLIC_ORIGIN: z.url(),
  CODE_SECRET: z.string().min(32),
  /** Wraps every plan's own key (AES-256-GCM). Losing it loses every plan. */
  AFTERWORD_MASTER_KEY: key32,
  CRON_SECRET: z.string().min(16),
  DATABASE_URL: z.string().startsWith("postgres"),
  /** Sending only, afterword.diy only. Until it is set, mail can't go out in production. */
  RESEND_API_KEY: z.string().startsWith("re_").optional(),
  MAIL_FROM: z.string().min(3).default("Afterword <hello@afterword.diy>"),
  /** Locally, mail is written here instead of sent. */
  MAIL_DIR: z.string().optional(),
  /** Encrypted files: Supabase Storage in production, a folder locally. */
  SUPABASE_URL: z.url().optional(),
  SUPABASE_SECRET_KEY: z.string().optional(),
  STORAGE_DIR: z.string().optional(),
  /** Reading photos of notes (Claude). Without it, capture says it is resting. */
  ANTHROPIC_API_KEY: z.string().optional(),
  /** How many pages one plan may have read in a day. */
  READS_PER_DAY: z.coerce.number().int().min(0).default(60),
  /**
   * Notes by email (Resend Inbound): a full-access key from Afterword's Resend team, to read what
   * arrives, and the webhook's signing secret. Both or neither; until then the webhook answers 404.
   */
  RESEND_INBOUND_KEY: z.string().startsWith("re_").optional(),
  RESEND_WEBHOOK_SECRET: z.string().startsWith("whsec_").optional(),
  INBOUND_DOMAIN: z.string().default("in.afterword.diy"),
  /** Overlook (overlook.technology): where failures are reported, and the stats token. */
  OVERLOOK_INGEST_URL: z.url().optional(),
  OVERLOOK_KEY: z.string().optional(),
  OVERLOOK_BEAT_RELEASE: z.url().optional(),
  OVERLOOK_BEAT_MAINTAIN: z.url().optional(),
  STATS_TOKEN: z.string().min(16).optional(),
  /**
   * Admission (admission.sh), the owner's billing service: adm_test_ locally, adm_live_ in
   * production once the owner approves the prices. Without it nothing is limited (billing.ts).
   */
  ADMISSION_KEY: z
    .string()
    .regex(/^adm_(test|live)_/)
    .optional(),
  ADMISSION_URL: z.url().optional(),
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

export function env(): Env {
  if (cached) return cached;
  // An empty value is a setting that isn't there.
  const given = Object.fromEntries(Object.entries(process.env).filter(([, v]) => v !== ""));
  const parsed = schema.safeParse(given);
  if (!parsed.success) {
    const names = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Afterword is missing or has invalid settings: ${names}`);
  }
  cached = parsed.data;
  return cached;
}

/** Tests change settings between cases. */
export function resetEnv(): void {
  cached = undefined;
}

/** Whether this is a local run (mail to a folder, files to a folder). */
export function isLocal(): boolean {
  return env().PUBLIC_ORIGIN.startsWith("http://localhost");
}
