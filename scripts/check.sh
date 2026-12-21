#!/usr/bin/env bash
# Local check, also run by CI: required files exist and every shell script parses.
set -euo pipefail
cd "$(dirname "$0")/.."

required=(README.md LICENSE AGENTS.md .env.example .gitignore)
for file in "${required[@]}"; do
  [ -f "$file" ] || { echo "missing: $file" >&2; exit 1; }
done

for script in scripts/*.sh; do
  bash -n "$script"
done
echo "check: ok"
