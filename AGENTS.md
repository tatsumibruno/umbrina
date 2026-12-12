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
  (branch `main`, root folder, HTTPS, which the camera requires). Publishing = commit and push to `main`;
  the deploy takes about a minute.
- **Relative paths** (`src/...`, `assets/...`), because the site is served from `/umbrina/`, not the domain root.
- The `.nojekyll` file must stay at the root.
- **Language:** code, identifiers, comments, file and folder names, `AGENTS.md` and commit messages are in
  **English**. `README.md` is in **Brazilian Portuguese**, like everything the child sees or hears on screen
  (menus, messages, hints, page title), in a simple, friendly tone for kids and families. Don't translate those.
- **Privacy:** the camera image is processed only in the browser. Never send video, images or data
  to servers, and no analytics.

## Working as a team (Herdr GTD)

Work on Umbrina is split between several agents in Herdr, coordinated through the `gtd` board (project
**Umbrina**). Each task has a full history; that history, not your memory, is the source of truth.

### Roles

Agents are recognized by their **tab name** (`umbrina / pm`, …), shown by `gtd agents`. Terminal ids (`t5c`, …)
change when terminals are reopened; never write them down as permanent.

| Tab | Agent | Does | Doesn't |
|---|---|---|---|
| `lead` (orchestrator) | Claude | reads each board event, picks who works next, creates tasks when the person asks | write code, edit files or do the task itself |
| `pm` | Claude | turns a request into a clear task: goal, scope, acceptance criteria, which files and rules apply; checks the result against the criteria; keeps `AGENTS.md` and `README.md` up to date | implement features |
| `design` | Codex | anything the child sees or hears: layout, HUD, screens, copy in Brazilian Portuguese, images and prompts (see Images), icons, animation feel | game logic, gestures, service worker |
| `developer` | Codex | implements in `src/`, `sw.js`, `index.html`; adds or updates tests; runs `node --test` | change scope or copy decided by pm/design without asking |

### Flow of a task

1. **Inbox**: the person (or the lead, when asked) creates the task.
2. **pm**: refines it in its GTD block (goal, acceptance criteria, what's out of scope; the lead records it). Hands off to `design` if
   anything visible changes, otherwise to `developer`.
3. **design**: decides the look, copy and assets; records them in its GTD block, then hands off to `developer`.
4. **developer**: implements, runs `node --test`, checks the PWA rules (`CORE` and `CACHE` in `sw.js`), commits locally,
   runs `python3 scripts/workflow.py check` and hands off to `pm`.
5. **pm**: reviews the code and checks against the acceptance criteria. If something is missing, hands back with precise instructions;
   if it's fine, ends with `result: done` and a summary for the person.
6. **Review**: after PM acceptance, the lead pushes the task branch, opens or updates its PR to `main`,
   records the PR URL and accepted SHA, and sets review. The person has authorized this branch push and PR
   creation without asking each time; container agents never push. If the PR cannot be opened, report the
   blocker instead of presenting the task as ready. The person reviews the PR.
   **Nobody pushes to `main` before the person approves**: a push publishes the
   game to GitHub Pages for real players. After approval and authorization to publish, the lead merges and pushes (skill `gtd-close`).

Small tasks may skip steps (a pure bug fix can go straight to `developer`); the lead decides that from the task.

### Rules for every agent

- **Your conversation is cleared before every board message.** Everything you need is in that message and in the
  repo; the final GTD block must carry or reference committed context needed by the next role.
- **`pm`, `design` and `developer` run in the devcontainer, where there is no `gtd`.** Don't try to run it (ignore the
  `gtd ...` lines in the board message). The board message brings the task and what the previous role passed on;
  read the repo and `git log` for the rest. The lead records your work on the board from your GTD block.
- **End every turn with a GTD block, as the very last thing you write.** The lead only sees the last lines of your
  screen, so keep it under 10 lines and write nothing after it:

  ```
  GTD #ID
  result: done | handoff <role> | ask
  branch: <branch> @ <full sha of the candidate>
  summary: what changed (files, commits, tests run), or the question for the person
  evidence: checks and browser evidence; explicitly name untested behavior
  next: what's left for the next role (handoff only)
  ```
- Stay in your role. If a task needs another role, hand off instead of doing it.
- Work only on the task you were given. Don't commit other tasks' uncommitted changes; check `git status` before committing.
- Everything in this file still applies: static site, no build, relative paths, English code, Brazilian Portuguese on screen,
  privacy of the camera image.

### The lead records for the container agents

The lead runs outside the container and is the only agent with `gtd`. When an agent ends a turn, the board sends the
lead an event (`[GTD evento]`); `gtd context ID` shows the end of that agent's screen, with its GTD block. The lead
records it and acts on it (skill `gtd-relay`), and ends every event with `gtd decided`. It never runs `gtd done`:
only the person authorizes closure; the lead records it after verified publication (skill `gtd-close`). The lead coordinates; it never does a task itself, so never
assign a task to the lead's own terminal.

