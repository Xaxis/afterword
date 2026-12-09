import { sweepCodes } from "@/server/auth/codes";
import { sweepLimits } from "@/server/auth/limits";
import { sweepOAuth } from "@/server/auth/oauth";
import { sweepChallenges } from "@/server/auth/passkeys";
import { sweepSessions } from "@/server/auth/sessions";
import { pg } from "@/server/db";
import { cronAllowed, failure, json } from "@/server/http";
import { beat } from "@/server/overlook";
import { sweepRemoved } from "@/server/plan/items";
import { sweepNotes } from "@/server/plan/notes";

export const dynamic = "force-dynamic";

/**
 * Daily: drops spent codes, sessions, limits and challenges, entries removed 30 days ago, and
 * notes (with their photos) older than 30 days.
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
      removed: await sweepRemoved(),
      notes: await sweepNotes(),
      inbound: (
        await pg()`delete from afterword.inbound_events where received_at < now() - interval '30 days'`
      ).count,
    };
    await beat("OVERLOOK_BEAT_MAINTAIN");
    return json(200, { ok: true, counts });
  } catch (e) {
    await beat("OVERLOOK_BEAT_MAINTAIN", e instanceof Error ? e.message : "failed");
    return failure(e, "cron.maintain");
  }
}
