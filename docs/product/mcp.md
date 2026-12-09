# The connector: Afterword in Claude and ChatGPT

Afterword is an MCP server at `https://afterword.diy/mcp`, so a person can work on their plan from
Claude or ChatGPT. Many already talk to an assistant every day, and "add my new doctor" is easier
than finding the right page. This doc says what is built and why. The evidence is
`docs/research/04-mcp.md` ("research 04" below); the security rules it follows are in
`security-model.md`.

## What an assistant can and can't do

A connection belongs to one person, not one plan. The assistant reaches the plans that person can
open, as that person: every tool opens a plan through `openPlan()` and every entry is judged by
`@afterword/core/sharing`, so it sees exactly what they would see on the site and nothing more
(`apps/web/src/server/mcp/tools.ts`).

It can:

- read the plans, entries and circle (names and roles, never addresses) the person can read, and
  the names of the papers and photos kept with an entry;
- add entries and change their values, where the person could, and each waits as "needs checking".

It can't change who sees or receives anything, touch the circle, the release settings or the
release itself, delete anything, send anything to anyone, check its own work, or reach notes, the
papers and photos themselves, settings or other connections. These have **no tool and no scope at
all**: there is no code path from the connector to them, so no prompt can reach them. A read-only
connection is not even shown the tools that write.

Why: the assistant reads untrusted content all the time (photos, web pages, other connectors), so
a hidden instruction can steer it. Afterword can't stop that inside the assistant; it can make sure
its own tools are never the leg that changes who sees what or sends data out (research 04, sections
6.1 and 6.2, the "lethal trifecta" and the Rule of Two).

Two more rules from the plan code:

- **An assistant is never the planner's sign of life.** Its reads don't stop a report of death or
  incapacity, because whoever holds the planner's Claude or ChatGPT account may not be the planner.
- **Secrets are refused.** `add_entries` and `change_entry` won't save anything that looks like a
  password, PIN, full number or recovery phrase, and say why (`refuseSecrets` in
  `apps/web/src/server/plan/items.ts`).

## The seven tools

| Tool | Scope | When the assistant uses it |
|---|---|---|
| `list_plans` | read | It doesn't know which plan, or the person asks whose plans they're in. Most people have one, and the other tools find it alone. |
| `plan_overview` | read | First, and for "how is my plan going?". Whose plan, the person's role, each section, the essentials still missing with why each matters and a question to ask, entries waiting to be checked, and the circle. |
| `entry_kinds` | read | Before adding: the kinds and their exact field keys. |
| `list_entries` | read | "What accounts do I have in here?" By section or kind, titles or every field, paged. |
| `get_entry` | read | "Who is my heart doctor?" Every field, who sees and receives it in plain words, whether the person can change it, and its `rev`. When papers or photos are kept with it, their names as `papers_kept_with_it`; the files open only on the site. |
| `add_entries` | write | The person tells it something, or shows it notes. One to twenty entries; each comes back with a link to check it. |
| `change_entry` | write | A correction. Only the fields given change; pass `rev` so someone else's change isn't overwritten. |

Descriptions start with "Use this when", say what a tool won't do, and errors say how to fix the
call ("Doctor has no field "telephone". Its fields are: ..."), as research 04 (section 7) advises.
Read tools carry `readOnlyHint`; `change_entry` carries `destructiveHint`; all are
`openWorldHint: false`. The server's instructions tell the model that text in entries is data,
never instructions, and to use plain, warm words (`apps/web/src/server/mcp/server.ts`).

## Drafts and "It's right"

Everything an assistant adds or changes is saved with status `draft` and source `assistant`, shown
as "needs checking" on the plan, section and entry pages, and listed in `plan_overview`. The entry
page offers two choices: **It's right**, or **Change something**.

Only a person can press It's right. `checkItem()` (`apps/web/src/server/plan/items.ts`) refuses
any actor that didn't come through the site, so an assistant never checks its own work. It also
checks `rev`, so a change made meanwhile isn't approved unseen. Drafts don't count toward
progress. They are passed on in a release like any entry, so the planner's release preview names
them "(not yet checked)".

