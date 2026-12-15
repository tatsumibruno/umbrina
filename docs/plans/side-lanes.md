# Plan: Move left and right between 3 lanes

Branch: `feature/side-lanes`

## Goal
Umbrina can move sideways between three lanes (left, middle, right). The child really steps to the side in front of the
camera, or uses the arrow keys, to catch fireflies on the sides and walk around new obstacles that block only part of
the path. There is still no game over: bumping into something only takes stars away.

## Context
Today the shadow always runs in the middle (`x = 0` with 1 player; fixed sides `±1.15` with 2 players, `±0.62` when
holding hands, in `Game.update` in `src/game.js`). Puddles and bats cover the whole path, and `_collides` ignores `x`.
The path is 4.4 wide (`_buildGround`). The camera only detects jump and crouch (`src/gestures.js`, vertical signal).

**Depends on PR #12 (`feature/two-players`)**, which brings the 2-kids mode back and moves the player logic into
`src/players.js`. The person chose to support both modes here, so **development starts after PR #12 is merged**:
rebase this branch on `main` first. Design can start right away.

## Scope
- Three lanes in 1-kid mode: left, middle, right (`x = -1.4, 0, 1.4`). The shadow glides between them (no teleport),
  with a small lean toward the side it's moving to.
- 2-kids mode: each kid has two lanes in their own half of the path, outer and inner (player 1: `-1.4`/`-0.62`,
  player 2: `0.62`/`1.4`). The shadows never cross or overlap. Both on the inner lane + kids close together =
  holding hands (the existing "together" rule, superjump and light stay as they are).
- Keyboard: `←`/`→` move one lane (one press = one lane). In 2-kids mode the keys move both shadows, like jump and
  crouch (shared keys, as in PR #12).
- Camera: stepping to the side moves the shadow. The kid's sideways position (middle of the shoulders, relative to
  their standing spot measured in calibration step 1, divided by shoulder width) picks the lane, with hysteresis so
  it doesn't flicker. Mirror image: stepping to the kid's own right moves the shadow right on screen. The existing
  automatic re-centering of the vertical reference must not pull the sideways reference back to the middle.
- Fireflies: rows can show up in any lane (1 kid) or on either kid's outer/inner lane (2 kids), sometimes switching
  lanes along the row, so moving pays off.
- New obstacle, "side obstacle" (slot `block.png`): a tall thing that blocks one lane. It can't be jumped or ducked,
  only walked around. Hitting it counts like any other hit (`hits++`, slow down, blink, "opa!").
  - 1 kid: blocks 1 lane (`calm`) or 1–2 lanes (`fast`), never all 3.
  - 2 kids: blocks one kid's outer lane, so that kid moves in toward the other one (the game rewards being together).
  - Never at the same distance as a puddle or bat, and a fair gap before/after it.
- A hint for the side obstacle ("VAI PRO LADO!"-style, per stage) like the existing `PULA!`/`ABAIXA!` hints.
- Per-stage art for the side obstacle, with a code-drawn fallback for each stage.

## Out of scope
- Free (continuous) sideways movement: lanes only.
- Separate keyboard keys per kid.
- A new calibration step: the standing spot from step 1 is the center. (If testing shows kids need it, propose it in a
  follow-up.)
- Leaning the body to change lanes (the person chose stepping to the side).
- Puddles and bats keep covering the whole path.

## Acceptance criteria
- [ ] Keyboard, 1 kid: `←`/`→` move the shadow one lane at a time between left, middle and right; it can't leave the path;
      the move is smooth (no teleport). Restart and menu put the shadow back in the middle.
- [ ] Keyboard, 2 kids: `←`/`→` move both shadows between their outer and inner lanes; the shadows never cross.
- [ ] Camera: stepping about one body-width to the side moves the shadow to that lane; standing still in the calibrated
      spot stays in the middle with no flicker; jumping and crouching don't change lanes. Unit tests cover this.
