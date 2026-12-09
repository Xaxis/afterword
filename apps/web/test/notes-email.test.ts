/**
 * Notes by email: only signed webhooks, only addresses we issued, only senders the planner
 * allowed with mail their domain signed. Anything else is held, never read and never answered.
 */
import { afterEach, describe, expect, it } from "vitest";
import { pg } from "../src/server/db";
import { env } from "../src/server/env";
import { type Mailbox, setMailbox } from "../src/server/inbound/mailbox";
import { svixHeaders } from "../src/server/inbound/svix";
import { acceptInvitation, invite } from "../src/server/plan/circle";
import { listNotes } from "../src/server/plan/notes";
import {
  notesAddressFor,
  receiveNotesWebhook,
  setNotesFrom,
  takeEmail,
} from "../src/server/plan/notes-email";
import { inviteToken, mailTo, open, person, planFor } from "./world";

const names = new Map<string, string>();
afterEach(() => setMailbox(null));

function fakeBox(mail: { from: string; text: string; dkim?: "pass" | "fail" }): Mailbox {
  return {
    async get(id) {
      return {
        id,
        from: mail.from,
        subject: "notes",
        html: null,
        text: mail.text,
        auth: { spf: "pass", dkim: mail.dkim ?? "pass", dmarc: "pass" },
      };
    },
    async attachments() {
      return [];
    },
    async download() {
      throw new Error("no attachments here");
    },
  };
}

let n = 0;
async function deliver(to: string, mail: Parameters<typeof fakeBox>[0], sign = true) {
  setMailbox(fakeBox(mail));
  const body = JSON.stringify({
    type: "email.received",
    data: { email_id: `em_${++n}_${Date.now()}`, to: [to] },
  });
  const headers = new Headers(
    sign
      ? svixHeaders(body, env().RESEND_WEBHOOK_SECRET!, `msg_${n}_${Date.now()}`, new Date())
      : {},
  );
  const r = await receiveNotesWebhook(body, headers);
  return {
    r,
    taken: r.eventId ? await takeEmail(r.eventId) : null,
    replay: await receiveNotesWebhook(body, headers),
  };
}

async function setUp(from: "planner" | "helpers") {
  const mom = await person("Margaret");
  const p = await planFor(mom);
  const sarah = await person("Sarah");
  await invite(p, true, { name: "Sarah", email: sarah.email, role: "helper" });
  await acceptInvitation(await inviteToken(sarah.email), sarah);
  await setNotesFrom(p, true, from);
  const address = (await notesAddressFor(await open(mom, p.plan.id))).address!;
  return { mom, sarah, p, address };
}

describe("notes by email", () => {
  it("gives the plan its own address, named for the planner", async () => {
    const { address } = await setUp("planner");
    expect(address).toMatch(/^margaret\.[a-z2-9]{12}@in\.afterword\.diy$/);
  });

  it("reads mail from the planner, once, and replies with what it found", async () => {
    const { mom, p, address } = await setUp("planner");
    const { r, taken, replay } = await deliver(address, {
      from: `Margaret <${mom.email}>`,
      text: "Bank: First Federal",
    });
    expect(r.status).toBe(200);
    expect(taken).toBe("read");
    expect(replay.eventId).toBeUndefined();
    const notes = await listNotes(await open(mom, p.plan.id), names);
    expect(notes).toHaveLength(1);
    expect(notes[0]!.reading!.suggestions.map((s) => s.kind)).toEqual(["bank_account"]);
    expect((await mailTo(mom.email)).at(-1)?.subject).toBe("We read your note: 1 thing to check");
  });

  it("refuses a webhook that isn't signed", async () => {
    const { mom, address } = await setUp("planner");
    const { r } = await deliver(address, { from: mom.email, text: "Bank: X" }, false);
    expect(r.status).toBe(401);
  });

  it("holds mail from a helper when only the planner may send, and never answers it", async () => {
    const { mom, sarah, p, address } = await setUp("planner");
    const before = (await mailTo(sarah.email)).length;
    const { taken } = await deliver(address, { from: sarah.email, text: "Bank: Sneaky" });
    expect(taken).toBe("held");
    const [note] = await listNotes(await open(mom, p.plan.id), names);
    expect(note!.status).toBe("held");
    expect(note!.reading).toBeNull();
    expect((await mailTo(sarah.email)).length).toBe(before);
  });

  it("takes a helper's mail when the planner allows helpers, and shows it only to them and the planner", async () => {
    const { mom, sarah, p, address } = await setUp("helpers");
    expect((await deliver(address, { from: sarah.email, text: "Doctor: Dr. Lee" })).taken).toBe(
      "read",
    );
    expect(await listNotes(await open(sarah, p.plan.id), names)).toHaveLength(1);
    expect(await listNotes(await open(mom, p.plan.id), names)).toHaveLength(1);
  });

  it("holds mail its domain didn't sign, even from the planner's address", async () => {
    const { mom, address } = await setUp("planner");
    expect((await deliver(address, { from: mom.email, text: "Bank: X", dkim: "fail" })).taken).toBe(
      "held",
    );
  });

  it("ignores mail to an address it never issued, or once notes by email are off", async () => {
    const { mom, p, address } = await setUp("planner");
    expect(
      (await deliver(`nobody.abcdefghjkmn@${env().INBOUND_DOMAIN}`, { from: mom.email, text: "x" }))
        .r.eventId,
    ).toBeUndefined();
    await setNotesFrom(await open(mom, p.plan.id), true, "off");
    expect(
      (await deliver(address, { from: mom.email, text: "Bank: X" })).r.eventId,
    ).toBeUndefined();
    const [row] = await pg()<{ count: number }[]>`
      select count(*)::int from afterword.captures where plan_id = ${p.plan.id}`;
    expect(row?.count).toBe(0);
  });

  it("only lets the planner, freshly signed in, change who may send", async () => {
    const { sarah, p } = await setUp("planner");
    await expect(setNotesFrom(await open(sarah, p.plan.id), true, "helpers")).rejects.toMatchObject(
      { code: "planner_only" },
    );
    await expect(setNotesFrom(p, false, "helpers")).rejects.toMatchObject({ code: "not_fresh" });
  });
});
