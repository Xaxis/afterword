/**
 * Connects "Claude" to the running app the way claude.ai does, over real HTTP: discovery, the
 * consent page in Chromium (signed in as Margaret), Allow, the code at Claude's callback, the token
 * exchange with PKCE, then tool calls on /mcp with the MCP SDK's client. Screenshots the consent
 * page into .local/shots.
 *   heavy pnpm exec tsx scripts/connector-check.ts [port]
 */
import { createHash, randomBytes } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { chromium } from "playwright";
import { root, sessionCookie } from "./local-env";

const port = Number(process.argv[2] ?? process.env.PORT ?? 3570);
const base = `http://localhost:${port}`;
const out = `${root}/.local/shots`;
await mkdir(out, { recursive: true });
const CLAUDE = "https://claude.ai/oauth/mcp-oauth-client-metadata";
const CALLBACK = "https://claude.ai/api/mcp/auth_callback";
const step = (s: string) => console.log(`ok: ${s}`);

// 1. Discovery, as a client finds it from the 401.
const bare = await fetch(`${base}/mcp`, { method: "POST", body: "{}" });
const meta = /resource_metadata="([^"]+)"/.exec(bare.headers.get("www-authenticate") ?? "")?.[1];
if (bare.status !== 401 || !meta) throw new Error(`/mcp without a token answered ${bare.status}`);
const prm = await (await fetch(meta)).json();
const as = await (
  await fetch(`${prm.authorization_servers[0]}/.well-known/oauth-authorization-server`)
).json();
if (!as.client_id_metadata_document_supported) throw new Error("no CIMD in the server metadata");
step(`discovery: ${prm.resource} via ${new URL(as.authorization_endpoint).pathname}`);

// 2. Consent in the browser.
const verifier = randomBytes(32).toString("base64url");
const challenge = createHash("sha256").update(verifier).digest("base64url");
const authorize = new URL(as.authorization_endpoint);
for (const [k, v] of Object.entries({
  response_type: "code",
  client_id: CLAUDE,
  redirect_uri: CALLBACK,
  code_challenge: challenge,
  code_challenge_method: "S256",
  resource: prm.resource,
  scope: "read write",
  state: "check-1",
}))
  authorize.searchParams.set(k, v);

const cookie = await sessionCookie(port, "margaret@example.com");
{
  // Start without entries an assistant added in earlier runs (local only: sessionCookie refuses
  // any other database).
  const { pg, closeDb } = await import("../src/server/db");
  await pg()`delete from afterword.items where source = 'assistant' and plan_id in
    (select plan_id from afterword.members m join afterword.users u on u.id = m.user_id
     where u.email = 'margaret@example.com' and m.role = 'planner')`;
  await closeDb();
}
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--use-gl=angle", "--disable-gpu"],
});
let code = "";
try {
  for (const [label, width] of [
    ["phone", 390],
    ["desktop", 1280],
  ] as const) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 } });
    await ctx.addCookies([
      { ...cookie, domain: "localhost", path: "/", secure: true, httpOnly: true, sameSite: "Lax" },
    ]);
    const page = await ctx.newPage();
    // Afterword's answer to the form is a redirect to Claude: read where it points and stay here.
    let landed = "";
    await page.route("**/oauth/approve", async (route) => {
      const res = await route.fetch({ maxRedirects: 0 });
      landed = res.headers().location ?? "";
      await route.fulfill({ status: 200, contentType: "text/plain", body: "back at Claude" });
    });
    await page.goto(authorize.toString());
    await page.getByRole("heading", { name: "Connect Claude to Afterword?" }).waitFor();
    await page.screenshot({
      path: `${out}/connect-${label}.png`,
      fullPage: true,
      caret: "initial",
    });
    if (label === "phone") {
      await page.getByRole("button", { name: "Don't allow" }).click();
      await page.getByText("back at Claude").waitFor();
      if (new URL(landed).searchParams.get("error") !== "access_denied") {
        throw new Error(`Don't allow went back with ${landed}`);
      }
      step("phone: Don't allow sends Claude access_denied");
    } else {
      await page.getByRole("button", { name: "Allow", exact: true }).click();
      await page.getByText("back at Claude").waitFor();
      if (!landed.startsWith(CALLBACK)) throw new Error(`Allow went to ${landed}`);
      const back = new URL(landed);
      if (back.searchParams.get("state") !== "check-1") throw new Error("state didn't come back");
      code = back.searchParams.get("code") ?? "";
      step("desktop: Allow sends Claude a code, with its state");
    }
    await ctx.close();
  }
} finally {
  await browser.close();
}

