import { describe, expect, it } from "vitest";
import {
  canEdit,
  canSee,
  canShare,
  receives,
  type Sharing,
  seesNow,
  type Viewer,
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
