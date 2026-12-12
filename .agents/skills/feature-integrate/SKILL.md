---
name: feature-integrate
description: developer. Use when the lead hands you an Umbrina task to integrate a split feature: merge the design and dev branches into the integration branch gtd/ID-slug, wire the new images into ASSETS and sw.js, run the tests.
---

# Integrate design and code (developer)

Branches: `gtd/ID-slug` (integration, has the contract), `gtd/ID-slug-design`, `gtd/ID-slug-dev`.

## 1. Worktree on the integration branch

```bash
cd /workspaces/umbrina
git worktree list                    # gtd/ID-slug must not be checked out elsewhere
git worktree add .worktrees/ID-int gtd/ID-slug
cd .worktrees/ID-int
```

## 2. Merge both parts

```bash
git merge --no-ff gtd/ID-slug-dev -m "[GTD #ID] Merge code"
git merge --no-ff gtd/ID-slug-design -m "[GTD #ID] Merge images and copy"
```

The roles own different files, so conflicts mean someone crossed the line (see role-worktree). Resolve by the
owner's version, and say so in the summary.

## 3. Wire and check against the contract

Go through `.gtd/ID/contract.md`:

- every new image is in `ASSETS` (`src/assets.js`) and `IMAGES` (`sw.js`), with the code-drawn fallback still
  working when the file is missing;
- a file added to `src/` is in `CORE` (`sw.js`); a CDN URL change bumps `CACHE`;
- every copy text from the contract is on screen, exactly as written;
- nothing in the contract is missing on either side. If something is, don't make it up: `result: handoff lead`
  with what's missing and from whom.

Commit fixes as `[GTD #ID] Wire new images`.

## 4. Verify

```bash
node --check src/*.js && node --test
python3 -m http.server 8000 &         # from the worktree
```

Load http://localhost:8000/ with the playwright MCP: no console errors, the new stage/screen shows the images,
and still works after renaming one image away (fallback). Put it back.

## 5. Clean up and hand off

```bash
cd /workspaces/umbrina
git worktree remove .worktrees/ID-int
git worktree remove .worktrees/ID-dev 2>/dev/null; git worktree remove .worktrees/ID-design 2>/dev/null
```

End with the GTD block (gtd-turn-end): `result: handoff pm`, `branch: gtd/ID-slug @ <sha>`,
`next: acceptance-check against .gtd/ID/contract.md`.
