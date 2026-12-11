#!/usr/bin/env bash
# Publish or update a talk directory on its own single-commit orphan branch
# in biprateep/presentations and trigger GitHub Pages deployment.
#
# Usage:
#   ./publish_talk.sh <BranchName> <DeckDir>
# Example:
#   ./publish_talk.sh ML4PS2026 /home/bid13/Documents/presentations/ml4ps_2026_tfm_photoz
set -euo pipefail

if [[ $# -ne 2 ]]; then
  echo "Usage: $0 <BranchName> <DeckDir>" >&2
  exit 1
fi

BRANCH="$1"
DECK_DIR="$(cd "$2" && pwd)"
REPO_URL="${PRESENTATIONS_REPO_URL:-git@github.com:biprateep/presentations.git}"
REPO_SLUG="${PRESENTATIONS_REPO_SLUG:-biprateep/presentations}"

if [[ "$BRANCH" == "main" || "$BRANCH" == "master" || "$BRANCH" == "gh-pages" ]]; then
  echo "Refusing to overwrite reserved branch: $BRANCH" >&2
  exit 1
fi

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

cp -a "$DECK_DIR/." "$TMP_DIR/"
rm -rf "$TMP_DIR/.git"
touch "$TMP_DIR/.nojekyll"

cd "$TMP_DIR"
git init -q
git checkout -q --orphan "$BRANCH"
git add -A
git commit -q -m "Publish $BRANCH"
git remote add origin "$REPO_URL"
git push --force origin "$BRANCH"

echo "Pushed orphan branch '$BRANCH' to $REPO_URL."
if command -v gh >/dev/null 2>&1; then
  gh workflow run deploy.yml --repo "$REPO_SLUG" || true
  echo "Triggered Pages deployment workflow."
fi
echo "Live URL: https://biprateep.de/presentations/${BRANCH}/"
