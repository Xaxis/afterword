/**
 * The recovery sheet (research 03, section 4.2), through the real route handlers: a lost email
 * address replaced with the sheet's single-use code and a new address proved by a sign-in code;
 * everyone who should know is told.
 */
import { describe, expect, it } from "vitest";
import { finishRecovery, makeRecoveryCode, startRecovery } from "../src/server/auth/recovery";
import { userById } from "../src/server/auth/users";
import { randomId } from "../src/server/crypto";
import { pg } from "../src/server/db";
import { acceptInvitation, invite } from "../src/server/plan/circle";
import { inviteToken, mailTo, open, person, planFor } from "./world";

const ORIGIN = "http://localhost:3570";
const post = (path: string, body: unknown, cookie = "", ip = "203.0.113.20") =>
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

async function withSheet() {
  const mom = await person("Margaret");
  const p = await planFor(mom);
  const tom = await person("Tom");
  await invite(p, true, { name: "Tom", email: tom.email, role: "trusted" });
  await acceptInvitation(await inviteToken(tom.email), tom);
  const code = await makeRecoveryCode(mom.id);
  return { mom, tom, planId: p.plan.id, code };
}

describe("the recovery sheet", () => {
  it("moves the account to a new address the person proves, once, and tells the old one and the trusted contacts", async () => {
    const f = await withSheet();
    const fresh = `margaret.new.${randomId(6).toLowerCase()}@example.com`;
    // Typed the way people type it: lower case, spaces in odd places.
    const typed = f.code.toLowerCase().replace(/(.{3})/g, "$1 ");
    const started = await startRecovery(
      post("/api/auth/recover/start", { code: typed, email: fresh }),
    );
    expect(started.status).toBe(200);
    const cookie = (started.headers.get("set-cookie") ?? "").split(";")[0]!;
    const sent = /\b(\d{6})\b/.exec((await mailTo(fresh)).at(-1)!.text)![1]!;
    const done = await finishRecovery(post("/api/auth/recover/finish", { code: sent }, cookie));
    expect(done.status).toBe(200);
    expect(done.headers.get("set-cookie")).toContain("aw_session");
    expect((await userById(f.mom.id))!.email).toBe(fresh);
    // The plan is hers as it was, under the new address.
    expect((await open({ ...f.mom, email: fresh }, f.planId)).isPlanner).toBe(true);
    expect((await mailTo(f.mom.email)).at(-1)!.subject).toBe(
      "Your Afterword account moved to a new email address",
    );
    expect((await mailTo(f.tom.email)).at(-1)!.subject).toBe("Margaret used their recovery sheet");
    // The code is spent.
    const again = await startRecovery(
      post("/api/auth/recover/start", {
        code: f.code,
        email: `x.${randomId(6).toLowerCase()}@example.com`,
      }),
    );
    expect(again.status).toBe(400);
  });

  it("refuses a wrong code, an address that's someone else's, and a wrong emailed code", async () => {
    const f = await withSheet();
    const wrong = await startRecovery(
      post("/api/auth/recover/start", { code: "2".repeat(20), email: "a@example.com" }),
    );
    expect(wrong.status).toBe(400);
    const taken = await startRecovery(
      post("/api/auth/recover/start", { code: f.code, email: f.tom.email }),
    );
    expect(taken.status).toBe(409);
    const fresh = `m.${randomId(6).toLowerCase()}@example.com`;
    const started = await startRecovery(
      post("/api/auth/recover/start", { code: f.code, email: fresh }),
    );
    const cookie = (started.headers.get("set-cookie") ?? "").split(";")[0]!;
    const sent = /\b(\d{6})\b/.exec((await mailTo(fresh)).at(-1)!.text)![1]!;
    const bad = await finishRecovery(
      post("/api/auth/recover/finish", { code: sent === "000000" ? "111111" : "000000" }, cookie),
    );
    expect(bad.status).toBe(400);
    // Another browser can't finish it.
    const other = await finishRecovery(post("/api/auth/recover/finish", { code: sent }));
    expect(other.status).toBe(410);
    expect((await userById(f.mom.id))!.email).toBe(f.mom.email);
    // Only the HMAC is kept.
    const [row] = await pg()<{ mac: string }[]>`
      select mac from afterword.recovery_codes where user_id = ${f.mom.id}`;
    expect(row!.mac).not.toContain(f.code);
  });

  it("stops the old sheet working when a new one is made", async () => {
    const f = await withSheet();
    await makeRecoveryCode(f.mom.id);
    const old = await startRecovery(
      post("/api/auth/recover/start", {
        code: f.code,
        email: `n.${randomId(6).toLowerCase()}@example.com`,
      }),
    );
    expect(old.status).toBe(400);
  });
});
