---
name: feature-integrate
description: Use when the Umbrina developer integrates completed parallel parts into their parent task branch.
---

# Integrate reviewed parts (developer)

Claim the existing parent worktree through `role-worktree`, using the lead's exact
`--resume-from` SHA. Read the contract and both child reports. Confirm the branch tips
match the SHAs handed over; otherwise reconcile with lead before merging.

Merge the dev and design commits separately with `git merge --no-ff` and English
`[GTD #ID] ...` messages. Resolve conflicts by intent and contract, not blindly by
file ownership. On ambiguity, record the conflict and return to lead/PM; do not reset
or discard either side. Resume an existing merge before attempting another one.

Verify assets use the agreed slots, ASSETS and optional IMAGES coverage, code fallbacks,
CORE additions/removals, matching pinned CDN URLs and CACHE bump for CDN changes.
Copy must match the contract. Missing deliverables go back to the responsible part.

Commit integration fixes, run `python3 scripts/workflow.py check`. Start the identified preview; inspect visuals, keyboard play and
fallbacks with an uncached/service-worker-blocked context. Test offline separately.
Stop the preview and hand the parent to PM using `gtd-turn-end`;
PM reviews the integration (`technical-review`).

Keep parent and child worktrees for revision until publication. Never remove another
agent's worktree or silently ignore cleanup errors.
