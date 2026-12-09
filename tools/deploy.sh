#!/usr/bin/env bash
# Ships HEAD to production on Vercel (project "afterword", team xaxis-projects), then checks that the
# new deployment answers /api/health. The tree must be clean: what deploys is what's committed.
# From Overhead's tools/deploy.sh (UPSTREAM.md). Usage: tools/deploy.sh [--preview]
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
if [ -n "$(git status --porcelain --untracked-files=no -- . ':!apps/web/next-env.d.ts')" ]; then
  echo "deploy: commit or discard local changes first; the deploy ships HEAD." >&2
  exit 1
fi
# Every package's types and the lint must pass before anything ships: one package's tsc alone once
# let core's tests ship broken.
pnpm -s typecheck >/dev/null || { echo "deploy: pnpm typecheck fails; fix it first." >&2; exit 1; }
pnpm -s lint >/dev/null 2>&1 || { echo "deploy: pnpm lint fails; fix it first." >&2; exit 1; }
# Read only what the CLI needs, without sourcing .env (its values aren't shell-quoted).
val() { node -e 'const l=require("fs").readFileSync(".env","utf8").split("\n").find(x=>x.startsWith(process.argv[1]+"="));process.stdout.write(l?l.slice(process.argv[1].length+1):"")' "$1"; }
export VERCEL_TOKEN="$(val VERCEL_TOKEN)"
export VERCEL_ORG_ID="$(val VERCEL_TEAM_ID)"
export VERCEL_PROJECT_ID="$(val VERCEL_PROJECT_ID)"
bypass="$(val VERCEL_BYPASS)"
target=(--prod)
[ "${1:-}" = "--preview" ] && target=()
log="${TMPDIR:-/tmp}/afterword-deploy.log"
# A production deploy migrates first: migrations only add, so the code still serving runs on them.
# The migrator prints counts only; any connection string an error might echo is dropped.
if [ "${1:-}" != "--preview" ]; then
  { pnpm -C apps/web -s db:migrate 2>&1; } | sed '/postgres:\/\//d'
fi
# Upload HEAD itself, from an export of it, so local builds and .env never ride along.
tree=$(mktemp -d "${TMPDIR:-/tmp}/afterword-deploy.XXXXXX")
trap 'rm -rf -- "$tree"' EXIT
git archive HEAD | tar -x -C "$tree"
cd "$tree"
out=$(vercel deploy "${target[@]}" --yes --format json --token "$VERCEL_TOKEN" --scope xaxis-projects 2>"$log") || { tail -30 "$log" >&2; exit 1; }
url=$(printf '%s' "$out" | python3 -c 'import sys,json; d=json.load(sys.stdin); u=d.get("deployment",d).get("url",""); print(u if u.startswith("http") else "https://"+u)')
echo "deploy: $url"
# *.vercel.app deployment URLs sit behind Vercel Authentication; the bypass header lets this through.
status=$(curl -s -o /dev/null -w '%{http_code}' -H "x-vercel-protection-bypass: ${bypass}" "$url/api/health")
echo "deploy: /api/health answered $status"
[ "$status" = "200" ]
if [ "${1:-}" != "--preview" ]; then
  live=$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 https://afterword.diy/api/health || true)
  echo "deploy: https://afterword.diy/api/health answered ${live:-nothing} (000 until DNS points at Vercel)"
fi
