import pgLib from "pg";
import { describe, expect, inject, it } from "vitest";
import { listPlans } from "../src/server/plan/access";
import {
  acceptInvitation,
  approveMember,
  invite,
  listMembers,
  readInvitation,
  removeMember,
} from "../src/server/plan/circle";
import {
  addItem,
  countKinds,
  getItem,
  listItems,
  removeItem,
  restoreItem,
  updateItem,
} from "../src/server/plan/items";
import { inviteToken, mailTo, open, person, planFor } from "./world";

async function joinAs(
  planner: Awaited<ReturnType<typeof person>>,
  planId: string,
  role: "helper" | "trusted",
  executor = false,
) {
  const p = await open(planner, planId);
  const u = await person(role === "helper" ? "Sarah" : "Tom");
  await invite(p, true, { name: u.name!, email: u.email, role, executor });
  await acceptInvitation(await inviteToken(u.email), u);
  return u;
}

describe("a plan's entries", () => {
  it("seals what was typed: the database holds no readable title or value", async () => {
    const mom = await person("Margaret");
    const p = await planFor(mom);
    const { item } = await addItem(p, {
      kind: "bank_account",
      values: { bank: "First Federal of Tulsa", last4: "4400 1234 9876", kind: "Checking" },
    });
    expect(item.title).toBe("First Federal of Tulsa");
    expect(item.values.last4).toBe("9876");
    const c = new pgLib.Client({ connectionString: inject("adminUrl") });
    await c.connect();
    const { rows } = await c.query("select * from afterword.items where id = $1", [item.id]);
    await c.end();
    const raw = JSON.stringify(rows[0]);
    expect(raw).not.toContain("Tulsa");
    expect(raw).not.toContain("9876");
    expect(rows[0].kind).toBe("bank_account");
  });

  it("warns about a secret on the site, and refuses it through the connector", async () => {
    const mom = await person("Margaret");
    const p = await planFor(mom);
    const saved = await addItem(p, {
      kind: "online_account",
      values: { service: "Gmail", notes: "password: Tulips1948!" },
    });
    expect(saved.warnings.map((w) => w.kind)).toEqual(["password"]);
    await expect(
      addItem(p, {
        kind: "online_account",
        values: { service: "Gmail", notes: "password: Tulips1948!" },
        refuseSecrets: true,
      }),
    ).rejects.toMatchObject({ code: "secret" });
  });

  it("keeps one of a single kind: a second will changes the first", async () => {
    const mom = await person("Margaret");
    const p = await planFor(mom);
    const a = await addItem(p, { kind: "will", values: { where: "The safe" } });
    const b = await addItem(p, { kind: "will", values: { drafted_by: "Ms. Ortiz" } });
    expect(b.item.id).toBe(a.item.id);
    expect(b.item.values).toMatchObject({ where: "The safe", drafted_by: "Ms. Ortiz" });
  });

  it("refuses a stale change rather than overwriting someone else's", async () => {
    const mom = await person("Margaret");
    const p = await planFor(mom);
    const { item } = await addItem(p, { kind: "doctor", values: { name: "Dr. Lee" } });
    await updateItem(p, item.id, { values: { phone: "555-0100" }, rev: item.rev });
    await expect(
      updateItem(p, item.id, { values: { phone: "555-0199" }, rev: item.rev }),
    ).rejects.toMatchObject({ status: 409 });
  });

  it("brings a removed entry back", async () => {
    const mom = await person("Margaret");
    const p = await planFor(mom);
    const { item } = await addItem(p, { kind: "pet", values: { name: "Biscuit" } });
    await removeItem(p, item.id);
    await expect(getItem(p, item.id)).rejects.toMatchObject({ status: 404 });
    await restoreItem(p, item.id);
    expect((await getItem(p, item.id)).title).toBe("Biscuit");
  });
});

