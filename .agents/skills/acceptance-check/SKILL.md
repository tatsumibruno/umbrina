---
name: acceptance-check
description: Use when the Umbrina PM refines a request or validates a reviewed implementation against acceptance criteria.
---

# Refine or accept a task (PM)

For a new request, define the goal, observable acceptance criteria, out of scope and
route. Include PWA, no-images fallback and privacy where relevant. Sequential is the
default. Request a contract only when shared decisions or parallel work need one.
A simple refinement needs no commit: include criteria in the GTD handoff.

For finished work:

1. Read the brief, contract and technical-review evidence. Check the reviewed full
   SHA equals the candidate. Missing review returns to lead; it is not a pass.
2. Use `role-worktree` with `--role pm` to claim the SAME sequential/integration
   worktree. Read the diff and commit log; never create a second checkout of the branch.
3. Run `python3 scripts/workflow.py check` on the clean candidate.
4. Use `preview.py start` and open its returned URL with Playwright. Record pass/fail
   evidence for each applicable criterion, including keyboard play, console and
   visual behavior. A fake webcam cannot prove body gestures. For fallback tests use
   a fresh browser context with service workers blocked; otherwise cached images can
   hide missing files. Restore moved images. Test offline separately with SW enabled.
5. Check pt-BR copy, English code, relative paths, docs, CORE/CDN and optional assets.

Do not fix implementation during acceptance. Failure → `handoff developer` with
specific criteria and evidence; technical re-review follows fixes. All pass →
`handoff --from pm --to review` with the accepted full SHA and where to find evidence.
Keep the worktree for revisions. This marks readiness for the person's review,
not publication. Finish with `gtd-turn-end`.
