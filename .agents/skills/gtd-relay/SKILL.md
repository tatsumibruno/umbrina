---
name: gtd-relay
description: Use when the Umbrina lead receives a board event, repeated event, agent result or interrupted handoff.
---

# Reconcile and relay a board event (lead only)

Read `gtd context ID`, including existing notes and decisions, before acting. The
container agents cannot read or write GTD. Record their evidence, never implement work.

Find the final GTD block and check task ID, role, branch/SHA, summary and evidence.
If truncated, use `hc read TERMINAL --lines 80`. If still missing, request recovery
with `gtd comment ID "..." --by me` or ask the person; do not infer completion.
Never hand a task to the same terminal with `gtd handoff`; use a comment for a new turn.

## Retry contract

Identify the event using the board event ID; when unavailable, use task ID + role +
branch/SHA + result + summary. Look for its recorded decision before repeating it.
Record an intent note before a transition; after an interruption, inspect the actual
assignee/status and existing linked children to complete only the missing actions.
An intent alone is not proof that an action succeeded. Finish with `gtd decided ID`.
These are recovery rules, not an atomic board transaction; one lead processes events.

## Routing

- `handoff lead`: return to coordination. Read `next`, then split, integrate, resolve
  a dependency or request information. Never assign the task to the lead's terminal.
- `handoff pm|design|developer`: resolve the current terminal by tab name using
  `gtd agents`; send a complete `gtd-handoff-brief`. Do not reuse stored terminal IDs.
- Implementation ready: route to PM (`technical-review`, then `acceptance-check`).
- Parallel part ready: mark the child review and use `feature-split`; it is not parent acceptance.
- `done` from PM after criterion-by-criterion validation of the whole task: verify the
  accepted branch and full SHA, then push that task branch and open a PR to `main`.
  The person has authorized this branch push and PR creation without asking again;
  container agents never push. Find and reuse the existing PR on retries or after a
  revised candidate receives new PM acceptance; update its branch to the accepted SHA.
  Verify the PR is open, targets `main`, and its head is the accepted full SHA. Record
  its URL and SHA in the task before setting review. If pushing, opening, updating or
  verifying the PR fails, record the blocker and do not present the task as ready.
- `done` from another role on a whole task: route to PM, not the person.
- `ask`: record the precise question with `gtd ask`. Dirty work retains its current
  owner until recovery; a manual block does not release the helper's ownership.

Record role, branch, full SHA, evidence and pending checks using `gtd note` before
routing. If a handoff returns from lead/person/review, include the exact SHA for
`prepare --resume-from`. Only route after the answer/decision is actually recorded.
Never close a parent or publish based on an agent saying done. Use `gtd-close` only
with the person's recorded authorization. End every event with `gtd decided ID`.