### Reliable task workflow

The operational contract is [docs/workflow/README.md](docs/workflow/README.md).
Use its helpers through Python 3; no helper operates GTD, messages others, merges or pushes.

- Sequential work uses one `gtd/ID-slug` branch and `.worktrees/ID` worktree, explicitly
  passed between roles. The primary checkout stays on main. `role-worktree` uses
  `python3 scripts/workflow.py prepare`; never open the same branch in a second worktree.
- Parallel design/dev parts require a stable PM contract. Their branch/worktree uses
  the parent ID and a part suffix; board reports use the child ID (`--task-id`).
- Design owns assets and the Images section; developer owns code, tests, tooling and
  README implementation updates; PM owns contracts, acceptance criteria and general
  process documentation. PM validates README accuracy. Shared decisions go through PM.
- Commits are English, prefixed `[GTD #ID]`. Commit only explicit task paths.
- Run `python3 scripts/workflow.py check` after committing: clean exact SHA, individual
  syntax checks, CORE/CDN consistency and `node --test`. Partial checks do not count.
- Use `scripts/preview.py start|status|stop`: dedicated port and verified root per
  worktree. Stop your preview at handoff. Never assume port 8000 serves your branch.
  Previews are reachable only inside the container.
- Implementation → PM code review and acceptance → lead pushes the task branch and opens or updates
  its PR → person review → authorized publication. Record the PR URL, full candidate SHA and evidence.
- `handoff lead` returns to coordination, never self-assignment. Repeated board events
  reconcile history and actual state before creating tasks or sending another handoff.
- An interruption preserves changes/ownership; a failed check blocks progress.
  Agents report dirty paths, merge state and exact next action instead of guessing.
- Keep worktrees for revision. Remove only clean, released worktrees after publication,
  from the same environment that created them. Never prune container paths on the host.
- Verify the PR head matches the approved SHA before publication; a revised candidate needs new PM
  acceptance and updates the same PR. Main merges use `--no-ff` only after the person's approval.
  Pushing the merge to main publishes the game and GitHub marks the PR merged. Publication needs recorded
  authorization for that candidate; do not ask twice for authorization already given.
  `release-check` verifies main matches the approved version, but does not grant permission.
  Close tasks only after the deployment is confirmed.

### Skills

`.agents/skills/` is shared with Claude through the `.claude/skills` symlink.

