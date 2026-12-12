---
name: role-worktree
description: design and developer (devcontainer agents). Use at the start of an Umbrina GTD task that names a branch, to work in your own git worktree under .worktrees/ so you never switch the branch under another agent, and to know which files you may touch.
---

# Work in your own worktree

All agents share `/workspaces/umbrina`. Its checkout stays on `main`: **never** `git checkout`/`git switch` there.
Each task and role gets a worktree inside the repo (`.worktrees/` is git-ignored).

## Start

```bash
cd /workspaces/umbrina
git worktree list                                  # already there? just cd into it
git worktree add .worktrees/ID-ROLE BRANCH         # BRANCH from the task notes / handoff
cd .worktrees/ID-ROLE
git log --oneline -5 && git status
```

`ROLE` is `design` or `dev`. If the branch doesn't exist, it's a sequential task: `git worktree add .worktrees/ID-ROLE -b gtd/ID-slug main`.

Work, test and commit only inside the worktree. To serve it for a check: `python3 -m http.server 8000` from the
worktree folder.

## Files you may touch

| Role | Owns | Never touches |
|---|---|---|
| design | `assets/**`, the Images section of AGENTS.md | `src/`, `sw.js`, `index.html`, `tests/` |
| developer | `src/**`, `sw.js`, `index.html`, `tests/**`, `README.md` | `assets/**` (except deleting a file the contract drops) |

The contract (`.gtd/ID/contract.md`, when there is one) is the pm's. If it's wrong or missing something, don't
work around it: stop and end with `result: ask` (or `handoff pm`) explaining what must change.

## Don'ts

- No `git worktree prune` and no `git worktree remove` of other agents' folders.
- No push, no merge into `main`. Merging the role branches is **feature-integrate** (developer).
- Worktrees are created only from inside the container: the host sees different paths.

End with the GTD block (gtd-turn-end), including `branch: <branch> @ <sha>`.
