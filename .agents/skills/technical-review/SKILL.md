---
name: technical-review
description: Use when an Umbrina implementation or integration is ready for independent technical review before PM acceptance.
---

# Review the exact implementation

The author runs full checks, then requests a separate read-only reviewer agent when
available. Give it the contract, task scope, base/candidate SHAs and test/browser
reports. Do not give it authority to edit, commit, operate GTD or publish.

The reviewer checks the diff for correctness, regressions, project constraints,
privacy, PWA/cache behavior, relative paths, fallbacks and meaningful tests. It
reports findings with file/line, impact and reproducible evidence. Distinguish
reviewed behavior from assumptions and unexecuted camera/browser checks.

Record reviewer identity, candidate full SHA, findings and disposition in task
evidence (lead records it on the board). Blocking findings go back to developer;
fixes require checks and review of the changed candidate. No findings is not PM
acceptance. If no independent reviewer is available, return to lead to arrange one;
do not silently replace it with the author's own approval.

The author then uses `gtd-turn-end` to hand the reviewed candidate to PM. For a
parallel feature, review the final integration; part review alone is insufficient.
