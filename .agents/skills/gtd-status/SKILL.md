---
name: gtd-status
description: Use when the person asks the Umbrina lead for status, blockers or work awaiting review.
---

# Report actual board state (lead)

Read `gtd list --project Umbrina --json` and `gtd agents`. Inspect context for blocked,
review and publishing tasks. Report in Portuguese, with decisions needed first.

For each relevant task include ID, outcome, current responsible role, completed step,
next step and blocker. Person-review entries include the PR link, branch/SHA and how to try the result: on the host,
`python3 -m http.server 8080 -d ~/umbrina/.worktrees/ID` (previews in the container
are not reachable from outside).
Distinguish implementation ready, PM review/acceptance, person review and
publication. A commit is not a deployment. updated_at means last update, not active
work time. Do not claim activity merely because a terminal exists.

Do not mutate state for a status request. If the person also answers a pending
question, record the answer and let `gtd-relay` reconcile the next transition.
