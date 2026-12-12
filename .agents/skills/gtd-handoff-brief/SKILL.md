---
name: gtd-handoff-brief
description: Lead only. Use whenever you write the text of `gtd handoff` or `gtd assign` notes for an Umbrina agent in the devcontainer. That text is all the agent gets (it can't read the board history), so it must carry goal, criteria, what is done, what is left, branch and rules.
---

# Write a handoff brief (lead)

The agent starts with a cleared conversation and no `gtd`. It gets only the task title, the task notes and your
handoff text. Build the text from `gtd context ID` and the repo, in this shape:

```
Role: <design | developer | pm>
Goal: <one sentence, from the task notes>
Acceptance criteria:
- ...
Done so far: <who did what, with branch and commits: gtd/12-stages-design @ a1b2c3d>
Your part now: <concrete, verifiable>
Not yours: <what another role owns; don't touch it>
Branch / worktree: <branch to work on> in .worktrees/<id>-<role> (see role-worktree)
Contract: .gtd/<parent id>/contract.md on <integration branch> (if there is one)
Rules: <only the AGENTS.md rules that matter here: PWA lists in sw.js, pt-BR copy, images fallback, no push>
End with the GTD block (gtd-turn-end).
```

Keep it under ~25 lines. Point at files and commits instead of pasting their content.

Get the facts, don't recall them:

```bash
gtd context ID
git -C ~/umbrina log --oneline --grep "GTD #ID" --all
git -C ~/umbrina branch --list "gtd/ID-*"
```

Then `gtd handoff ID TERMINAL "<brief>"` (or, for a fresh task, `gtd edit ID --notes "<brief>"` and `gtd assign ID TERMINAL`).
