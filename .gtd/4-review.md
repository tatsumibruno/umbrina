# GTD #4 · PM review of 219b65f89b0c18e827f9a21acef4e80acb886261

Result: **back to developer**. Two findings block acceptance; the rest passes.

## Blocking findings

1. **Snowfall is not visible (criterion 3, design "Precipitation").**
   `src/game.js` `_buildWeather`: `PointsMaterial({ size: .065, opacity: .4 })` with size
   attenuation. The camera sits at z = 6.8 (fov 60) and the flakes at z -4…-29, i.e. 11–36 m
   away, so each flake renders at about 0.7–2.4 px, as an untextured square at 40% opacity
   on pale snow. In screenshots at progress 0.1, 0.55 and 0.97 (calm and fast) no snow can be
   seen. Rain is fine.
   Fix: make the flakes read as gentle falling snow at the playing distance. For example,
   a round soft dot texture (canvas, like `glow`), a screen size of roughly 4–8 px for the
   nearest flakes (raise `size`, or keep it fixed with `sizeAttenuation: false`), and some
   flakes closer to the camera on the sides (outside the lane, |x| ≥ 2.8). Keep 48 flakes, the
   `#E7F1FF` color, the fall speed and drift, and keep the flakes smaller and cooler than the
   fireflies. Check that the flakes are visible both against the dusk sky and against the night snow.
   Updating the design table values (diameter) is fine if needed to reach visibility; note it
   in the commit.

2. **Neve birches do not match the design (criterion 4).** `src/game.js` `_buildScenery`, snow
   branch: the `#E3E9F2` Lambert trunks render mid to dark gray, and the snow caps are flat gray
   discs floating beside the trunk with no branches, so the trees read as gray poles with
   saucers. The design asks for slender ivory birches with plum-gray marks and rounded clumps
   of snow on short branches. Fix: add short branches and put the rounded snow clumps on
   them (rounder, less flattened), and keep the trunks and snow reading as ivory/white at
   dusk (for example lighter, slightly emissive material, as the lamps/obstacles already
   avoid going dark). Look at it at progress 0.1 and 0.97.

## Passed (reviewed on the candidate)

- `workflow.py check` verified on 219b65f (syntax, CORE, CDN, node --test).
- Real-time keyboard runs in headless Chromium, reaching the ending: Caminho calm, Chuva calm,
  Neve calm, Chuva fast (ended with 1 of 3 stars, weather still visible at the end).
  Neve fast was started (weather visible) but not run to the end.
- Rain: falls during the whole run, no particle in the lane (`z > -8 && |x| < 2.8` count 0 at
  every checkpoint), HUD and hints readable; swallows, puddles and fireflies are clear at dusk and night.
- Weather hidden on menu/reset and absent on Caminho, Praia, Floresta. Switching all five stages
  twice: identical scene object counts per stage, no console errors beyond optional-image 404s.
- Stage saved in `localStorage` and restored after reload (Neve); story text and fallback icons per design.
- Gameplay unchanged: no `CFG`/`DIFFICULTY` edits; `src/gestures.js` and `sw.js` untouched; no new `src/` file.
- Copy pt-BR as specified; README and AGENTS.md list the new stages and folders (PM updated the AGENTS.md Structure lines in its own commit).

## Not verified

- Frame rate: headless software rendering runs at about 4.6 fps for every stage, so it cannot
  compare stages. The particle pools are small (64/48), but a real desktop Chrome check is still needed.
- Offline play of Chuva/Neve on this candidate (the developer recorded an offline start earlier).
- Camera mode with a real person; tablets.

---

# GTD #4 · PM re-review of 55d3f8745d720374fab7f311f2967c9bda9bc4bb

Diff since d294525: `src/game.js` only (+11 / −3), both in the Neve code paths.

## Technical review

- Snow `PointsMaterial` now uses the shared `this.tex.glow` canvas texture, `size: 7` with
  `sizeAttenuation: false`, opacity .48; color `#E7F1FF`, 48 flakes, fall speed and drift unchanged.
  `glow` is rebuilt per stage by `makeTextures` and not owned by the material, so the stage switch
  (`disposeObject` disposes geometries and materials, not maps) stays leak free, same as `sunGlow`.
- Birches: trunk and branches share an emissive ivory Lambert material; three short branches with
  rounded snow clumps (`SphereGeometry(.42)`, scale 1.25/.7/.8) on them; snow-only trunks are now upright.
  Rain trees untouched. Materials shared within a tree; `disposeObject` deduplicates them.
- No change to `CFG`, `DIFFICULTY`, gestures, `sw.js`, CORE or CDN. Lane rule unaffected (spawn code unchanged).

## Findings rechecked

1. Snowfall visible: **fixed**. Soft round 7 px dots read against the dusk sky and, more faintly but
   visibly, against the night snow; smaller and cooler than fireflies.
2. Birches: **fixed**. Ivory trunks with plum-gray marks, short branches carrying rounded snow clumps,
   still white at dusk and night.

## Evidence

- `workflow.py check` verified on 55d3f87 (syntax, CORE, CDN, node --test).
- Developer screenshots /tmp/umbrina-4-snow-010.png, /tmp/umbrina-4-snow-097.png;
  PM real-time Neve fast keyboard run: reached the ending in 280 s (101 fireflies, 1 of 3 stars), snow and birches visible at mid-run dusk and at the night ending; console only optional `assets/snow/` image 404s plus a headless service-worker registration warning (InvalidStateError, document state in automation).

## Result

**Accepted** on 55d3f8745d720374fab7f311f2967c9bda9bc4bb. All criteria in `.gtd/4-brief.md` now pass.

## Still needs a real person

- Frame rate on a real desktop Chrome and on tablets (headless software rendering can't measure it).
- Offline play of Chuva/Neve on this candidate.
- Camera mode with a real person jumping and crouching in Chuva and Neve.
- How the snowflakes look to a child on a real screen (they're intentionally gentle and fainter against the snowy ground).
