import { describe, expect, it } from "vitest";
import {
  canSetStep,
  LEGAL_HELP,
  NOT_ADVICE,
  nextStep,
  PATHWAYS,
  pathwayProgress,
  readStep,
  writeStep,
} from "../src/pathway";
import { KINDS } from "../src/taxonomy";

const allText = (o: unknown): string[] =>
  typeof o === "string"
    ? [o]
    : Array.isArray(o)
      ? o.flatMap(allText)
      : o && typeof o === "object"
        ? Object.values(o).flatMap(allText)
        : [];

describe("pathways", () => {
  it("belong to real kinds, with unique step keys and official links", () => {
    const keys = new Set(KINDS.map((k) => k.key));
    for (const [kind, p] of Object.entries(PATHWAYS)) {
      expect(keys.has(kind), kind).toBe(true);
      expect(new Set(p.steps.map((s) => s.key)).size, kind).toBe(p.steps.length);
      for (const s of p.steps) for (const l of s.links ?? []) expect(l.url).toMatch(/^https:\/\//);
    }
    for (const l of LEGAL_HELP) expect(l.url).toMatch(/^https:\/\//);
  });

  it("cover every kind whose entry only counts once something is signed, filed or set", () => {
    for (const k of [
      "will",
      "trust",
      "poa_financial",
      "advance_directive",
      "polst",
      "property",
      "retirement",
      "life_insurance",
      "bank_account",
      "funeral",
      "organ_donation",
      "device",
      "password_manager",
      "dependent",
      "pet",
    ]) {
      expect(PATHWAYS[k], k).toBeDefined();
    }
  });

  it("never claim validity, choose for the person, or nudge (docs/research/08, section 4.4)", () => {
    const words = allText(PATHWAYS).join("\n").toLowerCase();
    for (const banned of [
      "is valid",
      "legally binding",
      "guarantee",
      "most people",
      "you should",
      "we recommend",
      String.fromCharCode(0x2014),
    ]) {
      expect(words, banned).not.toContain(banned);
    }
    expect(NOT_ADVICE).toContain("not a substitute for the advice of an attorney");
  });
});

describe("step progress", () => {
  it("reads only what it wrote", () => {
    expect(readStep(writeStep({ status: "done", on: "2026-05-03" }) ?? undefined)).toEqual({
      status: "done",
      on: "2026-05-03",
    });
    expect(readStep("not_needed")).toEqual({ status: "not_needed" });
    expect(readStep("done:yesterday")).toEqual({ status: "not_started" });
    expect(readStep(undefined)).toEqual({ status: "not_started" });
    expect(writeStep({ status: "not_started" })).toBeNull();
  });

  it("finds the next step past what's done or not needed", () => {
    const will = PATHWAYS.will!;
    expect(nextStep(will, {})?.key).toBe("choose_form");
    const stored = {
      choose_form: "done:2026-01-02",
      sign: "done:2026-01-02",
      witnesses: "done:2026-01-02",
      notary: "not_needed",
    };
    expect(nextStep(will, stored)?.key).toBe("store_original");
    expect(pathwayProgress(will, { ...stored, stray: "done:2026-01-02" })).toHaveLength(
      will.steps.length,
    );
  });

  it("lets only an optional step be marked not needed", () => {
    const will = PATHWAYS.will!;
    const sign = will.steps.find((s) => s.key === "sign")!;
    const notary = will.steps.find((s) => s.key === "notary")!;
    expect(canSetStep(sign, { status: "not_needed" })).toBe(false);
    expect(canSetStep(notary, { status: "not_needed" })).toBe(true);
    expect(canSetStep(sign, { status: "done", on: "May 3" })).toBe(false);
  });
});