// 3. The token exchange, form-encoded with PKCE, as Claude sends it.
const tokenRes = await fetch(as.token_endpoint, {
  method: "POST",
  headers: { "content-type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({
    grant_type: "authorization_code",
    code,
    code_verifier: verifier,
    client_id: CLAUDE,
    redirect_uri: CALLBACK,
    resource: prm.resource,
  }),
});
const tokens = await tokenRes.json();
if (!tokens.access_token || !tokens.refresh_token) {
  throw new Error(`token exchange answered ${tokenRes.status}`);
}
step(`token: ${tokens.token_type}, ${tokens.scope}, expires in ${tokens.expires_in}s`);

// 4. Tools over /mcp.
const client = new Client({ name: "connector-check", version: "1.0.0" });
await client.connect(
  new StreamableHTTPClientTransport(new URL(`${base}/mcp`), {
    requestInit: { headers: { authorization: `Bearer ${tokens.access_token}` } },
  }),
);
const tools = (await client.listTools()).tools.map((t) => t.name);
step(`tools: ${tools.join(", ")}`);
const answer = async (name: string, args: Record<string, unknown> = {}) => {
  const r = await client.callTool({ name, arguments: args });
  const text = (r.content as { text: string }[])[0]!.text;
  if (r.isError) throw new Error(`${name}: ${text}`);
  return JSON.parse(text);
};
const overview = await answer("plan_overview");
step(
  `plan_overview: ${overview.planner}, ${overview.essentials}, ${overview.missing.length} missing`,
);
const added = await answer("add_entries", {
  entries: [{ kind: "doctor", values: { name: "Dr. Connector Check", phone: "918-555-0100" } }],
});
if (!added.results[0].saved) throw new Error(`add_entries: ${added.results[0].reason}`);
step(`add_entries: saved ${added.results[0].title}, needs checking, ${added.results[0].link}`);
const read = await answer("get_entry", { entry_id: added.results[0].entry_id });
step(
  `get_entry: ${read.fields.map((f: { label: string; value: string }) => `${f.label}: ${f.value}`).join("; ")}`,
);
const found = await answer("find_entries", { words: "Connector Check" });
if (!found.entries.some((e: { entry_id: string }) => e.entry_id === added.results[0].entry_id)) {
  throw new Error("find_entries didn't find what was just added");
}
step(`find_entries: ${found.total} found, matched ${found.entries[0].matched}`);
const who = await answer("who_receives");
if (JSON.stringify(who).includes("@")) throw new Error("who_receives showed an address");
step(
  `who_receives: ${who.after_death.everyone_in_the_circle.length} to everyone, ${who.after_death.reaches_nobody.length} to nobody`,
);
const prompts = (await client.listPrompts()).prompts.map((x) => x.name);
if (!prompts.includes("work_on_my_plan")) throw new Error(`prompts: ${prompts.join(", ")}`);
step(`prompts: ${prompts.join(", ")}`);
await client.close();

// 5. Margaret finds what Claude added on her contents page, and says it's right.
const b2 = await chromium.launch({
  args: ["--use-angle=swiftshader", "--use-gl=angle", "--disable-gpu"],
});
try {
  for (const [label, width] of [
    ["phone", 390],
    ["desktop", 1280],
  ] as const) {
    const ctx = await b2.newContext({ viewport: { width, height: 900 } });
    await ctx.addCookies([
      { ...cookie, domain: "localhost", path: "/", secure: true, httpOnly: true, sameSite: "Lax" },
    ]);
    const page = await ctx.newPage();
    const problems: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error") problems.push(m.text().slice(0, 300));
    });
    await page.goto(`${base}/plan/${overview.plan_id}`);
    const link = page.getByRole("link", { name: "Dr. Connector Check" });
    if (label === "phone") {
      await link.waitFor();
      await page.screenshot({
        path: `${out}/checking-contents-${label}.png`,
        fullPage: true,
        caret: "initial",
      });
      await link.click();
      await page.getByText("Claude added this, and nobody has checked it yet.").waitFor();
      await page.screenshot({
        path: `${out}/checking-entry-${label}.png`,
        fullPage: true,
        caret: "initial",
      });
      await page.getByRole("button", { name: "It's right" }).click();
      await page.getByText("Thank you. It's checked.").waitFor();
      if (await page.getByText("This needs checking").count())
        throw new Error("still needs checking");
      step(`${label}: Margaret found Claude's entry on her contents page and checked it`);
    } else {
      await page.getByRole("heading", { name: "Contents" }).waitFor();
      if (await link.count())
        throw new Error("a checked entry is still listed as needing checking");
      step(`${label}: once checked, it's no longer listed`);
    }
    if (problems.length) throw new Error(`the pages logged problems:\n${problems.join("\n")}`);
    await ctx.close();
  }
} finally {
  await b2.close();
}
console.log("connector check passed");
