---
name: feature-split
description: Lead only. Use when an Umbrina task needs both new images/copy (design) and code (developer), to decide between sequential and parallel work and, for parallel, to create the integration branch and the design/dev subtasks. Also use when a subtask reports done, to start integration once both parts are done.
---

# Split a feature between design and developer (lead)

## Sequential or parallel?

Default is **sequential** (pm → design → developer → pm): one branch `gtd/ID-slug`, the task handed from role to role.

Go **parallel** only when both parts are substantial and independent: several new images *and* real code work.
It works because the game runs with missing images (`src/assets.js` falls back to code-drawn visuals), so the
developer can code against image names that don't exist yet.

## Parallel setup

Prerequisite: the pm has refined the task and written the contract (**feature-contract**) on the integration
branch. If not, hand off to pm first and stop.

1. The integration branch is `gtd/ID-slug` (created by the pm with the contract). Create the role branches from it,
   without checking anything out (the main working copy must stay on `main`):
   ```bash
   git -C ~/umbrina branch gtd/ID-slug-design gtd/ID-slug
   git -C ~/umbrina branch gtd/ID-slug-dev gtd/ID-slug
   ```
2. Create the subtasks; each id is printed by `gtd add`:
   ```bash
   gtd add "<title>: images and copy" --project Umbrina --notes "Part of #ID. ..."
   gtd add "<title>: code" --project Umbrina --notes "Part of #ID. ..."
   ```
   Write the notes with **gtd-handoff-brief**: branch `gtd/ID-slug-design` / `-dev`, worktree
   `.worktrees/ID-design` / `ID-dev`, contract `.gtd/ID/contract.md`.
3. `gtd agents`, then `gtd assign SUB TERMINAL` for each (design and developer by tab name).
4. Note it on the parent: `gtd note ID "Split: #A design, #B dev; branches gtd/ID-slug-design, -dev"`.
   The parent stays in `doing` with no agent working on it.

## Both parts done

When a subtask reports `done` (via **gtd-relay**), check its sibling with `gtd list --project Umbrina --json`
(notes "Part of #ID"). When **both** are in `review`:

1. `gtd status A done` and `gtd status B done` (subtasks are internal; the person reviews the parent).
2. Hand the parent to the developer for **feature-integrate**:
   `gtd handoff ID DEV_TERMINAL "<brief: merge gtd/ID-slug-design and -dev into gtd/ID-slug, ...>"`.
3. After integration, the developer hands off to pm for **acceptance-check**, then pm reports done → review.

If the contract has to change midway (a size, a name, a key), the agent says so with `result: ask` or `handoff`.
You hand it to the pm to update the contract, then tell the other agent with a handoff on its subtask.
