---
name: gtd-turn-end
description: pm, design and developer (devcontainer agents). Use at the end of every turn on an Umbrina GTD task, before your final message, to check git, tests and commits and to write the GTD block the lead records on the board.
---

# End a turn on a GTD task

You have no `gtd`. The lead reads only the last lines of your screen, so your work exists on the board only through
the block you write at the very end.

## Checklist

1. `git status`: only files you own changed (see role-worktree); nothing from other tasks.
2. Checks for what you touched:
   - code: `node --check src/<file>.js` and `node --test`;
   - images: exact names and formats from the Images table in AGENTS.md;
   - anything visible: a quick look with the playwright MCP (see "How to verify" in AGENTS.md), when it's cheap.
3. Commit locally, message in English, starting with the task id:
   `git commit -m "[GTD #12] Add beach palm sprites"`. Never push.
4. Write the block below as the **last thing** in your final message. Nothing after it.

## The block (max 10 lines)

```
GTD #12
result: handoff developer
branch: gtd/12-stages-design @ a1b2c3d
summary: palm-1..3.png and shell.png in assets/beach/; Images table updated
next: register shell in ASSETS, use it for the beach flower beds
```

- `result`: `done` (your part is complete), `handoff <role>` (another role must continue), or `ask` (only the
  person can decide: put the question and the options in `summary`).
- `branch`: branch and short sha of your last commit (`git log -1 --format=%h`). `-` if you changed nothing.
- `summary`: what changed, with files and test results. If something failed, say so.
- `next`: only for `handoff`: what the next role must do.
