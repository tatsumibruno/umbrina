---
name: feature-split
description: Use when the Umbrina lead considers parallel design/code work or receives a completed child task.
---

# Split only independent work (lead)

Default: one task, branch and worktree passed sequentially between roles. Split only
substantial asset production and code work whose interfaces are already settled.

Prerequisites: PM contract committed on `gtd/ID-slug`; agreed assets/copy; parent
worktree released to lead. Record the contract's full SHA.

Before creating anything, inspect `gtd context ID` and `gtd list --project Umbrina
--json`. Reuse existing children by parent ID + part + branch, including after an
interruption between creation and the parent note. Never create duplicates on retries.

Create missing children using `gtd add` with notes containing parent ID, part,
branch, contract SHA and complete handoff brief. Record child IDs on the parent.
Design uses `prepare ID slug --part design --task-id CHILD --role design --base
CONTRACT_SHA`; developer uses part `dev`. They create their own branches/worktrees
inside the container; the lead does not create or prune worktrees on the host.
Resolve current terminals with `gtd agents` before assignment.

Each child returns to lead with exact SHA and evidence. Keep both in review until
the parent integration and acceptance pass. Child readiness is not acceptance.
When both are ready, route the parent to developer for `feature-integrate`, including
both child IDs/SHAs, contract SHA and parent resume SHA. Detect an existing integration
assignment before sending another one. If the same terminal already owns the board
task, use `gtd comment ... --by me` instead of self-handoff.

An integration failure reopens only the affected child/contract work, with precise
instructions. After PM accepts the parent, record child completion evidence; close
children with the parent after the person's approval, not before integration.
