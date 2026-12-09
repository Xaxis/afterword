# Public site

Anyone can read what Afterword is, how it keeps a plan safe, and how to connect an assistant.

<!-- covers: page:/, page:/how-it-works, page:/for-families, page:/assistants, page:/security, page:/privacy, page:/terms, page:/help, api:GET /robots.txt -->

## Sub-features

- home: what Afterword does, in the founder's plain words, with one way to start.
- how-it-works, for-families, security: the product, the circle and the safety model explained.
- assistants: how to connect Claude or ChatGPT; shows `$PUBLIC_ORIGIN/mcp`.
- privacy, terms: what is kept and why; the "Counting visits" section describes the tracker.
- help: signed-in help (in the app layout).
- robots: disallows the private paths (/plan/, /plans, /settings, /invite/, /oauth/, /api/).
- visit counter: `components/VisitCount.tsx`, Overlook's cookieless script, only in the `(site)`
  layout, with `data-exclude` for private paths.

## How to reach it

- `http://localhost:$PORT/`, `/how-it-works`, `/for-families`, `/assistants`, `/security`,
  `/privacy`, `/terms`, `/robots.txt` without signing in; `/help` signed in.
- Footer links on every page.

## How to check it

Static: no tests; `pnpm lint` runs the em-dash rule over every page.

Runtime:

```sh
for p in / /how-it-works /for-families /assistants /security /privacy /terms; do
  printf '%s ' $p; curl -s -o /dev/null -w '%{http_code}\n' localhost:$PORT$p; done
curl -s localhost:$PORT/ | grep -o 'written down by you'
curl -s localhost:$PORT/ | grep -o 'data-site="ws_[a-z0-9]*"'
curl -s localhost:$PORT/robots.txt
~/.claude/claude-core/bin/heavy pnpm exec tsx --env-file=../../.env scripts/shots.ts $PORT home
~/.claude/claude-core/bin/heavy pnpm exec tsx --env-file=../../.env scripts/shots.ts $PORT how
```

Proves it when: every page answers 200; the home page has its heading and the tracker's
`data-site="ws_3h6bjf3tis"`; `/plan/x` signed out redirects to `/signin` instead (private pages
never load the tracker); robots.txt lists the disallowed paths; the screenshots read well at
both widths.

## Gotchas

- The tracker loads only on the public layout. If it ever appears on `/plan/...`, `/invite/...`
  or `/here/...`, that is a privacy bug: those paths carry plan ids and secret tokens.
- The CSP (src/proxy.ts) allows `https://overlook.technology` in script-src and connect-src only.
- No em dashes anywhere in copy (`node tools/no-em-dash.mjs`).
