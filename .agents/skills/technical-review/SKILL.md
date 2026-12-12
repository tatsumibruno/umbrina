---
name: technical-review
description: Use when the Umbrina PM receives an implementation or integration and must review its code before checking the acceptance criteria.
---

# Review the exact implementation (PM)

The PM reviews the code as the first step of `acceptance-check`, in the same task
worktree, on the clean candidate commit. The developer does not review its own work.

Read the diff from main (`git diff main...HEAD`) with the contract and task scope.
Check correctness, regressions, project constraints, privacy, PWA/cache behavior,
relative paths, fallbacks and meaningful tests. Report findings with file/line,
impact and reproducible evidence. Distinguish reviewed behavior from assumptions and
unexecuted camera/browser checks. Do not edit or commit fixes yourself.

Blocking findings → `handoff --from pm --to developer` with the findings; the fixed
candidate is reviewed again. No findings → continue `acceptance-check` and record the
reviewed full SHA in the evidence. No findings is not acceptance. For a parallel
feature, review the final integration; part review alone is insufficient.
