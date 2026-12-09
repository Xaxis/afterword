import { CLEAR_COOKIE, endSessionByToken } from "@/server/auth/sessions";
import { readSessionCookie } from "@/server/auth/viewer";
import { fromUs } from "@/server/http";

/** Ends this browser's session. A form post from our own pages only. */
export async function POST(req: Request) {
  if (!fromUs(req)) return new Response("Not from Afterword", { status: 403 });
  await endSessionByToken(readSessionCookie(req));
  return new Response(null, {
    status: 303,
    headers: {
      location: "/",
      "set-cookie": CLEAR_COOKIE,
      "clear-site-data": '"cache", "storage"',
      "cache-control": "no-store",
    },
  });
}