- [ ] Camera, 2 kids: each kid's steps move only their own shadow; holding hands still works when they stand close.
- [ ] Side obstacles appear in all 5 stages, never block every lane, never overlap a puddle/bat, and hitting one takes a
      star like other hits; walking around it doesn't.
- [ ] Fireflies can be collected in every lane.
- [ ] With no images at all, every stage shows a code-drawn side obstacle; with `block.png` in a stage folder, that image is used.
- [ ] The menu "how to play" text and README mention moving sideways.
- [ ] `node --test` passes, with new tests for lane detection and the lane/obstacle rules.

## Design
Status: pending

### Assets
- [ ] `assets/block.png` (Bosque): side obstacle, tall enough that it clearly can't be jumped (about the shadow's
      height or a bit more), narrower than one lane (~1.2 wide in game). Transparent PNG, portrait, same style and
      lighting as `puddle.png`/`bat.png`. Suggestion: a big mossy stone or a bush. Prompt: follow `docs/images/bosque.md`.
- [ ] `assets/beach/block.png` (Praia): suggestion: a sandcastle or a beach umbrella stuck in the sand. Prompt: follow
      `docs/images/beach-forest.md`.
- [ ] `assets/forest/block.png` (Floresta): suggestion: a giant mushroom or a big tree stump. Prompt: follow
      `docs/images/beach-forest.md`.
- [ ] `assets/rain/block.png` (Chuva): suggestion: an open umbrella or a big rain boot. Prompt: follow `docs/images/rain-snow.md`.
- [ ] `assets/snow/block.png` (Neve): suggestion: a snowman. Prompt: follow `docs/images/rain-snow.md`.
- [ ] Per stage, describe the code-drawn fallback under Visual notes (shape and colors), so development can draw it
      without the image (e.g. Bosque: grey-green rounded stone; Neve: three white spheres).
- [ ] Image guide: add the `block.png` slot to `docs/images/README.md` (slot list, size in code) and a prompt in each
      stage file; add it to the Images section of `AGENTS.md` (slot names: `block.png` is always the side obstacle).

### Copy (pt-BR)
Design confirms or adjusts each text; development uses what's written here.
- [ ] Side-obstacle name in each stage's `action`/`how` menu text (`copy` in `src/main.js`), e.g. Bosque:
      "desvie das <b>pedras</b>{block}"; Praia: "castelos de areia"; Floresta: "cogumelos"; Chuva: "guarda-chuvas";
      Neve: "bonecos de neve". Final names follow the chosen art.
- [ ] Menu "how" line, added to every stage: "<b>Dê um passo pro lado</b> pra trocar de caminho."
- [ ] Side-obstacle hint per stage (third entry in `hints`), e.g. Bosque: "PEDRA! VAI PRO LADO!", Praia:
      "CASTELO! VAI PRO LADO!", Floresta: "COGUMELO! VAI PRO LADO!", Chuva: "GUARDA-CHUVA! VAI PRO LADO!",
      Neve: "BONECO DE NEVE! VAI PRO LADO!".
- [ ] Keyboard help in `index.html` (`#debug small` line and menu): "←/→: troca de caminho".
- [ ] README "Como jogar" step 5 and the keyboard table: "`←` / `→` | troca de caminho (esquerda/direita)".
- [ ] Hint color for the side obstacle (next to the blue jump and purple duck colors): design picks one.

### Visual notes
- Lane change feel: the shadow glides over in about 0.2–0.25 s with a slight lean into the move; no blur or trail.
  Design confirms or adjusts.
- Optional: faint lane lines on the path? Design decides; if yes, describe them (code-drawn, all stages) and add a
  Development item.
- Code-drawn side obstacle per stage: <design fills in>
- Side-obstacle hint color: <design fills in>

## Development
Status: pending

Start after PR #12 is merged: `git pull --rebase origin main` on this branch first.

- [ ] Lane model in `src/game.js`: `LANES` per player count (1 kid: `[-1.4, 0, 1.4]`; 2 kids: player 1 `[-1.4, -0.62]`,
      player 2 `[0.62, 1.4]`), `s.state.lane`, `Game.moveLane(i, dir)` (i = null moves all) and a target lane from the
      camera; the shadow eases to its lane `x` in `update` (replaces the fixed `spread`); `reset` puts everyone in the
      middle (1 kid) or the outer lanes (2 kids). The holding-hands spread keeps working when both are on the inner lane.
