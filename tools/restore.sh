#!/usr/bin/env bash
# index.html 被舊的單一檔案覆蓋時：留存對方的版本，再還原成最近一個健檢通過的版本
set -euo pipefail
bad=$(git rev-parse HEAD); check=$(mktemp); cp tools/check.mjs "$check.mjs"
good=""
for c in $(git rev-list --first-parent --max-count=100 HEAD^); do
  dir=$(mktemp -d); git archive "$c" | tar -x -C "$dir"
  if (cd "$dir" && node "$check.mjs" >/dev/null 2>&1); then good=$c; rm -rf "$dir"; break; fi
  rm -rf "$dir"
done
[ -n "$good" ] || { echo "找不到可還原的版本"; exit 1; }
branch="overwritten/$(date -u +%Y%m%d-%H%M%S)-${bad:0:7}"
git push origin "$bad:refs/heads/$branch"
git checkout "$good" -- index.html
for d in css js img manifest.webmanifest; do [ -e "$d" ] || git checkout "$good" -- "$d"; done
node "$check.mjs"
git commit -m "自動還原：index.html 被舊檔覆蓋（原內容留在 $branch）"
git push origin HEAD:main
{ echo "branch=$branch"; echo "good=${good:0:7}"; } >> "${GITHUB_OUTPUT:-/dev/stdout}"
