# GTD #4 · Two weather stages inspired by Enduro (brief)

Request (person, verbatim): "criar 2 novas fases inspiradas no enduro: chuva, neve, etc."

## Goal

Add two new selectable stages, **Chuva** (rain) and **Neve** (snow). Like the weather
changes in Enduro, each one has its own sky, ground and scenery, and visible weather
falls during the run. They sit beside Caminho, Praia and Floresta and follow the same
story (the shadow runs to the Farol do Fim do Dia, from dusk to night).

## Decisions (PM)

- Weather themes: **rain** and **snow**. The request names both; fog and other
  weather are out of scope.
- **Visual only.** Gameplay stays the same in every stage, as `src/stages.js` already
  says: same speed, spawning, collisions, pace (`calm`/`fast`), hits and no game over.
  No slippery ground, no reduced visibility that hides obstacles, no new controls.
  Enduro-style handling effects would be a separate task if the person wants them.
- Stage ids `rain` and `snow`. Menu labels in pt-BR: **Chuva** and **Neve**.
  Optional images go in `assets/rain/` and `assets/snow/`, with the same slot names as
  the other stages (`puddle.png` = jump obstacle, `bat.png` = duck obstacle, etc.).
- The falling rain or snow is drawn in code (no image slot needed).

## Scope

- design: what the two places look like (sky, ground, sides, trees and low scenery,
  lighthouse colors, which jump and duck obstacles each stage uses; they must stay
  friendly, cute and readable to a small child), how the rain and snow look, and all pt-BR copy
  (menu label, intro, action line, how-to text, the two hints), in the style of
  `copy` in `src/main.js`. Image prompts for `assets/rain/` and `assets/snow/` go in the
  AGENTS.md Images section. Producing the images themselves is optional for this task.
- developer: add `rain` and `snow` to `STAGES`, the menu, `copy`, the code-drawn fallbacks
  for obstacles and scenery, the precipitation effect, the asset folders in
  `src/assets.js`, and `sw.js`/README/AGENTS updates as needed.

## Acceptance criteria

1. The menu shows five stage buttons: Caminho, Praia, Floresta, Chuva, Neve. Choosing
   Chuva or Neve updates the story text and icons and is remembered after a reload
   (`localStorage` `stage`), like the existing stages.
2. A full keyboard run of Chuva and of Neve (calm and fast) reaches the lighthouse and the
   ending, with jump obstacles, duck obstacles and fireflies that are clearly visible and
   distinct from the background all the way from dusk to night.
3. Rain falls during the whole Chuva run and snow falls during the whole Neve run. It does not
   hide obstacles, the HUD or the hint text, and it never falls during the other three stages.
4. Each new stage looks clearly different from Caminho, Praia, Floresta and from each
   other (sky, ground, sides, scenery, obstacle look), in the same cozy picture-book style.
5. With no files in `assets/rain/` or `assets/snow/`, both stages work and use their own
   code-drawn visuals, never another stage's images. Missing-image 404s are fine.
6. Gameplay is unchanged: the same `CFG`/`DIFFICULTY` values, collisions and star
   penalty in every stage. `src/gestures.js` is not changed for this task.
7. Switching between all five stages several times in one session leaves no leftover
   scenery, particles or console errors, and the frame rate does not drop noticeably
   compared with Caminho (desktop Chrome; precipitation particle count kept modest for tablets).
8. All on-screen text for the new stages is in simple, friendly Brazilian Portuguese; code,
   comments and commits are English.
9. PWA: any new or renamed `src/` file is in `CORE` in `sw.js`; offline play of Chuva and
   Neve works after a first online load. No CDN changes are expected; if one happens,
   `CACHE` is bumped.
10. README (pt-BR) and AGENTS.md list the new stages and image folders; the Images
    section has the rain and snow prompts.
11. `python3 scripts/workflow.py check` passes on the candidate commit. Existing stages,
    camera mode and the 1/2-player flows are unaffected (camera/body cannot be proven
    with the fake webcam; record it as untested by a real person).

## Out of scope

- Gameplay changes (traction, visibility, speed, new obstacle types or rules).
- Fog, night-only, day/night cycles beyond the current dusk-to-night run, thunder or lightning flashes
  (no flashing: it could bother sensitive children).
- New sounds or music (a gentle rain sound may become a later task).
- Generating the optional images, unless design chooses to deliver them.
- Voice or hand controls, analytics or any network use.

## Route

Sequential: pm → design (look, copy, prompts; record decisions committed on this branch)
→ developer → pm review and acceptance → person review.
Branch `gtd/4-weather-stages`, worktree `.worktrees/4`.
