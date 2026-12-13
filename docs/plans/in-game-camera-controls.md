# Plan: In-game camera and recalibrate buttons

Branch: `feature/in-game-camera-controls`

## Goal
While playing with the camera, the child or a grown-up can show or hide the camera view and redo the
camera setup with one tap on the screen, without going back to the menu. Recalibrating pauses the run
and then continues it from where it stopped.

## Scope
- Two round on-screen buttons next to the sound button (bottom-right corner, same style as `#btnSound`):
  - **Camera view**: shows/hides the camera thumbnail with the detected skeleton (same as `V` and the
    menu checkbox "Mostrar minha câmera"; all three stay in sync and the choice stays saved).
  - **Recalibrate**: runs the 3-step camera setup again (same as `C`).
- Both buttons only appear when the game is using the camera (`useCamera`) and the player is not on the
  menu (playing, calibrating or on the ending screen). Keyboard-only runs don't show them.
- Recalibrating during a run **pauses** the run (obstacles, distance, fireflies and sky freeze), shows the
  calibration screen, and when calibration finishes the run **continues** where it stopped. The `C` key
  changes to behave the same way.
- Recalibrating from the ending screen (`win`) keeps today's behavior: after calibration a new run starts.

## Out of scope
- Switching from keyboard to camera in the middle of a run (the camera button only shows/hides the view).
- Changing the gesture detector (`src/gestures.js`) or the calibration steps.
- The debug panel (`D`) and the log (`L`).

## Acceptance criteria
- [ ] In a camera run, two new buttons appear next to the sound button; in a keyboard run and on the menu they don't.
- [ ] Tapping the camera button shows/hides the thumbnail; `V` and the menu checkbox stay in sync with it, and the choice survives a reload.
- [ ] Tapping recalibrate mid-run shows the calibration screen with the run frozen; after calibrating, the run continues with the same distance, fireflies and obstacles (no reset).
- [ ] Pressing `C` mid-run behaves the same as the button.
- [ ] Recalibrating on the ending screen starts a new run after calibration, as today.
- [ ] `Esc` during a mid-run recalibration goes back to the menu, as today.
- [ ] Clicking the buttons never triggers a jump, and they are reachable with Tab/Enter (accessible labels in pt-BR).
- [ ] The buttons don't cover the HUD, hints or the camera thumbnail (bottom-left), also on a tablet-sized screen.

## Design
Status: in progress

### Assets
- [ ] Inline SVG icons (no image files) for the two buttons, in the style of the sound button's SVG in
      `index.html` (gradient fill, rounded strokes): a camera icon with an "on" and an "off" state (e.g. a
      slash like the muted speaker), and a "recalibrate" icon (e.g. a little figure with a circular arrow).
      Deliver the SVG markup in this plan (`index.html` is owned by development), or commit it in
      `index.html` if development agrees in Progress.

### Copy (pt-BR)
- [ ] Camera button `aria-label`/`title`: "Mostrar minha câmera (V)" / "Esconder minha câmera (V)"
- [ ] Recalibrate button `aria-label`/`title`: "Refazer a preparação da câmera (C)"
- [ ] Calibration screen, extra line shown only when the run is paused: "A corrida está pausada. Ela continua quando você terminar!"

### Visual notes
Same size, border, gradient and hover/press feel as `#btnSound` (58×58 round, `src/style.css`).
Stack them vertically above the sound button, or in a row to its left; pick whichever doesn't cover the
lane on a tablet. The camera button shows a clear "on" state when the thumbnail is visible.

## Development
Status: pending

- [ ] Buttons in `index.html` (`#btnCamera`, `#btnRecalib`) next to `#btnSound`, with placeholder icons until design delivers; styles in `src/style.css` sharing the `#btnSound` rules (e.g. a common `.round-btn` class).
- [ ] `src/main.js`: wire `#btnCamera` to `setThumb(!showThumb)` and reflect the state (class + `aria-label`/`title`) inside `setThumb`; wire `#btnRecalib` to `beginCalibration()`; `e.stopPropagation()` like the sound button; show both only when `useCamera && mode !== 'menu'` (update visibility in `updateHud`).
- [ ] `src/main.js`: pause/resume. `beginCalibration()` remembers whether a run was in progress (`mode === 'playing'`); when calibration finishes, `updateCamera` resumes it (`mode = 'playing'`, `show(null)`, `game.running = true`, music keeps playing) instead of calling `startRun()`. From `win` or from the menu flow it still calls `startRun()`. `backToMenu()` clears the paused flag. Check that nothing resets the game during the pause (`setStage`/`setPlayers` reset when `!game.running`, but they're only reachable from the menu). Show the "pausada" line on the calibration screen only when resuming.
- [ ] Tests: `src/gestures.js` doesn't change, so no gesture tests; run `node --test`. Browser check with `scripts/preview.py`: keyboard run shows no buttons; fake-webcam camera run shows them, thumbnail toggle stays in sync with `V`/checkbox, recalibrate pauses and resumes with distance/fireflies kept. Record results in Progress.
- [ ] `sw.js`: not needed (no new files; same-origin files are network-first).
- [ ] `README.md`: mention the two on-screen buttons in "Como jogar" / "Se algo não funcionar", and that `C` now pauses and continues the run.

Depends on design: icons and copy; until then use simple placeholder SVGs and the copy above as written.

## Progress
- 2026-12-13 plan: created
- 2026-12-13 design: started
