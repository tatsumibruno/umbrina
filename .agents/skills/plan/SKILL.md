---
name: plan
description: Use when the person asks to plan a new Umbrina feature. Produces a draft PR whose branch carries a markdown plan, with design (assets, copy) and development split into separate checklists.
---

# Plan a feature

Output: a **draft PR** to `main` on a new `feature/<slug>` branch. The branch holds one commit
with the plan file `docs/plans/<slug>.md`. The `design` and `develop` skills work from that plan.
Do not write game code or assets here.

## 1. Understand the request

- Read `AGENTS.md`, `README.md` and the code the feature touches (`src/`, `index.html`, `sw.js`,
  `assets/`). Find the real files and functions involved; don't guess.
  If the feature touches images, also read `docs/images/README.md` and the stage file involved.
- If the goal, the scope or a visible decision is ambiguous, ask the person before writing the plan.
  Ask everything in one round.
- Decide whether design work is needed. It is needed when the feature adds or changes anything the
  child sees or hears: images in `assets/`, on-screen copy in Brazilian Portuguese, layout, HUD,
  icons or animation feel. If nothing visible changes, mark Design as `not needed`.

## 2. Create the branch and the plan

```bash
git fetch origin
git switch -c feature/<slug> origin/main
```

`<slug>` is short, lowercase and hyphenated, in English (e.g. `rain-stage`). Write
`docs/plans/<slug>.md` with this template, in English except for the copy shown on screen:

```markdown
# Plan: <feature title>

Branch: `feature/<slug>`

## Goal
<what the child or family gets, 1-3 sentences>

## Scope
- ...

## Out of scope
- ...

## Acceptance criteria
- [ ] <observable, testable behavior>

## Design
Status: pending            <!-- pending | in progress | done | not needed -->

### Assets
- [ ] `assets/<path>.png`: where it shows up; format and size; prompt (follow `docs/images/`)

### Copy (pt-BR)
- [ ] <where>: "<exact text>"

### Visual notes
<palette, layout, animation feel; or "none">

## Development
Status: pending            <!-- pending | in progress | done -->

- [ ] <step>: files touched, what changes
- [ ] Tests: <what to add or update in tests/>
- [ ] `sw.js`: CORE / CACHE updates (or "not needed")
- [ ] `README.md` / `AGENTS.md`: updates (or "not needed")

Depends on design: <no | which items; the code must keep working without the images>

## Progress
- <YYYY-MM-DD> plan: created
```

Rules for a good plan:

- Every checklist item is small enough to be one commit, and says which files it touches.
- Keep design and development separate: design owns `assets/**`, the copy and the image guide
  in `docs/images/`; development owns `src/**`, `index.html`, `sw.js`, `tests/**` and README.
  If design decides the copy, development uses it as written.
- The game must keep working with no images: plan the code-drawn fallback for every new asset.
- Every Design asset item names the file design will commit under `assets/` (images, and icons as
  `.svg` files). Never ask design to put markup or file content in the plan; development loads the
  file.
- Respect the project rules: static site, no build, pinned CDN versions, relative paths,
  camera image never leaves the browser.
- If Design is `not needed`, delete its subsections and keep only the `Status` line.

## 3. Commit, push and open the draft PR

```bash
git add docs/plans/<slug>.md
git commit -m "Plan <feature title>"
git push -u origin feature/<slug>
gh pr create --draft --base main --head feature/<slug> \
  --title "<feature title>" --body-file <body file>
```

Write the PR body (in your scratchpad, not in the repo) with: the goal, a link to the plan file
on the branch, the Design status and the Development status. Keep the full plan in the file only;
`handoff` copies it into the PR body at the end.

End by giving the person the PR URL and telling them the next step: run `design` (if needed) and
`develop` with that PR number. Both can run at the same time.

Never push to `main` and never merge.