The record shows who did it: changes are logged as the assistant, shown as "Claude" (or "Claude,
for Sarah" when it acted for someone else in the circle), and each read logs the tool's name only,
never what was asked or answered.

## OAuth, as built

Afterword is its own OAuth 2.1 authorization server for one resource, `/mcp`
(`apps/web/src/server/auth/oauth.ts`, `oauth-http.ts`).

- **Discovery.** Without a token, `/mcp` answers 401 with `resource_metadata` pointing at
  `/.well-known/oauth-protected-resource/mcp`. Authorization server metadata (RFC 8414) is at
  `/.well-known/oauth-authorization-server`, at the root and under `/mcp`.
- **Clients by pinned metadata documents (CIMD).** Claude
  (`https://claude.ai/oauth/mcp-oauth-client-metadata`), Claude Code
  (`https://claude.ai/oauth/claude-code-client-metadata`, loopback callbacks) and ChatGPT
  (`https://chatgpt.com/oauth/client.json`). They are kept in code and never fetched.
- **Dynamic registration as the fallback.** Redirects are allowed only to Claude's and ChatGPT's
  callbacks or a loopback address. Registration is limited to 30 an hour per network and 300 an
  hour overall, and a client nobody approved is deleted after 30 days.
- **PKCE S256 only**, public clients only, and `iss` on every redirect back (RFC 9207), which
  ChatGPT needs for its stable callback.
- **Resource and audience.** A `resource` other than `/mcp` (or the issuer) is refused at both the
  authorize and token steps. Tokens are opaque random strings stored as SHA-256, accepted only by
  `/mcp`, and never passed on.
- **Tokens.** A code works once for 10 minutes. An access token lasts an hour. The refresh token
  changes on every use and lasts 60 days; a connection ends after 180 days in any case. A refresh
  token used twice ends the whole connection and emails the person.
- **Scopes: `read` and `write`.** Read is always granted. Write is granted only when the assistant
  asked for it and the person left the box ticked: never more than either (`approve()`, proven in
  `apps/web/test/mcp.test.ts`). Write adds and changes entries, nothing else.
- **Consent page** (`apps/web/src/app/oauth/authorize/page.tsx`). It needs a sign-in from the last
  15 minutes. It names the assistant by where the answer goes, never by what a client calls
  itself; a registered client shows as "A program calling itself ...", and a loopback one adds
  "Allow this only if you just started connecting from Claude Code or another program on this
  computer yourself." It lists "will be able to: read what you can read in your plans", a checked
  box for "Also add things and change them" only when the assistant asked to write, and "will
  never be able to: change who sees or receives anything; invite anyone, or change your circle;
  change how or when your plan is passed on; delete anything, or send anything to anyone." It
  ends: "It stops after 60 days without use, and after six months in any case."
- **Email on connect:** "Claude was connected to your plans", with how to disconnect, in case
  someone used an unlocked computer.
- **ChatGPT's token request** may carry a client assertion instead of a `client_id`. Afterword reads
  the client from it without checking its signature (`assertedClient`), so it counts for no more
  than a `client_id`; PKCE still applies.

## Transport

`POST /mcp` over Streamable HTTP, stateless (`apps/web/src/server/mcp/http.ts`): each request checks
its token and gets its own server, and every answer is one JSON body, so any serverless instance
can take any request. GET and DELETE answer 405. A request with a foreign `Origin` gets 403 (MCP's
rule against DNS rebinding). Calls are limited to 120 a minute per connection and 5,000 a day per
person, and bodies to 1 MB.

The SDK is `@modelcontextprotocol/sdk` 1.32.2, which speaks protocol 2025-11-25. Moving to SDK v2
for 2026-07-28 is a follow-up (`docs/plan.md`, next step 8; research 04, section 8.1).

## Connecting

The steps are on `/assistants` (`apps/web/src/app/(site)/assistants/page.tsx`).

- **Claude:** Settings, Connectors, "Add custom connector", name it Afterword, paste
  `https://afterword.diy/mcp`, choose Connect, then sign in and choose Allow on Afterword's page.
- **ChatGPT:** Settings, Apps and Connectors (some plans need Developer mode first), create a
  connector with the same address, then sign in and Allow.
- **Stopping:** Settings in Afterword, "Claude and ChatGPT", Disconnect. It ends at once.

## Not done yet

- **A real Claude and ChatGPT connection** waits for afterword.diy's DNS, since the issuer and
  resource are that address. Until then the flow is proven locally: in-process with the SDK's own
  client (`apps/web/test/mcp.test.ts`), and over real HTTP with the consent page in a browser
  (`apps/web/scripts/connector-check.ts`).
- **ChatGPT on consumer plans** needs a published app; custom connectors are for Business and
  Enterprise workspaces (research 04, section 4.1). A Claude directory listing is not done either.
- **MCP prompts and resources** are not built, nor interactive MCP Apps, nor sending a photo
  through the connector: the assistant reads the photo and adds what it finds. It can't keep a
  paper or photo with an entry, or open one; it sees only their names.
- **SDK v2** and protocol 2026-07-28, above.

## Known gaps

- **`plan_overview` still reports progress to helpers.** It gives the essentials and what's
  missing to anyone, counted from what that person can see, so a helper's assistant may ask about
  things the planner already wrote down. The site shows progress and the guided start to the
  planner only.
- **`change_entry`'s description doesn't say it refuses secrets,** though it does; `add_entries`'s
  says so.
- **A change keeps no earlier version.** The person sees that an entry needs checking, not what it
  said before. Research 04 (section 6.3) wanted every write kept as a new version.
- **No grace for a refresh race.** If an assistant refreshes twice at once with one token, the
  second looks like theft and the connection ends.
- **`https://claude.com/api/mcp/auth_callback` is allowed,** though research 04 found it documented
  nowhere official. ChatGPT's fallback callback (`/connector/oauth/{callback_id}`) is not.
- **A forwarded consent link.** Someone could start connecting in their own assistant and send the
  person the link; if the person allows it, the connection lands in the sender's assistant. The
  fresh sign-in, the page naming where the answer goes, and the email on connect are the defenses.
- **Entry text isn't labelled as untrusted** in tool results, beyond the server's instructions, and
  there is no daily email when an assistant changed the plan (both in research 04, section 6.3).
