#!/usr/bin/env bash
set -euo pipefail

GH_BIN="${GH_BIN:-$HOME/.local/bin/gh}"
REPO_NAME="${1:-opengame-jam-1}"

cd "$(dirname "$0")"

"$GH_BIN" auth status
if git remote get-url origin >/dev/null 2>&1; then
  git remote remove origin
fi

"$GH_BIN" repo create "$REPO_NAME" \
  --public \
  --description "Foldlight — Chromatic Symmetry & Color Fusion Puzzle Game (OpenGame Game Jam #1)" \
  --source=. \
  --remote=origin \
  --push

OWNER="$("$GH_BIN" api user --jq .login)"

# Enable GitHub Pages from main branch root (fallback-safe if already enabled)
"$GH_BIN" api "repos/${OWNER}/${REPO_NAME}/pages" \
  -X POST \
  -f build_type="legacy" \
  -f "source[branch]=main" \
  -f "source[path]=/" >/dev/null 2>&1 || true

echo "Repository: https://github.com/${OWNER}/${REPO_NAME}"
echo "Live Game : https://${OWNER}.github.io/${REPO_NAME}/"
