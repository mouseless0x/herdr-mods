#!/usr/bin/env bash
# Merge or close the pull request for the active Herdr worktree, then remove it.

set -euo pipefail

herdr_bin=${HERDR_BIN_PATH:-herdr}
workspace_id=${HERDR_TARGET_WORKSPACE_ID:-${HERDR_WORKSPACE_ID:-}}

# Background-free Tokyo Night accents that avoid the commonly used blues.
gum_choose_style=(
    --header.foreground "#bb9af7"
    --cursor.foreground "#ff9e64"
    --selected.foreground "#e0af68"
    --item.foreground "#a9b1d6"
)

pause_on_error() {
    printf '\nPress Enter to close...'
    read -r _
}

fail() {
    printf 'pr-finish: %s\n' "$1" >&2
    pause_on_error
    exit 1
}

command -v gh >/dev/null 2>&1 || fail "gh is not installed"
command -v jq >/dev/null 2>&1 || fail "jq is not installed"
command -v gum >/dev/null 2>&1 || fail "gum is not installed"
[[ -n "$workspace_id" ]] || fail "no active Herdr workspace"

workspace_json=$("$herdr_bin" workspace get "$workspace_id" 2>/dev/null) \
    || fail "could not inspect workspace $workspace_id"
checkout_path=$(jq -r '.result.workspace.worktree.checkout_path // empty' <<<"$workspace_json")
repo_root=$(jq -r '.result.workspace.worktree.repo_root // empty' <<<"$workspace_json")
is_linked_worktree=$(jq -r '.result.workspace.worktree.is_linked_worktree // false' <<<"$workspace_json")

[[ -n "$checkout_path" ]] || fail "the active workspace is not a Git worktree"
[[ -n "$repo_root" ]] || fail "the active workspace does not have a repository root"
[[ "$is_linked_worktree" == true ]] || fail "refusing to remove the repository's main checkout"
cd "$checkout_path"

dirty_status=$(git status --short)
if [[ -n "$dirty_status" ]]; then
    printf 'Worktree has uncommitted changes:\n\n%s\n' "$dirty_status" >&2
    fail "commit, stash, or discard the changes before finishing the pull request"
fi

pr_json=$(gh pr view --json number,title,url,state,headRefName,baseRefName 2>/dev/null) \
    || fail "the current branch has no pull request"
pr_number=$(jq -r '.number' <<<"$pr_json")
pr_title=$(jq -r '.title' <<<"$pr_json")
pr_url=$(jq -r '.url' <<<"$pr_json")
pr_state=$(jq -r '.state' <<<"$pr_json")
pr_head=$(jq -r '.headRefName' <<<"$pr_json")
pr_base=$(jq -r '.baseRefName' <<<"$pr_json")
printf -v header 'PR #%s: %s\n%s -> %s' "$pr_number" "$pr_title" "$pr_head" "$pr_base"

if [[ "$pr_state" == OPEN ]]; then
    action=$(gum choose "${gum_choose_style[@]}" --header "$header" \
        "Merge PR (squash)" "Close PR" "Cancel") || exit 0
else
    action="Remove worktree"
    printf -v header '%s\nPR is already %s.' "$header" "${pr_state,,}"
fi

[[ "$action" != Cancel ]] || exit 0
printf -v confirmation_message '%s\n\n%s?' "$header" "$action"
confirmation=$(gum choose "${gum_choose_style[@]}" --header "$confirmation_message" \
    "Yes, continue" "No, cancel") || exit 0
[[ "$confirmation" == "Yes, continue" ]] || exit 0

case "$action" in
    "Merge PR (squash)")
        gh pr merge "$pr_url" --squash || fail "GitHub did not merge the pull request"
        expected_state=MERGED
        ;;
    "Close PR")
        gh pr close "$pr_url" || fail "GitHub did not close the pull request"
        expected_state=CLOSED
        ;;
    "Remove worktree")
        expected_state=$pr_state
        ;;
    *)
        fail "unknown action: $action"
        ;;
esac

actual_state=$(gh pr view "$pr_url" --json state --jq '.state' 2>/dev/null) \
    || fail "could not verify the pull request state"
if [[ "$actual_state" != "$expected_state" ]]; then
    fail "PR is $actual_state, not $expected_state; keeping the worktree open"
fi

if [[ "$action" == "Merge PR (squash)" ]]; then
    git -C "$repo_root" pull \
        || fail "PR merged, but git pull failed in $repo_root"
    "$herdr_bin" worktree open --cwd "$repo_root" --path "$repo_root" --focus \
        || fail "PR merged and pulled, but the repository root could not be opened"
fi

"$herdr_bin" worktree remove --workspace "$workspace_id" \
    || fail "PR updated, but the worktree could not be removed (it may be dirty)"
