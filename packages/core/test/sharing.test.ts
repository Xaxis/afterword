import { describe, expect, it } from "vitest";
import {
  canEdit,
  canEditEntry,
  canSee,
  canSeeEntry,
  canShare,
  describeChosen,
  receives,
  type Sharing,
  seesNow,
  type Viewer,
  widens,
} from "../src/sharing";

const planner: Viewer = { memberId: "m_planner0000000", role: "planner", executor: false };
const helper: Viewer = { memberId: "m_helper00000000", role: "helper", executor: false };
const trusted: Viewer = { memberId: "m_trusted0000000", role: "trusted", executor: false };
const executor: Viewer = { memberId: "m_executor000000", role: "trusted", executor: true };

const share = (s: Partial<Sharing>): Sharing => ({
  now: "helpers",
  after: "circle",
  people: [],
  incapacity: false,
  ...s,
});

describe("who sees an item now", () => {
  it("lets the planner see everything", () => {
    expect(seesNow(planner, share({ now: "me" }))).toBe(true);
  });
  it("keeps 'just me' from helpers and trusted contacts", () => {
    expect(seesNow(helper, share({ now: "me" }))).toBe(false);
    expect(seesNow(trusted, share({ now: "me" }))).toBe(false);
  });
  it("shows 'me and my helpers' to helpers only", () => {
    expect(seesNow(helper, share({ now: "helpers" }))).toBe(true);
    expect(seesNow(trusted, share({ now: "helpers" }))).toBe(false);
  });
  it("shows 'everyone in my circle' to trusted contacts too", () => {
    expect(seesNow(trusted, share({ now: "circle" }))).toBe(true);
  });
});

describe("who receives it on release", () => {
  it("gives nothing to anyone before a release", () => {
    expect(receives(trusted, share({ after: "circle" }), "none")).toBe(false);
  });
  it("after a death, follows the item's rule", () => {
    expect(receives(trusted, share({ after: "circle" }), "death")).toBe(true);
    expect(receives(trusted, share({ after: "executor" }), "death")).toBe(false);
    expect(receives(executor, share({ after: "executor" }), "death")).toBe(true);
    expect(receives(trusted, share({ after: "none" }), "death")).toBe(false);
  });
  it("sends a letter only to the people it names", () => {
    const letter = share({ now: "me", after: "people", people: [trusted.memberId] });
    expect(receives(trusted, letter, "death")).toBe(true);
    expect(receives(executor, letter, "death")).toBe(false);
    expect(receives(helper, letter, "death")).toBe(false);
  });
  it("on incapacity, opens only items marked for it, and only to helpers and the executor", () => {
    const medical = share({ now: "me", incapacity: true });
    expect(receives(helper, medical, "incapacity")).toBe(true);
    expect(receives(executor, medical, "incapacity")).toBe(true);
    expect(receives(trusted, medical, "incapacity")).toBe(false);
    expect(receives(helper, share({ now: "me" }), "incapacity")).toBe(false);
  });
  it("never lets incapacity open a letter meant for after death", () => {
    const letter = share({ now: "me", after: "people", people: [helper.memberId] });
    expect(canSee(helper, letter, "incapacity")).toBe(false);
    expect(canSee(helper, letter, "death")).toBe(true);
  });
});

describe("who may change things", () => {
  it("lets helpers edit what they can see, not what's private", () => {
    expect(canEdit(helper, share({ now: "helpers" }), "none")).toBe(true);
    expect(canEdit(helper, share({ now: "me" }), "none")).toBe(false);
    expect(canEdit(trusted, share({ now: "circle" }), "none")).toBe(false);
  });
  it("keeps the plan as it was after a death", () => {
    expect(canEdit(planner, share({}), "death")).toBe(false);
  });
  it("leaves sharing to the planner alone", () => {
    expect(canShare(planner, "none")).toBe(true);
    expect(canShare(helper, "none")).toBe(false);
    expect(canShare(executor, "none")).toBe(false);
  });
});

describe("a helper's first week", () => {
  const settling: Viewer = { ...helper, settling: true };
  const money = { sharing: share({ now: "circle" }), section: "money", mine: false };
  it("keeps money and property from them now, unless they added it", () => {
    expect(canSeeEntry(settling, money, "none")).toBe(false);
    expect(canEditEntry(settling, money, "none")).toBe(false);
    expect(canSeeEntry(settling, { ...money, mine: true }, "none")).toBe(true);
    expect(canSeeEntry(settling, { ...money, section: "health" }, "none")).toBe(true);
    expect(canSeeEntry(helper, money, "none")).toBe(true);
    // Only helpers settle in, and only what's seen now waits: a release passes on as chosen.
    expect(canSeeEntry({ ...trusted, settling: true }, money, "none")).toBe(true);
    expect(
      canSeeEntry(settling, { ...money, sharing: share({ incapacity: true }) }, "incapacity"),
    ).toBe(true);
  });
});

describe("what widens access", () => {
  const base = share({ now: "me", after: "executor" });
  it("is anyone seeing or receiving more", () => {
    expect(widens(base, { ...base, now: "helpers" })).toBe(true);
    expect(widens(share({ now: "helpers" }), share({ now: "circle" }))).toBe(true);
    expect(widens(base, { ...base, incapacity: true })).toBe(true);
    expect(widens(base, { ...base, after: "circle" })).toBe(true);
    expect(widens(base, { ...base, after: "people", people: ["m_dan0000000000"] })).toBe(true);
    expect(
      widens(
        share({ after: "people", people: ["m_ann0000000000"] }),
        share({ after: "people", people: ["m_ann0000000000", "m_dan0000000000"] }),
      ),
    ).toBe(true);
  });
  it("is never narrowing or standing still", () => {
    expect(widens(base, base)).toBe(false);
    expect(widens(share({ now: "circle" }), share({ now: "me" }))).toBe(false);
    expect(widens(share({ after: "circle" }), share({ after: "executor" }))).toBe(false);
    expect(widens(base, { ...base, after: "none" })).toBe(false);
    expect(widens(base, { ...base, after: "people", people: [] })).toBe(false);
    expect(
      widens(
        share({ after: "people", people: ["m_ann0000000000", "m_dan0000000000"] }),
        share({ after: "people", people: ["m_ann0000000000"] }),
      ),
    ).toBe(false);
    expect(widens(share({ incapacity: true }), share({ incapacity: false }))).toBe(false);
  });
});

describe("who an entry was for, once a plan is passed on", () => {
  const names = (ids: string[]) =>
    ids.map((i) => (i === helper.memberId ? "Sarah" : "Tom")).join(" and ");
  it("says what she chose, never the now and after of a living plan", () => {
    expect(
      describeChosen(share({ after: "people", people: [helper.memberId] }), names, "June"),
    ).toBe("June chose this for Sarah.");
    expect(describeChosen(share({ after: "executor" }), names, "June")).toBe(
      "June chose this for the executor.",
    );
    expect(describeChosen(share({ after: "circle" }), names, "June")).toBe(
      "June chose this for everyone in the circle.",
    );
    const all = [share({ after: "people", people: [] }), share({ after: "none" })].map((x) =>
      describeChosen(x, names, "June"),
    );
    for (const line of all) expect(line).not.toMatch(/\bnow\b|after|dies/i);
  });
});
