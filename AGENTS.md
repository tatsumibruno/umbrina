# AGENTS.md

Guide for coding agents (Claude, Codex, Cursor, etc.) working on the **Umbrina** game.

## What it is

A 3D running game in the browser, made for kids. The child's shadow runs to the End-of-Day Lighthouse
(*Farol do Fim do Dia*): it jumps over **puddles**, ducks under **bats** and collects **fireflies**. There is no
game over: hits only take stars away. Controls: **body through the camera** (MediaPipe Pose, 1 or 2 players)
and **keyboard**. There is no voice or hand control: they were removed on purpose, don't bring them back.

## Project rules

- **Pure static site.** HTML + ES modules + CSS, no build, no bundler, no `package.json`, no framework.
  Dependencies only from a CDN (`importmap` in `index.html` for `three`; MediaPipe imported by URL in `src/pose-worker.js` and `src/pose.js`).
  Pin the version in CDN URLs.
- **Publishing:** the game runs on GitHub Pages: https://tatsumibruno.github.io/umbrina/
  (branch `main`, root folder, HTTPS, which the camera requires). Publishing = the person merging a PR into `main`;
  the deploy takes about a minute.
- **Relative paths** (`src/...`, `assets/...`), because the site is served from `/umbrina/`, not the domain root.
- The `.nojekyll` file must stay at the root.
- **Language:** code, identifiers, comments, file and folder names, `AGENTS.md` and commit messages are in
  **English**. `README.md` is in **Brazilian Portuguese**, like everything the child sees or hears on screen
  (menus, messages, hints, page title), in a simple, friendly tone for kids and families. Don't translate those.
- **Privacy:** the camera image is processed only in the browser. Never send video, images or data
  to servers, and no analytics.

## Working on a feature

Every feature goes through a draft pull request. The plan lives in the PR branch while the work is
in progress, and design and development update it as they go. The skills are in `.agents/skills/`
(shared with Claude through the `.claude/skills` symlink); Claude and Codex read the same files.

| Skill | When | Output |
|---|---|---|
| plan | the person asks for a new feature | draft PR on `feature/<slug>` with the plan in `docs/plans/<slug>.md`, design and development split |
| design | a planned feature needs assets or copy (input: the draft PR) | assets committed and pushed, plan progress updated with each commit |
| develop | a planned feature needs code (input: the draft PR) | code and tests committed and pushed, plan progress updated with each commit |
| handoff | runs automatically at the end of design and develop | when both parts are done: plan moved into the PR description, plan file deleted, PR marked ready for review |

### Flow

1. **plan**: reads the code, asks the person about anything ambiguous, creates `feature/<slug>` from `main`,
   commits the plan and opens a draft PR. If nothing visible changes, Design is `not needed`.
2. **design** and **develop**: can run at the same time on the same branch. Each run creates its own git
   worktree in `.worktrees/<role>-<slug>` (detached at the PR branch), works through its own checklist,
   commits each item together with the plan update and pushes (`git pull --rebase origin <branch>` first),
   and removes the worktree when it finishes.
3. **handoff**: the role that finishes last copies the final plan into the PR description, deletes the plan
   file and marks the PR ready for review. If the other role isn't done, it comments on the PR and stops.
4. **Review and publication**: the person reviews the PR and merges it on GitHub. Merging into `main`
   publishes the game, so agents never merge and never push to `main`.

### Who owns what

- **design**: anything the child sees or hears: `assets/**`, on-screen copy in Brazilian Portuguese, layout,
  HUD, icons, animation feel, and the image guide in `docs/images/` (plus the Images section of this file).
- **develop**: `src/**`, `index.html`, `sw.js`, `tests/**`, tooling, and README updates for controls and structure.
  Uses the copy from the plan as written; asks the person before changing scope.
- A role that finds work for the other one adds an unchecked item to the other section and notes it in the
  plan's Progress, instead of doing it.

### Rules

- Commit messages in English. Stage explicit paths only and check `git status` before committing.
- Run `python3 scripts/workflow.py check` on the final, clean commit of the development part.
- Everything in this file still applies: static site, no build, relative paths, English code, Brazilian
  Portuguese on screen, privacy of the camera image.
- More detail: [docs/workflow/README.md](docs/workflow/README.md).

## Structure

