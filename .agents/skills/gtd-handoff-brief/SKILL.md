---
name: gtd-handoff-brief
description: Use when the Umbrina lead writes task notes, a handoff or a recovery instruction for a container agent.
---

# Supply the next turn's entire context

Build from `gtd context ID` and actual branch history. Agents start with cleared
conversations and cannot access the board. Keep the brief concise; link committed
contracts and evidence instead of duplicating them.

```text
Role: pm | design | developer
Task: #ID; parent #PARENT and part if applicable
Goal: ...
Acceptance criteria: ... (or committed contract path + SHA)
Done: role, branch, full commit, checks/review evidence
Your part: concrete deliverable and expected recipient
Not yours: other owners and excluded scope
Branch/worktree: exact branch and prepare command
Contract: path and agreed full commit, or none
Recovery: dirty files/merge/ownership state, or none
Required checks: automated, browser, offline, camera as applicable
End: gtd-turn-end block; commit locally; never push
```

Use `--task-id CHILD` when the branch belongs to a parent. Include `--resume-from
FULL_SHA` only after explicitly routing a returned lead/person/review handoff. Never
invent approval, review or tests. A simple PM refinement can have no branch yet.

Resolve terminal IDs at dispatch time. Existing task: `gtd handoff`; a new task gets
notes before `gtd assign`. Same-terminal follow-up: `gtd comment ... --by me`.
