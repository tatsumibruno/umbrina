---
name: role-worktree
description: Use when a PM, design or developer starts or resumes an Umbrina task or parallel part.
---

# Prepare or resume a task

Run commands inside the same environment where the
worktrees were created. Keep the primary checkout on main; never prune from the host.

```bash
python3 scripts/workflow.py prepare 42 stage --role design
```

Use the returned absolute `path`. Sequential roles reuse `.worktrees/42` and
`gtd/42-stage`; they do not create one checkout per role. Repeat preparation safely.
A dirty or differently owned worktree stops preparation; preserve changes and ask
the lead to reconcile ownership. Never force a checkout or discard edits.

For a parallel child #43 of parent #42, after the contract is committed (CONTRACT_SHA is its full commit):

```bash
python3 scripts/workflow.py prepare 42 stage --part design --task-id 43 --role design --base CONTRACT_SHA
```

The developer part uses `--part dev --task-id 44 --role developer`. The positional
ID names the parent branch; `--task-id` names the actual board task. Use both in
handoffs. Only create a missing part branch from the agreed integration commit.

A handoff releases ownership to its recipient. A return from lead, person or review
requires the lead's explicit routing instruction and the recorded full commit:
`prepare 42 stage --role developer --resume-from FULL_SHA`. This is routing evidence,
not publication authorization. An active owner must hand off first.

Owners: design owns `assets/**` and AGENTS.md's Images section; developer owns
`src/**`, `sw.js`, `index.html`, `tests/**`, tooling and README implementation updates;
PM owns `.gtd/**`, acceptance criteria and general workflow documentation. Changes
to shared decisions go through PM. Stop your preview before handing off. Keep the
worktree for the next role; cleanup happens after publication, from its own environment.
