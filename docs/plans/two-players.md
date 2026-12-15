# Plan: Bring back the 2-kids mode in every stage

Branch: `feature/two-players`

## Goal
Two children can play together again: each one runs their own shadow, they hold hands for a superjump, and it
works and looks right in all five places (Bosque, Praia, Floresta, Chuva, Neve). Each kid can tell which shadow
is theirs, and the screens talk to both of them.

## Context
The mode was hidden on 2026-12-08 (`ee2b705`, `TWO_PLAYERS_ENABLED = false` in `src/main.js`) with no reason
recorded. The 2-player code stayed in place, but Praia, Floresta, Chuva and Neve were all added afterwards and were
never tried with two shadows. So the work is: turn it back on, check everything in every stage, and fix what's
broken.

## Scope
- Show the "Quem joga" row again (1 criança / 2 crianças) and remove the `TWO_PLAYERS_ENABLED` flag.
- Check every stage with 2 players and fix what's broken: shadow lanes, obstacles spanning both lanes,
  fireflies on both lanes, weather particles staying clear of both shadows, the holding-hands light, the lighthouse
  and the win animation, and switching stage or player count in the menu.
- Camera: picking and ordering the two kids, one kid leaving the frame, the "together" check, and calibration
  for two. Move that logic into a pure module so it can be tested.
- Player 2's shadow gets a different scarf color (code-drawn) and its own painted back image (optional asset).
- Plural on-screen copy when 2 kids play (end screen, calibration). The 1-player copy stays as it is.
- Camera thumbnail with 2 kids: it stays one thumbnail (same move/resize/save behavior), showing the whole picture
  with both skeletons. Each skeleton gets a kid-friendly label, and its color matches that kid's scarf.

## Out of scope
- Separate keyboard keys per player: in keyboard mode, `Space`/`↑` and `↓` keep controlling both shadows.
- More than 2 players, or competition/scores per player.
- One thumbnail per kid (cropped or not): the person chose to keep a single thumbnail.
- New per-stage art other than the player 2 explorer image.

## Acceptance criteria
- [x] The menu shows "Quem joga" with 1 criança / 2 crianças. The choice is saved, and an invalid saved value falls back to 1.
- [ ] With 2 players, in each of the 5 stages (keyboard run from start to the lighthouse): both shadows stay on the path,
      every puddle/bat-type obstacle covers both lanes, fireflies can be caught on both lanes, rain/snow particles never
      cover a shadow, the lighthouse and the win animation show both shadows, and there are no console errors.
- [x] Switching stage and player count in the menu, in any order, rebuilds the shadows with the right stage art and leaves no extra shadows behind.
- [ ] Player 2's shadow has a different scarf color from player 1's, with and without `assets/explorer-back-2.png`.
- [ ] Camera, 2 players: left kid controls the left shadow; if only one kid is visible, they control the shadow on their
      side; close together → holding-hands light + "Juntinhas! Superpulo" + superjump; calibration waits for both kids.
- [ ] Camera thumbnail with 2 players: still one thumbnail. Each kid's skeleton is drawn in their scarf color with the
      label "Criança 1" / "Criança 2" (instead of "J1"/"J2"); the label stays readable at the smallest thumbnail size.
      With 1 player the thumbnail shows the player 1 color and no label is needed. The debug panel (D) still works.
- [ ] With 2 players, the end screen and calibration screen use the plural copy below; with 1 player nothing changes.
- [ ] 1-player mode behaves exactly as today in every stage.
- [x] `node --test` passes, including new tests for player picking and the "together" check.

## Design
Status: done

### Assets
- [x] `assets/explorer-back-2.png`: painted back view of player 2's shadow (same hair and cape as `explorer-back.png`,
      scarf in the player 2 color). Transparent PNG, portrait, same size and framing as `explorer-back.png` so it lines up
      on the 3D body. Shared across all stages, like `explorer-back.png`. Prompt: follow `docs/images/bosque.md`
      (explorer entry), changing only the scarf color. Code fallback: without it, player 2 uses the code-drawn costume
      with the player 2 scarf color.
