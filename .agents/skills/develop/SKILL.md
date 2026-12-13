---
name: develop
description: Use to implement the development part of a planned Umbrina feature from its draft PR. Commits and pushes each planned step and keeps the plan's progress up to date, then runs handoff.
---

# Implement a planned feature

Input: the number or URL of a draft PR created by `plan`. Output: commits pushed to the PR
branch implementing the Development section, each one also updating the plan file.

## 1. Pick the PR

If no PR was given, list the recent drafts and ask the person which one:

```bash
gh pr list --draft --limit 10 --json number,title,headRefName,updatedAt
```

Then check out its branch and read the plan:

```bash
gh pr view <n> --json headRefName,isDraft,body
git fetch origin && git switch <branch> && git pull --rebase
```

The plan is the file in `docs/plans/` on that branch. Read the whole plan, `AGENTS.md` and the
code it names. If the PR is not a draft, or the plan has no file, stop and tell the person.
If Development is already `done`, go straight to step 4.

## 2. Start

Set `Status: in progress` in the Development section, add a line to Progress
(`- <YYYY-MM-DD> develop: started`), commit and push.

## 3. Work step by step

For each unchecked item in the Development section:

1. Implement it, following AGENTS.md "When changing the code":
   - keep `src/gestures.js` free of DOM code and update `tests/gestures.test.mjs` with it;
   - every new image keeps a code-drawn fallback; register new image names in `src/assets.js`;
   - adding, renaming or removing a file in `src/` updates `CORE` in `sw.js`; changing a CDN URL
     updates `sw.js` and bumps `CACHE`;
   - on-screen text is Brazilian Portuguese; use the copy from the plan's Design section as
     written. If design hasn't delivered it yet, leave that item for last.
2. Check it: `node --check` on each changed `.js` file and `node --test`. For visible changes,
   run `python3 scripts/preview.py start`, play it with the keyboard in Playwright, check the
   console, then `python3 scripts/preview.py stop`.
3. Tick the item (`- [x]`) and add a Progress line, e.g. `- <YYYY-MM-DD> develop: rain particles`.
4. Commit the change and the plan together, then push:

```bash
git add <the item's files> docs/plans/<slug>.md
git commit -m "<what changed>"
git pull --rebase && git push
```

Rules:

- Stay in development: don't create or edit assets or change the planned copy. If the plan is
  wrong or missing something, add a note to Progress and ask the person before changing scope.
- Design may be pushing to the same branch: always `git pull --rebase` before pushing.
  If the plan conflicts, keep both sides' changes and only touch the Development section.
- Stage explicit paths only; check `git status` before each commit. Commit messages in English.
- A failing check blocks the item: fix it or leave the item unchecked with `(blocked: <reason>)`.

## 4. Finish

When every Development item is checked:

1. Run `python3 scripts/workflow.py check` on the clean, pushed commit (syntax, CORE/CDN
   consistency and `node --test`).
2. Tick the acceptance criteria you verified; leave unchecked those that need a real person
   (e.g. body gestures through the camera) and say so in Progress.
3. Set `Status: done`, add `- <YYYY-MM-DD> develop: done (<checks run>)`, commit and push.

Then **run the `handoff` skill** (`.agents/skills/handoff/SKILL.md`) as role `develop` with the
same PR. Do this automatically, without asking.

Never push to `main` and never merge.
