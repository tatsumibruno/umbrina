---
name: gtd-close
description: Use when the person has approved a specific Umbrina candidate and explicitly authorized publication.
---

# Publish an authorized candidate (lead)

Read `gtd context ID`: require PM acceptance (it includes the code review), full approved SHA and
recorded publication authorization. Approval persists across turns; do not ask again
when already granted for this candidate. Approval of the result alone does not imply
an unrequested publication. Record missing authorization and keep the task in review.

Before any merge, verify the recorded PR is open, targets main, and its head is the
approved full SHA. If the head differs, stop and return the candidate for PM acceptance
and renewed person review and authorization; update the same PR after acceptance.
Verify clean main, correct personal remote/account and local main
matching origin/main after fetch. Inspect the complete candidate diff. If main has
advanced with other work, return integration to developer and review the resulting
candidate before publishing; do not silently add unreviewed changes.

Run the authorized local `--no-ff` merge, then:

```bash
.devcontainer/dev.sh python3 scripts/workflow.py check   # Node 22 is in the container; the host has 18
python3 scripts/workflow.py release-check APPROVED_FULL_SHA
```

Both must succeed before `git push origin main`; GitHub then marks the PR merged. The helper checks version identity,
not the person's authorization. Never push after a failed check. Preserve a failed
merge/test state and report it; do not reset it away.

Retry recovery: inspect main, candidate, origin/main and prior notes first. Reuse an
already completed merge; a failed push resumes at push after rechecking authorization
and version. If origin/main already has the approved merge, do not publish again.
If new commits appeared, return to review instead of treating old approval as current.

After push, record the published commit and keep the task pending until GitHub Pages
`gh api repos/tatsumibruno/umbrina/pages/builds/latest` shows status `built` for the
pushed main commit and https://tatsumibruno.github.io/umbrina/ answers 200. The lead
does not play-test. A deploy failure is a publication blocker, not done. Do not
assert success from elapsed time.

Only then close the parent and its children with `gtd status ID done`, and report the
actual live result. Cleanup is separate: stop task previews and remove only clean,
released worktrees from inside their original environment; delete only merged local
branches. Never prune on the host, force deletion or suppress cleanup errors. Cleanup
failure does not undo a successful deploy; record the leftover precisely.
