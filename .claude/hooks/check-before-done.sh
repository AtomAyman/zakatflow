#!/usr/bin/env bash
# Stop hook: before Claude says it's done, run lint and tests if app code changed.
# Exit 2 sends the failure back to Claude so it keeps working on it.
set -u
input=$(cat)

# Already continuing because of this hook: don't loop forever.
if printf '%s' "$input" | grep -q '"stop_hook_active"[[:space:]]*:[[:space:]]*true'; then
  exit 0
fi

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0

# Files changed but not committed, plus commits not yet pushed.
changed=$(
  {
    git status --porcelain 2>/dev/null | cut -c4-
    git diff --name-only '@{u}..HEAD' 2>/dev/null
  } | sort -u
)

# Only app code and its config count.
if ! printf '%s\n' "$changed" | grep -qE '^(src/|scripts/|package(-lock)?\.json$|tsconfig\.json$|eslint\.config\.mjs$|next\.config\.ts$|vitest\.config\.ts$)'; then
  exit 0
fi

if [ ! -d node_modules ]; then
  echo "Skipped lint and tests: run npm ci first." >&2
  exit 0
fi

if ! out=$(npm run lint --silent 2>&1); then
  printf 'Lint failed. Fix these before finishing:\n%s\n' "$(printf '%s' "$out" | tail -40)" >&2
  exit 2
fi

if ! out=$(npm test --silent 2>&1); then
  printf 'Tests failed. Fix these before finishing:\n%s\n' "$(printf '%s' "$out" | tail -60)" >&2
  exit 2
fi

exit 0
