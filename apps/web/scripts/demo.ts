/**
 * Fills the local database with a believable plan to look at: Margaret Ellis, some of her
 * essentials, her daughter Sarah as a helper and her son Tom as a trusted contact and executor.
 * Prints nothing secret. Local database only. Usage: tsx scripts/demo.ts [port]
 */
import { pointAtLocalDb } from "./local-env";

const port = Number(process.argv[2] ?? process.env.PORT ?? 3570);
pointAtLocalDb(port);
const { ensureUser, setName } = await import("../src/server/auth/users");
const { createPlan, openPlan, listPlans } = await import("../src/server/plan/access");
const { addItem } = await import("../src/server/plan/items");
const { invite, acceptInvitation } = await import("../src/server/plan/circle");
const { closeDb, pg } = await import("../src/server/db");
const { readdir, readFile } = await import("node:fs/promises");

const actorOf = (u: { id: string; email: string; name: string | null }) => ({
  id: `user:${u.id}`,
  label: u.name ?? u.email,
  via: "site" as const,
  userId: u.id,
});

const mom = (await ensureUser("margaret@example.com")).user;
await setName(mom.id, "Margaret Ellis");
mom.name = "Margaret Ellis";
let planId = (await listPlans(mom.id)).find((p) => p.role === "planner")?.id;
if (!planId) {
  planId = await createPlan(actorOf(mom), mom, { name: "Margaret Ann Ellis" });
  const p = await openPlan(actorOf(mom), mom.id, planId);
  const add = (kind: string, values: Record<string, string>) =>
    addItem(p, { kind, values, source: "demo" });
  await add("me", {
    legal_name: "Margaret Ann Ellis",
    other_names: "Peggy; born Margaret Ann Doyle",
    born_on: "March 27, 1948",
    born_in: "Tulsa, Oklahoma",
    marital: "Widowed",
    phone: "918-555-0142",
  });
  await add("contact", {
    name: "Sarah Ellis",
    relationship: "Daughter",
    phone: "918-555-0177",
    when: "Right away",
  });
  await add("contact", {
    name: "Tom Ellis",
    relationship: "Son",
    phone: "405-555-0110",
    when: "Right away",
  });
  await add("contact", {
    name: "Ruth Calloway",
    relationship: "Best friend from church",
    phone: "918-555-0199",
    when: "In the first few days",
  });
  await add("will", {
    status: "Signed",
    signed_on: "2019",
    where: "The signed original is at Ms. Ortiz's office, Ortiz & Lane, Tulsa",
    drafted_by: "Elena Ortiz",
    executor: "Tom Ellis",
  });
  await add("doctor", {
    name: "Dr. Priya Patel",
    specialty: "Family doctor",
    practice: "Riverside Family Medicine",
    phone: "918-555-0120",
  });
  await add("medication", {
    name: "Lisinopril",
    dose: "One 10 mg tablet each morning",
    for: "Blood pressure",
  });
  await add("medication", {
    name: "Atorvastatin",
    dose: "One tablet at night",
    for: "Cholesterol",
  });
  await add("bank_account", {
    bank: "First Federal of Tulsa",
    kind: "Checking",
    last4: "4471",
    joint: "Payable on death to Sarah and Tom",
  });
  await add("funeral", {
    body: "Burial",
    service: "Religious service",
    place: "St. Anne's, where Frank's service was",
    music: "Abide With Me. Ruth knows the rest.",
    flowers: "Donations to the hospice instead of flowers",
  });
  await add("pet", {
    name: "Biscuit",
    animal: "Beagle, 9 years old",
    caretaker: "Sarah",
    vet: "Dr. Kim, Brookside Animal Clinic",
  });
  await add("letter", {
    to: "Jamie, my grandson",
    body: "Dear Jamie,\n\nYou were four when you asked me why the sky goes orange at night, and I told you the sun was tucking itself in. You didn't believe me then either.\n\nI want you to know how proud your grandfather and I were of you.",
  });
  const sarah = (await ensureUser("sarah@example.com")).user;
  await setName(sarah.id, "Sarah Ellis");
  await invite(p, true, {
    name: "Sarah Ellis",
    email: sarah.email,
    relationship: "My daughter",
    role: "helper",
  });
  const tom = (await ensureUser("tom@example.com")).user;
  await setName(tom.id, "Tom Ellis");
  await invite(p, true, {
    name: "Tom Ellis",
    email: tom.email,
    relationship: "My son",
    role: "trusted",
    executor: true,
  });
  const dir = process.env.MAIL_DIR!;
  for (const u of [sarah, tom]) {
    const files = (await readdir(dir)).filter((f) => f.endsWith(`-${u.email}.json`)).sort();
    const text = JSON.parse(await readFile(`${dir}/${files.at(-1)}`, "utf8")).text as string;
    const token = text.match(/\/invite\/([A-Za-z0-9_-]{43})/)![1]!;
    await acceptInvitation(token, { ...u, name: u.name ?? null });
  }
  // An established circle: they joined two months ago, so they may confirm a report.
  await pg()`update afterword.members set accepted_at = now() - interval '60 days'
             where plan_id = ${planId} and role <> 'planner'`;
}
await pg()`delete from afterword.rate_limits`;
console.log(
  `demo plan ${planId} for margaret@example.com (helper sarah@example.com, trusted tom@example.com)`,
);
await closeDb();
