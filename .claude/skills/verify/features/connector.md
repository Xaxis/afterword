# Claude and ChatGPT

A person connects Claude or ChatGPT to their plans; it can read what they can read, and add or
change entries that then wait to be checked. It can never reach the circle, sharing, the release,
deleting or sending.

<!-- covers: api:* /mcp, page:/oauth/authorize, api:* /oauth/*, api:* /.well-known/oauth-* -->

## Sub-features

- discovery: `/mcp` without a token answers 401 with `resource_metadata`; protected-resource and
  authorization-server metadata (CIMD supported, `none` auth, PKCE S256 only).
- registration: CIMD clients pinned in `server/auth/oauth.ts` (Claude, Claude Code, ChatGPT), and
  DCR at `/oauth/register` for others (allow-listed redirects only).
- consent (`/oauth/authorize`): fresh sign-in; names the assistant by where the answer goes; says
  what it can and can never do; "Also add things and change them" (on by default, and only shown
  when the assistant asked for write: a grant never exceeds what was asked); Allow or Don't allow;
  the person is emailed that it connected.
- tokens (`/oauth/token`): code with PKCE, then rotating refresh tokens; access lasts an hour.
- tools (`/mcp`, POST only, stateless JSON): `list_plans`, `plan_overview`, `entry_kinds`,
  `list_entries`, `get_entry`, and with write `add_entries` and `change_entry`. Writes are saved as
  needs checking with source `assistant`; secrets and unknown field keys are refused by name.
  Reads are logged as `assistant.read` (tool name only).
- disconnect: Settings, "Claude and ChatGPT", Disconnect.

## How to reach it

- From Claude or ChatGPT: add a custom connector with `https://afterword.diy/mcp`
  (`/assistants` explains it). Locally: `scripts/connector-check.ts` plays Claude.

## How to check it

Static: `test/mcp.test.ts` (401 and 405 and 403 at the door, read-only scope lists only reads, no
tool reaches the circle/sharing/release/delete, drafts and secrets and unknown fields, sharing
untouched, never a sign of life, other plans unreachable, trusted contacts read-only, a death
release blocks writes, only a person checks an entry).

Runtime (from `apps/web`):

```sh
~/.claude/claude-core/bin/heavy pnpm exec tsx --env-file=../../.env scripts/connector-check.ts $PORT
# The address people paste: /assistants and Settings (#assistant) show it in a field with a Copy
# button (components/CopyField.tsx). Passes when it prints "copy check passed": at phone width,
# Copy puts exactly the resource from /.well-known/oauth-protected-resource/mcp on the clipboard.
~/.claude/claude-core/bin/heavy pnpm exec tsx --env-file=../../.env scripts/copy-check.ts $PORT
curl -si -X POST localhost:$PORT/mcp -d '{}' | grep -i www-authenticate
curl -s localhost:$PORT/.well-known/oauth-authorization-server | python3 -m json.tool | head -20
```

Proves it when: connector-check prints `connector check passed` (discovery from the 401; the
consent page in Chromium; Don't allow returns `access_denied`; Allow returns a code with its
state; the form-encoded PKCE exchange gives read and write tokens; the SDK client lists 7 tools;
`plan_overview`, `add_entries` and `get_entry` work; Margaret finds and checks the entry); the 401
names `resource_metadata="http://localhost:$PORT/.well-known/oauth-protected-resource/mcp"`.

## Gotchas

- Playwright doesn't route a redirect to another site: connector-check reads `/oauth/approve`'s
  `location` header itself, so nothing is sent to claude.ai. Keep it that way.
- The SDK is `@modelcontextprotocol/sdk` 1.32.2, which speaks 2025-11-25 (what Overhead runs with
  Claude in production). The 2026-07-28 revision (stateless `server/discover`) needs SDK v2;
  docs/research/04-mcp.md, section 8.
- A real Claude connection can only be checked once `afterword.diy` resolves (its metadata names
  that origin).
- Never add a tool for sharing, the circle, the release, deleting or sending: those have no scope,
  on purpose (docs/research/04-mcp.md, section 6.2).
