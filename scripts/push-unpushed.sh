#!/usr/bin/env bash
# Push commits that exist locally but have not been pushed.
# Does not stage, commit, or include uncommitted working-tree changes.
set -euo pipefail

remote="${1:-origin}"
branch="$(git rev-parse --abbrev-ref HEAD)"

if [[ "$branch" == "HEAD" ]]; then
  echo "Detached HEAD. Checkout a branch first." >&2
  exit 1
fi

if ! git remote get-url "$remote" >/dev/null 2>&1; then
  echo "Remote '$remote' does not exist." >&2
  exit 1
fi

upstream="$(git rev-parse --abbrev-ref --symbolic-full-name '@{u}' 2>/dev/null || true)"

if [[ -z "$upstream" ]]; then
  echo "No upstream for '$branch'. Pushing and setting upstream to $remote/$branch."
  git push -u "$remote" "$branch"
  exit 0
fi

count="$(git rev-list --count '@{u}..HEAD')"
if [[ "$count" -eq 0 ]]; then
  echo "Nothing to push. '$branch' is up to date with $upstream."
  exit 0
fi

echo "Pushing $count commit(s) on '$branch' to $upstream:"
git log --oneline '@{u}..HEAD'
git push "$remote" "$branch"
