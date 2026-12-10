/**
 * The proxy is the first lock: without a session, private pages go to sign-in and private API
 * routes answer 401. The routes that carry their own proof instead of a session (a signature, a
 * secret, a bearer token, a one-time link) must get through it, or they never work at all, as
 * Resend's webhook once didn't.
 */
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { proxy } from "../src/proxy";

const at = (path: string, method = "GET") =>
  proxy(new NextRequest(new URL(path, "http://localhost:3570"), { method }));

describe("the proxy", () => {
  it("lets through the routes that prove themselves another way", async () => {
    for (const [path, method] of [
      ["/api/inbound/resend", "POST"],
      ["/api/cron/release", "GET"],
      ["/api/cron/maintain", "GET"],
      ["/api/health", "GET"],
      ["/mcp", "POST"],
      ["/oauth/token", "POST"],
      ["/oauth/register", "POST"],
      ["/.well-known/oauth-protected-resource/mcp", "GET"],
      ["/.well-known/oauth-authorization-server", "GET"],
      ["/here/abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG", "GET"],
      ["/recover", "GET"],
      ["/api/auth/recover/start", "POST"],
      ["/api/auth/recover/finish", "POST"],
      ["/fine/abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG", "GET"],
      ["/letter/abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG", "GET"],
      ["/letter/abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG/file/f_abcdefghijklmn", "GET"],
      ["/invite/abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG", "GET"],
    ] as const) {
      const res = await at(path, method);
      expect([path, res.status]).toEqual([path, 200]);
    }
  });

  it("sends a signed-out page to sign-in and refuses a signed-out API call", async () => {
    const page = await at("/plan/p_abcdefghijklmn");
    expect(page.status).toBe(307);
    expect(page.headers.get("location")).toBe(
      "http://localhost:3570/signin?next=%2Fplan%2Fp_abcdefghijklmn",
    );
    expect((await at("/api/auth/passkey/add", "POST")).status).toBe(401);
  });

  it("gives the sign-in page its asker cookie once, so every request after carries the same one", async () => {
    const first = await at("/signin");
    const set = first.headers.get("set-cookie") ?? "";
    expect(set).toMatch(
      /^__Host-aw_signin=[A-Za-z0-9_-]{43}; Path=\/;.*HttpOnly; Secure; SameSite=Strict/,
    );
    const token = set.split(";")[0]!;
    const again = await proxy(
      new NextRequest(new URL("/signin", "http://localhost:3570"), { headers: { cookie: token } }),
    );
    expect(again.headers.get("set-cookie")).toBeNull();
    // Other pages leave it alone.
    expect((await at("/privacy")).headers.get("set-cookie")).toBeNull();
  });
});
