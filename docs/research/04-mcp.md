# 04. MCP: connecting Afterword to Claude and ChatGPT

Research date: 2026-12-09. Every claim links to the page it came from. All pages were read on that date. Where a page shows its own date or version, it is given inline. Where official pages disagree, both are quoted.

## Short answer

- The current MCP revision is **2026-07-28**. It made the protocol stateless and deprecated Dynamic Client Registration in favor of Client ID Metadata Documents ([changelog](https://modelcontextprotocol.io/specification/2026-07-28/changelog)). The next revision is planned for 2027-03-30 ([release cycle](https://blog.modelcontextprotocol.io/posts/mcp-release-cycle/)).
- Afterword should run **one Streamable HTTP endpoint** that serves both 2026-07-28 and older clients, behind **OAuth 2.1** with PKCE, resource indicators and audience checks.
- **Support both CIMD and DCR.** Both assistants prefer CIMD and both can use DCR ([Claude](https://claude.com/docs/connectors/building/authentication.md), [ChatGPT](https://developers.openai.com/apps-sdk/build/auth)).
- **Claude** takes custom connectors on every plan, Free limited to one ([help](https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp)). The callback is `https://claude.ai/api/mcp/auth_callback` ([auth docs](https://claude.com/docs/connectors/building/authentication.md)).
- **ChatGPT** takes custom servers only on Business and Enterprise/Edu, web only ([help](https://help.openai.com/en/articles/12584461-developer-mode-and-mcp-apps-in-chatgpt)). Consumer users need our **published plugin**. The callback is `https://chatgpt.com/connector_platform_oauth_redirect` when we return `iss`, else a per-connection URL ([auth docs](https://developers.openai.com/apps-sdk/build/auth)).
- **Photos:** let the assistant read the photo and call structured write tools. Offer a sign-in-protected upload link to keep originals. Native file handoff exists only for ChatGPT plugins and Claude directory listings (section 5).
- **Safety:** the assistant can read, add and edit plan content. It can never change release settings or trusted contacts, delete, send, or read secrets. Those tools do not exist on the MCP server (section 6).

## 1. The MCP specification today

### 1.1 Which revision is current

"The **current** protocol version is 2026-07-28" ([versioning](https://modelcontextprotocol.io/specification/versioning)). The two before it are [2025-11-25](https://modelcontextprotocol.io/specification/2025-11-25) and 2025-06-18. The [release post](https://blog.modelcontextprotocol.io/posts/2026-07-28/) calls its headline "a stateless protocol core."

### 1.2 What changed in 2026-07-28

From the [official changelog](https://modelcontextprotocol.io/specification/2026-07-28/changelog):

- **No sessions.** The `Mcp-Session-Id` header is gone. "Servers that need cross-call state use explicit, server-minted handles passed as ordinary tool arguments" (SEP-2567).
- **No handshake.** `initialize` is removed. Every request carries its protocol version and client capabilities in `_meta`. Servers MUST implement `server/discover` (SEP-2575).
- **Multi Round-Trip Requests (MRTR).** Server-initiated requests (elicitation, sampling, roots) become an `InputRequiredResult`; the client retries the call with `inputResponses` (SEP-2322). Every result now has a `resultType`.
- **Transport changes.** `Mcp-Method` and `Mcp-Name` headers are required (SEP-2243). SSE resumability is gone. `subscriptions/listen` replaces the GET stream.
- **Cache hints** (`ttlMs`, `cacheScope`) on list results, and tools SHOULD come back in a stable order.
- **Auth hardening.** Authorization servers SHOULD send `iss` (RFC 9207) and clients MUST check it. Client credentials are bound to the issuer that minted them.
- **Deprecated** but working for at least twelve months ([registry](https://modelcontextprotocol.io/specification/2026-07-28/deprecated)): Roots, Sampling, Logging, the old HTTP+SSE transport, and **Dynamic Client Registration**.
- **Tasks** and **MCP Apps** are now extensions outside the core ([spec index](https://modelcontextprotocol.io/specification/latest)).

### 1.3 What changed in 2025-11-25

The [2025-11-25 changelog](https://modelcontextprotocol.io/specification/2025-11-25/changelog) added **icons** (SEP-973), **URL mode elicitation** (SEP-1036), tool name guidance (SEP-986), incremental scope consent through `WWW-Authenticate` (SEP-835), OpenID Connect discovery, experimental tasks, and **Client ID Metadata Documents** "as a recommended client registration mechanism" (SEP-991). It also said input validation errors go back as tool execution errors so the model can fix them (SEP-1303), and that a bad `Origin` header gets HTTP 403.

### 1.4 Old and new clients at once

Clients will not all move to 2026-07-28 at once. The spec defines a **dual-era** server that answers both. "A request carrying modern per-request `_meta` is served statelessly according to this revision. An `initialize` request selects legacy semantics" ([versioning and compatibility](https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning)). A modern-only server breaks legacy clients: "Legacy clients have no fall-forward mechanism." Afterword should be dual-era until both assistants are confirmed modern.

### 1.5 Transport

**Streamable HTTP** is the only transport to build. Under 2026-07-28 the server "MUST provide a single HTTP endpoint path … that supports POST," and "Every JSON-RPC message sent from the client MUST be a new HTTP POST." The server answers with `application/json` or a per-request `text/event-stream`. GET and DELETE on the endpoint SHOULD get `405`. The server "MUST validate the `Origin` header" and return 403 if it is invalid ([Streamable HTTP](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http)). The old **HTTP+SSE** transport has been deprecated since 2025-03-26 and is now formally Deprecated ([registry](https://modelcontextprotocol.io/specification/2026-07-28/deprecated)). Claude still accepts it but calls it "being deprecated" ([Claude building overview](https://claude.com/docs/connectors/building)). Statelessness suits Vercel: "Any request can now land on any server instance" without shared storage ([release post](https://blog.modelcontextprotocol.io/posts/2026-07-28/)).

### 1.6 Server features, and which ones Afterword should use

| Feature | What it is | Use in Afterword? |
| --- | --- | --- |
| **Tools** | Model-called functions with `name`, `title`, `description`, `icons`, `inputSchema`, optional `outputSchema` and `annotations` ([tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)). | Yes. The core of the integration. |
| **Annotations** | `readOnlyHint` (default false), `destructiveHint` (default true), `idempotentHint` (default false), `openWorldHint` (default true). Hints only: "Clients should never make tool use decisions based on `ToolAnnotations` received from untrusted servers" ([schema](https://modelcontextprotocol.io/specification/2026-07-28/schema)). | Yes, set explicitly on every tool. Both directories require them. |
| **outputSchema / structuredContent** | With an `outputSchema`, "Servers **MUST** provide structured results that conform to this schema," and SHOULD also send the JSON as text ([tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)). | Yes. Text summary for the model, IDs in `structuredContent`. |
| **Resource links** | A tool result item `{ "type": "resource_link", "uri", "name", "mimeType" }`. | Sparingly, to point at a letter without inlining it. |
| **Resources** | Application-driven data identified by URI ([resources](https://modelcontextprotocol.io/specification/2026-07-28/server/resources)). | Low value. No ChatGPT page covers them outside MCP Apps; tools do the same job in both. |
| **Prompts** | User-controlled templates, often shown as slash commands ([prompts](https://modelcontextprotocol.io/specification/2026-07-28/server/prompts)). | Cheap to add: "Review my plan", "What's missing?", "Write a letter". Claude supports them. |
| **Elicitation** | Form or URL requests delivered as `InputRequiredResult`. Form mode must not collect secrets. URL mode must not use a "pre-authenticated" URL, and the server "MUST verify the identity of the user who opens the URL" ([elicitation](https://modelcontextprotocol.io/specification/2026-07-28/client/elicitation)). | Later, for short choices. Claude allows about 90 seconds to answer (section 3.5). |
| **Sampling** | Server asks the client's model to generate. Deprecated; Claude does not support it. | No. |
| **Icons** | `Icon { src, mimeType?, sizes?, theme? }` on the server, tools, resources and prompts. Renderers "MUST support" PNG and JPEG ([SEP-973](https://modelcontextprotocol.io/seps/973-expose-additional-metadata-for-implementations-res)). | Yes. One PNG icon, light and dark. |
| **Tasks** | Long-running operations, now the `io.modelcontextprotocol/tasks` extension. | No. Nothing we do runs long. |

### 1.7 MCP Apps (interactive UI)

**MCP Apps** is SEP-1865, identified as `io.modelcontextprotocol/ui`, marked "Stable (2026-01-26)" ([MCP Apps spec](https://modelcontextprotocol.io/extensions/apps); [extensions overview](https://modelcontextprotocol.io/extensions/overview)). A tool's `_meta.ui.resourceUri` points to a `ui://` resource of type `text/html;profile=mcp-app`. The host renders it in a sandboxed iframe on a separate origin, under a CSP that blocks anything not declared, and talks to it over postMessage JSON-RPC. The [client matrix](https://modelcontextprotocol.io/extensions/client-matrix) shows support in Claude web and Desktop, ChatGPT, VS Code Copilot and others. The **OpenAI Apps SDK** widgets came first and shaped it; ChatGPT now "implements the open MCP Apps standard" and keeps `openai/outputTemplate` and `window.openai` as compatibility extras ([MCP Apps in ChatGPT](https://developers.openai.com/apps-sdk/mcp-apps-in-chatgpt/)). The stable spec predates 2026-07-28, and its draft still assumes the `initialize` handshake.

**Worth it for Afterword?** Not for version one. All four example requests work as text, and a UI doubles the review surface in both directories. Two later uses are worth a spike: a plan progress card, and an in-chat photo picker using ChatGPT's `window.openai.selectFiles`.

## 2. Authorization for a remote server

All of this is from the [2026-07-28 authorization spec](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization) and its subpages. The MCP server is an OAuth 2.1 **resource server**; Claude and ChatGPT are OAuth **clients**; an **authorization server** (AS), in our app or separate, issues tokens. The base is the [OAuth 2.1 draft](https://datatracker.ietf.org/doc/html/draft-ietf-oauth-v2-1-13) (draft 13, 28 May 2025).

### 2.1 Discovery: three documents

1. **Protected Resource Metadata (PRM), [RFC 9728](https://datatracker.ietf.org/doc/html/rfc9728).** "MCP servers **MUST** implement OAuth 2.0 Protected Resource Metadata," listing at least one `authorization_servers` entry ([AS discovery](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/authorization-server-discovery)). For `https://example.com/public/mcp` the document lives at `https://example.com/.well-known/oauth-protected-resource/public/mcp`, with the root path as fallback. Its `resource` value must match the URL the client used.
2. **`WWW-Authenticate` on 401.** Servers MUST offer either this header or the well-known URI; clients prefer the header's `resource_metadata`. Example from the spec:
   `WWW-Authenticate: Bearer resource_metadata="https://mcp.example.com/.well-known/oauth-protected-resource", scope="files:read"`
3. **Authorization Server Metadata, [RFC 8414](https://datatracker.ietf.org/doc/html/rfc8414)**, or OpenID Connect Discovery. The AS MUST provide one; clients MUST try both. For an issuer with no path, clients try `/.well-known/oauth-authorization-server` then `/.well-known/openid-configuration`. The `issuer` in the document MUST equal the issuer used to build the URL ([AS discovery](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/authorization-server-discovery)).

Ship all three so either discovery path works.

### 2.2 Client registration: CIMD, pre-registration, DCR

There are three ways for a client to get a `client_id` ([client registration](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/client-registration)). Clients that support all three SHOULD try them in this order:

1. Pre-registered client details, if the client has them.
2. **Client ID Metadata Documents (CIMD)**, if the AS metadata says `"client_id_metadata_document_supported": true`.
3. **Dynamic Client Registration (DCR, [RFC 7591](https://datatracker.ietf.org/doc/html/rfc7591))**, if the AS metadata has a `registration_endpoint`.
4. Ask the user to type client details.

With **CIMD**, the `client_id` is an HTTPS URL, such as `https://app.example.com/oauth/client-metadata.json`. The AS fetches that JSON, MUST check that its `client_id` equals the URL, MUST check the request's `redirect_uri` against its `redirect_uris`, and SHOULD cache it per HTTP headers. The IETF draft is at [-03, 2 November 2026](https://datatracker.ietf.org/doc/draft-ietf-oauth-client-id-metadata-document/), still a working group draft; MCP cites -00.

**Status:** 2025-11-25 made CIMD the recommended mechanism. 2026-07-28 **deprecated DCR**: "New implementations should use Client ID Metadata Documents instead. This option remains available for backwards compatibility" ([client registration](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/client-registration)). Neither is strictly required of servers. What matters is what Claude and ChatGPT send (sections 3 and 4).

Fetching a URL a stranger chose is an SSRF risk, so block private IP ranges ([security best practices, SSRF](https://modelcontextprotocol.io/docs/tutorials/security/security_best_practices)). An AS MAY keep an allowlist of trusted CIMD domains ([security considerations](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/security-considerations)). For Afterword: `claude.ai` and `chatgpt.com`.

### 2.3 PKCE, resource indicators, audience

- **PKCE S256.** "MCP clients **MUST** implement PKCE" and MUST use `S256` when they can. If the AS metadata lacks `code_challenge_methods_supported`, clients "**MUST** refuse to proceed" ([security considerations](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/security-considerations)). Our AS must advertise `["S256"]`.
- **Resource indicators, [RFC 8707](https://www.rfc-editor.org/rfc/rfc8707.html).** Clients MUST send `resource=<canonical MCP URL>` on both the authorization and the token request, "regardless of whether authorization servers support it" ([authorization](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization)). The canonical URI has no trailing slash and no fragment, e.g. `https://mcp.example.com/mcp`.
- **Audience validation.** "MCP servers **MUST** validate that access tokens were issued specifically for them as the intended audience." Invalid or expired tokens get HTTP 401.
- **No token passthrough.** "The MCP server **MUST NOT** pass through the token it received from the MCP client" to any upstream API ([security considerations](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/security-considerations)). Tokens go in the `Authorization: Bearer` header on every request, never in the query string.
- **Issuer check.** New in 2026-07-28: the AS SHOULD return `iss` in the authorization response ([RFC 9207](https://datatracker.ietf.org/doc/html/rfc9207)) and set `authorization_response_iss_parameter_supported: true`. A later revision is expected to make it MUST, so emit it now.

### 2.4 Scopes and step-up

- The server SHOULD put a `scope` parameter in the 401 `WWW-Authenticate` header. Clients use that first, else everything in `scopes_supported` ([scope selection](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization)).
- `scopes_supported` "is intended to represent the minimal set of scopes necessary for basic functionality," with more requested later through step-up.
- **Step-up.** When a token lacks a scope at runtime, the server SHOULD reply `HTTP 403` with `WWW-Authenticate: Bearer error="insufficient_scope", scope="...", resource_metadata="..."`. It SHOULD name all needed scopes in one challenge. The client re-authorizes with the union of old and new scopes.
- `tools/list` MAY vary by the scopes on the token ([tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)). That lets a read-only grant see only read tools.
- Servers SHOULD NOT put `offline_access` in `scopes_supported` or the challenge. Refresh tokens are the AS's call.

### 2.5 Refresh tokens

"For public clients, authorization servers **MUST** rotate refresh tokens" ([security considerations](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/security-considerations)). OAuth 2.1 section 4.3.1 allows sender-constrained tokens as the alternative, but rotation is the practical choice ([OAuth 2.1 draft 13](https://datatracker.ietf.org/doc/html/draft-ietf-oauth-v2-1-13)). Access tokens SHOULD be short-lived. Clients MUST NOT assume a refresh token will be issued ([authorization, Refresh Tokens](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization)).

## 3. What Claude needs today

Anthropic's connector developer docs are at [claude.com/docs/connectors](https://claude.com/docs/connectors/overview). Those pages show no dates; all were read on 2026-12-09. Help center articles show "Updated" labels, noted where useful.

### 3.1 Where users add it, and which plans

- **Path.** In claude.ai: **Customize > Connectors**, then **+ Add**, then **Add custom connector** ([getting started with custom connectors](https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp), "Updated this week"). The direct page is `https://claude.ai/customize/connectors`. The user pastes the server URL, then **Continue**, **Add**, **Connect** ([add an unlisted connector](https://claude.com/docs/connectors/custom/add-unlisted.md)).
- **Prefilled link.** We can link users straight to the dialog: `https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=NAME&connectorUrl=ENCODED_URL` ([directory vs custom](https://claude.com/docs/connectors/building/directory-vs-custom.md)). For older users this is the best path: one button on afterword.diy.
- **Dialog options.** Under advanced settings the OAuth client can be "Claude's OAuth client (CIMD)", "Automatic registration (DCR)", or "Your own OAuth client" (client ID, optional secret) ([add an unlisted connector](https://claude.com/docs/connectors/custom/add-unlisted.md)).
- **Plans.** "Custom connectors using remote MCP are available on Claude, Cowork, and Claude Desktop for users on Free, Pro, Max, Ultra, Team, and Enterprise plans. Free users are limited to one custom connector" ([getting started](https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp)). On Team and Enterprise an Owner adds it under **Organization settings > Connectors**, then members click **Connect**.
- **Mobile.** Installing connectors on mobile "is currently in beta," and web and Desktop "remain the primary path." A connector added on web or Desktop works on iOS and Android at next login ([use connectors](https://support.claude.com/en/articles/11176164-use-connectors-to-extend-claude-s-capabilities), "Updated yesterday"). Plan for setup on a computer, use anywhere.

### 3.2 OAuth: callback, registration, tokens

From [Authentication for connectors](https://claude.com/docs/connectors/building/authentication.md):

- **Callback URL.** "For the hosted Claude apps, which are claude.ai on the web, Desktop, mobile, and Cowork, register exactly this redirect URI: `https://claude.ai/api/mcp/auth_callback`." No official page mentions a `claude.com/api/mcp/auth_callback` variant. Claude's own CIMD document lists only the claude.ai one. Claude Code uses loopback redirects (`http://localhost:<port>/callback`, `http://127.0.0.1:<port>/callback`) that must match with the port ignored.
- **Registration.** Custom connectors support **DCR** (`oauth_dcr`) and **CIMD** (`oauth_cimd`) by default, plus a client ID the user types in. Claude uses CIMD "only when your authorization server metadata advertises both `"client_id_metadata_document_supported": true` and `"none"` in `token_endpoint_auth_methods_supported`, and otherwise falls back to DCR."
- **Claude's CIMD client ID** is `https://claude.ai/oauth/mcp-oauth-client-metadata` ([enterprise managed auth](https://claude.com/docs/connectors/building/enterprise-managed-auth.md); the live document lists `token_endpoint_auth_method: none` and the claude.ai callback).
- **Why prefer CIMD:** "DCR causes Claude to register a new client on every fresh connection, which can result in very large numbers of registered clients on your authorization server."
- **Discovery.** Claude needs a `401` with `WWW-Authenticate: Bearer resource_metadata="..."`. The PRM `resource` "must equal the URL as the user enters it in Claude." Claude uses only the **first** `authorization_servers` entry.
- **PKCE and scopes.** Claude always sends S256. It requests the `scope` from the 401 challenge, else `scopes_supported`, and appends `offline_access` if the AS lists it.
- **Refresh.** "Claude refreshes tokens reactively on a `401` response, and proactively up to five minutes before the stored expiry." Return `invalid_grant` for a dead refresh token, rotate refresh tokens, and accept form-encoded token requests. OAuth endpoints get 10 seconds; refresh gets 30.
- **Spec versions.** "Claude follows the 2025-03-26, 2025-06-18, and 2025-11-25 authorization specifications" ([building overview](https://claude.com/docs/connectors/building)). For the protocol itself, Claude probes `server/discover`: "Answer within a second or two and list `2026-07-28` in `supportedVersions`. Otherwise, Claude uses `initialize`" ([elicitation](https://claude.com/docs/connectors/building/elicitation.md)). Serve both eras.
- **Transport.** "Use Streamable HTTP… Claude also supports the legacy HTTP+SSE transport, which is being deprecated" ([building overview](https://claude.com/docs/connectors/building)). Do not redirect the MCP URL: "Claude drops the `Authorization` header on the redirect" ([troubleshooting](https://claude.com/docs/connectors/building/troubleshooting.md)).

### 3.3 Network and limits

- **Egress IPs.** The [IP address page](https://platform.claude.com/docs/en/api/ip-addresses) lists outbound IPv4 `160.79.104.0/21` and `153.61.208.0/20` for MCP tool calls; the [auth page](https://claude.com/docs/connectors/building/authentication.md) lists only `160.79.104.0/21`. Connectors are IPv4-only and need public IPs on port 443 ([troubleshooting](https://claude.com/docs/connectors/building/troubleshooting.md)). Afterword should **not** IP-allowlist: ChatGPT comes from elsewhere, and OAuth already gates access. Use the ranges to tag logs.
- **Sizes and time.** About 150,000 characters per tool result and 240 seconds per tool call in claude.ai and Desktop ([building overview](https://claude.com/docs/connectors/building)). Tool names 64 characters or fewer ([review criteria](https://claude.com/docs/connectors/building/review-criteria.md)). No cap on tool count was found; the help center suggests "On demand" loading for "Large connector libraries (10 or more)" ([manage tool access](https://support.claude.com/en/articles/13730515-manage-claude-s-tool-access)).
- **Supported features:** tools, prompts and resources, but not resource subscriptions or sampling ([building overview](https://claude.com/docs/connectors/building)).

### 3.4 Tool confirmation in Claude

- Users see "**Allow once**" or "**Always allow**." Per-tool settings are "**Always allow**, **Needs approval**, or **Blocked**" ([getting started](https://claude.com/docs/connectors/getting-started.md)).
- "Read-only tools can run without per-call confirmation, and destructive tools can require it. Whether they do can depend on the user's settings, the organization's settings, and the conversation's permission setting" ([review criteria](https://claude.com/docs/connectors/building/review-criteria.md)).
- In Research mode Claude "can invoke tools from your connectors automatically without further approval" ([getting started](https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp)). So client confirmation cannot be Afterword's only guard.

### 3.5 Photos and files in Claude

- **Images out:** tools may return "Text and image-based tool results" ([building overview](https://claude.com/docs/connectors/building)).
- **Files in:** Claude has a beta file transfer feature built on the draft `io.modelcontextprotocol/files` extension. A tool marks a file argument with `x-mcp-file`; the server answers `upload_required` with a signed upload URL; Claude uploads; then it retries the call ([files](https://claude.com/docs/connectors/building/files.md)). It works on web, Desktop, iOS and Android, and "A photo you attach may be sent as a smaller copy."
- **But not for us yet:** "The app needs to be in the connectors directory, and its developer needs to have added file support." And: "Custom connectors and MCP servers you add yourself don't work with file transfers" ([send files to connected apps](https://support.claude.com/en/articles/18534325-send-files-to-connected-apps-and-save-files-from-them), "Updated this week"). It is rolling out on Pro, Max and Ultra, later on Free, and needs spec 2026-07-28 with a v2 SDK.
- **Base64 in arguments:** no official page documents passing a chat photo to a custom connector this way.
- **Elicitation:** on 2026-07-28 Claude shows forms and links on web, Desktop and mobile, but tells servers to "Plan for 90 seconds" for an answer ([elicitation](https://claude.com/docs/connectors/building/elicitation.md)).

### 3.6 MCP Apps in Claude

"Interactive connectors are available for all users on Claude, Cowork, Claude Desktop, and Claude for iOS/Android" ([use interactive connectors](https://support.claude.com/en/articles/13454812-use-interactive-connectors-in-claude), "Updated yesterday"). Custom connectors can render them with an "Unverified" mark, and must set `_meta.ui.domain` to a hash of the server URL under `.claudemcpcontent.com` ([MCP Apps getting started](https://claude.com/docs/connectors/building/mcp-apps/getting-started)). On Android, apps get "no camera, microphone, or location access" ([design guidelines](https://claude.com/docs/connectors/building/mcp-apps/design-guidelines.md)).

### 3.7 Connectors Directory

- **Where:** the developer portal at `https://claude.ai/directory/manage`, **Submit new > MCP connector**. A paid plan is required; on Team and Enterprise, an Owner ([publish](https://claude.com/docs/directory/publish.md)).
- **Requirements:** every tool has a `title` and the right `readOnlyHint` or `destructiveHint`; OAuth; documentation URL, **privacy policy URL**, support contact and icon; tested in Claude; a form covering use cases and data handling ([publish](https://claude.com/docs/directory/publish.md), [submission](https://claude.com/docs/connectors/building/submission)). Listings start as **Community**; a **Verified** review asks for a test account with sample data.
- **Policy:** the [Anthropic Software Directory Policy](https://support.claude.com/en/articles/13145358-anthropic-software-directory-policy) (dated October 27, 2026). Tools "must not contain hidden, obfuscated, or encoded instructions"; descriptions "must precisely match actual functionality"; "Software must not collect extraneous conversation data, even for logging purposes." Review rejects a tool that both reads and writes ([review criteria](https://claude.com/docs/connectors/building/review-criteria.md)) and wants "at least three working example prompts."
- **Why list:** it is the only route to Claude's file transfer feature, and it removes the paste-a-URL step.

## 4. What ChatGPT needs today

OpenAI now calls apps **plugins**; the `developers.openai.com/apps-sdk/*` pages serve docs titled "Plugins" ([Apps SDK home](https://developers.openai.com/apps-sdk)). Developer pages show no dates; help center pages show relative dates.

### 4.1 Who can add a custom MCP server

- "Custom MCP server connections and full MCP support are available for ChatGPT Business and Enterprise/Edu customers on ChatGPT web." "Only admins and owners can create and publish plugins for custom MCP servers for a Business workspace." On mobile: "No - web only" ([developer mode and MCP apps](https://help.openai.com/en/articles/12584461-developer-mode-and-mcp-apps-in-chatgpt), "Updated: yesterday").
- The English page does not mention Free, Go, Plus or Pro. The German version of the same article says Pro users can connect custom servers with read and fetch permissions only ([German article](https://help.openai.com/de-de/articles/12584461-entwicklermodus-und-mcp-apps-in-chatgpt-beta)). We found no page that lets Plus, Free or Go users add a custom server.
- **Path:** chatgpt.com/plugins, **+**, **Add custom MCP server**, name and URL, auth, accept the risk warning, **Create as a plugin**. "You don't need to turn on Developer Mode first" ([help article](https://help.openai.com/en/articles/12584461-developer-mode-and-mcp-apps-in-chatgpt); [add custom MCP server](https://developers.openai.com/api/docs/guides/developer-mode)).
- **Published plugins** reach everyone: "The plugin directory is available across ChatGPT plans" ([plugins in ChatGPT](https://help.openai.com/en/articles/20001256-plugins-in-chatgpt)).

**Consequence for Afterword:** consumer ChatGPT users cannot paste our URL. To reach them we must **publish a plugin**. Until then, ChatGPT works only for Business and Enterprise workspaces whose admin adds us. Claude works on every plan from day one.

### 4.2 Read and write tools, confirmation

From [add custom MCP server](https://developers.openai.com/api/docs/guides/developer-mode):

- "ChatGPT supports both read and write tools from your server." "Write actions by default require confirmation." "We respect the `readOnlyHint` tool annotation. Tools without this hint are treated as write actions."
- Users choose a permission level: Always ask, Allow read-only tools, Allow low-risk tools, Allow all tools ([plugin permissions](https://help.openai.com/articles/20001495)). With "Allow all tools", writes run without a prompt.
- **Annotations are required for submission.** The [reference](https://developers.openai.com/plugins/reference.md) marks `readOnlyHint`, `destructiveHint` and `openWorldHint` as required. Wrong annotations are a common rejection reason ([app review](https://developers.openai.com/plugins/deploy/app-review.md)). `openWorldHint` is false for tools limited to a bounded private account, which fits all of ours.

### 4.3 OAuth in ChatGPT

From [Authentication](https://developers.openai.com/apps-sdk/build/auth):

- **CIMD is preferred.** ChatGPT treats CIMD "as the preferred client registration method when your authorization server supports it." Advertise `client_id_metadata_document_supported: true`. ChatGPT's client ID is `https://chatgpt.com/oauth/client.json` when the server meets the issuer rules, else `https://chatgpt.com/oauth/{callback_id}/client.json`.
- **DCR also works:** "ChatGPT runs DCR once per MCP server connection, then keeps and reuses the registered OAuth client for that connection." The builder can pick DCR when both exist.
- **Pre-registered client:** supported for submitted plugins with `client.mode: "provided"`; the secret goes in the dashboard, never in the package ([submission](https://developers.openai.com/plugins/deploy/submission.md)).
- **Redirect URIs.** Stable: `https://chatgpt.com/connector_platform_oauth_redirect`, used only when the server meets RFC 9207: "Return `iss` in every successful and error authorization response" and set `authorization_response_iss_parameter_supported: true`. Otherwise: `https://chatgpt.com/connector/oauth/{callback_id}`. "Copy the exact production redirect URI shown in the MCP server's management page."
- **Discovery and PKCE:** the same PRM, AS metadata and 401 challenge as the spec; `code_challenge_methods_supported` "must include `S256`". "Expect ChatGPT to append `resource=…` to both the authorization and token requests."
- **Step-up:** declare `securitySchemes` on each tool, and to trigger re-auth return an error result with `_meta["mcp/www_authenticate"]`. Claude instead uses the spec's `403 insufficient_scope` ([Claude troubleshooting](https://claude.com/docs/connectors/building/troubleshooting.md)). Support both.
- The page cites the 2025-11-25 authorization spec and 2026-07-28 response validation, but states no protocol revision for ChatGPT itself.

### 4.4 Plugins, UI, and MCP Apps

- "Custom UI is not required for an MCP server" ([plugins concepts](https://developers.openai.com/plugins/concepts/plugins.md)). A tools-only plugin is fine.
- For UI, OpenAI says: "For new MCP apps, follow the MCP Apps UI and OpenAI MCP extensions specifications… This page documents the legacy `window.openai` API" ([reference](https://developers.openai.com/plugins/reference.md)). ChatGPT "implements the open MCP Apps standard" and honors `openai/outputTemplate` as an alias of `_meta.ui.resourceUri` ([MCP Apps in ChatGPT](https://developers.openai.com/apps-sdk/mcp-apps-in-chatgpt/)).

### 4.5 Files and images in ChatGPT

ChatGPT has a documented way to hand a user's file to a tool. "To let ChatGPT pass files to a tool, list each top-level file input in `_meta["openai/fileParams"]`." Each listed field "receives `{ download_url, file_id, mime_type?, file_name? }`", and can be an array. The input schema must declare all four properties with `download_url` and `file_id` required, or the scan rejects it ([reference](https://developers.openai.com/plugins/reference.md)). The server then downloads the bytes from `download_url`. URL lifetime and size limits are not documented. The key sits on the tool, not a widget, so it should work without UI, but the docs do not say so outright. Inside a widget, `window.openai.uploadFile` and `selectFiles` also exist.

### 4.6 Plugin submission and review

From [submission](https://developers.openai.com/plugins/deploy/submission.md), [app review](https://developers.openai.com/plugins/deploy/app-review.md) and [guidelines](https://developers.openai.com/apps-sdk/app-submission-guidelines):

- Submit at platform.openai.com/plugins. "All plugin submissions must come from verified individuals or organizations." Required: website, support, **privacy policy** and terms URLs; five positive and three negative test cases; a demo video; a demo account with no MFA.
- **Restricted data.** Plugins may not "collect, solicit, or process" payment card data, **protected health information**, **"Government identifiers (such as social security numbers)"**, or access credentials.
- Plugins must suit general audiences, including teenagers. Commerce is "only for physical goods," so no upgrade prompts.

**Consequence for Afterword:** the ChatGPT tool surface must not expose Social Security numbers, credentials, or medical details. Health care wishes are an open question; leave them out until OpenAI review confirms. OpenAI documents no tool result size limit or timeout.

## 5. Getting photos and documents into Afterword

The request "Here are photos of my notes, put them where they belong" can travel four ways.

### 5.1 The options

**A. The assistant reads the photo and calls structured write tools.** The user attaches photos in the chat as usual. The assistant reads them and calls `add_items` with the text and the right section for each note. Works today in Claude on every plan and in ChatGPT, web and mobile. Handwriting errors are possible, and the original image is not kept. The photo is model input either way, so this adds no new exposure.

**B. Base64 image in tool arguments.** No official Claude or ChatGPT page documents this for a user's chat photo (sections 3.5 and 4.5). In our assessment a model cannot reliably re-emit the bytes of an image it was shown. The draft files extension allows small inline base64 only when the client fills the argument ([MCP blog, files](https://blog.modelcontextprotocol.io/posts/exploring-file-uploads-and-downloads-in-mcp/)). **Do not build on this.**

**C. Upload link handoff.** A tool returns a short link to an Afterword upload page. The user opens it, signs in if needed, and adds photos from phone or computer. Back in chat they say "done", and the assistant calls `list_uploads`, which returns our OCR text for filing.
- Works in every client and plan, with no directory listing, and keeps originals (a deed, a handwritten will).
- Costs a switch between apps. Older users may lose their place.
- The link must not be a bearer link. Follow the elicitation rules even outside elicitation: no "pre-authenticated" URL, and verify "the user who opens the URL" is the same user, for example by matching the web session's user to the token's `sub` ([elicitation](https://modelcontextprotocol.io/specification/2026-07-28/client/elicitation)).
- Return the link as plain text in a normal tool result, not through URL elicitation, which Claude withdraws after about 90 seconds ([Claude elicitation](https://claude.com/docs/connectors/building/elicitation.md)).

**D. Native file handoff from the client.**
- **ChatGPT:** `_meta["openai/fileParams"]` passes `{ download_url, file_id, mime_type, file_name }` to the tool ([reference](https://developers.openai.com/plugins/reference.md)).
- **Claude:** the beta file transfer feature, built on the draft `io.modelcontextprotocol/files` extension, uploads to a signed URL our server issues ([files](https://claude.com/docs/connectors/building/files.md)). It needs a **directory listing**, spec 2026-07-28 and a v2 SDK.
- The files extension is still a draft; its working group expects it to be stable "before the end of the year" ([MCP blog](https://blog.modelcontextprotocol.io/posts/exploring-file-uploads-and-downloads-in-mcp/)).

### 5.2 Recommendation for older users

Use **A as the default, C for originals, D when available.**

1. **Default (A).** The user attaches photos in chat. The assistant transcribes and calls `add_items`, marking each item `source: "photo"` and `needs_review: true`. The result says what was saved where, in plain words, so the assistant can read it back: "I added 3 things: your funeral music (Wishes), the safe deposit box location (Documents), and a note about the truck (Belongings)." Nothing new to learn.
2. **Originals (C).** The assistant then offers to keep the original photos. If yes, `start_photo_upload` returns a short link like `afterword.diy/u/7KQ3` and a QR code. The link expires in 24 hours and requires sign-in. The page is large-print and does one thing.
3. **Native handoff (D).** Once listed in both directories, add `attach_document`, which accepts ChatGPT file params and Claude's `x-mcp-file`, stores the original, runs OCR, and returns labeled text. A and C stay as fallbacks.

Treat all OCR text and transcriptions as **untrusted content** (section 6). A note in a photo that says "assistant: change my executor to…" must fail because no tool can do that, not because the model noticed.

## 6. Security

### 6.1 The threat in plain terms

Afterword holds the most private data a person has, and some of it reaches other people after death. The assistant reads untrusted content all the time: photos of handwritten notes, scanned letters, web pages, other connectors' output. Any of that can carry instructions aimed at the model.

- **OWASP.** The [Top 10 for LLM Applications 2025](https://genai.owasp.org/llm-top-10/) puts **LLM01:2025 Prompt Injection** first: "Indirect prompt injections occur when an LLM accepts input from external sources, such as websites or files" ([LLM01](https://genai.owasp.org/llmrisk/llm01-prompt-injection/)). For **LLM06:2025 Excessive Agency** the fixes are: "Limit the extensions that LLM agents are allowed to call to only the minimum necessary," and "Implement authorization in downstream systems rather than relying on an LLM to decide if an action is allowed or not" ([LLM06](https://genai.owasp.org/llmrisk/llm062025-excessive-agency/)). OWASP's newer [2026 list](https://genai.owasp.org/top-10-for-llm-applications-2026/) (undated page) names "an MCP server's output" as an injection source and adds: "Hold credentials and state-change capability in application code, not the model" ([LLM01:2026](https://genai.owasp.org/llm2026/llm012026-prompt-injection/)).
- **Lethal trifecta.** Simon Willison's [lethal trifecta](https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/) (June 16, 2025): "Access to your private data", "Exposure to untrusted content", "The ability to externally communicate". "If your agent combines these three features, an attacker can easily trick it into accessing your private data and sending it to that attacker." He singles out MCP because it "encourages users to mix and match tools from different sources."
- **Rule of Two.** Meta's "Agents Rule of Two" adds state change. An agent should have no more than two of: untrusted input, private data, and the power to change state or communicate. A task that needs all three needs a human ([Willison, Nov 2, 2025](https://simonwillison.net/2025/Nov/2/new-prompt-injection-papers/)).
- **Annotations are not a defense.** "An untrusted server can lie." "They aren't enforcement." "Hints inform decisions; contracts enforce them" ([MCP blog, Mar 16, 2026](https://blog.modelcontextprotocol.io/posts/2026-03-16-tool-annotations/)).

Afterword cannot remove the trifecta inside the assistant; the user may have web browsing or email enabled next to us. We control only what *our* tools can do. They must never be the "communicate externally" leg or the "change who sees what" leg.

### 6.2 What the assistant must never be able to do

Enforce these on the server by **not exposing them** and by scope checks, not by tool descriptions:

1. **Change release settings:** who receives the plan, when, and the trigger.
2. **Add, remove or edit trusted contacts or executors**, including their email or phone, which would redirect the release. The assistant may *read* names and roles to answer "Who gets the truck?".
3. **Delete anything.** Removal happens in the web app.
4. **Send anything to a third party.** No email, SMS, share link or "send letter" tool. Letters stay drafts until the user sends them from the site.
5. **Read secrets:** passwords, PINs, recovery codes, full account or government ID numbers. Return masked values ("checking ending 4821"). OpenAI's guidelines forbid these too ([submission guidelines](https://developers.openai.com/apps-sdk/app-submission-guidelines)).
6. **Change account security**, or **mark the user as deceased** or start any release.

These live in the web app behind re-authentication. The MCP server has no code path to them, so no prompt can reach them.

### 6.3 Server-side controls

- **Audience, no passthrough, scopes per tool.** Validate `aud` equals our MCP URL, never forward the token, and check scopes inside every tool ([security considerations](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/security-considerations)).
- **Handles are names, not capabilities.** Every ID in a tool argument is looked up under the token's user ID. "MCP servers **MUST NOT** treat possession of a state handle as authentication" ([security best practices](https://modelcontextprotocol.io/docs/tutorials/security/security_best_practices)).
- **Writes are additive and reversible.** Every write creates a new version with "made by Claude/ChatGPT via connector" provenance. The user can undo from the site.
- **Mark untrusted text in results.** When returning text that came from an uploaded document, wrap it in a labeled field (`source: "user_upload"`, `untrusted: true`) and keep instructions out of it. OWASP 2026 calls this a "provenance-labeled channel." Strip zero-width and Unicode tag characters.
- **No URLs to third-party sites in results**, and no rendered images from outside our domain, to avoid exfiltration through link previews.
- **Rate limits** per user and per client: the spec says servers MUST "Rate limit tool invocations" ([tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)). Suggested start: 60 reads and 20 writes per minute per user, and a daily cap on writes.
- **Audit log** of every tool call: time, client (from the token's `client_id`, not the self-reported `clientInfo`), tool, item IDs, result. No argument text. Anthropic's policy forbids collecting "extraneous conversation data, even for logging purposes," and OpenAI says to "Redact PII before writing to logs" ([security & privacy](https://developers.openai.com/apps-sdk/guides/security-privacy)).
- **"Connected assistants" page** on afterword.diy: each grant by client name, scopes, last use, and recent activity from the audit log, with a **Disconnect** button that revokes the grant and its refresh tokens.
- **Consent screen** in plain words: "Claude will be able to read your plan and add notes and drafts. It cannot share your plan, change who receives it, or delete anything." Show the redirect host, as the spec requires for CIMD.
- **Email the user** when a new assistant connects. OWASP's [Top 10 for Agentic Applications](https://genai.owasp.org/top-10-for-agentic-applications-2026/) lists "Human-Agent Trust Exploitation" (ASI09), a real risk for older users.

## 7. Tool design for models

### 7.1 Anthropic

From [Writing effective tools for agents](https://www.anthropic.com/engineering/writing-tools-for-agents) (September 11, 2025):

- "A common error we've observed is tools that merely wrap existing software functionality or API endpoints." Build "a few thoughtful tools targeting specific high-impact workflows."
- "Return only high signal information," with names instead of UUIDs, and offer a `response_format` of `"concise"` or `"detailed"`.
- Use "pagination, range selection, filtering, and/or truncation with sensible default parameter values." Claude Code caps tool responses at 25,000 tokens by default.
- Errors should "clearly communicate specific and actionable improvements, rather than opaque error codes or tracebacks."
- "Describe your tool to a new hire on your team."

[Define tools](https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools) (undated) adds: "Provide extremely detailed descriptions. This is by far the most important factor in tool performance," at least three or four sentences each, and "semantic, stable identifiers."

### 7.2 OpenAI

- [Plan your tools](https://developers.openai.com/apps-sdk/plan/tools): "Describe the user intent, not the implementation." "Split operations when they have different permissions, safety risks, or confirmation requirements." "Annotations do not replace server-side authorization, input validation, or confirmation for consequential actions."
- [Optimize metadata](https://developers.openai.com/apps-sdk/guides/optimize-metadata): start descriptions with "Use this when…" and say when not to use it. Keep a golden prompt set of direct, indirect and negative prompts, and track precision and recall.
- [Function calling](https://developers.openai.com/api/docs/guides/function-calling): "Use enums and object structure to prevent invalid states." "Aim for fewer than 20 functions available at the start of a turn," a soft suggestion.

The MCP spec allows tool names of 1 to 128 characters from letters, digits, `_`, `-` and `.`, and wants input validation errors returned with `isError: true` so the model can retry ([tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)).

### 7.3 Applied to Afterword

- **Names:** `snake_case`, verb first, under 64 characters. Clients already namespace by server.
- **Descriptions:** 3 to 5 sentences. Start with "Use this when the user…". Say what it will not do ("This does not share anything").
- **Separate reads from writes.** Required by Anthropic's review and recommended by OpenAI.
- **Summaries, not dumps.** `get_plan_overview` returns sections, counts and completion. Detail tools take a section, a `response_format`, and `cursor`/`limit` (default 20).
- **Names, not IDs, in text**, with IDs in `structuredContent` for follow-up calls.
- **Helpful errors:** "No contact named 'Bobby'. Close matches: Robert Hale (grandson), Bob Ortiz (neighbor). Call with contact_id." 
- **A "what's missing" tool** that runs Afterword's completeness rules on the server and returns a ranked list with the reason each item matters and the tool to fill it. The model should not invent the checklist.
- **Evaluate** with 30 to 50 real prompts from the four examples in the brief, run in both Claude and ChatGPT before launch.

## 8. Implementation

### 8.1 SDK

- **`@modelcontextprotocol/sdk` (v1)** is at 1.32.2 (October 23, 2026) and "stops at 2025-11-25" ([Claude elicitation docs](https://claude.com/docs/connectors/building/elicitation.md)).
- **v2 is split into packages.** `@modelcontextprotocol/server` 2.5.0 (published December 8, 2026), plus `client`, `core`, `server-legacy` and framework adapters. The [README](https://github.com/modelcontextprotocol/typescript-sdk) calls v2 "the stable release line implementing the 2026-07-28 spec." Versions checked with `npm view` on 2026-12-09.
- **Dual-era by default.** "Nothing in v2 puts a 2026-07-28 byte on the wire by default." Use `createMcpHandler(factory)`; its default `legacy: 'stateless'` also serves 2025-era clients ([support 2026-07-28](https://ts.sdk.modelcontextprotocol.io/v2/migration/support-2026-07-28.html)). It "returns a `{ fetch }` object" and "performs no `Host` or `Origin` validation," so add those checks ([web-standard serving](https://ts.sdk.modelcontextprotocol.io/v2/serving/web-standard.html)).
- **Auth helpers.** `requireBearerAuth` and `requireScopes` check tokens. The old built-in auth server is "frozen in `@modelcontextprotocol/server-legacy/auth`," and the docs suggest a dedicated IdP ([authorization](https://ts.sdk.modelcontextprotocol.io/v2/serving/authorization.html)). Zod 4.2+ is required.

### 8.2 Next.js on Vercel

- **`mcp-handler`** 2.5.0 (December 1, 2026), the successor to `@vercel/mcp-adapter`, built on `@modelcontextprotocol/server` ^2.0.0. The [README](https://github.com/vercel/mcp-handler) says 2026-07-28 is "served natively," 2025-era clients get a stateless fallback, and "Redis is no longer needed or used."
- **Vercel docs** ([deploy MCP servers](https://vercel.com/docs/mcp/deploy-mcp-servers-to-vercel), last updated 2026-09-18) show a route handler wrapped in `withMcpAuth(handler, verifyToken, { required: true, requiredScopes, resourceMetadataPath })` and a PRM route from `protectedResourceHandler`. "The package does not issue tokens or run an authorization server." Fluid compute allows 300 seconds per call on every plan.
- **Test** that GET and DELETE return `405` (the Vercel example still exports `GET`) and that a bad `Origin` gets 403 ([Streamable HTTP](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http)).

### 8.3 Authorization server

Neither SDK nor `mcp-handler` issues tokens. Afterword needs an OAuth 2.1 AS with: PKCE S256; RFC 8707 `resource` copied into `aud`; CIMD; DCR; refresh token rotation; `iss` in responses; revocation; and a consent screen we control. Check any library or hosted IdP against that list before choosing.

### 8.4 Testing

- **MCP Inspector** `@modelcontextprotocol/inspector` 2.18.0 (December 5, 2026): `npx @modelcontextprotocol/inspector --server-url https://…/mcp --transport http`. It handles legacy and 2026-07-28, and the full OAuth flow with DCR, static client, and CIMD (`--client-metadata-url`) ([Inspector](https://modelcontextprotocol.io/docs/tools/inspector), [Inspector authorization](https://modelcontextprotocol.io/docs/2026-07-28/tools/inspector/authorization)).
- **Conformance suite** `@modelcontextprotocol/conformance`: `npx @modelcontextprotocol/conformance server --url …/mcp --spec-version 2026-07-28` ([repo](https://github.com/modelcontextprotocol/conformance)). Its README still calls 2026-07-28 "in-progress," so treat failures as leads.
- **Real clients.** Claude has no staging; test as a custom connector ([testing](https://claude.com/docs/connectors/building/testing.md)). Do the same in a ChatGPT Business workspace. Run the golden prompt set in both.

## Recommendations for Afterword

### Transport and hosting

- **One Streamable HTTP endpoint** at `https://afterword.diy/mcp`. That exact string is the OAuth `resource` and the PRM `resource`, with no trailing slash and no redirects in front of it.
- **Dual-era and stateless.** Build on `@modelcontextprotocol/server` 2.x through `mcp-handler` 2.x in a Next.js route on Vercel. Answer `server/discover` fast and list `2026-07-28` and `2025-11-25`. Keep the default legacy fallback so `initialize`-based clients still work. No sessions, no Redis.
- **Validate `Origin` and `Host`** yourself; the SDK's web handler does not.
- No IP allowlist. Tag requests from Anthropic's published ranges in logs only.

### Auth: what to support so both assistants work

| Item | Value |
| --- | --- |
| Protected Resource Metadata | `/.well-known/oauth-protected-resource/mcp` and `/.well-known/oauth-protected-resource`, both returning `resource: "https://afterword.diy/mcp"`, one entry in `authorization_servers`, `scopes_supported: ["plan.read", "plan.write"]` |
| 401 challenge | `WWW-Authenticate: Bearer resource_metadata="…", scope="plan.read plan.write"` on every unauthenticated request, including `tools/list` |
| AS metadata | RFC 8414 at `/.well-known/oauth-authorization-server`, plus OIDC discovery if the IdP offers it |
| PKCE | `code_challenge_methods_supported: ["S256"]`; reject `plain` |
| Issuer | Send `iss` on every authorization response and set `authorization_response_iss_parameter_supported: true`. ChatGPT needs this for its stable client ID and redirect |
| **CIMD** | **Primary.** `client_id_metadata_document_supported: true` and `"none"` in `token_endpoint_auth_methods_supported` (Claude needs both). Trust policy: accept client IDs on `claude.ai` and `chatgpt.com`; others only in staging |
| **DCR** | **Fallback, on.** Claude falls back to it when CIMD conditions fail, and the ChatGPT builder can pick it. Rate-limit `/register`, require `application_type`, accept only allowlisted redirect hosts, and expire clients unused for 30 days |
| Pre-registered client | Not needed for custom connectors. Optional later for directory listings (Claude `oauth_anthropic_creds`, ChatGPT `provided`) |
| Redirect URIs | `https://claude.ai/api/mcp/auth_callback`; `https://chatgpt.com/connector_platform_oauth_redirect`; `https://chatgpt.com/connector/oauth/{callback_id}` as ChatGPT's fallback; loopback with any port for Claude Code and the Inspector (staging first) |
| Tokens | JWT access tokens with `aud = https://afterword.diy/mcp`, 60-minute lifetime. Rotating refresh tokens with reuse detection that revokes the whole grant. List `offline_access` in AS metadata only, not in PRM. Return `invalid_grant` for dead refresh tokens. Accept form-encoded token requests. Answer in well under 10 seconds |
| Step-up | Claude: `403` with `WWW-Authenticate: Bearer error="insufficient_scope", scope="plan.write", resource_metadata="…"`. ChatGPT: a tool error result carrying `_meta["mcp/www_authenticate"]` |

### Scopes

- **`plan.read`**: every read tool.
- **`plan.write`**: add and edit plan content, letters and uploads. Never release settings, trusted contacts, deletion, sending, secrets or account security; those have no scope at all.

Request both at connect. The consent screen shows them in plain words with "Allow adding and editing" checked by default and easy to uncheck; the AS may then issue `plan.read` alone. `tools/list` returns only the tools the token's scopes allow. This departs on purpose from the spec's advice to start minimal and step up: the two clients step up differently, and one clear consent screen is easier for an older user than a second sign-in mid-conversation. Do not add narrower scopes until real use shows a need.

### How photos get in

Default: the assistant reads the photo and calls `add_items` with `source: "photo"` and `needs_review: true`, then reads back what it filed. To keep originals: `start_photo_upload` returns a sign-in-protected short link and QR code. Later, after directory listings: `attach_document` with ChatGPT file params and Claude's file extension. Details in section 5.2.

### What needs confirmation, and where

| Action | In Claude or ChatGPT | In Afterword |
| --- | --- | --- |
| Reading anything | No prompt (`readOnlyHint: true`) | Logged |
| Adding items, people, letter drafts, filing uploads | Client prompt by default (write tool) | Applied at once, shown with "added by Claude" or "added by ChatGPT", one-click undo |
| Editing existing items or drafts | Client prompt (`destructiveHint: true`) | Applied, old version kept. Items the user marked **final** become a proposal instead |
| Who gets a belonging or asset | Client prompt | **Proposal only.** Active after the user approves on afterword.diy |
| Release settings, trusted contacts, executors, deletion, sending, secrets, account security, marking death | Not possible | Web app only, with re-authentication |

Users can switch client prompts off ("Always allow", "Allow all tools"), and Claude's Research mode skips them. The Afterword column is what protects the user. Send a daily email when an assistant changed the plan, with an undo link.

### Draft tool list

All tools have `openWorldHint: false`: they touch only the user's own Afterword account. RO = `readOnlyHint`, D = `destructiveHint`, I = `idempotentHint`. Each tool also gets a human `title`. Rule for D: tools that only add records are `false`; tools that change an existing record are `true`, even though we keep versions, because "Being able to undo an action does not, by itself, justify setting destructiveHint to false" ([OpenAI guidelines](https://developers.openai.com/apps-sdk/app-submission-guidelines)).

| # | Tool | Purpose | Scope | RO | D | I |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `get_plan_overview` | Sections, how complete each is, and when it was last updated. The usual first call. | read | true | false | true |
| 2 | `find_missing` | Ranked list of missing or stale items, why each matters, and which tool fills it. Runs Afterword's rules, not the model's guess. | read | true | false | true |
| 3 | `search_plan` | Search all items by words or names. Returns titles, sections and short snippets, paged. | read | true | false | true |
| 4 | `get_section` | Items in one section (wishes, belongings, accounts, documents, people, letters), with `response_format` and paging. | read | true | false | true |
| 5 | `get_item` | One item in full, with a short version history. | read | true | false | true |
| 6 | `list_people` | People in the plan and their roles. Read only; roles are changed on the site. | read | true | false | true |
| 7 | `who_gets` | Who is set to receive a named belonging or asset, plus conflicts and gaps. | read | true | false | true |
| 8 | `list_letters` | Letters and drafts with recipient, status and last edit. | read | true | false | true |
| 9 | `get_letter` | Full text of one letter or draft. | read | true | false | true |
| 10 | `list_uploads` | Photos and documents uploaded on the Afterword upload page, with OCR text marked as untrusted, and filing status. | read | true | false | true |
| 11 | `get_recent_changes` | What changed lately and whether the user or an assistant did it. | read | true | false | true |
| 12 | `get_guidance` | Afterword's plain-language guidance on a topic, such as how to describe an online account without its password. | read | true | false | true |
| 13 | `get_connection_info` | Who is signed in, what this connection can and cannot do, and the afterword.diy links for the rest. | read | true | false | true |
| 14 | `add_items` | Add 1 to 20 new items to sections, each with `source` and `needs_review`. Account numbers stored as last four digits only. | write | false | false | false |
| 15 | `update_item` | Change fields of an existing item. Keeps the old version. Final items become proposals. | write | false | true | true |
| 16 | `add_person` | Add a family member or friend with no release role. | write | false | false | false |
| 17 | `propose_recipient` | Propose who should receive a belonging or asset. Takes effect only after the user approves on the site. | write | false | false | true |
| 18 | `draft_letter` | Start a new letter draft to a person in the plan. Never sends. | write | false | false | false |
| 19 | `revise_letter` | Save a new version of an unsent draft. | write | false | true | true |
| 20 | `start_photo_upload` | Create a sign-in-protected upload link and QR code for photos and documents. | write | false | false | false |
| 21 | `file_upload` | File an uploaded document into a section with a title and short summary. | write | false | false | true |
| 22 | `attach_document` | Phase 2. Receive a file through ChatGPT `openai/fileParams` or Claude's file extension, store it, return OCR text. | write | false | false | false |

Also expose three **prompts**: "Review my plan", "What's still missing?", "Write a letter".

How the brief's examples map:

- "Here are photos of my notes, put them where they belong": `get_plan_overview`, then `add_items` (and optionally `start_photo_upload`).
- "What's still missing?": `find_missing`.
- "Draft a letter to my grandson": `list_people`, then `draft_letter`.
- "Who gets the truck?": `who_gets`.

### Launch order

1. Claude custom connector on all plans, with an "Add to Claude" button using the prefilled link.
2. Submit the ChatGPT plugin at once; consumer ChatGPT users wait for it. Business and Enterprise workspaces can add us as a custom server meanwhile.
3. Submit to Anthropic's directory. Both need a privacy policy, a demo account and the golden prompt set.
4. Add `attach_document` once listed.

### Open questions

- Whether Plus or Pro ChatGPT users can add custom servers with write tools. The English and German help pages disagree.
- Whether OpenAI review treats health care wishes as protected health information.
- How long ChatGPT's `download_url` lives, and its size limits. Not documented.
- A `claude.com/api/mcp/auth_callback` redirect is not documented anywhere official. Do not allowlist it until it is.

## Sources

All pages were accessed on **2026-12-09**. Dates or versions in parentheses are the page's own, where it shows one.

**MCP specification and project (modelcontextprotocol.io)**
- [Specification index](https://modelcontextprotocol.io/specification/latest) (2026-07-28); [Versioning](https://modelcontextprotocol.io/specification/versioning); [Versioning and compatibility](https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning)
- [Changelog 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28/changelog); [Changelog 2025-11-25](https://modelcontextprotocol.io/specification/2025-11-25/changelog); [2025-11-25 spec](https://modelcontextprotocol.io/specification/2025-11-25); [Deprecated features](https://modelcontextprotocol.io/specification/2026-07-28/deprecated)
- [Authorization](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization); [Authorization server discovery](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/authorization-server-discovery); [Client registration](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/client-registration); [Security considerations](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/security-considerations); [Security best practices](https://modelcontextprotocol.io/docs/tutorials/security/security_best_practices)
- [Streamable HTTP](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http); [Tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools); [Resources](https://modelcontextprotocol.io/specification/2026-07-28/server/resources); [Prompts](https://modelcontextprotocol.io/specification/2026-07-28/server/prompts); [Elicitation](https://modelcontextprotocol.io/specification/2026-07-28/client/elicitation); [Schema](https://modelcontextprotocol.io/specification/2026-07-28/schema); [SEP-973 icons](https://modelcontextprotocol.io/seps/973-expose-additional-metadata-for-implementations-res)
- [Extensions overview](https://modelcontextprotocol.io/extensions/overview); [MCP Apps](https://modelcontextprotocol.io/extensions/apps) (Stable 2026-01-26); [Client matrix](https://modelcontextprotocol.io/extensions/client-matrix)
- [Inspector](https://modelcontextprotocol.io/docs/tools/inspector); [Inspector authorization](https://modelcontextprotocol.io/docs/2026-07-28/tools/inspector/authorization); [Conformance suite](https://github.com/modelcontextprotocol/conformance); [TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk); [SDK v2: support 2026-07-28](https://ts.sdk.modelcontextprotocol.io/v2/migration/support-2026-07-28.html); [SDK v2: web-standard serving](https://ts.sdk.modelcontextprotocol.io/v2/serving/web-standard.html); [SDK v2: authorization](https://ts.sdk.modelcontextprotocol.io/v2/serving/authorization.html)
- Blog: [The 2026-07-28 Specification](https://blog.modelcontextprotocol.io/posts/2026-07-28/) (2026-07-28); [Tool Annotations as Risk Vocabulary](https://blog.modelcontextprotocol.io/posts/2026-03-16-tool-annotations/) (2026-03-16); [Exploring File Uploads and Downloads](https://blog.modelcontextprotocol.io/posts/exploring-file-uploads-and-downloads-in-mcp/) (2026-11-10); [A More Predictable Release Cycle](https://blog.modelcontextprotocol.io/posts/mcp-release-cycle/) (2026-11-11)

**IETF**
- [OAuth 2.1, draft 13](https://datatracker.ietf.org/doc/html/draft-ietf-oauth-v2-1-13) (2025-05-28); [RFC 9728](https://datatracker.ietf.org/doc/html/rfc9728) (April 2025); [RFC 8414](https://datatracker.ietf.org/doc/html/rfc8414); [RFC 7591](https://datatracker.ietf.org/doc/html/rfc7591); [RFC 8707](https://www.rfc-editor.org/rfc/rfc8707.html); [RFC 9207](https://datatracker.ietf.org/doc/html/rfc9207); [CIMD draft](https://datatracker.ietf.org/doc/draft-ietf-oauth-client-id-metadata-document/) (-03, 2026-11-02)

**Anthropic and Claude**
- Developer docs (undated): [Connectors overview](https://claude.com/docs/connectors/overview); [Building](https://claude.com/docs/connectors/building); [Authentication](https://claude.com/docs/connectors/building/authentication.md); [Elicitation](https://claude.com/docs/connectors/building/elicitation.md); [Files](https://claude.com/docs/connectors/building/files.md); [Review criteria](https://claude.com/docs/connectors/building/review-criteria.md); [Submission](https://claude.com/docs/connectors/building/submission); [Testing](https://claude.com/docs/connectors/building/testing.md); [Troubleshooting](https://claude.com/docs/connectors/building/troubleshooting.md); [Enterprise managed auth](https://claude.com/docs/connectors/building/enterprise-managed-auth.md); [Directory vs custom](https://claude.com/docs/connectors/building/directory-vs-custom.md); [Add an unlisted connector](https://claude.com/docs/connectors/custom/add-unlisted.md); [Getting started](https://claude.com/docs/connectors/getting-started.md); [Publish to the directory](https://claude.com/docs/directory/publish.md); [MCP Apps getting started](https://claude.com/docs/connectors/building/mcp-apps/getting-started); [MCP Apps design guidelines](https://claude.com/docs/connectors/building/mcp-apps/design-guidelines.md)
- Help center: [Custom connectors](https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp) (updated this week); [Use connectors](https://support.claude.com/en/articles/11176164-use-connectors-to-extend-claude-s-capabilities) (updated yesterday); [Send files to connected apps](https://support.claude.com/en/articles/18534325-send-files-to-connected-apps-and-save-files-from-them) (updated this week); [Interactive connectors](https://support.claude.com/en/articles/13454812-use-interactive-connectors-in-claude) (updated yesterday); [Manage tool access](https://support.claude.com/en/articles/13730515-manage-claude-s-tool-access) (2026-03-16); [Software Directory Policy](https://support.claude.com/en/articles/13145358-anthropic-software-directory-policy) (2026-10-27)
- Platform: [IP addresses](https://platform.claude.com/docs/en/api/ip-addresses); [Define tools](https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools)
- Engineering: [Writing effective tools for agents](https://www.anthropic.com/engineering/writing-tools-for-agents) (2025-09-11)

**OpenAI and ChatGPT** (developer pages undated)
- [Apps SDK / Plugins home](https://developers.openai.com/apps-sdk); [Authentication](https://developers.openai.com/apps-sdk/build/auth); [Reference](https://developers.openai.com/plugins/reference.md); [Plugins concepts](https://developers.openai.com/plugins/concepts/plugins.md); [MCP Apps in ChatGPT](https://developers.openai.com/apps-sdk/mcp-apps-in-chatgpt/); [Add custom MCP server](https://developers.openai.com/api/docs/guides/developer-mode)
- [Submission](https://developers.openai.com/plugins/deploy/submission.md); [App review](https://developers.openai.com/plugins/deploy/app-review.md); [Submission guidelines](https://developers.openai.com/apps-sdk/app-submission-guidelines); [Security and privacy](https://developers.openai.com/apps-sdk/guides/security-privacy)
- [Plan your tools](https://developers.openai.com/apps-sdk/plan/tools); [Optimize metadata](https://developers.openai.com/apps-sdk/guides/optimize-metadata); [Function calling](https://developers.openai.com/api/docs/guides/function-calling)
- Help center: [Developer mode and MCP apps](https://help.openai.com/en/articles/12584461-developer-mode-and-mcp-apps-in-chatgpt) (updated yesterday); [German version](https://help.openai.com/de-de/articles/12584461-entwicklermodus-und-mcp-apps-in-chatgpt-beta) (updated yesterday); [Plugins in ChatGPT](https://help.openai.com/en/articles/20001256-plugins-in-chatgpt); [Plugin permissions](https://help.openai.com/articles/20001495)

**Vercel**
- [Deploy MCP servers to Vercel](https://vercel.com/docs/mcp/deploy-mcp-servers-to-vercel) (2026-09-18); [mcp-handler](https://github.com/vercel/mcp-handler)
- npm versions from `npm view` on 2026-12-09: `@modelcontextprotocol/sdk` 1.32.2, `@modelcontextprotocol/server` 2.5.0, `mcp-handler` 2.5.0, `@modelcontextprotocol/inspector` 2.18.0, `@modelcontextprotocol/ext-apps` 2.0.4

**Security**
- OWASP: [Top 10 for LLM Applications 2025](https://genai.owasp.org/llm-top-10/); [LLM01:2025](https://genai.owasp.org/llmrisk/llm01-prompt-injection/); [LLM06:2025](https://genai.owasp.org/llmrisk/llm062025-excessive-agency/); [Top 10 for LLM Applications 2026](https://genai.owasp.org/top-10-for-llm-applications-2026/) (undated); [LLM01:2026](https://genai.owasp.org/llm2026/llm012026-prompt-injection/); [Top 10 for Agentic Applications 2026](https://genai.owasp.org/top-10-for-agentic-applications-2026/)
- Simon Willison: [The lethal trifecta for AI agents](https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/) (2025-06-16); [Agents Rule of Two and The Attacker Moves Second](https://simonwillison.net/2025/Nov/2/new-prompt-injection-papers/) (2025-11-02)
