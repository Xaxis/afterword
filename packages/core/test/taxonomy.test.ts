import { describe, expect, it } from "vitest";
import { cleanValue, cleanValues } from "../src/fields";
import { essentials, progress, progressWords, sections } from "../src/progress";
import { findSecrets, neverKept } from "../src/sensitive";
import {
  addWords,
  answersFor,
  entryTitle,
  forOthers,
  KINDS,
  kindOf,
  SECTIONS,
  sectionIntro,
} from "../src/taxonomy";

describe("the taxonomy", () => {
  it("gives every kind a known section, a unique key and its naming field", () => {
    const keys = new Set<string>();
    for (const k of KINDS) {
      expect(SECTIONS.some((s) => s.key === k.section)).toBe(true);
      expect(keys.has(k.key)).toBe(false);
      keys.add(k.key);
      expect(k.fields.some((f) => f.key === k.titleField)).toBe(true);
      expect(new Set(k.fields.map((f) => f.key)).size).toBe(k.fields.length);
    }
  });
  it("keeps the essentials to a list a person can finish", () => {
    // The research's "essentials first" list has 15 items (01-domain.md, section 10); the build
    // splits some of them into kinds. Each one adds a question to the guided start.
    const n = KINDS.filter((k) => k.essential).length;
    expect(n).toBeGreaterThanOrEqual(12);
    expect(n).toBeLessThanOrEqual(25);
  });
  it("says, for every kind, what the family has once it's written down", () => {
    // Shown after "Saved." in the guided start: the research's "Done. Sarah will know who to call."
    for (const k of KINDS) {
      expect(k.kept, k.key).toMatch(/^[A-Z].{15,120}\.$/);
      expect(k.kept, k.key).not.toMatch(/!|\u2014/);
    }
  });
  it('introduces every chapter to someone else in their words, never "you"', () => {
    // Swapping "you" for a name word by word gave "the words June'd like said".
    for (const sec of SECTIONS) {
      const of = sectionIntro(sec, "June");
      expect(of, sec.key).not.toMatch(/\byou(r|rs|'d|'re|'ve|rself)?\b/i);
      expect(of, sec.key).not.toContain("{name}");
      expect(sectionIntro(sec), sec.key).toBe(sec.intro);
    }
    expect(sectionIntro(SECTIONS.find((x) => x.key === "farewell")!, "June")).toBe(
      "The service, burial or cremation, and the words June would like said.",
    );
  });
  it("names every kind and its add words to someone else in the third person", () => {
    for (const k of KINDS) {
      // "Add another" shows only for kinds that take several entries.
      for (const text of [k.label, k.plural, addWords(k), ...(k.many ? [addWords(k, true)] : [])]) {
        const of = forOthers(text, "June");
        expect(of, `${k.key}: ${text}`).not.toMatch(/\b(me|my|I|I've|you|your|you've)\b/i);
      }
    }
    expect(forOthers("People who depend on me", "June")).toBe("People who depend on June");
    expect(forOthers("Add how your taxes are done", "June")).toBe("Add how June's taxes are done");
    expect(forOthers("What I've learned", "June")).toBe("What June has learned");
  });
  it("offers only the ways of not answering that make sense", () => {
    // Everyone has a name: "This doesn't apply to me" there reads as a template.
    expect(answersFor(kindOf("me")!)).toEqual([]);
    for (const key of ["certificate", "id_document", "contact", "care_wishes"]) {
      expect(answersFor(kindOf(key)!), key).toEqual(["not_sure"]);
    }
    expect(answersFor(kindOf("pet")!)).toEqual(["doesnt_apply", "not_sure"]);
  });
  it("asks first for only a name, a birth date and a birthplace", () => {
    const me = kindOf("me")!;
    expect(me.fields.filter((f) => !f.more).map((f) => f.key)).toEqual([
      "legal_name",
      "born_on",
      "born_in",
    ]);
  });
  it("counts what's in place in plain grammar", () => {
    expect(progressWords({ done: 1, of: 25 })).toBe("1 of the 25 essentials is in place.");
    expect(progressWords({ done: 2, of: 25 })).toBe("2 of the 25 essentials are in place.");
  });
  it("asks for no secret: no field takes a password, PIN or full number", () => {
    for (const k of KINDS) {
      for (const f of k.fields) {
        expect(f.label.toLowerCase()).not.toMatch(/password|pin\b|passcode|recovery phrase|seed/);
      }
    }
  });
});

describe("values", () => {
  it("keeps only the last four digits of an account number", () => {
    const f = { key: "last4", label: "Last four", type: "last4" as const };
    expect(cleanValue(f, "1234 5678 9012")).toEqual({ ok: true, value: "9012" });
    expect(cleanValue(f, "12").ok).toBe(false);
  });
  it("drops fields the kind doesn't have", () => {
    const will = kindOf("will")!;
    const r = cleanValues(will.fields, { where: "The desk", password: "x" });
    expect(r.values).toEqual({ where: "The desk" });
  });
});

describe("progress", () => {
  it("counts an essential done by an entry or by 'doesn't apply'", () => {
    const t = {
      counts: { me: 1, will: 0 },
      skipped: new Set(["military", "will"]),
      unsure: new Set<string>(),
    };
    const all = essentials(t);
    expect(all.find((e) => e.kind.key === "me")!.state).toBe("done");
    expect(all.find((e) => e.kind.key === "will")!.state).toBe("skipped");
    const p = progress(t);
    expect(p.done).toBe(2);
    expect(p.next?.key).not.toBe("me");
  });
  it("keeps 'not sure' as something to find out: never done, never asked again first", () => {
    const t = { counts: {}, skipped: new Set<string>(), unsure: new Set(["will"]) };
    expect(essentials(t).find((e) => e.kind.key === "will")!.state).toBe("unsure");
    const p = progress(t);
    expect(p.done).toBe(0);
    expect(p.unsure.map((k) => k.key)).toEqual(["will"]);
    expect(p.missing.map((k) => k.key)).not.toContain("will");
    const legal = sections(t).find((s) => s.key === "papers")!;
    expect(legal.essentialsDone).toBe(0);
    // An entry settles it, whatever was said before.
    const later = progress({ ...t, counts: { will: 1 } });
    expect(later.unsure).toEqual([]);
    expect(later.done).toBe(1);
  });
  it("lists the sections in the order of the contents", () => {
    const s = sections({ counts: {}, skipped: new Set(), unsure: new Set() });
    expect(s.map((x) => x.key)).toEqual(SECTIONS.map((x) => x.key));
  });
});

describe("secrets", () => {
  it("spots a full Social Security number, not a phone number", () => {
    expect(findSecrets("My SSN is 123-45-6789").map((f) => f.kind)).toContain("ssn");
    expect(findSecrets("Call 907-555-0142")).toEqual([]);
  });
  it("spots a card number by its checksum", () => {
    expect(findSecrets("Visa 4111 1111 1111 1111").map((f) => f.kind)).toContain("card");
    expect(findSecrets("Policy 4111 1111 1111 1112")).toEqual([]);
  });
  it("spots a recovery phrase", () => {
    const phrase =
      "abandon ability able about above absent absorb abstract absurd abuse access accident";
    expect(findSecrets(phrase).map((f) => f.kind)).toContain("seed");
    expect(
      findSecrets(
        "We went to the lake every summer and my father taught all of us how to fish there",
      ),
    ).toEqual([]);
  });
  it("spots security answers and backup codes, not a note about where they are", () => {
    expect(findSecrets("Security question answer: Fluffy").map((f) => f.kind)).toContain("answer");
    expect(findSecrets("Google backup codes 4821 9930 1123").map((f) => f.kind)).toContain(
      "backup",
    );
    expect(findSecrets("Backup codes are in the fireproof box")).toEqual([]);
  });
  it("spots a written password, however it's written, and not a note about where they are", () => {
    for (const t of [
      "gmail password: Tulips1948!",
      "gmail password Tulip1948!",
      "pw = x9!kq",
      "My password is tulips",
      "the bank password is Rex2010",
    ]) {
      expect(
        findSecrets(t).map((f) => f.kind),
        t,
      ).toContain("password");
    }
    for (const t of [
      "My password is kept in the blue notebook in my desk.",
      "Password manager: 1Password",
      "All my passwords are in the safe.",
      "Sarah knows where the passwords are",
    ]) {
      expect(
        findSecrets(t).map((f) => f.kind),
        t,
      ).not.toContain("password");
    }
    expect(findSecrets("gmail password: Tulips1948!").map((f) => f.kind)).toContain("password");
    expect(findSecrets("Passwords are in the red notebook")).toEqual([]);
  });

  it("never keeps a full SSN, card number or recovery phrase, and lets a person save past the rest", () => {
    expect(neverKept(findSecrets("SSN 123-45-6789")).map((f) => f.kind)).toEqual(["ssn"]);
    expect(neverKept(findSecrets("Visa 4111 1111 1111 1111")).map((f) => f.kind)).toEqual(["card"]);
    expect(neverKept(findSecrets("password: Tulip1948"))).toEqual([]);
    expect(findSecrets("password: Tulip1948").map((f) => f.kind)).toEqual(["password"]);
  });

  it("asks to add every kind in words that read right", () => {
    for (const k of KINDS) {
      for (const words of [addWords(k), ...(k.many ? [addWords(k, true)] : [])]) {
        expect([k.key, words]).not.toEqual([
          k.key,
          expect.stringMatching(
            /\ba (someone|something|other|[aeiou])|\ban [^aeiou]|^Add your (my|what|passwords)|another (someone|something)/i,
          ),
        ]);
        expect(words).toMatch(/^(Add|Say|Write) /);
      }
    }
    expect(addWords(kindOf("online_account")!)).toBe("Add an email or online account");
    expect(addWords(kindOf("dependent")!, true)).toBe("Add someone else who depends on you");
  });

  it("calls a one-only entry by its kind, not by a date or a name beside it", () => {
    expect(entryTitle(kindOf("will")!, { signed_on: "2019-04-02", status: "Signed" })).toBe("Will");
    expect(entryTitle(kindOf("certificate")!, { father: "Walter Ellis" })).toBe(
      "Facts for the death certificate",
    );
    expect(entryTitle(kindOf("me")!, { legal_name: "Margaret Ann Ellis" })).toBe(
      "Margaret Ann Ellis",
    );
    expect(entryTitle(kindOf("bank_account")!, { bank: "Arvest Bank" })).toBe("Arvest Bank");
  });
});
