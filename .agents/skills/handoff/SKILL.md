---
name: handoff
description: Use at the end of the design or develop skill (they run it automatically) to check whether a planned Umbrina feature is complete; if so, moves the plan into the PR description, deletes the plan file and marks the draft PR ready for review.
---

# Hand off a planned feature

Input: the PR, the role that just finished (`design` or `develop`) and its worktree (`$WT`). Whoever finishes last
turns the PR into "ready for review".

## 1. Get the latest state

Work in the caller's worktree; never switch branches in the main checkout. Its HEAD is detached,
so pull and push name the branch:

```bash
cd "$WT"
git pull --rebase origin <branch>
git status
```

The working tree must be clean and pushed. If it isn't, commit or report what is left before
going on. Read the plan in `docs/plans/` again: the other role may have pushed since.

## 2. Check your own part

- `design`: every item in the Design section is checked and its status is `done`.
- `develop`: every item in the Development section is checked, its status is `done`, and
  `python3 scripts/workflow.py check` passes on the current commit.

If your part isn't done (an item is blocked or unchecked), don't go on: report what is missing
and stop. The PR stays in draft.

## 3. Check the other part

- `design` looks at Development; `develop` looks at Design (`not needed` counts as done).
- If the other part isn't `done`, post a short PR comment and stop. The PR stays in draft:

```bash
gh pr comment <n> --body "<role> done. Waiting for <other role>: <items still open>."
```

## 4. Everything is done: mark the PR ready

1. If design delivered after the last development commit, run `python3 scripts/workflow.py check`
   again on the current commit. A failure stops here: report it and keep the draft.
2. Build the PR description: a short summary of what changed, the checks run, what still needs
   a real person (camera gestures, real devices), then the full final plan under a
   `## Plan` heading. Write it to your scratchpad and apply it:

```bash
gh pr edit <n> --body-file <body file>
```

3. Delete the plan file, commit and push:

```bash
git rm docs/plans/<slug>.md
git commit -m "Remove the plan for <feature>"
git pull --rebase origin <branch>
git push origin HEAD:<branch>
```

4. Mark the PR ready for review:

```bash
gh pr ready <n>
```

## 5. Report

Tell the person, in Brazilian Portuguese: the PR URL, whether it is now ready for review or
still waiting for the other role (and for what), and anything that needs a real person to test.

Don't remove the worktree here: the calling skill does that after `handoff` returns.

Never merge and never push to `main`: publishing the game is the person's decision.
