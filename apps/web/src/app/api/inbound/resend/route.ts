import { after } from "next/server";
import { receiveNotesWebhook, takeEmail } from "@/server/plan/notes-email";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Resend's email.received webhook: checked and recorded at once, taken in after the answer. */
export async function POST(req: Request) {
  const body = await req.text();
  const r = await receiveNotesWebhook(body, req.headers);
  if (r.eventId) {
    const id = r.eventId;
    after(async () => {
      try {
        await takeEmail(id);
      } catch (e) {
        // The cron tries again; nothing about the mail itself is logged.
        console.error("inbound.take failed", (e as Error).name);
      }
    });
  }
  return new Response(null, { status: r.status });
}
