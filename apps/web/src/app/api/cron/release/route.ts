import { cronAllowed, failure, json } from "@/server/http";
import { runRelease } from "@/server/plan/release";

export const dynamic = "force-dynamic";

/** Every 15 minutes: lapses unconfirmed reports, reminds planners, and passes on what's due. */
export async function GET(req: Request) {
  if (!cronAllowed(req)) return new Response("Not allowed", { status: 401 });
  try {
    return json(200, { ok: true, ...(await runRelease()) });
  } catch (e) {
    return failure(e, "cron.release");
  }
}
