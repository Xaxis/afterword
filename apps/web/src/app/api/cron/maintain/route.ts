import { sweepCodes } from "@/server/auth/codes";
import { sweepLimits } from "@/server/auth/limits";
import { sweepOAuth } from "@/server/auth/oauth";
import { sweepChallenges } from "@/server/auth/passkeys";
import { sweepSessions } from "@/server/auth/sessions";
import { cronAllowed, failure, json } from "@/server/http";
import { sweepRemoved } from "@/server/plan/items";

export const dynamic = "force-dynamic";

/** Daily: drops spent codes, sessions, limits and challenges, and entries removed 30 days ago. */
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
    };
    return json(200, { ok: true, counts });
  } catch (e) {
    return failure(e, "cron.maintain");
  }
}
