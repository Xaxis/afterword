/**
 * Sign-in by emailed code, through the real route handlers: a stranger's guesses at one address
 * are counted before they're checked, so guesses sent all at once can't slip past the limit, and
 * once it's reached even the right code waits.
 */
import { describe, expect, it } from "vitest";
import { requestCode, verifyCode } from "../src/server/auth/flow";
import { randomId } from "../src/server/crypto";
import { mailTo } from "./world";

const ORIGIN = "http://localhost:3570";
const post = (path: string, body: unknown, cookie = "", ip = "203.0.113.9") =>
  new Request(`${ORIGIN}${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: ORIGIN,
      "x-real-ip": ip,
      ...(cookie ? { cookie } : {}),
    },
    body: JSON.stringify(body),
  });

async function askFor(email: string, ip?: string): Promise<{ cookie: string; code: string }> {
  const res = await requestCode(post("/api/auth/code", { email }, "", ip));
  expect(res.status).toBe(200);
  const cookie = (res.headers.get("set-cookie") ?? "").split(";")[0]!;
  const code = /\b(\d{6})\b/.exec((await mailTo(email)).at(-1)!.text)![1]!;
  return { cookie, code };
}

describe("signing in with a code", () => {
  it("signs in with the right code", async () => {
    const email = `new.${randomId(8).toLowerCase()}@example.com`;
    const { cookie, code } = await askFor(email);
    const res = await verifyCode(post("/api/auth/verify", { email, code }, cookie));
    expect(res.status).toBe(200);
    expect(res.headers.get("set-cookie")).toContain("aw_session");
  });

  it("counts a stranger's guesses before checking them, even all at once", async () => {
    const email = `target.${randomId(8).toLowerCase()}@example.com`;
    const { cookie, code } = await askFor(email, "198.51.100.7");
    const wrong = code === "000000" ? "111111" : "000000";
    const answers = await Promise.all(
      Array.from({ length: 15 }, () =>
        verifyCode(post("/api/auth/verify", { email, code: wrong }, cookie, "198.51.100.7")),
      ),
    );
    const checked = answers.filter((r) => r.status !== 429).length;
    expect(checked).toBeLessThanOrEqual(10);
    expect(answers.filter((r) => r.status === 429).length).toBeGreaterThanOrEqual(5);
    // The limit holds for the right code too, from anywhere: it's the address being guessed at.
    const late = await verifyCode(post("/api/auth/verify", { email, code }, cookie, "192.0.2.44"));
    expect(late.status).toBe(429);
  });
});
