# Upstream

Code copied or adapted from the owner's other projects, by source path, commit and blob. Those
repos are read-only references: copy out of them, never write to them.

## Overhead (~/Projects/overhead.diy, commit 1b65519d)

| Here | From | Blob | How |
| --- | --- | --- | --- |
| apps/web/src/server/db/sql.ts | apps/web/src/server/db/sql.ts | 22201ed6 | as is |
| apps/web/src/server/db/tls.ts | apps/web/src/server/db/tls.ts | 9e7fcaa0 | as is |
| apps/web/test/postgres.ts | apps/web/test/postgres.ts | 85f98b32 | as is |
| apps/web/src/server/auth/people.ts | apps/web/src/server/auth/people.ts | 2d9d0ee2 | six-digit codes |
| apps/web/src/server/auth/browser.ts | apps/web/src/server/auth/browser.ts | 4fb3eb1e | cookie names |
| apps/web/src/server/auth/codes.ts | apps/web/src/server/auth/codes.ts | ff326597 | six digits, 15 minutes, plain SQL |
| apps/web/src/server/auth/limits.ts | apps/web/src/server/auth/limits.ts | c40d86eb | schema name |
| apps/web/src/server/auth/flow.ts | apps/web/src/server/auth/flow.ts | 8502bd96 | open sign-up, plain SQL |
| apps/web/src/server/auth/sessions.ts | apps/web/src/server/auth/sessions.ts | fcd9422e | 30 days idle, 90 at most, fresh sign-in gate |
| apps/web/src/server/auth/passkeys.ts | apps/web/src/server/auth/passkeys.ts | d85ebc2b | plain SQL, no workspace |
| apps/web/src/server/auth/passkey-flow.ts | apps/web/src/server/auth/passkey-flow.ts | abb9f640 | per-device counting for anyone |
| apps/web/src/server/auth/oauth.ts | apps/web/src/server/auth/oauth.ts | 7b9a43f2 | grants per person, claude.com callback, JWT-assertion client id |
| apps/web/src/server/auth/oauth-http.ts | apps/web/src/server/auth/oauth-http.ts | 4ea8337d | CORS on discovery |
| apps/web/src/server/mail.ts | apps/web/src/server/auth/mail.ts | 3fd7c95f | letter template |
| apps/web/src/proxy.ts | apps/web/src/proxy.ts | c0b7fba9 | public pages |
| apps/web/src/server/db/migrate.ts | apps/web/src/server/db/migrate.ts | 87fa11c4 | plain SQL migrations, no drizzle |
| tools/no-em-dash.mjs | tools/no-em-dash.mjs | ea7f31d6 | as is |

## Overlook (~/Projects/overlook.technology, commit 5b59bde)

- `assertedClient` in apps/web/src/server/auth/oauth.ts follows apps/dashboard/src/server/oauth-http.ts:
  ChatGPT's token request names the client in a JWT assertion.

## Admission (~/Projects/admission.sh, commit 0932894)

| Here | From | Blob | How |
| --- | --- | --- | --- |
| apps/web/src/server/admission-client.ts | packages/client/src/index.ts | 8e9083c6a1a6 | as is |

## Bookwright (~/Projects/bookwright.diy, commit 2cf12bf)

| Here | From | Blob | How |
| --- | --- | --- | --- |
| apps/web/test/fake-admission.ts | service/dev/fake-admission.ts | bf12616112a2 | Afterword's features (caps and a monthly allowance), Free and Keeper, Free shrinkable per test |
