/**
 * Email through Resend, from MAIL_FROM on afterword.diy (adapted from Overhead's auth/mail.ts,
 * UPSTREAM.md). Locally, mail is written to MAIL_DIR instead; a deployment never does that.
 *
 * Every message is a short letter: one heading, a few plain paragraphs, at most one button, and
 * the same words in plain text. Large type, no images, nothing that needs to load to be read.
 */
import { env } from "./env";

export interface Mail {
  to: string;
  subject: string;
  text: string;
  html: string;
  /** Idempotency key: a retried send never delivers twice. */
  key: string;
  replyTo?: string;
}

export class MailError extends Error {}

export const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );

function maskTo(email: string): string {
  const [user = "", domain = ""] = email.split("@");
  return `${user[0] ?? ""}…@${domain}`;
}

export async function sendMail(mail: Mail): Promise<void> {
  const dir = env().MAIL_DIR;
  if (dir && !process.env.VERCEL) {
    const { mkdir, writeFile } = await import("node:fs/promises");
    await mkdir(dir, { recursive: true });
    await writeFile(
      `${dir}/${Date.now()}-${mail.to}.txt`,
      `To: ${mail.to}\nSubject: ${mail.subject}\n\n${mail.text}`,
    );
    return;
  }
  const key = env().RESEND_API_KEY;
  if (!key) throw new MailError("Mail isn't set up yet (RESEND_API_KEY)");
  let res: Response;
  try {
    res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: `Bearer ${key}`,
        "content-type": "application/json",
        "idempotency-key": mail.key.slice(0, 256),
      },
      body: JSON.stringify({
        from: env().MAIL_FROM,
        to: [mail.to],
        subject: mail.subject,
        text: mail.text,
        html: mail.html,
        ...(mail.replyTo ? { reply_to: mail.replyTo } : {}),
        // A different reference on every email keeps Gmail from threading codes together.
        headers: { "X-Entity-Ref-ID": mail.key.slice(0, 120) },
      }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch (e) {
    throw new MailError(`Resend could not be reached (${e instanceof Error ? e.name : "error"})`);
  }
  if (!res.ok) {
    let name = "";
    try {
      const body = (await res.json()) as { name?: unknown };
      if (typeof body.name === "string") name = body.name;
    } catch {}
    throw new MailError(`Resend answered ${res.status} ${name} (to ${maskTo(mail.to)})`);
  }
}

/** Sends, and logs rather than throws: for notices about something that has already happened. */
export async function sendQuietly(mail: Mail): Promise<boolean> {
  try {
    await sendMail(mail);
    return true;
  } catch (e) {
    console.error("mail failed", e instanceof Error ? e.message : e);
    return false;
  }
}

// ---------------------------------------------------------------------------------------------
// The letter every message is written as.

const SERIF = "'Iowan Old Style','Palatino Linotype',Palatino,Georgia,'Times New Roman',serif";
const SANS = "-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const PAPER = "#f7f2e8";
const SHEET = "#fffdf8";
const INK = "#1f1a14";
const QUIET = "#5a5146";
const ACCENT = "#7a2e22";
const RULE = "#e4dccd";

export interface Letter {
  to: string;
  subject: string;
  heading: string;
  /** Paragraphs of plain text. */
  body: string[];
  /** One button, at most. */
  action?: { label: string; url: string };
  /** A large, spaced code, for sign-in. */
  code?: string;
  /** Small print under a rule: why they got this, what to do if it wasn't them. */
  footnote?: string;
  key: string;
  replyTo?: string;
}

export function letter(l: Letter): Mail {
  const origin = env().PUBLIC_ORIGIN;
  const host = new URL(origin).host;
  const text = [
    l.heading,
    "",
    ...(l.code ? [`    ${l.code}`, ""] : []),
    ...l.body.flatMap((p) => [p, ""]),
    ...(l.action ? [`${l.action.label}: ${l.action.url}`, ""] : []),
    ...(l.footnote ? ["--", l.footnote, ""] : []),
    `Afterword · ${origin}`,
  ].join("\n");
  const para = (p: string) =>
    `<p style="margin:0 0 16px;font-family:${SANS};font-size:18px;line-height:1.6;color:${INK};">${esc(p)}</p>`;
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><title>${esc(l.subject)}</title></head>
<body style="margin:0;padding:0;background:${PAPER};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAPER};padding:36px 14px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:${SHEET};border:1px solid ${RULE};">
<tr><td style="padding:30px 36px 6px;font-family:${SERIF};font-size:20px;letter-spacing:0.02em;color:${ACCENT};">Afterword</td></tr>
<tr><td style="padding:14px 36px 8px;">
<h1 style="margin:0 0 20px;font-family:${SERIF};font-weight:normal;font-size:28px;line-height:1.25;color:${INK};">${esc(l.heading)}</h1>
${l.code ? `<p style="margin:0 0 22px;"><span style="display:inline-block;padding:14px 22px;border:1px solid ${RULE};background:${PAPER};font-family:ui-monospace,Menlo,Consolas,monospace;font-size:36px;letter-spacing:0.25em;color:${INK};">${esc(l.code)}</span></p>` : ""}
${l.body.map(para).join("\n")}
${l.action ? `<p style="margin:8px 0 22px;"><a href="${esc(l.action.url)}" style="display:inline-block;padding:15px 26px;background:${ACCENT};color:#ffffff;font-family:${SANS};font-size:18px;text-decoration:none;border-radius:6px;">${esc(l.action.label)}</a></p>` : ""}
</td></tr>
${l.footnote ? `<tr><td style="padding:4px 36px 0;"><p style="margin:0;padding-top:16px;border-top:1px solid ${RULE};font-family:${SANS};font-size:15px;line-height:1.55;color:${QUIET};">${esc(l.footnote)}</p></td></tr>` : ""}
<tr><td style="padding:18px 36px 28px;font-family:${SANS};font-size:14px;color:${QUIET};"><a href="${esc(origin)}" style="color:${QUIET};">${esc(host)}</a></td></tr>
</table>
</td></tr>
</table>
</body></html>`;
  return {
    to: l.to,
    subject: l.subject,
    text,
    html,
    key: l.key,
    ...(l.replyTo ? { replyTo: l.replyTo } : {}),
  };
}

export function codeMail(to: string, code: string, key: string): Mail {
  return letter({
    to,
    // The code leads the subject, so it can be read from the notification without opening it.
    subject: `${code} is your Afterword code`,
    heading: "Your sign-in code",
    code,
    body: [
      "Type these six numbers into Afterword to sign in. The code works once, for the next 15 minutes.",
    ],
    footnote:
      "If you didn't ask for this, you can ignore it. Nobody can sign in without the code, and nothing has changed.",
    key,
  });
}

/** A notice to a person about their own account: a new passkey, a sign-in with a code. */
export function noticeMail(to: string, subject: string, body: string[], key: string): Mail {
  return letter({
    to,
    subject,
    heading: subject,
    body,
    action: { label: "Open Afterword", url: `${env().PUBLIC_ORIGIN}/settings` },
    key,
  });
}
