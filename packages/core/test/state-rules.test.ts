import { describe, expect, it } from "vitest";
import { PATHWAYS } from "../src/pathway";
import { RULE_TOPICS, ruleFor } from "../src/state-rules";
import { isStateCode, STATES, stateName } from "../src/states";

const DASH = String.fromCharCode(0x2014);
const TODAY = "2026-12-09";

describe("states", () => {
  it("lists the fifty states and DC once each", () => {
    const codes = STATES.map(([c]) => c);
    expect(codes).toHaveLength(51);
    expect(new Set(codes).size).toBe(51);
    expect(isStateCode("TX")).toBe(true);
    expect(isStateCode("tx")).toBe(false);
    expect(isStateCode("XX")).toBe(false);
    expect(isStateCode(undefined)).toBe(false);
    expect(stateName("DC")).toBe("District of Columbia");
  });
});

describe("ruleFor", () => {
  it("knows nothing without a state", () => {
    expect(ruleFor(null, "will", TODAY)).toEqual({ known: false });
  });

  it("says each state's rule with its source and the date it was read", () => {
    const tx = ruleFor("TX", "will", TODAY);
    expect(tx).toMatchObject({ known: true, readOn: "2026-12-09" });
    if (!tx.known) throw new Error("unreachable");
    expect(tx.says).toContain("at least 14");
    expect(tx.source.url).toMatch(/^https:\/\//);
    expect(tx.source.label).toBe("Texas law, Estates Code 251.051");
    expect(tx.source.copy).toBe(true);
  });

  it("names the state in sentences that need it", () => {
    const ky = ruleFor("KY", "todDeed", TODAY);
    expect(ky.known && ky.says).toBe(
      "Kentucky has no transfer-on-death deed. A deed into a living trust, or how the home is owned, are the usual other ways.",
    );
    const dc = ruleFor("DC", "todDeed", TODAY);
    expect(dc.known && dc.says.startsWith("DC has a transfer-on-death deed.")).toBe(true);
    const az = ruleFor("AZ", "todDeed", TODAY);
    expect(az.known && az.says).toContain("(called a beneficiary deed)");
  });

  it("never fills a cell confirmed only from a secondary source", () => {
    // Alabama's will rule came from will.com only (08-legal-pathways.md, section 6).
    expect(ruleFor("AL", "will", TODAY)).toEqual({ known: false });
    expect(ruleFor("LA", "todDeed", TODAY)).toEqual({ known: false });
  });

  it("says what goes with a deed into your own trust, with the state's own forms", () => {
    const ca = ruleFor("CA", "trustDeed", TODAY);
    if (!ca.known) throw new Error("California is confirmed");
    expect(ca.says).toMatch(/owes no transfer tax/);
    expect(ca.links?.[0]?.label).toMatch(/Preliminary Change of Ownership Report/);
    const al = ruleFor("AL", "trustDeed", TODAY);
    expect(al.known && al.says).toMatch(/on the home's value/);
    // Texas has no state transfer tax, but only a budget table says so: that part isn't claimed.
    const tx = ruleFor("TX", "trustDeed", TODAY);
    expect(tx.known && tx.says).not.toMatch(/transfer tax/);
    expect(ruleFor("AK", "trustDeed", TODAY)).toEqual({ known: false });
  });

  it("says who signs a deed: witnesses where the state asks, and a spouse where the home needs one", () => {
    const fl = ruleFor("FL", "deedSigning", TODAY);
    expect(fl.known && fl.says).toMatch(/two witnesses/);
    expect(fl.known && fl.says).toMatch(/spouse signs/);
    const or = ruleFor("OR", "deedSigning", TODAY);
    expect(or.known && or.says).toBe(
      "A deed in Oregon is signed in front of a notary. No witnesses are needed.",
    );
    expect(ruleFor("AL", "deedSigning", TODAY)).toEqual({ known: false });
  });

  it("switches to a rule on the day it takes effect", () => {
    const before = ruleFor("OK", "healthAgent", "2027-06-30");
    const after = ruleFor("OK", "healthAgent", "2027-07-01");
    expect(before.known && before.says).toContain("two witnesses");
    expect(after.known && after.says).toContain("one witness");
  });

  it("has every cell for every state, in plain words with no em dashes", () => {
    let known = 0;
    for (const [code] of STATES) {
      for (const topic of RULE_TOPICS) {
        const r = ruleFor(code, topic, TODAY);
        if (!r.known) continue;
        known += 1;
        expect(r.says).not.toContain(DASH);
        expect(r.says).not.toMatch(/undefined|\{|\}/);
        expect(r.says).toMatch(/\."?$/);
        expect(r.source.url).toMatch(/^https?:\/\//);
        for (const l of r.links ?? []) expect(l.url).toMatch(/^https?:\/\//);
      }
    }
    // Most cells are known; the unknown ones stay unknown rather than guessed.
    expect(known).toBeGreaterThan(315);
    expect(known).toBeLessThan(51 * RULE_TOPICS.length);
  });
});

describe("pathway steps that show a state rule", () => {
  it("point at real topics and say they differ by state", () => {
    const linked = Object.values(PATHWAYS).flatMap((p) => p.steps.filter((s) => s.stateRule));
    expect(new Set(linked.map((s) => s.stateRule))).toEqual(new Set(RULE_TOPICS));
    for (const s of linked) expect(s.byState).toBe(true);
  });
});
