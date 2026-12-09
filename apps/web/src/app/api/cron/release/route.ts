import { cronAllowed, failure, json } from "@/server/http";
import { readWaitingNotes } from "@/server/plan/notes";
import { takeWaitingEmail } from "@/server/plan/notes-email";
import { runRelease } from "@/server/plan/release";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * Every 15 minutes: lapses unconfirmed reports, reminds planners, and passes on what's due; then
 * takes in any email and reads any note that a failure or a slow minute left waiting.
 */
export async function GET(req: Request) {
  if (!cronAllowed(req)) return new Response("Not allowed", { status: 401 });
  try {
    const release = await runRelease();
    const emails = await takeWaitingEmail();
    const notes = await readWaitingNotes();
    return json(200, { ok: true, ...release, emails, notes });
  } catch (e) {
    return failure(e, "cron.release");
  }
}