describe("the circle", () => {
  it("lets a helper see and add what's shared with helpers, not what's private", async () => {
    const mom = await person("Margaret");
    const p = await planFor(mom);
    await addItem(p, { kind: "doctor", values: { name: "Dr. Lee" } });
    await addItem(p, { kind: "letter", values: { to: "Jamie", body: "Dear Jamie" } });
    const sarah = await joinAs(mom, p.plan.id, "helper");
    const sp = await open(sarah, p.plan.id);
    const seen = (await listItems(sp)).map((i) => i.kind.key);
    expect(seen).toContain("doctor");
    expect(seen).not.toContain("letter");
    const { item } = await addItem(sp, { kind: "medication", values: { name: "Lisinopril" } });
    expect(item.sharing.now).toBe("helpers");
    expect((await countKinds(await open(mom, p.plan.id))).medication).toBe(1);
  });

  it("gives a trusted contact nothing now but what's shared with everyone", async () => {
    const mom = await person("Margaret");
    const p = await planFor(mom);
    await addItem(p, { kind: "bank_account", values: { bank: "First Federal" } });
    await addItem(p, { kind: "funeral", values: { body: "Cremation" } });
    const tom = await joinAs(mom, p.plan.id, "trusted");
    const tp = await open(tom, p.plan.id);
    expect((await listItems(tp)).map((i) => i.kind.key)).toEqual(["funeral"]);
    await expect(addItem(tp, { kind: "pet", values: { name: "Rex" } })).rejects.toMatchObject({
      code: "read_only",
    });
  });

  it("stops a helper changing who sees what", async () => {
    const mom = await person("Margaret");
    const p = await planFor(mom);
    const { item } = await addItem(p, { kind: "doctor", values: { name: "Dr. Lee" } });
    const sarah = await joinAs(mom, p.plan.id, "helper");
    const sp = await open(sarah, p.plan.id);
    await expect(
      updateItem(sp, item.id, {
        sharing: { now: "me", after: "none", people: [], incapacity: false },
      }),
    ).rejects.toMatchObject({ code: "planner_only" });
  });

  it("holds someone a helper invited until the planner says yes", async () => {
    const mom = await person("Margaret");
    const p = await planFor(mom);
    const sarah = await joinAs(mom, p.plan.id, "helper");
    const stranger = await person("Rick");
    const sp = await open(sarah, p.plan.id);
    const m = await invite(sp, true, { name: "Rick", email: stranger.email, role: "helper" });
    expect(m.status).toBe("waiting");
    expect(await mailTo(stranger.email)).toEqual([]);
    expect((await mailTo(mom.email)).at(-1)?.subject).toContain("would like to add Rick");
    await expect(approveMember(sp, true, m.id)).rejects.toMatchObject({ code: "planner_only" });
    await approveMember(await open(mom, p.plan.id), true, m.id);
    await acceptInvitation(await inviteToken(stranger.email), stranger);
    expect((await listPlans(stranger.id)).map((x) => x.id)).toContain(p.plan.id);
    // Everyone already in the circle hears a helper joined.
    expect((await mailTo(sarah.email)).at(-1)?.subject).toContain("is now helping");
  });

  it("opens an invitation only for the address it was sent to", async () => {
    const mom = await person("Margaret");
    const p = await planFor(mom);
    const tom = await person("Tom");
    await invite(p, true, { name: "Tom", email: tom.email, role: "trusted" });
    const token = await inviteToken(tom.email);
    const other = await person("Eve");
    await expect(acceptInvitation(token, other)).rejects.toMatchObject({ code: "other_address" });
    expect(await readInvitation(token)).toMatchObject({ planName: "Margaret Ellis" });
    await acceptInvitation(token, tom);
    expect(await readInvitation(token)).toBeNull();
  });

  it("needs a fresh sign-in to change the circle", async () => {
    const mom = await person("Margaret");
    const p = await planFor(mom);
    await expect(
      invite(p, false, { name: "Tom", email: "tom@example.com", role: "trusted" }),
    ).rejects.toMatchObject({ code: "not_fresh" });
  });

  it("ends access at once when someone is removed", async () => {
    const mom = await person("Margaret");
    const p = await planFor(mom);
    const sarah = await joinAs(mom, p.plan.id, "helper");
    const sarahId = (await listMembers(p)).find((m) => m.email === sarah.email)!.id;
    await removeMember(await open(mom, p.plan.id), true, sarahId);
    await expect(open(sarah, p.plan.id)).rejects.toMatchObject({ status: 404 });
  });

  it("never keeps a full SSN or card number, even past the warning, but lets a password hint through", async () => {
    const mom = await person("Margaret");
    const p = await planFor(mom);
    await expect(
      addItem(p, { kind: "bank_account", values: { bank: "Arvest", joint: "SSN 123-45-6789" } }),
    ).rejects.toMatchObject({ code: "secret" });
    const { item, warnings } = await addItem(p, {
      kind: "bank_account",
      values: { bank: "Arvest", joint: "password: Tulip1948" },
    });
    expect(warnings.map((w) => w.kind)).toEqual(["password"]);
    await expect(
      updateItem(await open(mom, p.plan.id), item.id, { values: { joint: "4111 1111 1111 1111" } }),
    ).rejects.toMatchObject({ code: "secret" });
  });
});