```
index.html          page, HUD, screens (menu, calibration, ending) and importmap
src/main.js         wires everything: menu, camera/keyboard, 1 or 2 players, HUD, debug log, main loop
src/stages.js       stage palettes and scenery settings (path, beach, forest, rain, snow)
src/game.js         Three.js scene and game rules: sky, ground, scenery, spawning, collisions, difficulty (CFG, DIFFICULTY)
src/shadow.js       the Umbrina character, built from shapes so it can mirror the camera pose
src/props.js        canvas textures, image sprites, puddles, bats, lighthouse and the holding-hands light
src/util.js         small shared helpers
src/pose.js         camera + MediaPipe Pose Landmarker (up to 2 people) + skeleton drawing for debug
src/pose-worker.js  runs MediaPipe in a Worker, so the game doesn't freeze while loading or on each frame
src/gestures.js     jump/crouch detection with calibration and automatic tuning (pure, no DOM)
src/players.js      player assignment and proximity detection (pure, no DOM)
src/audio.js        music and sound effects generated with Web Audio (no audio files)
src/assets.js       list of optional images in assets/ (anything missing uses the visuals drawn in code)
src/thumb-layout.js  size and position of the camera thumbnail: limits, default corner, saved value (pure, no DOM)
src/style.css       styles
sw.js               service worker (offline / installable PWA); registered at the end of src/main.js
manifest.webmanifest  PWA manifest (name, icons, colors); icons in assets/icons/
assets/             optional path images; beach/, forest/, rain/ and snow/ contain stage-specific images (see Images below)
tests/              gesture and workflow tests (Node's built-in runner, no dependencies)
scripts/            local workflow and preview helpers (Python standard library)
docs/workflow/      operating guide
docs/images/        image guide: file slots, prompts and art direction per stage
```

## When changing the code

- Keep `src/gestures.js` free of DOM code, so it can be tested in isolation. When you change it, update or add
  tests in `tests/gestures.test.mjs`.
- Images: follow the Images section below and [docs/images/](docs/images/README.md). The game must keep working with no images at all.
- Update `README.md` when controls, keys or the file structure change.
- Existing keyboard shortcuts: `Space`/`↑` jump, hold `↓` crouch, `Enter` restart, `D` camera panel, `V` camera thumbnail,
  `C` recalibrate, `L` download the log, `M` sound, `Esc` menu.
- **Offline (PWA):** `sw.js` precaches the game. Same-origin files are network-first (a push shows up on the
  next load; offline falls back to the cache), CDN files are cache-first. When you add, rename or remove a
  file in `src/`, update the `CORE` list in `sw.js` (an entry that 404s makes the install fail). When you change a CDN
  URL (three.js in `index.html`, MediaPipe in `src/pose.js`/`src/pose-worker.js`), update `sw.js` too and bump
  `CACHE` (`umbrina-v1` → `umbrina-v2`) so the old copies get deleted.
- Pace values are `calm` and `fast` (`DIFFICULTY` in `src/game.js`). Older saves used `crianca`/`adulto`;
  `src/main.js` maps them.

## Images

All visuals are drawn in code; the images in `assets/` are optional and only replace them. Invariants:

- The game must work with **no images at all**: a missing file keeps the code-drawn visual (a 404 in
  the console for it is normal). A missing stage image never falls back to the Bosque image.
- Bosque (path stage) uses `assets/`; Praia, Floresta, Chuva and Neve use the same file names in
  `assets/beach/`, `assets/forest/`, `assets/rain/` and `assets/snow/`. Names are slots, not subjects:
  `puddle.png` is always the jump obstacle and `bat.png` the duck obstacle. The logo and both explorer images
  (`explorer-back.png` and `explorer-back-2.png`) are shared.
- A new slot is registered in `ASSETS` (`src/assets.js`) and used in `src/game.js` with a code-drawn fallback.
- The Umbrina character stays 3D on purpose (she mirrors the camera pose); her color is `SHADOW_COLOR`
  in `src/shadow.js`.

The full guide is in [`docs/images/`](docs/images/README.md). Read the guide, then only the stage file you need:

| File | What's in it |
|---|---|
| [docs/images/README.md](docs/images/README.md) | file slots, formats and sizes, interface icons, how to swap or add an image, gotchas, sizes in code |
| [docs/images/bosque.md](docs/images/bosque.md) | Bosque style prompt and per-image prompts (also logo) |
| [docs/images/beach-forest.md](docs/images/beach-forest.md) | Praia and Floresta style prompt and prompts |
| [docs/images/rain-snow.md](docs/images/rain-snow.md) | Chuva and Neve palettes, obstacles, precipitation, menu copy and prompts |

## How to verify

- Syntax: `node --check src/<file>.js` (check only; there is no build step).
- Tests: `node --test` from the project root (Node 22 or newer).
- Locally use `python3 scripts/preview.py start` from the checkout, then drive the returned URL
  with Playwright. Check the reported root and commit, screenshot, console and keyboard run. Stop it with
  `python3 scripts/preview.py stop`. The fake webcam cannot validate body gestures; use tests and a real person.
- Before finishing the development part: commit, run `python3 scripts/workflow.py check` and
  record browser/offline checks in the plan. Full checks require Node 22+ and a clean checkout.
- In the browser: after the PR is merged, open https://tatsumibruno.github.io/umbrina/ with **Cmd+Shift+R**, play with the
  keyboard and check that the console has no errors. Camera mode needs a real person in front of the webcam.
