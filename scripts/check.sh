#!/usr/bin/env bash
# Local check, also run by CI: required files exist, every shell script parses, and when a
# package.json exists the lockfile install, typecheck and tests pass.
set -euo pipefail
cd "$(dirname "$0")/.."

required=(README.md LICENSE AGENTS.md THIRD_PARTY_NOTICES.md .env.example .gitignore)
for file in "${required[@]}"; do
  [ -f "$file" ] || { echo "missing: $file" >&2; exit 1; }
done

for script in scripts/*.sh; do
  bash -n "$script"
done

if [ -f package.json ]; then
  command -v pnpm >/dev/null || { echo "pnpm is required (see packageManager in package.json)" >&2; exit 1; }
  pnpm install --frozen-lockfile
  pnpm typecheck
  pnpm test
fi
echo "check: ok"
