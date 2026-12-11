import { describe, expect, it } from "vitest";
import { AFTER_DONT, afterTasks } from "../src/after";

const e = (id: string, kind: string, title: string, values: Record<string, string> = {}) => ({
  id,
  kind,
  title,
  values,
});

describe("what to do now, after a death", () => {
  it("builds the list from what she wrote down, in the order the work comes", () => {
    const tasks = afterTasks(
      [
        e("i_f", "funeral", "Funeral and service wishes", { funeral_home: "Hartley & Sons" }),
        e("i_w", "will", "Will", { where: "The desk, top drawer" }),
        e("i_b", "bank_account", "First Federal"),
        e("i_l", "life_insurance", "MetLife"),
        e("i_p", "pet", "Biscuit", { caretaker: "Sarah" }),
        e("i_c", "contact", "Ruth Simmons"),
      ],
      "June",
    );
    const keys = tasks.map((t) => t.key);
    expect(keys.slice(0, 3)).toEqual(["funeral", "certificates", "ssa"]);
    expect(tasks.find((t) => t.key === "funeral")!.title).toBe("Call Hartley & Sons");
    // One certified copy for each company that keeps one (2), a credit bureau, and two spares.
    expect(tasks.find((t) => t.key === "certificates")!.title).toBe(
      "Order about 5 certified copies of the death certificate",
    );
    expect(tasks.find((t) => t.key === "will")!.detail).toContain("The desk, top drawer");
    expect(tasks.find((t) => t.key === "care:i_p")!.detail).toBe(
      "June wrote down who would: Sarah.",
    );
    expect(keys).toContain("acct:i_b");
    expect(tasks.find((t) => t.key === "acct:i_l")!.title).toBe("Tell MetLife");
    // Phases never go backwards.
    const order = ["days", "weeks", "months", "year"];
    const phases = tasks.map((t) => order.indexOf(t.phase));
    expect([...phases].sort((a, b) => a - b)).toEqual(phases);
    // Every link is an official page, over https.
    for (const t of tasks) if (t.link) expect(t.link.url).toMatch(/^https:\/\//);
  });

  it("still gives the steps everyone needs when little was written down", () => {
    const keys = afterTasks([], "June").map((t) => t.key);
    expect(keys).toEqual([
      "funeral",
      "certificates",
      "ssa",
      "credit",
      "government",
      "probate",
      "ein",
      "taxes",
    ]);
  });

  it("says it plainly: no em dashes, no exclamation marks", () => {
    const all = [
      ...afterTasks(
        [e("i_b", "bank_account", "First Federal"), e("i_m", "military", "Army")],
        "June",
      ).flatMap((t) => [t.title, t.detail]),
      ...AFTER_DONT,
    ];
    const dash = String.fromCharCode(0x2014);
    for (const s of all) expect(s.includes(dash) || s.includes("!")).toBe(false);
  });
});
