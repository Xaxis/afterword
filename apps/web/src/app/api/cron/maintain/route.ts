import { sweepCodes } from "@/server/auth/codes";
import { sweepLimits } from "@/server/auth/limits";
import { sweepOAuth } from "@/server/auth/oauth";
import { sweepChallenges } from "@/server/auth/passkeys";
import { sweepSessions } from "@/server/auth/sessions";
import { pg } from "@/server/db";
import { cronAllowed, failure, json } from "@/server/http";
import { beat } from "@/server/overlook";
import { sweepEntryFiles } from "@/server/plan/entry-files";
import { sweepRemoved } from "@/server/plan/items";
import { sweepNotes } from "@/server/plan/notes";
import { keepInTouch } from "@/server/plan/touch";

export const dynamic = "force-dynamic";

/**
 * Daily: drops spent codes, sessions, limits and challenges, entries and papers removed 30 days
 * ago (with their stored bytes), and notes (with their photos) older than 30 days; then keeps in
 * touch (touch.ts): "Your plan, six months on", "Check on me", and trusted contacts' yearly note.
 */
export async function GET(req: Request) {
  if (!cronAllowed(req)) return new Response("Not allowed", { status: 401 });
  try {
    const counts = {
      codes: await sweepCodes(),
      sessions: await sweepSessions(),
      limits: await sweepLimits(),
      challenges: await sweepChallenges(),
      oauth: await sweepOAuth(),
      // Files first: once their entry is swept, they'd have nothing left to find them by.
      files: await sweepEntryFiles(),
      removed: await sweepRemoved(),
      notes: await sweepNotes(),
      inbound: (
        await pg()`delete from afterword.inbound_events where received_at < now() - interval '30 days'`
      ).count,
      touch: await keepInTouch(),
    };
    await beat("OVERLOOK_BEAT_MAINTAIN");
    return json(200, { ok: true, counts });
  } catch (e) {
    await beat("OVERLOOK_BEAT_MAINTAIN", e instanceof Error ? e.message : "failed");
    return failure(e, "cron.maintain");
  }
}