- [x] Player 2 scarf color: pick one hex color that reads clearly against `SHADOW_COLOR` (`0x2b2147`) and the
      player 1 peach (`0xffae74`) in all five stages, day and night (suggestion: a mint or sky blue). Write it under
      Visual notes; development puts it in `src/shadow.js`.
- [x] Thumbnail skeleton colors and labels: confirm a skeleton/label color for each kid that matches their scarf and
      stays readable over a live camera picture (today: cyan `#22d3ee` and pink `#f472b6`). Describe the label style
      (size relative to the thumbnail, outline or background pill) under Visual notes.
- [x] `docs/images/README.md` (and the explorer entry in `docs/images/bosque.md`): add the `explorer-back-2.png` slot.

### Copy (pt-BR)
Only when 2 kids play. Design confirms or adjusts each text; development uses what's written here.
- [x] End screen title (`#over h2`): "Vocês chegaram ao Farol!"
- [x] End screen story (`#over .story`): "E descobriram um segredo: no escuro a sombra não some…<br><b>ela vira estrela.</b>"
- [x] End screen count (`#final`): "Vocês juntaram {n} vaga-lumes no caminho." / with 1: "Vocês juntaram 1 vaga-lume no caminho."
- [x] Calibration step prefix: "Criança {n} · Preparando · passo {s} de 3" (replaces "Jogador {n} · …", to match the "1 criança / 2 crianças" menu)
- [x] Calibration, paused run (`#calibPaused`): "A corrida está pausada. Ela continua quando vocês terminarem!"
- [x] Calibration footer (`#calib .dim`): "As sombras já estão imitando vocês lá atrás"
- [x] Thumbnail labels above each kid's skeleton: "Criança 1" / "Criança 2"
- [x] Check that the existing 2-player texts still read well: menu how-to ("Dois jogadores: fiquem lado a lado…"),
      "Preciso ver as duas crianças, lado a lado." and "Juntinhas! Superpulo".

### Visual notes
- Both shadows must be easy to tell apart at running size, from behind, in all stages and at night.
- Player 2 scarf color: mint `#75e5d1` (player 1: peach `#ffae74`); use the same mint for the painted scarf and the code-drawn fallback.
- Thumbnail skeleton colors and label style: player 1 peach `#ffae74`, player 2 mint `#75e5d1`. Draw each skeleton with a dark plum `#2b2147` outline beneath its color for contrast over the camera. Above each skeleton, center the label in a rounded opaque dark plum pill with bold matching-color text. At the 160 px minimum thumbnail width use at least 11 CSS px text; scale proportionally above that size. Clamp each pill inside the canvas and move it below the head if there is no room above. Use the same outline for the single-player skeleton without a label.

## Development
Status: done

- [x] Turn the mode back on: remove `TWO_PLAYERS_ENABLED` and its `playersRow` toggle in `src/main.js`; read the saved
      `players` value as 1 or 2 only (anything else → 1).
- [x] Pure player module: move `pickPlayers`, the one-kid-by-side assignment and the "together" gap check with its
      hysteresis from `src/main.js` into `src/players.js` (no DOM); `src/main.js` uses it.
- [x] Tests: `tests/players.test.mjs` for picking the 2 closest people, left/right order (mirrored camera), one kid on
      either side, a third person in the frame, and the together on/off hysteresis.
- [x] Player 2 look: `buildShadow(tex, explorer, scarfColor)` in `src/shadow.js` (scarf color for the peach scarf
      material); `Game.setPlayers` in `src/game.js` gives player 2 its color and `assets.explorer2`, or the code-drawn
      costume when that image is missing. Register `explorer2: ['explorer-back-2.png']` in `src/assets.js` and pass it
      through in `setStage` in `src/main.js` next to `explorer`.
- [x] Stage check with 2 players: run all 5 stages with the keyboard, with and without stage images, and fix what's broken
      in `src/game.js` / `src/props.js` (lanes, obstacle widths, firefly lanes, weather clearance around both shadows,
      holding-hands link, lighthouse, win animation, stage/player switching and disposal). List each issue found and
      its fix in Progress.
