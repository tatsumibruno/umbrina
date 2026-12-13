# Umbrina workflow

Every feature is a draft pull request to `main`, planned, designed and developed by agents using the
skills in `.agents/skills/` (`plan`, `design`, `develop`, `handoff`). The person reviews the PR and
merges it; merging publishes the game on GitHub Pages. Agents never merge and never push to `main`.

Requirements: Git, the GitHub CLI (`gh`, logged in), Python 3 and Node 22 or newer. The game stays a
static site with no build step.

## Lifecycle of a feature

```
plan ──► draft PR (feature/<slug>, docs/plans/<slug>.md)
           ├── design  ─┐  each item: commit (item + plan) and push
           └── develop ─┤
                        └─► handoff ──► PR ready for review ──► person merges ──► published
```

1. **plan** creates `feature/<slug>` from `origin/main`, writes `docs/plans/<slug>.md`, pushes and
   opens the draft PR. The plan has a goal, scope, acceptance criteria and two checklists, Design and
   Development, each with a `Status` (`pending`, `in progress`, `done`; Design can be `not needed`).
2. **design** and **develop** take the PR number (or list the recent drafts and ask). They can run at
   the same time, each in a new worktree of its own (see Worktrees below). Each item of their checklist
   is one commit with the item and the ticked plan, pushed right away after
   `git pull --rebase origin <branch>`. Each role only edits its own section of the plan, plus a line
   in Progress.
3. **handoff** runs automatically at the end of design and develop. It checks the caller's part and
   then the other one. If the other part isn't done, it comments on the PR and stops. If everything is
   done, it puts the final plan in the PR description, deletes the plan file, pushes and runs
   `gh pr ready`.
4. The person reviews the PR. Changes requested in review are done on the same branch with design or
   develop. Merging the PR publishes the game in about a minute.

## Worktrees

Every design or develop run works in a new git worktree, never in the main checkout, so the two roles
never share a working tree:

- created at the start in `.worktrees/<role>-<slug>` (git-ignored) with
  `git worktree add --detach <path> origin/<branch>`. HEAD is detached because git checks a branch out
  in only one place, so pulls and pushes name the branch: `git pull --rebase origin <branch>` and
  `git push origin HEAD:<branch>`;
- `handoff` runs in the same worktree;
- removed at the end with `git worktree remove` once it is clean and everything is pushed, also when the
  run stops on a blocked item. A worktree with unpushed work is kept and reported, never forced away.

## The plan file

`docs/plans/<slug>.md` exists only while the PR is a draft. It is the shared state between design and
development: the checklists say what is left and Progress says what happened, with dates. A blocked
item stays unchecked with `(blocked: <reason>)`. When the PR becomes ready, the plan lives on in the
PR description.

## Checks

```bash
python3 scripts/workflow.py check --static-only  # while editing
python3 scripts/workflow.py check                # on a clean commit
```

The check runs `node --check` on every file in `src/` and `sw.js`, checks `.nojekyll`, checks that
`CORE` in `sw.js` lists only existing paths and covers every JS/CSS file in `src/`, checks that the
three.js and MediaPipe CDN URLs are pinned and match `sw.js`, then runs `node --test`. It doesn't
download anything.

It does not prove visual quality, image completeness, `CACHE` bumps, offline behavior or body gestures:
check those in the browser and record what couldn't be tested in the plan's Progress.

GitHub Actions (`.github/workflows/checks.yml`) runs the same check on pushes to `main` and
`feature/**` and on pull requests. It never deploys.

## Previews

```bash
python3 scripts/preview.py start   # prints URL, root, branch and commit
python3 scripts/preview.py status
python3 scripts/preview.py stop
```

Start picks a free localhost port, so two checkouts can be previewed at once. Open the URL with
Playwright inside the container (the container publishes no ports). Restart after a commit. Use a fresh
browser context with service workers blocked to check missing images, and a separate one with service
workers enabled for offline tests. The fake webcam can't validate body gestures: those need a real
person.
