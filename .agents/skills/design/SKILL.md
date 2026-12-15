---
name: design
description: Use to produce the design part of a planned Umbrina feature (assets, pt-BR copy, visual decisions) from its draft PR. Commits and pushes each item and keeps the plan's progress up to date, then runs handoff.
---

# Design a planned feature

Input: the number or URL of a draft PR created by `plan`. Output: commits pushed to the PR
branch with the planned assets, each one also updating the plan file.

## 1. Pick the PR and open a worktree

If no PR was given, list the recent drafts and ask the person which one:

```bash
gh pr list --draft --limit 10 --json number,title,headRefName,updatedAt
```

Then get its branch:

```bash
gh pr view <n> --json headRefName,isDraft,body
```

### Open your own worktree

Always work in a new worktree created for this run, never in the main checkout or in another
role's worktree. Design and develop can run at the same time on the same branch, and git checks
a branch out in only one place, so the worktree uses a detached HEAD at the PR branch:

```bash
MAIN="$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)")"
WT="$MAIN/.worktrees/design-<slug>"
git -C "$MAIN" fetch origin <branch>
git -C "$MAIN" worktree add --detach "$WT" origin/<branch>
cd "$WT"
```

`.worktrees/` is git-ignored. If `$WT` already exists (an earlier run stopped halfway), check it as
in the last step: if it is clean and has nothing unpushed, remove it and create it again; otherwise
stop and ask the person what to do with what is left there.

From here on every command runs in `$WT`, including `handoff`. Because HEAD is detached, pull and
push always name the branch:

```bash
git pull --rebase origin <branch>
git push origin HEAD:<branch>
```

The plan is the file in `docs/plans/` on that branch. Read the whole plan, `AGENTS.md` and, when
the plan has images, `docs/images/README.md` plus only the stage file the images belong to
(`bosque.md`, `beach-forest.md` or `rain-snow.md`). If the PR is not a draft, or the plan has no file, stop and tell the person.
If Design is `not needed` or already `done`, say so and go straight to step 4 (still in the worktree).

## 2. Start

Set `Status: in progress` in the Design section, add a line to Progress
(`- <YYYY-MM-DD> design: started`), commit and push.

## 3. Work item by item

For each unchecked item in the Design section:

1. Produce it. Assets are delivered as **real files committed under `assets/`**, never as
   content pasted into the plan. The plan only lists, ticks and links them.
   - Images: follow `docs/images/README.md` and the stage file: exact file name and folder, format and size, real alpha
     for sprites, the object touching the bottom edge where required, seamless tiles and skies,
     the same picture-book style and the stage palette. Look at each image before committing it.
   - Copy: Brazilian Portuguese, simple and friendly for kids and families. Write the exact text
     into the plan so development can use it as written.
   - Icons and other vector art: one `.svg` file per icon or state under `assets/` (e.g.
     `assets/icons/camera-on.svg`, `assets/icons/camera-off.svg`), self-contained (its own
     `viewBox`, colors and gradients, no CSS classes from the page). Development references the
     file and decides how to load it. Never put SVG markup, base64 or other file content in the plan.
   - New images or prompts: update the Files table in `docs/images/README.md` and the prompts in
     the stage file (a new stage gets its own file there, linked from the AGENTS.md Images table).
   - The plan item names an asset without a file path, or asks for the content in the plan: still
     deliver a file under `assets/`, write its path in the item, and add an unchecked Development
     item to wire it in (noted in Progress).
2. Tick the item in the plan (`- [x]`) and add a Progress line, e.g.
   `- <YYYY-MM-DD> design: assets/rain/puddle.png`.
3. Commit the item and the plan together, then push. An asset item's commit must contain the
   asset files themselves: if `git status` shows only the plan, the item isn't done.

```bash
git add assets/<the item's files> docs/images/<file>.md docs/plans/<slug>.md   # copy items: only the plan
git commit -m "Add <item> for <feature>"
git pull --rebase origin <branch>
git push origin HEAD:<branch>
```

Rules:

- Stay in design: don't edit `src/`, `index.html`, `sw.js` or `tests/`. If code is needed to show
  an asset, that is development's job; if the plan forgot it, add an unchecked item to the
  Development section and mention it in Progress.
- Development may be pushing to the same branch: always `git pull --rebase origin <branch>` before pushing.
  If the plan conflicts, keep both sides' changes and only touch the Design section.
- Stage explicit paths only; check `git status` before each commit. Commit messages in English.
- If you can't produce an item (e.g. no image generation available), leave it unchecked, add
  `(blocked: <reason>)` to it, record it in Progress and go on with the rest.

## 4. Finish

Before closing, check that every ticked asset item exists on the branch:
`git diff --stat origin/main...HEAD -- assets/` lists each of them. A missing file reopens its item.

When every Design item is checked, set `Status: done`, add `- <YYYY-MM-DD> design: done`,
commit and push. If something is blocked, leave the status `in progress`.

Then **run the `handoff` skill** (`.agents/skills/handoff/SKILL.md`) as role `design` with the
same PR and the same worktree (`$WT`). Do this automatically, without asking. Then go on to step 5.

## 5. Remove the worktree

Always do this when the run ends, also when `handoff` stopped early or an item is blocked, once
everything is committed and pushed:

```bash
cd "$WT"
git status --porcelain                     # must print nothing
git fetch origin <branch>
git log --oneline origin/<branch>..HEAD    # must print nothing
cd "$MAIN"
git worktree remove "$WT"
git worktree prune
```

If either check prints something, commit and push it first. If that isn't possible, keep the
worktree, never use `--force`, and tell the person its path and what is left in it.

Never push to `main` and never merge.
