---
name: gtd-turn-end
description: Use when a container agent finishes an Umbrina task turn, reports a blocker or hands work to another role.
---

# Finish with reproducible evidence

Read `docs/workflow/README.md`. A complete implementation is not yet accepted or published.

1. Inspect `git status` and the diff. Stage only task-owned paths and commit locally
   with an English `[GTD #ID] ...` message. Never push.
2. Developer: run `python3 scripts/workflow.py check` after the commit. Full checks
   require a clean tree and write evidence for that exact commit. Any commit or edit
   invalidates it; `--static-only` never counts as full verification.
3. Obtain technical review (`technical-review`) before PM acceptance. Record the
   reviewed SHA, reviewer and findings. Fixes require new checks and review evidence.
4. For visible changes, use the preview helper and record the URL, tested commit,
   keyboard actions, console findings and screenshot location. Missing optional image
   404s are expected. Record camera/body and offline checks not performed.
5. Stop the preview, then generate the final block:

```bash
python3 scripts/preview.py stop
python3 scripts/workflow.py handoff 42 --from developer --to pm --summary 'Feature implemented' --evidence 'Technical review SHA and browser evidence location' --next 'Validate the acceptance criteria'
```

Use the actual ID and evidence, never copy the example claims. `handoff` prints a
block and transfers local ownership; it does not message anyone. Repeating the same
handoff before the recipient claims it returns the same block.

For design → developer use `--from design --to developer`. Parallel parts return
`--to lead` for integration. PM acceptance uses `--to review` (prints `result: done`);
only PM can use it and full checks must match the current commit.

An interrupted/blocked turn may leave edits: write a manual GTD block with `result:
ask` or `handoff lead`, exact branch/SHA, dirty paths and the blocker. Do not claim
completion, discard edits or transfer active ownership. The lead arranges recovery
with the current owner first. Simple refinement without a branch uses `branch: -`.
Always end the final message with the block, at most 10 lines, nothing after it.
