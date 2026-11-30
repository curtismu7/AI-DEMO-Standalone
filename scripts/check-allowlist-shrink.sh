#!/bin/bash
# Final UI standard 2026-11-29 §6a.8: CI fails if scripts/ui-pattern-converted.txt loses a line
# compared with the base branch, unless the PR body says "Owner go: allowlist removal".
# Usage: scripts/check-allowlist-shrink.sh <base-ref>   (default origin/main)
set -u
base="${1:-origin/main}"
file="scripts/ui-pattern-converted.txt"
[ -f "$file" ] || { echo "no allowlist file"; exit 0; }
git rev-parse --verify "$base" >/dev/null 2>&1 || { echo "skip: base $base not found (shallow clone?)"; exit 0; }
body="$(git log -1 --format=%B 2>/dev/null; [ -f /tmp/pr-body ] && cat /tmp/pr-body || true)"
if echo "$body" | grep -q "Owner go: allowlist removal"; then echo "owner go recorded; shrink allowed"; exit 0; fi
lost="$(comm -23 <(git show "$base:$file" 2>/dev/null | sort -u) <(sort -u "$file"))"
if [ -n "$lost" ]; then
  echo "$lost" | sed 's/^/  LOST /'
  echo "FAIL  allowlist shrank against $base without 'Owner go: allowlist removal' in the PR body"
  exit 1
fi
echo "ok    allowlist did not shrink against $base"