- [x] Thumbnail for 2 kids: in `PoseTracker.draw` (`src/pose.js`), take the per-player colors from one shared place
      that matches the scarf colors (exported next to `SHADOW_COLOR` in `src/shadow.js`, or passed in from
      `src/main.js`), and draw the Design label ("Criança {n}") in the Design style instead of "J{n}", scaled with the
      thumbnail and kept inside the canvas. Called from `drawCameraViews` in `src/main.js`; the debug panel keeps working.
- [x] Plural copy: use the Design copy in `index.html` / `src/main.js` when `players === 2`, and restore the singular
      text for 1 player (end screen, calibration prefix, paused message, footer).
- [x] `sw.js`: add `src/players.js` to `CORE` and `assets/explorer-back-2.png` to the optional images; no `CACHE` bump
      needed (no CDN change).
- [x] `README.md`: remove the "esse modo está escondido" note in "Duas crianças" and mention the scarf colors;
      `AGENTS.md`: add `src/players.js` to Structure and the new explorer slot to Images.
- [x] Verify: `node --test`, preview with Playwright (both player counts × 5 stages, console clean, screenshots), record
      the results here. A camera test with two real kids is noted for the person reviewing the PR.

Depends on design: the scarf color, the thumbnail colors and label style, and the copy. `assets/explorer-back-2.png` is optional; the code must work
without it (code-drawn costume with the player 2 scarf).

## Progress
- 2026-12-15 develop: done (workflow.py check: syntax, CORE, CDN and 29 Node tests; Playwright and offline keyboard checks). Real-camera checks and the remaining broader visual and natural-speed criteria are left unchecked for review.
- 2026-12-15 develop: Node 22: 29 tests pass. Playwright: both player counts in five stages, screenshots and accelerated runs to the lighthouse; repeated with optional images unavailable, and checked offline keyboard play. No unexpected console errors after shared-image lookup fix; missing-image 404s are expected. A reviewer must test two real people, calibration, proximity, and thumbnail labels with the camera. Full natural-speed play and complete visual obstacle/weather coverage remain for review.
- 2026-12-15 develop: checked both counts in all stages with accelerated keyboard runs and with all optional images absent; checked both firefly lanes, link, weather clearance and stage switching. Fixed redundant shared-image requests in non-path stages. Adjusted label sizing for the thumbnail border.
- 2026-12-15 develop: documented the restored mode, scarf colors, player module and shared explorer images.
- 2026-12-15 develop: applied the approved plural ending and calibration copy, restoring singular copy for one player.
- 2026-12-15 develop: matched outlined skeletons and clamped labels to the scarf colors in the thumbnail and debug view.
- 2026-12-15 develop: wired the mint scarf and optional shared player 2 portrait, with a code-drawn fallback; registered both additions for offline use.
- 2026-12-15 develop: tested selection, mirrored sides, third-person exclusion, and proximity hysteresis.
- 2026-12-15 develop: extracted camera player assignment and proximity hysteresis into a pure module; added it to offline core.
- 2026-12-15 develop: restored the player selector and validate the saved choice.
- 2026-12-15 develop: started.
- 2026-12-15 design: started.
- 2026-12-15 plan: created. Decisions from the person: check everything (cause of hiding unknown), different scarf
  color for player 2, plural copy for 2 kids, shared keyboard keys.
- 2026-12-15 plan: added the camera thumbnail for 2 kids. The person chose to keep one thumbnail, with each kid's
  skeleton labeled and colored like their scarf.

- 2026-12-15 design: selected mint for player 2 scarf.

- 2026-12-15 design: specified matching thumbnail skeleton colors and readable labels.

- 2026-12-15 design: confirmed the plural end title.

- 2026-12-15 design: confirmed the plural end story.

- 2026-12-15 design: confirmed singular and plural firefly counts.

- 2026-12-15 design: confirmed the calibration step prefix.

- 2026-12-15 design: confirmed the paused calibration message.

- 2026-12-15 design: confirmed the plural calibration footer.

- 2026-12-15 design: confirmed the thumbnail labels.

- 2026-12-15 design: reviewed the existing two-player instructions and messages; retain them as written.

- 2026-12-15 design: added the transparent player 2 explorer sprite and documented both shared explorer slots and prompts.

- 2026-12-15 design: done.
