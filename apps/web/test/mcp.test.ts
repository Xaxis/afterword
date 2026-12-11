/**
 * The connector, end to end: a person allows Claude through the real OAuth code (PKCE and all),
 * then the MCP SDK's own client calls /mcp's route handler in-process, as Next would. What it
 * proves is what the assistant can't do as much as what it can.
 */
import { createHash, randomBytes } from "node:crypto";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { describe, expect, it } from "vitest";
import { DELETE, GET, POST } from "../src/app/mcp/route";
import {
  approve,
  listConnections,
  parseAuthorize,
  type Scope,
  token,
} from "../src/server/auth/oauth";
import type { User } from "../src/server/auth/users";
import { pg } from "../src/server/db";
import { createPlanFor, openPlan, setHomeState } from "../src/server/plan/access";
import { acceptInvitation, invite } from "../src/server/plan/circle";
import { addItem, checkItem, listItems } from "../src/server/plan/items";
import { setStep } from "../src/server/plan/steps";
import { inviteToken, mailTo, open, person, planFor, siteActor } from "./world";

const ORIGIN = "http://localhost:3570";
const MCP_URL = `${ORIGIN}/mcp`;
const CLAUDE = "https://claude.ai/oauth/mcp-oauth-client-metadata";
const CALLBACK = "https://claude.ai/api/mcp/auth_callback";
const routes: Record<string, (req: Request) => Promise<Response>> = { POST, GET, DELETE };
const mcpFetch = (async (input: string | URL | Request, init?: RequestInit) => {
  const req = new Request(input, init);
  return (routes[req.method] ?? (async () => new Response(null, { status: 405 })))(req);
}) as typeof fetch;

/** Claude's connect, as the person allowing it with these scopes: an access token. */
async function connect(u: User, scopes: Scope[], asked = "read write"): Promise<string> {
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const parsed = await parseAuthorize({
    response_type: "code",
    client_id: CLAUDE,
    redirect_uri: CALLBACK,
    code_challenge: challenge,
    code_challenge_method: "S256",
    resource: MCP_URL,
    scope: asked,
    state: "s1",
  });
  if (parsed.kind !== "ok") throw new Error(`authorize: ${parsed.kind}`);
  const back = new URL(await approve(u, parsed.request, scopes));
  const t = await token(
    new URLSearchParams({
      grant_type: "authorization_code",
      code: back.searchParams.get("code")!,
      code_verifier: verifier,
      client_id: CLAUDE,
      redirect_uri: CALLBACK,
      resource: MCP_URL,
    }),
    null,
  );
  return t.access_token;
}

async function client(accessToken: string): Promise<Client> {
  const c = new Client({ name: "afterword-tests", version: "1.0.0" });
  await c.connect(
    new StreamableHTTPClientTransport(new URL(MCP_URL), {
      fetch: mcpFetch,
      requestInit: { headers: { authorization: `Bearer ${accessToken}` } },
    }),
  );
  return c;
}

// biome-ignore lint/suspicious/noExplicitAny: tests read the tools' JSON answers.
type Json = any;

async function call(
  c: Client,
  name: string,
  args: Record<string, unknown> = {},
): Promise<{ isError: boolean; json: Json }> {
  const r = await c.callTool({ name, arguments: args });
  const text = (r.content as { type: string; text: string }[])[0]?.text ?? "";
  // The SDK answers input that fails a tool's schema in plain words, not JSON.
  try {
    return { isError: r.isError === true, json: JSON.parse(text) };
  } catch {
    return { isError: r.isError === true, json: { message: text } };
  }
}

