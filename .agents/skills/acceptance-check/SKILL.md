---
name: acceptance-check
description: pm. Use when an Umbrina task reaches you, either to refine a new request (goal, acceptance criteria, out of scope, route) or to check a finished branch against its criteria before it goes to the person for review.
---

# Refine or check a task (pm)

The handoff text tells you which: a new request (refine) or a branch to check (check).

## Refine a new request

Work out, from the request and the code:

- **Goal**: one sentence, from the child's or family's point of view.
- **Acceptance criteria**: checkable statements ("the menu shows Praia and Floresta; choosing one starts that
  stage"), including offline (PWA) and no-images fallback when they apply.
- **Out of scope**: what someone might assume but isn't asked.
- **Route**: design only, developer only, sequential (design → developer), or split. Needs new images or copy
  *and* code → write the contract (**feature-contract**) and suggest a split.

Commit nothing for a simple task: put it all in the GTD block (`summary` + `next`), the lead records it. For a
split, the criteria go in the contract.

End: `result: handoff <design|developer|lead>`.

## Check a finished branch

```bash
cd /workspaces/umbrina
git worktree add .worktrees/ID-pm BRANCH && cd .worktrees/ID-pm
git log --oneline main..HEAD
node --test
python3 -m http.server 8000 &
```

With the playwright MCP: load the page, play the feature with the keyboard, read the console. Go criterion by
criterion; for each, pass or fail with what you saw.

Also check the project rules: pt-BR on screen, English in code and commits, relative paths, `sw.js` lists, README
updated when controls or structure changed.

Then `git worktree remove .worktrees/ID-pm` and end with the GTD block:

- all pass: `result: done`, summary for the person in plain words (what changed, how to try it, branch @ sha);
- something fails: `result: handoff <role>`, `next`: exactly what's wrong and where. Don't fix it yourself.
