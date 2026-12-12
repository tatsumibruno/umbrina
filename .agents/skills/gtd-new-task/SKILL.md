---
name: gtd-new-task
description: Use when the person asks the Umbrina lead for new work, a bug fix or a future idea.
---

# Create and route work (lead)

Read the request and existing project tasks first. On retries, reuse the task created
for this request rather than duplicating it. Distinct requests may have similar titles;
compare scope and history, not just the name.

Create a short outcome-based title and notes preserving the person's constraints.
Do not invent acceptance criteria. Use `gtd add ... --project Umbrina --notes ...`.

- Feature or unclear scope → PM refinement.
- Clear, reproducible pure bug → developer.
- Only settled assets/copy → design.
- Future idea → someday, no assignment.

Use `gtd-handoff-brief` before assignment, and resolve roles with `gtd agents`. Keep
at most one active implementation task per role; queue additional work explicitly.
Only split through `feature-split`. Never assign implementation to the lead.
Tell the person the task ID, responsible role and any actual blocker.