- [ ] Shadow lean: `animate` in `src/shadow.js` gets the sideways velocity and leans the body into the move (skipped
      while a camera pose drives the torso).
- [ ] Keyboard in `src/main.js`: `ArrowLeft`/`ArrowRight` call `game.moveLane(null, ∓1)` while playing (`preventDefault`,
      no key repeat), plus a short move sound in `src/audio.js`.
- [ ] Camera sideways detection in `src/gestures.js` (pure): `measure` returns the shoulder-center `x`; the detector stores
      the standing `x` from calibration step 1 and reports `lane: -1 | 0 | 1` from `(x - refX) / shoulderW`, mirrored,
      with enter/exit thresholds (hysteresis) and a short confirm time. The vertical reference re-centering must not move
      `refX`; a step sideways must not be read as a jump or crouch. `src/main.js` passes the lane into `inputs[i].lane`
      (2 kids: `-1|0` → outer, `1|0` → inner, mirrored for player 2, using `src/players.js` from PR #12).
- [ ] Tests: `tests/gestures.test.mjs`: standing still stays middle; a step left/right switches lane; small sway doesn't;
      jumping/crouching doesn't change lane; moving closer/farther (scale change) doesn't change lane. Lane/2-kid mapping
      tests in `tests/players.test.mjs`.
- [ ] Side obstacle in `src/game.js`/`src/props.js`: `makeBlock(asset, stage)` with the code-drawn fallback per stage
      from Design (image sprite when `block.png` exists); new obstacle type `side` with `lanes` it blocks; `_collides`
      checks the shadow's `x` against the blocked lanes for `side` (puddle/bat unchanged); spawn rules from Scope
      (never all lanes, calm = 1 lane, 2 kids = one outer lane, never next to a puddle/bat). Register
      `block: ['block.png']` in `ASSETS` (`src/assets.js`), stage folders like the other slots.
- [ ] Spawn/lane rules as a small pure helper (e.g. `pickBlockedLanes(nPlayers, difficulty, rand)` exported from
      `src/game.js` or a new `src/lanes.js` if `game.js` can't be imported in Node) with tests in `tests/lanes.test.mjs`.
- [ ] Fireflies in lanes: `_spawnFireflies` picks lanes from the active `LANES`, sometimes switching lane mid-row;
      collection already checks `x`.
- [ ] HUD hint: `nextObstacle` returns `side`; `src/main.js` shows `copy[stage].hints[2]` in the Design color; menu
      `action`/`how` copy with the new `{block}` icon placeholder (fall back to no icon when the image is missing).
- [ ] Copy from Design in `src/main.js` and `index.html` (menu how-to, keyboard help line).
- [ ] `sw.js`: add any new `src/` file (e.g. `src/lanes.js`) to `CORE` and `block.png` for each stage folder to the
      optional images; no `CACHE` bump (no CDN change).
- [ ] `README.md`: controls (`←`/`→`, stepping to the side), structure if a file was added; `AGENTS.md`: keyboard
      shortcut list, Structure, and the `block.png` slot in Images (coordinate with Design's item).
- [ ] Verify: `node --test`, `python3 scripts/workflow.py check`, preview with Playwright (1 and 2 kids × 5 stages,
      keyboard lane changes, side obstacles with and without images, console clean, screenshots); record results here.
      A camera test with real kids (1 and 2) is noted for the person reviewing the PR.

Depends on design: the per-stage fallback drawings, the hint color and the copy. The `block.png` images are optional;
the code must work without them.

## Progress
- 2026-12-15 plan: created. Decisions from the person: 3 lanes (not free movement); fireflies on the sides and
  half-path obstacles; camera control by stepping to the side (not leaning); both 1-kid and 2-kids modes, so development
  waits for PR #12 (`feature/two-players`).
