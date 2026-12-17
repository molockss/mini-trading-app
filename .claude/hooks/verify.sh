#!/usr/bin/env bash
input=$(cat)
if printf '%s' "$input" | grep -Eq '"stop_hook_active"[[:space:]]*:[[:space:]]*true'; then
    exit 0
fi
cd "$CLAUDE_PROJECT_DIR" || exit 0
if git diff --quiet HEAD -- 2>/dev/null && [ -z "$(git ls-files --others --exclude-standard)" ]; then
    exit 0
fi
if ! output=$(pnpm turbo run lint typecheck 2>&1); then
    printf 'Lint or typecheck is failing. Fix it before stopping.\n\n%s\n' "$(printf '%s' "$output" | tail -40)" >&2
    exit 2
fi
exit 0
