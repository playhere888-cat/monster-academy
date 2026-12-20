#!/usr/bin/env bash
# index.html 被舊的單一檔案覆蓋時：留存對方的版本，再還原成最近一個健檢通過的版本
# RESTORE_TARGET 只給測試用（預設 main）
set -euo pipefail
target="${RESTORE_TARGET:-main}"
bad=$(git rev-parse HEAD); check=$(mktemp); cp tools/check.mjs "$check.mjs"
good=""
# HEAD^@＝所有 parent：舊本機 repo 合併主線後推上來時，第一個 parent 是舊的那一側，要連主線一起找（依時間由新到舊）
for c in $(git rev-list --max-count=100 HEAD^@); do
  dir=$(mktemp -d); git archive "$c" | tar -x -C "$dir"
  if (cd "$dir" && node "$check.mjs" >/dev/null 2>&1); then good=$c; rm -rf "$dir"; break; fi
  rm -rf "$dir"
done
[ -n "$good" ] || { echo "找不到可還原的版本"; exit 1; }
branch="overwritten/$(date -u +%Y%m%d-%H%M%S)-${bad:0:7}"
git push origin "$bad:refs/heads/$branch"
git checkout "$good" -- index.html
# 覆蓋時順手刪掉的程式、樣式、圖片也補回來
git diff --name-only --diff-filter=D "$good" HEAD -- js css img manifest.webmanifest | while read -r f; do git checkout "$good" -- "$f"; done
node "$check.mjs"
git commit -m "自動還原：index.html 被舊檔覆蓋（原內容留在 $branch）"
git push origin "HEAD:$target"
{ echo "branch=$branch"; echo "good=${good:0:7}"; } >> "${GITHUB_OUTPUT:-/dev/stdout}"
