/**
 * Received mail, read from Resend's receiving API (from Overhead's server/inbound/mailbox.ts,
 * UPSTREAM.md). Every answer is parsed at this edge; everything in it is untrusted text. Downloads
 * go only to Resend's attachment host, follow no redirect and stop at the size cap.
 */
import { AUTH_RESULTS, type AuthResult } from "@afterword/core/email";
import { z } from "zod";
import { env } from "../env";

const BASE = "https://api.resend.com";
/** Where Resend serves received attachments from (signed links, an hour each). */
export const ATTACHMENT_HOST = "inbound-cdn.resend.com";

const Auth = z
  .string()
  .transform(
    (v): AuthResult =>
      (AUTH_RESULTS as readonly string[]).includes(v) ? (v as AuthResult) : "unknown",
  );
const Received = z.object({
  id: z.string(),
  from: z.string().max(998).nullish(),
  subject: z.string().max(998).nullish(),
  html: z.string().nullish(),
  text: z.string().nullish(),
  authentication: z.object({ spf: Auth, dkim: Auth, dmarc: Auth }).nullish(),
});
const Listed = z.object({
  data: z
    .array(
      z.object({
        id: z.string(),
        filename: z.string().max(998).nullish(),
        size: z.number().int().nonnegative().nullish(),
        content_type: z.string().max(255).nullish(),
        content_disposition: z.string().max(100).nullish(),
        download_url: z.string(),
      }),
    )
    .max(100),
});

export interface ReceivedEmail {
  id: string;
  from: string | null;
  subject: string | null;
  html: string | null;
  text: string | null;
  auth: { spf: AuthResult; dkim: AuthResult; dmarc: AuthResult };
}
export interface RemoteAttachment {
  filename: string | null;
  size: number | null;
  /** Shown in the body (a logo, a signature), not attached to it. */
  inline: boolean;
  url: string;
}

export interface Mailbox {
  get(emailId: string): Promise<ReceivedEmail>;
  attachments(emailId: string): Promise<RemoteAttachment[]>;
  download(url: string, maxBytes: number): Promise<Buffer>;
}

export class TooBig extends Error {}

async function call<T>(path: string, schema: z.ZodType<T>): Promise<T> {
  const key = env().RESEND_INBOUND_KEY;
  if (!key) throw new Error("Notes by email are off: RESEND_INBOUND_KEY isn't set.");
  const res = await fetch(`${BASE}${path}`, {
    headers: { authorization: `Bearer ${key}`, accept: "application/json" },
    redirect: "error",
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`Resend answered ${res.status} for ${path.split("?")[0]}`);
  return schema.parse(await res.json());
}

const resend: Mailbox = {
  async get(emailId) {
    const r = await call(`/emails/receiving/${encodeURIComponent(emailId)}`, Received);
    return {
      id: r.id,
      from: r.from ?? null,
      subject: r.subject ?? null,
      html: r.html ?? null,
      text: r.text ?? null,
      auth: r.authentication ?? { spf: "unknown", dkim: "unknown", dmarc: "unknown" },
    };
  },
  async attachments(emailId) {
    const r = await call(
      `/emails/receiving/${encodeURIComponent(emailId)}/attachments?limit=100`,
      Listed,
    );
    return r.data.map((a) => ({
      filename: a.filename ?? null,
      size: a.size ?? null,
      inline: a.content_disposition?.toLowerCase() === "inline",
      url: a.download_url,
    }));
  },
  async download(url, maxBytes) {
    const u = new URL(url);
    if (u.host !== ATTACHMENT_HOST || u.protocol !== "https:")
      throw new Error("That link isn't Resend's.");
    const res = await fetch(u, { redirect: "error", signal: AbortSignal.timeout(60_000) });
    if (!res.ok || !res.body) throw new Error(`The download answered ${res.status}`);
    if (Number(res.headers.get("content-length") ?? "0") > maxBytes) throw new TooBig();
    const parts: Buffer[] = [];
    let total = 0;
    const reader = res.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new TooBig();
      }
      parts.push(Buffer.from(value));
    }
    return Buffer.concat(parts);
  },
};

let override: Mailbox | null = null;

/** Tests: read mail from this instead of Resend (null puts Resend back). */
export function setMailbox(m: Mailbox | null): void {
  override = m;
}

export function mailbox(): Mailbox {
  return override ?? resend;
}

export function inboundOn(): boolean {
  const e = env();
  return Boolean(e.RESEND_INBOUND_KEY && e.RESEND_WEBHOOK_SECRET);
}