| Skill | Who | When |
|---|---|---|
| gtd-new-task | lead | create and route requested work |
| gtd-relay | lead | reconcile every event and retry |
| gtd-handoff-brief | lead | supply the next agent's entire context |
| gtd-status | lead | report actual progress and blockers |
| feature-split | lead | independent parallel parts and integration readiness |
| gtd-close | lead | publish the approved version and verify deployment |
| acceptance-check | pm | refine requests and validate criteria |
| feature-contract | pm | define shared decisions before parallel work |
| role-worktree | pm, design, developer | prepare/resume a task safely |
| design-spec | design | assets, copy and visual decisions |
| feature-integrate | developer | merge parallel deliverables |
| technical-review | pm | review the exact candidate's code before acceptance |
| gtd-turn-end | pm, design, developer | report evidence and transfer ownership |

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
src/audio.js        music and sound effects generated with Web Audio (no audio files)
src/assets.js       list of optional images in assets/ (anything missing uses the visuals drawn in code)
src/style.css       styles
sw.js               service worker (offline / installable PWA); registered at the end of src/main.js
manifest.webmanifest  PWA manifest (name, icons, colors); icons in assets/icons/
assets/             optional path images; beach/, forest/, rain/ and snow/ contain stage-specific images (see Images below)
tests/              gesture and workflow tests (Node's built-in runner, no dependencies)
scripts/            local workflow and preview helpers (Python standard library)
docs/workflow/      operating guide
```

## When changing the code

- Keep `src/gestures.js` free of DOM code, so it can be tested in isolation. When you change it, update or add
  tests in `tests/gestures.test.mjs`.
- Images: follow the Images section below. The game must keep working with no images at all.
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

All visuals work without images: they are built from Three.js shapes and textures drawn on canvas.
The images in `assets/` are optional and replace those visuals for Bosque, the path stage. Praia, Floresta, Chuva and Neve use the same filenames in `assets/beach/`, `assets/forest/`, `assets/rain/` and `assets/snow/`. Missing stage images use that stage’s code-drawn visuals. `puddle.png` and `bat.png` are the jump and duck obstacle slots in every stage. The logo and explorer are shared from `assets/`. `src/assets.js` looks for each name in the `ASSETS`
list (with `HEAD`); whatever exists is used and anything missing keeps the visuals from code. A 404 in the console
for an image that doesn't exist is normal. To undo a swap, just delete the file.

The beach palette is peach, sea-glass teal, rose and lilac; the forest palette is indigo, moss green, dusty violet and warm golden lights. Keep the same cozy picture-book style and real transparency for sprites. In the stage folders the tree slots depict palms or pines, `flowers.png` depicts shells or mushrooms, `puddle.png` depicts a sea pool or log, `bat.png` depicts gulls or owls, and `sun.png` is a moon in the forest. The shared firefly and lighthouse remain recognizable.

### How to swap an image

1. Generate the image in the same style as the others (style prompt and prompts below; generate them all in the
   same image-generator conversation to keep the look consistent).
2. Save it in `assets/` for Bosque or in the stage folder listed above, with the **exact name** from the table (lowercase, no accents, hyphenated) and in the given format.
3. Commit locally and follow PM review and acceptance and the person’s publication approval. After the approved deployment, open the site with **Cmd+Shift+R** and look for this console line:
   `[Umbrina] images found in assets/: …`.

New image (not in the list yet): register the name in `ASSETS` (`src/assets.js`), use it in
`src/game.js` keeping the code-drawn visuals as the fallback, and add it to the table and prompts below.

### Files

| File | Where it shows up | Format and size |
|---|---|---|
| `sky-day.jpg` | sky at the start (sunset) | **2:1** panoramic JPG, e.g. 2048×1024 |
| `sky-night.jpg` | sky at the end (night) | **2:1** panoramic JPG, e.g. 2048×1024 |
| `sun.png` | sun setting on the horizon | transparent PNG, square, 512×512 |
| `path.png` | path ground (repeats) | **seamless** square PNG/JPG, 512×512 |
| `grass.png` | grass on the sides (repeats) | **seamless** square PNG/JPG, 512×512 |
| `tree-1.png`, `tree-2.png`, `tree-3.png` | trees along the path | transparent PNG, portrait, e.g. 768×1024 |
| `flowers.png` | little flower beds | transparent PNG, landscape, e.g. 1024×512 |
| `puddle.png` | puddle (obstacle: jump) | transparent PNG, **top-down view**, 1024×512 |
| `bat.png` | bat (obstacle: duck) | transparent PNG, front view, 1024×512 |
| `firefly.png` | fireflies to collect | transparent PNG, square, 256×256 |
| `star.png` | star the shadow turns into at the end | transparent PNG, square, 512×512 |
| `lighthouse.png` | End-of-Day Lighthouse, at the end of the path | transparent PNG, **very tall**, e.g. 512×1536 |
| `explorer-back.png` | painted back view of the shadow (hair, cape and scarf) while she runs | transparent PNG, portrait |
| `logo.png` | "Umbrina" title in the menu | transparent PNG, landscape, e.g. 1200×400 |

### Style prompt (send before the prompts for each image)

```
You are going to create a set of images for a children's browser game called "Umbrina".
Story: a child's shadow comes to life and runs along a dirt path to a lighthouse,
while day turns into night (sunset → dusk → starry night).

Style for ALL images (keep it the same across them):
- children's picture-book illustration, cute and cozy, soft rounded lines, simple shapes
- digital painting with a light gouache/watercolor texture, no thick black outlines
- sunset palette: peach, coral, pink, lilac and midnight blue, with soft greens for nature
- nothing scary: even the bats are cute
- no text, no letters, no watermark, no frame
- when I ask for a "transparent background", deliver a PNG with a truly transparent background (alpha channel),
  the whole object inside the image, centered, no shadow on the ground and no scenery behind

I'll ask for one image at a time. Confirm you understood.
```

### Prompts for each image

#### sky-day.jpg
```
360° panoramic sky in equirectangular projection (2:1 ratio, 2048x1024) to use as a game background.
Sunset: low sun, sky in a gradient from peach and coral near the horizon up to pink and lilac at the top,
soft rounded clouds tinted pink. The horizon line sits exactly at half the image height;
the bottom half can be a flat peach tone. The left and right edges must join seamlessly.
No sun drawn (the sun is a separate image), no ground, no trees, no text.
```

#### sky-night.jpg
```
Same 2:1 equirectangular panoramic sky (2048x1024), now at night: deep midnight blue at the top, dark lilac
near the horizon, lots of twinkling little stars of different sizes, a few thin clouds lit by the moon,
calm and cozy mood (nothing scary). Horizon at half height, bottom half a flat dark lilac tone.
Left and right edges seamless. No big moon, no ground, no text.
```

#### sun.png
```
Sunset sun, an orange-golden circle with a soft glow around it, in the style of the set. Transparent background, 512x512.
```

#### path.png
```
Square 512x512 texture that tiles seamlessly on all four sides (seamless tile), seen from above:
a light packed-dirt path, sand/peach colored, with small pebbles and a few little leaves,
in the painted style of the set. No strong shadows and no large objects.
```

#### grass.png
```
Square 512x512 texture that tiles seamlessly on all four sides (seamless tile), seen from above:
soft green grass with little tufts and a few tiny flowers, in the painted style of the set, no strong shadows.
```

#### tree-1.png / tree-2.png / tree-3.png  (generate three variations)
```
Cute, rounded tree seen from the front, big soft crown, short trunk, picture-book style.
Variation 1: round green crown. Variation 2: taller teardrop-shaped crown. Variation 3: crown with some
pink flowers. Transparent background, the whole tree in the image with the base of the trunk touching the bottom edge, 768x1024.
```

#### flowers.png
```
A low little flower bed (pink, yellow, white and lilac flowers) with small leaves, seen from the front, very low and
wide. Transparent background, the flowers touching the bottom edge, 1024x512.
```

#### puddle.png
```
Water puddle seen exactly from above (top-down), irregular rounded oval shape, light blue reflecting
the pink sky with a white shine, a very thin rim of wet dirt. Transparent background, 1024x512, filling almost
the whole width.
```

#### bat.png
```
Cute baby bat, front view, wings open, round dark-lilac body, big shiny eyes,
rosy cheeks, a little smile. Nothing scary. Transparent background, 1024x512, wings spanning the width.
```

#### firefly.png
```
Small cute firefly with its bottom glowing yellow-green and a soft halo of light around it.
Transparent background, 256x256, centered.
```

#### star.png
```
Chubby, rounded five-pointed star, golden and shiny, with a smiling little face and a glow
around it (it's the child's shadow that turned into a star). Transparent background, 512x512.
```

#### lighthouse.png
```
Cute, tall lighthouse striped white and coral, with a lit yellow lantern at the top and a little coral roof,
front view, picture-book style. Transparent background, the whole lighthouse in the image with its base touching
the bottom edge, very tall and narrow image (512x1536). The lit lantern sits near the top.
```

#### logo.png
```
Logo with the word "Umbrina" in rounded, cute letters, in a peach, pink and lilac gradient,
with a small smiling child-shadow silhouette next to it and a few little stars. Transparent background, 1200x400.
```
(Here the text is wanted: check that the generator spelled "Umbrina" correctly.)

### Stage images (Praia and Floresta)

Beach images go in `assets/beach/`, forest images in `assets/forest/`, with the same file names as the table above.
The names are slots, not subjects: `puddle.png` is the jump obstacle (sea pool / log), `bat.png` the duck obstacle
(gull / owl), `tree-1..3.png` the tall scenery (palms / pines), `flowers.png` the low scenery (shells / mushrooms) and,
in the forest, `sun.png` is the moon. A missing stage image uses that stage's code-drawn visual, never the Bosque image.
The logo and `explorer-back.png` are shared from `assets/`. Generate each set in one conversation, starting with this style prompt:

```
Create a set of images for the children's browser game Umbrina. A child's shadow runs to the End-of-Day Lighthouse, this time along a beach at dusk or through a moonlit forest. Match the existing children's picture-book style across both places: cozy rounded silhouettes, simple shapes, gentle digital gouache or watercolor texture, and soft edges. Use peach, sea-glass teal, rose and lilac at the beach. Use indigo, moss green, dusty violet and warm golden lights in the forest. Give obstacles a clear silhouette and keep every animal friendly. Paint sprites in clear local colors because the game darkens them as the run progresses. For transparent images, deliver a PNG with a real alpha channel, the whole object in frame, and no painted background, checkerboard or cast shadow. Leave out text, frames and watermarks.
```

#### Praia (`assets/beach/`)

| File | Prompt |
| --- | --- |
| `sky-day.jpg` | 360° equirectangular beach-dusk sky, 2:1 JPG, 2048 × 1024. Muted lavender overhead, wide peach and rose band at the horizon, a few thin softly brushed pink clouds. Horizon at half height, lower half flat peach, seamless left and right edges. Sky alone, without a sun, ocean or shore. |
| `sky-night.jpg` | Matching 360° equirectangular night sky, 2:1 JPG, 2048 × 1024. Deep maritime indigo overhead fading to dusty lilac, airy cloud wisps and small ivory stars. Horizon at half height, lower half flat dusty lilac, seamless left and right edges. Sky alone, without a sun, moon, ocean or shore. |
| `sun.png` | Golden-peach round sun at dusk with a soft coral halo that fades to alpha. Center it on a transparent 512 × 512 PNG. |
| `path.png` | Square 512 × 512 PNG, seamless on all four edges. Top-down compact beach sand, pale peach with tiny shell flecks and soft powdery grain. Subtle tones and even lighting. |
| `grass.png` | Square 512 × 512 PNG, seamless on all four edges. Top-down slightly darker rose-tan sand with sparse grains and tiny shell chips. Even lighting. The sea and foam are drawn in the scene. |
| `tree-1.png` | Rounded palm with a gently leaning cinnamon-brown trunk and five wide sea-glass green fronds, straight-on view. Transparent 768 × 1024 PNG, full crown visible, base of trunk touching the bottom edge. |
| `tree-2.png` | Tall, nearly upright palm with layered sage and teal fronds and a segmented warm-brown trunk, straight-on view. Transparent 768 × 1024 PNG, whole tree visible, base touching the bottom edge. |
| `tree-3.png` | Shorter palm with a curved trunk and a broad crown of jade fronds with soft peach tips in the dusk light, straight-on view. Transparent 768 × 1024 PNG, whole tree visible, base touching the bottom edge. |
| `flowers.png` | Low, wide group of small ribbed peach, ivory and lilac seashells seen from the front. Transparent 1024 × 512 PNG, bases touching the bottom edge. |
| `puddle.png` | Top-down shallow turquoise pool left by a wave, irregular wide oval, thin wet-sand rim, pale reflection and two ivory foam crescents. Transparent 1024 × 512 PNG, filling almost the whole width. |
| `bat.png` | Front view of a friendly little ivory gull, long smooth open wings with lavender-gray tips in a shallow V, round body, short gold beak and two shiny plum eyes. Transparent 1024 × 512 PNG, wings spanning the width. |
| `firefly.png` | Small round friendly firefly with a yellow-green glowing abdomen, tiny soft wings, and a delicate halo. Centered transparent 256 × 256 PNG. Match the firefly used on Bosque. |
| `star.png` | Rounded golden five-pointed star with a small smiling face and a gentle warm halo. Centered transparent 512 × 512 PNG. Match the star used on Bosque. |
| `lighthouse.png` | End-of-Day Lighthouse seen from the front, tall tapering tower with cream and sea-glass teal stripes, small teal roof and yellow lit lantern near 82% of image height measured from the base. Transparent 512 × 1536 PNG, entire tower visible with its base touching the bottom edge. |

#### Floresta (`assets/forest/`)

| File | Prompt |
| --- | --- |
| `sky-day.jpg` | 360° equirectangular early-night sky, 2:1 JPG, 2048 × 1024. Slate indigo above, muted periwinkle at the horizon, a few pale stars and very thin lavender clouds. Horizon at half height, lower half flat periwinkle, seamless left and right edges. Sky alone, without a moon, trees or ground. |
| `sky-night.jpg` | Matching 360° equirectangular late-night sky, 2:1 JPG, 2048 × 1024. Deep ink blue above, muted blue-violet near the horizon, small warm ivory stars scattered unevenly, a few high mist streaks. Horizon at half height, lower half flat blue-violet, seamless left and right edges. Sky alone, without a moon, trees or ground. |
| `sun.png` | Small round ivory-blue moon, a few barely visible pale lavender craters, a soft cool halo that fades to alpha. Centered transparent 512 × 512 PNG. |
| `path.png` | Square 512 × 512 PNG, seamless on all four edges. Top-down warm taupe packed forest soil with tiny muted leaves and warm pebble flecks. Keep the pattern low contrast with even lighting. |
| `grass.png` | Square 512 × 512 PNG, seamless on all four edges. Top-down forest floor covered in soft moss, muted teal-green tufts and a few little brown needles. Soft detail with even lighting. |
| `tree-1.png` | Straight-on rounded pine with three flared tiers in moss and muted teal, short plum-brown trunk. Transparent 768 × 1024 PNG, whole tree visible, base touching the bottom edge. |
| `tree-2.png` | Straight-on tall slender pine with loosely layered blue-green tiers and a few sage highlights, short plum-brown trunk. Transparent 768 × 1024 PNG, whole tree visible, base touching the bottom edge. |
| `tree-3.png` | Straight-on stout pine with broad padded layers, muted jade foliage and subtle dusty violet shadows, short plum-brown trunk. Transparent 768 × 1024 PNG, whole tree visible, base touching the bottom edge. |
| `flowers.png` | Low, wide group of round dusty-pink and pale peach mushrooms on a few mossy cushions, front view. Transparent 1024 × 512 PNG, bases touching the bottom edge. |
| `puddle.png` | Top-down view of one low fallen branch spanning horizontally across the image, warm plum-brown bark, subtle pale grooves, two small moss patches and a light band where the outer bark curls away near the ends. Broad, rounded shape, transparent 1024 × 512 PNG, filling almost the whole width. |
| `bat.png` | Front view of a sleepy friendly little owl in flight, rounded mauve body, pink-beige belly, two cream face discs with large plum pupils, tiny gold beak and gently spread fan-shaped violet wings. Transparent 1024 × 512 PNG, wings spanning the width. |
| `firefly.png` | Small round friendly firefly with a yellow-green glowing abdomen, tiny soft wings, and a delicate halo. Centered transparent 256 × 256 PNG. Match the firefly used on Bosque. |
| `star.png` | Rounded golden five-pointed star with a small smiling face and a gentle warm halo. Centered transparent 512 × 512 PNG. Match the star used on Bosque. |
| `lighthouse.png` | End-of-Day Lighthouse seen from the front, tall tapering tower with cream and dusty violet stripes, a small violet roof and a warm golden lantern near 82% of image height measured from the base. Transparent 512 × 1536 PNG, entire tower visible with its base touching the bottom edge. |

### Stage images and design (Chuva and Neve)

Both stages lead to the Farol do Fim do Dia as dusk gives way to night. Use the same rounded picture-book shapes, soft edges and gouache texture as the other stages. Preserve the shared Umbrina character, yellow-green firefly and golden ending star. Use the following palettes and silhouettes for both code-drawn and optional image art.

| Scene element | Chuva (`rain`) | Neve (`snow`) |
| --- | --- | --- |
| Sky | Layered slate clouds. Dusk `#62768C` overhead and `#C69DA4` at the horizon, then night `#1C2B44` and `#46566F`. A small muted apricot sun glows through a break in the clouds. | Open lavender dusk `#8B92C7` overhead and `#F3BCB7` at the horizon, then night `#222B57` and `#646F9C`. A small ivory moon glows above the snow. |
| Path and sides | Wet blue-gray cobbles `#687783` with subdued pale edges `#8D9EA7`. Dark blue-green verges `#365F59` with low tufts of reeds. Confine the cobble sheen to short strokes so the obstacle puddles have a distinct broad reflection. | Packed blue-lavender snow `#A4AFCE` with muted tracks `#8698BB`. Soft ivory-blue drifts `#DCE9F5` sit along the sides, dotted with low berry shrubs `#AA506F`. Keep the lane visibly darker than the banks at night. |
| Trees | Round drooping willow crowns in jade and dark teal (`#548577`, `#34675E`), with curved umber trunks. Vary the width, lean and height. | Slender birches with cool ivory trunks `#E3E9F2`, plum-gray bark marks `#65677F` and rounded clumps of snow on short branches. Vary the shape and number of trunks. |
| Jump obstacle | A wide, irregular teal rain puddle `#318A9C` with a dark rim `#224F62` and two pale ripple arcs `#C9F3F1`. | A broad low mound of snow `#E8F4FF` with a defined blue edge `#546B9A` and a soft lavender shadow. The top-down silhouette spans the lane and stands out from the darker packed snow. |
| Duck obstacle | A friendly swallow with swept wings, a forked tail, an ivory belly `#FAE7CF` and blue wings `#476D9A`. The pale face and belly stay visible against slate skies. | A coral diamond kite `#E77782` with cream panels `#FFF1D6`, rounded corners and a short tied ribbon tail. Keep the diamond prominent at duck height. |
| Lighthouse | Cream and maroon bands (`#FFF0DC`, `#A44F63`), a matching maroon roof and a warm golden lantern. | Cream and periwinkle bands (`#FFF3E5`, `#6274AF`), a snow cap on the roof and a warm golden lantern. |

Keep the strongest contrast in the lane on the jump obstacle, the duck obstacle and the fireflies. Use the existing dusk-to-night progression and check these silhouettes at the darkest point of the run.

#### Precipitation

Both effects run continuously from the start of the run until the ending, including the approach to the lighthouse. Draw them in the scene with depth occlusion from characters and obstacles. Keep the closest particles outside the playable lane and distribute particles across both sides and the middle distance. Keep the HUD and hints above the scene. Use a fixed pool per effect and reuse particles as they fall out of view. Clear the effect when leaving the stage or returning to the menu, and reset it on restart. The target counts below are upper bounds, including on tablets.

| Effect | Shape and opacity | Motion and density |
| --- | --- | --- |
| Rain | Thin pale blue-gray streaks `#C1D9EC`, 0.18–0.34 m long, around 18–28% opacity. | Up to 64 streaks. Fall at 8–11 m/s with a steady 1.2 m/s drift to the right. Vary length and spacing so the streaks read as a gentle shower. |
| Snow | Soft matte ivory-blue dots `#E7F1FF`, 0.035–0.08 m in diameter, around 28–48% opacity. The dots stay smaller and cooler than the fireflies. | Up to 48 flakes. Fall at 0.7–1.3 m/s with a slow side-to-side drift of up to 0.2 m. Vary the phase across flakes. |

#### Menu and run copy

Use the existing `copy` fields in `src/main.js`. Keep the shared story ending about collecting `vaga-lumes`. Story icons are decorative. Use the stage art when present and the specified icons if the slots are missing.

| Field | Chuva | Neve |
| --- | --- | --- |
| Menu label | Chuva | Neve |
| `intro` | A chuva fez poças pelo caminho! | A neve cobriu o caminho! |
| `action` | `: pule as <b>poças</b>{puddle}, passe por baixo dos <b>passarinhos</b>{bat}` | `: pule os <b>montinhos de neve</b>{puddle}, passe por baixo das <b>pipas</b>{bat}` |
| `how` | `<b>Pule</b> por cima das poças e <b>agache</b> pra passar por baixo dos passarinhos.` | `<b>Pule</b> por cima dos montinhos de neve e <b>agache</b> pra passar por baixo das pipas.` |
| Jump hint | PULE A POÇA! | PULE O MONTINHO! |
| Duck hint | PASSARINHO! ABAIXA! | PIPA! ABAIXA! |
| Story fallback icons (`puddle`, `bat`, `firefly`) | 💧 🐦 ✨ | ❄️ 🪁 ✨ |

#### Image prompts

Start each set with the stage style prompt above and use the Chuva or Neve palette in the scene table. Keep precipitation out of the paintings so the moving drops and flakes stay readable. Use true alpha for sprites, with the whole subject in frame. Keep ground tiles seamless on all four edges and keep text and frames out of all art.

| File | Chuva prompt (`assets/rain/`) | Neve prompt (`assets/snow/`) |
| --- | --- | --- |
| `sky-day.jpg` | 360° equirectangular slate-blue dusk sky with broad rounded cloud layers and a muted rose strip at the horizon. Sky only, no sun. Horizon at half height, flat rose below, wrap seamlessly. JPG, 2048 × 1024. | 360° equirectangular winter dusk sky, open lavender with a warm pink horizon and a few wispy clouds. Sky only, no moon. Horizon at half height, flat pink below, wrap seamlessly. JPG, 2048 × 1024. |
| `sky-night.jpg` | 360° equirectangular rainy night sky, soft layered navy cloud cover fading to blue-gray at the horizon. Sky only, no sun. Horizon at half height, flat blue-gray below, wrap seamlessly. JPG, 2048 × 1024. | 360° equirectangular winter night sky, deep violet-blue above and muted periwinkle at the horizon with a few tiny ivory stars. Sky only, no moon. Horizon at half height, flat periwinkle below, wrap seamlessly. JPG, 2048 × 1024. |
| `sun.png` | Small muted apricot dusk sun with a soft halo feathered to alpha. Centered transparent PNG, 512 × 512. | Small ivory winter moon with faint lavender craters and a soft halo feathered to alpha. Centered transparent PNG, 512 × 512. |
| `path.png` | Top-down wet blue-gray rounded cobbles, softly brushed joints and short pale damp highlights. Even lighting, seamless PNG, 512 × 512. | Top-down packed blue-lavender snow with faint shallow tracks and a fine soft grain. Even lighting, seamless PNG, 512 × 512. |
| `grass.png` | Top-down blue-green wet grassy verge with sparse tufts and subtle dark soil. Even lighting, seamless PNG, 512 × 512. | Top-down ivory-blue snow with gently shaded shallow ripples. Even lighting, seamless PNG, 512 × 512. |
| `tree-1.png` | Front-view willow with a wide drooping jade crown and a short curved umber trunk. Transparent PNG, 768 × 1024, trunk touching the bottom edge. | Front-view tall ivory birch with plum-gray bark marks, short branches and a few rounded snow caps. Transparent PNG, 768 × 1024, trunk touching the bottom edge. |
| `tree-2.png` | Front-view tall willow with a narrow dark teal curtain of leaves and a gently leaning umber trunk. Transparent PNG, 768 × 1024, trunk touching the bottom edge. | Front-view pair of slender birch trunks leaning apart, with short rounded snow-covered branches. Transparent PNG, 768 × 1024, trunks touching the bottom edge. |
| `tree-3.png` | Front-view low willow with a broad blue-green crown in two soft lobes and a curved forked trunk. Transparent PNG, 768 × 1024, trunk touching the bottom edge. | Front-view slightly bent birch with a split upper branch, plum-gray bark marks and a soft mantle of snow. Transparent PNG, 768 × 1024, trunk touching the bottom edge. |
| `flowers.png` | Front-view low, wide group of soft mint and teal reeds in three tufts. Transparent PNG, 1024 × 512, bases touching the bottom edge. | Front-view low, wide group of berry shrubs with dusty rose berries and small ivory snow caps. Transparent PNG, 1024 × 512, bases touching the bottom edge. |
| `puddle.png` | Exact top-down broad teal rain puddle with an irregular rounded edge, a dark blue rim and two clear pale ripple arcs. Horizontal silhouette filling most of the width. Transparent PNG, 1024 × 512. | Exact top-down view of one broad low oval snow mound, with a distinct blue rim, soft lavender inner shading and an ivory-blue top. Horizontal silhouette filling most of the width. Transparent PNG, 1024 × 512. |
| `bat.png` | Front-view friendly little swallow in flight. Long swept blue wings, ivory belly, round eyes, small beak and a short visible forked tail. Wings span most of the width. Transparent PNG, 1024 × 512. | Front-view coral-and-cream diamond kite, rounded corners, simple panels and a short ribbon tail with two small bows tucked below the diamond. Fill the available height with the diamond and short tail. Transparent PNG, 1024 × 512. |
| `firefly.png` | Match Caminho’s friendly yellow-green firefly with tiny wings and a warm halo. Centered transparent PNG, 256 × 256. | Match Caminho’s friendly yellow-green firefly with tiny wings and a warm halo. Centered transparent PNG, 256 × 256. |
| `star.png` | Match Caminho’s rounded smiling golden star and soft warm halo. Centered transparent PNG, 512 × 512. | Match Caminho’s rounded smiling golden star and soft warm halo. Centered transparent PNG, 512 × 512. |
| `lighthouse.png` | Front-view tall cream-and-maroon striped tower with a maroon roof and a warm lantern at 82% of the image height from the base. Transparent PNG, 512 × 1536, tower base touching the bottom edge. | Front-view tall cream-and-periwinkle striped tower with a snow-capped roof and a warm lantern at 82% of the image height from the base. Transparent PNG, 512 × 1536, tower base touching the bottom edge. |

### Gotchas

- **Truly transparent background:** if the image comes with a drawn checkerboard or a white background, ask
  "redo it with a real transparent background (PNG with alpha channel)". A white background becomes a white rectangle in the game.
- **Object touching the bottom:** trees, flowers and the lighthouse are positioned by the image's bottom edge. If
  there's empty space below, they'll look like they're floating: crop the image.
- **Sky:** if a vertical "seam" shows behind, the image doesn't wrap at the edges. Ask again, stressing
  "left and right edges seamless". The center of the image is what shows in front of the player.
- **Ground textures:** if repeating "squares" show up, the texture isn't seamless. Ask again.
- The game darkens all images by itself as night falls, so draw everything in daytime colors.

### Sizes in code

If an image comes out too big or too small, the sizes are in `src/game.js` and `src/props.js`:

| What | Where to look | Current value |
|---|---|---|
| Tree height | `imageSprite(treeImgs[...], 4.5 + Math.random() * 2)` | 4.5 to 6.5 m |
| Flower height | `imageSprite(this.assets.flowers, 0.9)` | 0.9 m |
| Puddle width | `const w = 3.8;` in `makePuddle` (`src/props.js`) | 3.8 m (the path is 4.4) |
| Bat height | `const h = 0.95;` in `makeBats` (`src/props.js`) | 0.95 m |
| Lighthouse height | `const H = 11;` in `makeLighthouse` (`src/props.js`) | 11 m |
| Lighthouse lantern glow | `glow.position.y = H * 0.82` | 82% of the height |
| Sun size | `new THREE.PlaneGeometry(20, …)` in `_buildSky` | 20 |
| How dark it gets at night | `tint` of each stage in `src/stages.js` | path 0.42 / 0.42 / 0.66 |
| Sky, ground, side and lighthouse colors per stage | `STAGES` in `src/stages.js` | see `src/stages.js` |

The Umbrina character stays 3D on purpose: she mirrors the child's pose through the camera, and a still image
couldn't move arms and legs. Her color is `SHADOW_COLOR`, at the top of `src/shadow.js`.

## How to verify

- Syntax: `node --check src/<file>.js` (check only; there is no build step).
- Tests: `node --test` from the project root (Node 22 or newer).
- Locally use `python3 scripts/preview.py start` from the task worktree, then drive the returned URL
  with Playwright. Check the reported root and commit, screenshot, console and keyboard run. Stop it with
  `python3 scripts/preview.py stop`. The fake webcam cannot validate body gestures; use tests and a real person.
- Before a verified handoff: commit locally, run `python3 scripts/workflow.py check` and
  record applicable browser/offline evidence. Full checks require Node 22+ and a clean worktree.
- In the browser: after pushing, open https://tatsumibruno.github.io/umbrina/ with **Cmd+Shift+R**, play with the
  keyboard and check that the console has no errors. Camera mode needs a real person in front of the webcam.
