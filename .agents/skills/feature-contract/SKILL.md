---
name: feature-contract
description: Use when the Umbrina PM must define shared design/code decisions before substantial or parallel work.
---

# Define the shared contract (PM)

Use `role-worktree` to prepare the parent task with `--role pm`. Commit
`.gtd/ID/contract.md` on `gtd/ID-slug` with `[GTD #ID] Define feature contract`.

The contract contains:
- Goal, checkable acceptance criteria and out of scope.
- Asset table: exact path, use, format/size, code fallback and owner.
- Final pt-BR copy table: key, screen/location and approved text.
- Ownership and dependencies; parent/child IDs and branches once split.
- Required automated, browser, offline and real-camera checks, where applicable.

Use existing slots (`assets/beach/tree-1.png`, `flowers.png`, etc.) unless a new slot
is required. A new slot needs ASSETS registration, use in the scene, fallback and
optional image-cache coverage; never add optional images to mandatory CORE.

Design supplies visual/copy decisions; PM records them. If decisions are unresolved,
route to design sequentially first. Do not dispatch parallel implementation against
placeholder text or undefined filenames. Contract edits during parallel work pause
affected parts, return ownership to PM, and require both parts to merge the updated
contract commit before resuming; the lead records acknowledgments.

End with `handoff --from pm --to lead`, next: route sequentially or split as agreed.
This releases local ownership; the worktree stays available for integration.
