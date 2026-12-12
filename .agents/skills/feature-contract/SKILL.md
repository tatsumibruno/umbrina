---
name: feature-contract
description: pm. Use when an Umbrina feature has design and developer working on it (the lead asks for a contract, or the task needs new images or on-screen copy plus code). Writes .gtd/ID/contract.md on the integration branch: assets, copy keys, file owners.
---

# Write the feature contract (pm)

The contract is how design and developer agree without talking to each other. Both read it; only the pm changes it.

## Where

On the integration branch `gtd/ID-slug` (create it from `main` if it doesn't exist), in your own worktree:

```bash
cd /workspaces/umbrina
git worktree add .worktrees/ID-pm -b gtd/ID-slug main   # or without -b if the branch exists
cd .worktrees/ID-pm
```

File: `.gtd/ID/contract.md`, committed as `[GTD #ID] Add feature contract`.

## Template

```markdown
# #ID <title>

Goal: <one sentence>

## Acceptance criteria
- ...

## Assets (design delivers, developer uses)
| File | Used for | Format and size | Fallback when missing |
|---|---|---|---|
| assets/beach/palm-1.png | trees on the beach | transparent PNG, portrait, 768×1024 | code-drawn palm |

## On-screen copy (pt-BR; design writes, developer puts it in code)
| Key | Where | Text |
|---|---|---|
| stage.beach.name | stage menu button | Praia |

## Owners
- design: assets/**, the Images section of AGENTS.md (table and prompts)
- developer: src/**, sw.js, index.html, tests/**, README.md
- shared (only via this contract): copy texts above

## Out of scope
- ...
```

Rules:
- Image names: lowercase, no accents, hyphenated; formats as in the Images section of AGENTS.md.
- Every new image needs a fallback in code, and must go into `ASSETS` (`src/assets.js`) and `IMAGES` (`sw.js`):
  say so in the criteria, the developer owns those files.
- Copy keys are for agreement only; the developer chooses where the text lives in code.

After committing, free the branch so the developer can check it out later for integration:

```bash
cd /workspaces/umbrina && git worktree remove .worktrees/ID-pm
```

End with the GTD block (gtd-turn-end): `result: handoff lead`, `next: ready to split (feature-split)`.
