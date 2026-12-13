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
- [x] In a camera run, two new buttons appear next to the sound button; in a keyboard run and on the menu they don't.
- [ ] Tapping the camera button shows/hides the thumbnail; `V` and the menu checkbox stay in sync with it, and the choice survives a reload.
- [ ] Tapping recalibrate mid-run shows the calibration screen with the run frozen; after calibrating, the run continues with the same distance, fireflies and obstacles (no reset).
- [ ] Pressing `C` mid-run behaves the same as the button.
- [ ] Recalibrating on the ending screen starts a new run after calibration, as today.
- [x] `Esc` during a mid-run recalibration goes back to the menu, as today.
- [ ] Clicking the buttons never triggers a jump, and they are reachable with Tab/Enter (accessible labels in pt-BR).
- [ ] The buttons don't cover the HUD, hints or the camera thumbnail (bottom-left), also on a tablet-sized screen.

## Design
Status: done

### Assets
- [x] Inline SVG icons for the camera view and recalibration controls.

**Camera view** (`#btnCamera`)

```html
<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="cameraGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffd59e" />
      <stop offset="1" stop-color="#ff9f7a" />
    </linearGradient>
  </defs>
  <path class="camera-body" fill="url(#cameraGrad)"
    d="M12 13h16a4 4 0 0 1 4 4v3l8-5a2 2 0 0 1 3 1.7v14.6a2 2 0 0 1-3 1.7l-8-5v3a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4V17a4 4 0 0 1 4-4z" />
  <g class="camera-slash" fill="none" stroke-linecap="round">
    <path d="M9 8l30 32" stroke="#2b2147" stroke-width="6.4" />
    <path d="M9 8l30 32" stroke="#b39dff" stroke-width="3.2" />
  </g>
</svg>
```

**Recalibrate** (`#btnRecalib`)

```html
<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="recalibGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffd59e" />
      <stop offset="1" stop-color="#ff9f7a" />
    </linearGradient>
  </defs>
  <path d="M38 16A16 16 0 1 0 40 26m-3-18 1 8-8 1" fill="none"
    stroke="#b39dff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />
  <circle cx="24" cy="17" r="3.4" fill="url(#recalibGrad)" />
  <path d="M24 22v5m-6-2 6-3 6 3m-11 8 5-6 5 6" fill="none"
    stroke="url(#recalibGrad)" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />
</svg>
```

### Copy (pt-BR)
- [x] Camera button `aria-label`/`title`: "Mostrar minha câmera (V)" / "Esconder minha câmera (V)"
- [x] Recalibrate button `aria-label`/`title`: "Refazer a preparação da câmera (C)"
- [x] Calibration screen, extra line shown only when the run is paused: "A corrida está pausada. Ela continua quando você terminar!"

### Visual notes
Stack the 58 × 58 px buttons vertically along the right edge with a 10 px gap. Keep sound at
`right: 16px; bottom: 16px`, camera at `bottom: 84px`, and recalibrate at `bottom: 152px`.
Use the shared sound button background, border, shadow, hover and press styles with 34 × 34 px icons.
Follow the same bottom-to-top order in the markup and tab sequence (sound, camera, recalibrate).
Show a 2 px peach focus-visible outline with a 3 px offset on the round controls.

When the thumbnail is hidden, keep `.camera-slash` visible and display `.camera-body` at 60%
opacity. When the thumbnail is visible, apply `.camera-visible` to `#btnCamera`, hide the slash,
restore the camera body to full opacity, and use the peach border color (`#ffd59e99`).
Set the camera label and title to the available action in both states.

Show the paused-run line as a `.small` paragraph below the calibration instruction and above
the progress bar during recalibration of an active run.

## Development
Status: done

- [x] Buttons in `index.html` (`#btnCamera`, `#btnRecalib`) next to `#btnSound`, with placeholder icons until design delivers; styles in `src/style.css` sharing the `#btnSound` rules (e.g. a common `.round-btn` class).
- [x] `src/main.js`: wire `#btnCamera` to `setThumb(!showThumb)` and reflect the state (class + `aria-label`/`title`) inside `setThumb`; wire `#btnRecalib` to `beginCalibration()`; `e.stopPropagation()` like the sound button; show both only when `useCamera && mode !== 'menu'` (update visibility in `updateHud`).
- [x] `src/main.js`: pause/resume. `beginCalibration()` remembers whether a run was in progress (`mode === 'playing'`); when calibration finishes, `updateCamera` resumes it (`mode = 'playing'`, `show(null)`, `game.running = true`, music keeps playing) instead of calling `startRun()`. From `win` or from the menu flow it still calls `startRun()`. `backToMenu()` clears the paused flag. Check that nothing resets the game during the pause (`setStage`/`setPlayers` reset when `!game.running`, but they're only reachable from the menu). Show the "pausada" line on the calibration screen only when resuming.
- [x] Tests: `src/gestures.js` doesn't change, so no gesture tests; run `node --test`. Browser check with `scripts/preview.py`: keyboard run shows no buttons; simulated camera run shows them, thumbnail toggle stays in sync with `V`/checkbox, and recalibrate pauses and resumes distance. Limitations are recorded in Progress.
- [x] `sw.js`: not needed (no new files; same-origin files are network-first).
- [x] `README.md`: mention the two on-screen buttons in "Como jogar" / "Se algo não funcionar", and that `C` now pauses and continues the run.

Depends on design: icons and copy; until then use simple placeholder SVGs and the copy above as written.

## Progress
- 2026-12-13 plan: created
- 2026-12-13 design: started
- 2026-12-13 design: supplied inline camera and recalibration SVGs and selected the right-edge stack. Chromium mockup at 768 × 1024, 1024 × 768, 820 × 600 and 1280 × 720 confirmed no overlap with the HUD, hint, action label, camera thumbnail or calibration panel. Reviewed both camera icon states at display size and checked visible keyboard focus.
- 2026-12-13 design: finalized both pt-BR camera button labels and titles.
- 2026-12-13 design: finalized the pt-BR recalibration button label and title.
- 2026-12-13 design: finalized the pt-BR paused-run line.
- 2026-12-13 design: done
- 2026-12-13 develop: started
- 2026-12-13 develop: implemented camera controls and pause/resume, including planned icons, labels and README instructions. Node syntax and 16 tests passed. Chromium keyboard play passed; a simulated camera run froze and resumed distance. Full camera flow verification remains in progress.
- 2026-12-13 develop: workflow check passed on f4f330f (syntax, CORE, CDN and 16 Node tests). Chromium preview: keyboard play; simulated camera and detector verified button visibility, V/checkbox/storage synchronization, C pause and resume, and Escape to menu. The simulation used no real pose inference and had zero collected fireflies and obstacles when paused. Real camera gestures, persistence across reload, ending-screen recalibration, focus activation and a tablet device need review.
- 2026-12-13 develop: done (workflow check, Node tests and Chromium preview with simulated camera)