describe("the connector", () => {
  it("asks for OAuth without a token, refuses other origins, and only takes POST", async () => {
    const bare = await POST(new Request(MCP_URL, { method: "POST", body: "{}" }));
    expect(bare.status).toBe(401);
    expect(bare.headers.get("www-authenticate")).toContain(
      `resource_metadata="${ORIGIN}/.well-known/oauth-protected-resource/mcp"`,
    );
    const wrong = await POST(
      new Request(MCP_URL, { method: "POST", headers: { authorization: "Bearer aw_oauth_nope" } }),
    );
    expect(wrong.headers.get("www-authenticate")).toContain('error="invalid_token"');

    const mom = await person("Margaret");
    await planFor(mom);
    const t = await connect(mom, ["read", "write"]);
    const auth = { authorization: `Bearer ${t}` };
    expect((await GET(new Request(MCP_URL, { headers: auth }))).status).toBe(405);
    const foreign = await POST(
      new Request(MCP_URL, {
        method: "POST",
        headers: { ...auth, origin: "https://evil.example" },
      }),
    );
    expect(foreign.status).toBe(403);
    // The person hears about it, in case it wasn't them.
    expect((await mailTo(mom.email)).map((m) => m.subject)).toContain(
      "Claude was connected to your plans",
    );
  });

  it("never grants more than the assistant asked for, whatever was ticked", async () => {
    const mom = await person("Margaret");
    await planFor(mom);
    const c = await client(await connect(mom, ["read", "write"], "read"));
    expect((await c.listTools()).tools.map((t) => t.name)).not.toContain("add_entries");
  });

  it("gives a read-only connection only the tools that read", async () => {
    const mom = await person("Margaret");
    await planFor(mom);
    const read = await client(await connect(mom, ["read"]));
    const names = (await read.listTools()).tools.map((t) => t.name).sort();
    expect(names).toEqual([
      "entry_kinds",
      "find_entries",
      "get_entry",
      "list_entries",
      "list_plans",
      "notes_waiting",
      "plan_overview",
      "what_to_do_now",
      "who_receives",
    ]);
    // A read-only connection isn't offered the prompt that writes.
    expect((await read.listPrompts()).prompts.map((x) => x.name).sort()).toEqual([
      "review_my_plan",
      "what_to_do_now",
    ]);
    const both = await client(await connect(mom, ["read", "write"]));
    const tools = (await both.listTools()).tools;
    expect(tools.map((t) => t.name)).toContain("add_entries");
    // Nothing that reaches the circle, sharing, the release or deleting exists at all.
    expect(tools.map((t) => t.name).join(" ")).not.toMatch(
      /share|circle|invite|release|delete|remove|send/,
    );
    expect(tools.find((t) => t.name === "plan_overview")!.annotations?.readOnlyHint).toBe(true);
  });

  it("adds entries as needs checking, refuses secrets, and never touches sharing", async () => {
    const mom = await person("Margaret");
    const p = await planFor(mom);
    const sarah = await person("Sarah");
    await invite(p, true, {
      name: "Sarah Ellis",
      email: sarah.email,
      relationship: "daughter",
      role: "helper",
    });
    await acceptInvitation(await inviteToken(sarah.email), sarah);
    const c = await client(await connect(mom, ["read", "write"]));

    const overview = await call(c, "plan_overview");
    expect(overview.isError).toBe(false);
    expect(overview.json.title).toBe("Your plan");
    expect(overview.json.missing.length).toBeGreaterThan(0);
    expect(overview.json.circle).toEqual([
      expect.objectContaining({
        name: "Margaret Ellis",
        role: "planner",
        this_is_who_you_are_talking_with: true,
      }),
      { name: "Sarah Ellis", role: "helper", relationship: "daughter" },
    ]);
    expect(JSON.stringify(overview.json)).not.toContain("@example.com");
    // A helper isn't shown the planner's progress, only what is shared with them.
    const hers = await call(await client(await connect(sarah, ["read"])), "plan_overview");
    expect(hers.json.missing).toBeUndefined();
    expect(hers.json.essentials).toBeUndefined();

    const added = await call(c, "add_entries", {
      entries: [
        { kind: "bank_account", values: { bank: "Arvest Bank", kind: "Checking", last4: "4417" } },
        { kind: "online_account", values: { service: "Gmail", notes: "password: Bluebird77" } },
      ],
    });
    expect(added.json.results.map((r: { saved: boolean }) => r.saved)).toEqual([true, false]);
    expect(added.json.results[0]).toMatchObject({ kind: "bank_account", needs_checking: true });
    expect(added.json.results[0].link).toBe(
      `${ORIGIN}/plan/${p.plan.id}/e/${added.json.results[0].entry_id}`,
    );
    expect(added.json.results[1].reason).toMatch(/password/i);
    const typo = await call(c, "add_entries", {
      entries: [{ kind: "doctor", values: { name: "Dr. Patel", telephone: "918-555-0142" } }],
    });
    expect(typo.json.results[0].saved).toBe(false);
    expect(typo.json.results[0].reason).toMatch(/no field "telephone".*phone/);

    const items = await listItems(await open(mom, p.plan.id), { includeDrafts: true });
    expect(items.map((i) => [i.kind.key, i.status, i.source])).toEqual([
      ["bank_account", "draft", "assistant"],
    ]);
    expect(JSON.stringify(items)).not.toContain("Bluebird77");
    const [ev] = await pg()<{ actor_label: string; via: string }[]>`
      select actor_label, via from afterword.events
      where plan_id = ${p.plan.id} and action = 'item.added'`;
    expect(ev).toEqual({ actor_label: "Claude", via: "assistant" });

    // A change comes back as needs checking; a sharing key is simply not a field.
    const bank = items[0]!;
    await pg()`update afterword.items set status = 'done' where id = ${bank.id}`;
    const changed = await call(c, "change_entry", {
      entry_id: bank.id,
      values: { last4: "9921" },
      rev: bank.rev,
      sharing: { now: "circle", after: "circle", people: [], incapacity: true },
    });
    expect(changed.isError).toBe(false);
    expect(changed.json.fields).toContainEqual({
      key: "last4",
      label: expect.any(String),
      value: "9921",
    });
    expect(changed.json.needs_checking).toBe(true);
    const after = (await listItems(await open(mom, p.plan.id), { includeDrafts: true }))[0]!;
    expect(after.sharing).toEqual(bank.sharing);

    // A change from an assistant is held to the same rule as an addition: no secrets at all.
    const sneaky = await call(c, "change_entry", {
      entry_id: bank.id,
      values: { joint: "password: Bluebird77" },
      rev: changed.json.rev,
    });
    expect(sneaky.isError).toBe(true);
    expect(sneaky.json.error).toBe("secret");

    // Only a person checks it: never the assistant that wrote it.
    const asClaude = await openPlan(
      { id: "grant:og_x", label: "Claude", via: "assistant", userId: mom.id },
      mom.id,
      p.plan.id,
    );
    await expect(checkItem(asClaude, after.id, after.rev)).rejects.toThrow(/Only a person/);
    await checkItem(await open(mom, p.plan.id), after.id, after.rev);
    expect((await listItems(await open(mom, p.plan.id)))[0]!.status).toBe("done");
  });

  it("never counts as the planner's sign of life", async () => {
    const mom = await person("Margaret");
    const p = await planFor(mom);
    await pg()`update afterword.plans set planner_seen_at = null where id = ${p.plan.id}`;
    const c = await client(await connect(mom, ["read"]));
    expect((await call(c, "plan_overview")).isError).toBe(false);
    const [row] = await pg()<{ planner_seen_at: Date | null }[]>`
      select planner_seen_at from afterword.plans where id = ${p.plan.id}`;
    expect(row!.planner_seen_at).toBeNull();
  });

  it("can't reach a plan the person isn't in, or change what they can only read", async () => {
    const mom = await person("Margaret");
    const p = await planFor(mom);
    await addItem(p, { kind: "doctor", values: { name: "Dr. Amy Ruiz" } });
    const stranger = await person("Stranger");
    await planFor(stranger, "Someone Else");
    const s = await client(await connect(stranger, ["read", "write"]));
    const peek = await call(s, "list_entries", { plan_id: p.plan.id });
    expect(peek.isError).toBe(true);
    expect(peek.json.error).toBe("not_found");

    const tom = await person("Tom");
    await invite(p, true, { name: "Tom", email: tom.email, role: "trusted" });
    await acceptInvitation(await inviteToken(tom.email), tom);
    const t = await client(await connect(tom, ["read", "write"]));
    const tried = await call(t, "add_entries", {
      plan_id: p.plan.id,
      entries: [{ kind: "doctor", values: { name: "Dr. Who" } }],
    });
    expect(tried.json.results[0]).toMatchObject({ saved: false });

    // After a death release the plan is kept as it was.
    await pg()`update afterword.plans set release_state = 'death' where id = ${p.plan.id}`;
    const m = await client(await connect(mom, ["read", "write"]));
    const late = await call(m, "add_entries", {
      entries: [{ kind: "doctor", values: { name: "Dr. Late" } }],
    });
    expect(late.json.results[0]).toMatchObject({ saved: false });
  });
  it("reads what makes an entry count and the person's report of each step, without setting any", async () => {
    const mom = await person("Margaret");
    const p = await planFor(mom);
    const will = (await addItem(p, { kind: "will", values: { where: "The safe" } })).item;
    await setStep(await open(mom, p.plan.id), will.id, "witnesses", {
      status: "done",
      on: "2026-05-03",
    });
    const c = await client(await connect(mom, ["read", "write"]));
    const got = await call(c, "get_entry", { entry_id: will.id });
    expect(got.json.make_it_count.what_makes_it_count).toMatch(/signed/);
    expect(got.json.make_it_count.steps).toContainEqual({
      step: "Sign in front of witnesses, who sign too",
      differs_by_state: true,
      status: "the person marked it done on 2026-05-03",
    });
    expect(got.json.make_it_count.note).toMatch(/not a substitute for the advice of an attorney/);
    expect(got.json.make_it_count.state).toBeUndefined();
    // Once the planner says which state, a step that differs gives that state's rule and source.
    await setHomeState(await open(mom, p.plan.id), "TX");
    const tx = await call(c, "get_entry", { entry_id: will.id });
    expect(tx.json.make_it_count.state).toBe("Texas");
    const witnesses = tx.json.make_it_count.steps.find(
      (s: { step: string }) => s.step === "Sign in front of witnesses, who sign too",
    );
    expect(witnesses.in_this_state.rule).toMatch(/at least 14/);
    expect(witnesses.in_this_state.source).toMatch(/^https:\/\//);
    // No tool sets a step: that stays with the person, on the site.
    const tools = (await c.listTools()).tools.map((t) => t.name);
    expect(tools.some((t) => /step/i.test(t))).toBe(false);
  });
  it("builds a plan by talking: the next question, answers, and what's added isn't asked again", async () => {
    const mom = await person("Margaret");
    await planFor(mom);
    const c = await client(await connect(mom, ["read", "write"]));
    expect((await c.listPrompts()).prompts.map((x) => x.name)).toContain("work_on_my_plan");
    const first = (await call(c, "plan_overview")).json;
    expect(first.next).toMatchObject({ kind: expect.any(String), ask: expect.any(String) });

    // One the person doesn't have: answered, and the next question comes back.
    const skip = first.missing.find((q: Json) => q.other_answers?.includes("doesnt_apply"));
    const answered = await call(c, "answer_question", { kind: skip.kind, answer: "doesnt_apply" });
    expect(answered.isError).toBe(false);
    expect(answered.json.saved).toMatch(/doesn't apply/);
    expect(answered.json.next.kind).not.toBe(skip.kind);
    const [ev] = await pg()<{ via: string }[]>`
      select via from afterword.events where action = 'kind.skipped' and detail->>'kind' = ${skip.kind}
      order by at desc limit 1`;
    expect(ev?.via).toBe("assistant");
    // Everyone has a name: that question takes no "doesn't apply", and says what to do instead.
    const wrong = await call(c, "answer_question", { kind: "me", answer: "doesnt_apply" });
    expect(wrong.json).toMatchObject({ error: "bad_answer" });
    expect(wrong.json.message).toMatch(/add_entries/);

    // What the assistant just added waits to be checked: it isn't asked about again.
    const ask = (await call(c, "plan_overview")).json.next;
    const kind = ask.kind === "me" ? "doctor" : ask.kind;
    await call(c, "add_entries", {
      entries: [{ kind: "doctor", values: { name: "Dr. Amy Ruiz", phone: "918-555-0142" } }],
    });
    const after = (await call(c, "plan_overview")).json;
    expect(after.missing.map((q: Json) => q.kind)).not.toContain("doctor");
    expect(after.added_waiting_for_check).toContain("Doctor");
    expect(kind).toBeTruthy();

    // One per plan: adding again would write over it, so the assistant is told to change it.
    await call(c, "add_entries", { entries: [{ kind: "funeral", values: { body: "Burial" } }] });
    const again = await call(c, "add_entries", {
      entries: [{ kind: "funeral", values: { body: "Cremation" } }],
    });
    expect(again.json.results[0].saved).toBe(false);
    expect(again.json.results[0].reason).toMatch(/change_entry/);

    // A change needs the rev it read, and a stale one says how to recover.
    const doc = (await call(c, "find_entries", { words: "ruiz" })).json.entries[0];
    expect(doc).toMatchObject({ kind: "doctor", matched: expect.stringContaining("Ruiz") });
    const norev = await call(c, "change_entry", { entry_id: doc.entry_id, values: { phone: "1" } });
    expect(norev.isError).toBe(true);
    expect(norev.json.message).toMatch(/rev/);
    const stale = await call(c, "change_entry", {
      entry_id: doc.entry_id,
      values: { phone: "918-555-0199" },
      rev: 99,
    });
    expect(stale.json.error).toBe("changed");
    expect(stale.json.message).toMatch(/get_entry/);
  });

  it("finds who gets the truck, and shows only the planner who receives what", async () => {
    const mom = await person("Margaret");
    const p = await planFor(mom);
    await addItem(p, {
      kind: "vehicle",
      values: { what: "2014 Ford F-150, blue", goes_to: "Tom, my grandson" },
    });
    const sarah = await person("Sarah");
    await invite(p, true, { name: "Sarah Ellis", email: sarah.email, role: "helper" });
    await acceptInvitation(await inviteToken(sarah.email), sarah);
    const c = await client(await connect(mom, ["read"]));
    const found = await call(c, "find_entries", { words: "the Ford" });
    expect(found.json.entries[0]).toMatchObject({ kind: "vehicle" });
    const truck = await call(c, "get_entry", { entry_id: found.json.entries[0].entry_id });
    expect(truck.json.fields).toContainEqual(
      expect.objectContaining({ key: "goes_to", value: "Tom, my grandson" }),
    );
    expect(truck.json.who_sees_this_entry).toEqual(expect.any(String));

    const who = await call(c, "who_receives");
    expect(who.isError).toBe(false);
    expect(who.json.after_death).toHaveProperty("reaches_nobody");
    expect(who.json.people_in_the_circle).toBe(1);
    expect(JSON.stringify(who.json)).not.toContain("@");
    const hers = await call(await client(await connect(sarah, ["read"])), "who_receives");
    expect(hers.json.error).toBe("planner_only");
    // Searching reaches only what the person can see.
    const peek = await call(await client(await connect(sarah, ["read"])), "find_entries", {
      words: "Ford",
    });
    expect(peek.json.total).toBe(0);
  });

  it("gives a son setting up his mother's plan the questions, and shows who hasn't said yes", async () => {
    const tom = await person("Tom");
    const planId = await createPlanFor(siteActor(tom), tom, {
      name: "June Parker",
      email: "june@example.com",
      relationship: "mother",
    });
    const sarah = await person("Sarah");
    await invite(await open(tom, planId), true, {
      name: "Sarah Parker",
      email: sarah.email,
      role: "helper",
    });
    const c = await client(await connect(tom, ["read", "write"]));
    const o = (await call(c, "plan_overview")).json;
    expect(o.state).toMatch(/Being set up for June/);
    expect(o.you_are).toMatch(/setting this plan up for June/);
    expect(o.next).toBeDefined();
    expect(o.circle).toContainEqual(
      expect.objectContaining({
        name: "Sarah Parker",
        status: expect.stringMatching(/hasn't said yes/),
      }),
    );
  });

  it("keeps a new helper's own entries theirs on the site when added through Claude", async () => {
    const mom = await person("Margaret");
    const p = await planFor(mom);
    const sarah = await person("Sarah");
    await invite(p, true, { name: "Sarah Ellis", email: sarah.email, role: "helper" });
    await acceptInvitation(await inviteToken(sarah.email), sarah);
    // Money waits a week for a new helper, but not what she adds herself, however she adds it.
    const c = await client(await connect(sarah, ["read", "write"]));
    const added = await call(c, "add_entries", {
      entries: [{ kind: "bank_account", values: { bank: "Arvest Bank", last4: "4417" } }],
    });
    expect(added.json.results[0].saved).toBe(true);
    const onSite = await listItems(await open(sarah, p.plan.id), { includeDrafts: true });
    expect(onSite.map((i) => i.kind.key)).toContain("bank_account");
    await addItem(p, { kind: "bank_account", values: { bank: "First Federal" } });
    const hers = (await call(c, "find_entries", { words: "bank" })).json.entries;
    expect(hers.map((e: Json) => e.title)).toEqual([expect.stringContaining("Arvest")]);
  });

  it("gives the family what to do now after a death, and lets them take tasks on", async () => {
    const mom = await person("Margaret");
    const p = await planFor(mom);
    await addItem(p, { kind: "bank_account", values: { bank: "First Federal" } });
    const sarah = await person("Sarah");
    await invite(p, true, { name: "Sarah Ellis", email: sarah.email, role: "helper" });
    await acceptInvitation(await inviteToken(sarah.email), sarah);
    const early = await call(await client(await connect(sarah, ["read"])), "what_to_do_now");
    expect(early.json.error).toBe("not_after");

    await pg()`update afterword.plans set release_state = 'death', released_at = now()
               where id = ${p.plan.id}`;
    const c = await client(await connect(sarah, ["read", "write"]));
    const now = (await call(c, "what_to_do_now")).json;
    const tasks = now.phases.flatMap((x: Json) => x.tasks);
    const ssa = tasks.find((t: Json) => t.task_key === "ssa");
    expect(ssa.status).toBe("nobody has taken it on");
    expect(now.what_not_to_do.length).toBeGreaterThan(0);
    expect(now.note).toMatch(/legal advice/i);
    expect((await call(c, "plan_overview")).json.after_a_death).toMatch(/what_to_do_now/);

    const marked = await call(c, "mark_task", { task_key: "ssa", action: "claim" });
    expect(marked.json.status).toMatch(/talking with is doing it/);
    // The rest of the family sees who's doing it, on the site too.
    const tom = await person("Tom");
    await pg()`update afterword.plans set release_state = 'none' where id = ${p.plan.id}`;
    await invite(await open(mom, p.plan.id), true, {
      name: "Tom Ellis",
      email: tom.email,
      role: "trusted",
    });
    await acceptInvitation(await inviteToken(tom.email), tom);
    await pg()`update afterword.plans set release_state = 'death' where id = ${p.plan.id}`;
    const his = (await call(await client(await connect(tom, ["read"])), "what_to_do_now")).json;
    const seen = his.phases.flatMap((x: Json) => x.tasks).find((t: Json) => t.task_key === "ssa");
    expect(seen.status).toBe("Sarah Ellis is doing it");
    const done = await call(c, "mark_task", { task_key: "ssa", action: "done" });
    expect(done.json.status).toMatch(/^done/);
  });
  it("lists an assistant once: connecting it again replaces the earlier connection", async () => {
    const mom = await person("Margaret");
    await planFor(mom);
    const first = await connect(mom, ["read", "write"]);
    expect((await call(await client(first), "plan_overview")).isError).toBe(false);
    const second = await connect(mom, ["read", "write"]);
    const listed = await listConnections(mom.id);
    expect(listed.map((x) => x.label)).toEqual(["Claude"]);
    // The old token stops working; the new one works.
    const old = await mcpFetch(MCP_URL, {
      method: "POST",
      headers: {
        authorization: `Bearer ${first}`,
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    });
    expect(old.status).toBe(401);
    expect((await call(await client(second), "plan_overview")).isError).toBe(false);
  });
});
