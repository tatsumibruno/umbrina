# Plan: Resizable and movable camera thumbnail

Branch: `feature/resizable-camera-thumbnail`

## Goal
The camera thumbnail ("Mostrar minha câmera", `V` key) is fixed today at 240 px in the bottom-left corner.
The family can make it bigger to see the child's pose better, or smaller so it covers less of the path,
and drag it to another spot. The size and position are remembered between runs and visits.

## Scope
- A resize handle on the thumbnail's top-right corner: dragging it with mouse, pen or finger changes the size,
  always keeping the video's aspect ratio.
- Dragging the thumbnail body moves it anywhere on screen.
- Size and position are clamped so the thumbnail stays fully on screen (also after the window is resized)
  and never smaller or bigger than sensible limits.
- Size and position are saved in `localStorage` and restored on load.
- The canvas draws at the displayed size, so a big thumbnail stays sharp.

## Out of scope
- Resizing or moving the debug panel (`D`).
- Keyboard shortcuts for size or position.
- Showing the thumbnail on the menu (it stays hidden there, as today).

## Acceptance criteria
- [x] With the thumbnail visible during a run, dragging the corner handle grows and shrinks it; the video
      is never stretched.
- [x] Width is clamped between 160 px and `min(640 px, 60% of the window width)`; height follows the aspect.
- [x] Dragging the thumbnail moves it; it cannot be dragged partly off screen.
- [x] Shrinking the browser window pulls the thumbnail back fully on screen (and smaller if needed).
- [x] After reloading the page, the thumbnail comes back with the same size and position.
- [x] Without any saved value, the thumbnail looks exactly like today (240 px, bottom-left, 16 px margin).
- [x] Dragging the thumbnail never triggers a jump, a crouch or other game input, and works with touch
      (no page scroll or zoom while dragging).
- [x] The thumbnail and handle never cover the round buttons (sound, camera, recalibrate) in their default spot.
- [x] `node --test` passes, including the new layout tests.

## Design
Status: done

### Assets
- [`assets/icons/camera-resize.svg`](../../assets/icons/camera-resize.svg) — self-contained SVG for the resize handle.

### Copy (pt-BR)
- [x] Thumbnail tooltip (`title`): "Câmera: arraste para mover, puxe o cantinho para mudar o tamanho (V esconde)"
- [x] Resize handle `aria-label` / `title`: "Mudar o tamanho da câmera"

### Visual notes
- [x] Resize handle: use the 28 px rounded SVG grip with a dark plum double-ended diagonal arrow,
      a peach gradient (`#ffd59e` → `#ff9f7a`) and a lilac rim (`#b39dff`). Center it in the
      44 × 44 px button at the thumbnail's top right. Reveal the grip when the thumbnail is hovered,
      the handle has visible focus, or a drag is active. Keep it visible on touch devices.
- [x] Cursors and states: `grab` / `grabbing` on the body, `nesw-resize` on the handle.
      While moving or resizing, use a `#ffd59e99` border and a `0 4px 18px #ffb36b55` glow
      on the camera frame, matching `.round-btn:hover`. Keep the border width fixed
      and restore the resting border and shadow when the drag ends.
- [x] Default frame: 240 px in the bottom-left corner with a 16 px margin, 12 px corner radius, `#ffffff55` border, shadow.

## Development
Status: done

- [x] Pure layout helper: new `src/thumb-layout.js` (no DOM) with `clampThumb({ x, y, w }, aspect, viewport)`
      returning a rect kept on screen and within the size limits, plus the defaults (240 px, 16 px margin,
      bottom-left). Add it to `CORE` in `sw.js` and bump `CACHE`.
- [x] Tests: `tests/thumb-layout.test.mjs` for default placement, min/max width, aspect kept, off-screen
      positions pulled back, small viewport shrinking the thumbnail.
- [x] Markup: wrap `#camThumb` in a `#camThumbBox` container in `index.html` with a resize handle button
      (copy from the Design section); move the fixed positioning and the `hidden` toggle to the container in
      `src/style.css` and `src/main.js` (`drawCameraViews`). Give the box `pointer-events: auto` and
      `touch-action: none`; keep it below the round buttons' z-index.
- [x] Drag and resize in `src/main.js`: Pointer Events with `setPointerCapture` for move (body) and resize
      (handle, anchored at the bottom-left corner), `stopPropagation` so game input is untouched; apply the rect
      through `clampThumb`; save `{ x, y, w }` to `localStorage` (`camThumbRect`) on pointer up; restore on load
      and re-clamp on `resize`. Ignore bad saved values.
- [x] Sharp drawing: in `drawCameraViews`, set the canvas `width`/`height` from the displayed width times
      `devicePixelRatio` (capped) instead of the fixed 240, only when it changes.
- [x] Browser check with `scripts/preview.py` + Playwright: drag to move and resize with the mouse, reload
      persistence, window resize clamp, no jump while dragging; record in Progress.
- [x] `sw.js`: add `src/thumb-layout.js` to `CORE`, bump `CACHE`.
- [x] `README.md`: mention that the camera thumbnail can be moved and resized. `AGENTS.md`: add
      `src/thumb-layout.js` to Structure.

- [x] Integrate the final `assets/icons/camera-resize.svg` in `#camThumbResize` in place of the
      placeholder. Apply the visibility and drag styles from Design, and preserve the existing
      44 × 44 px hit area, button labels, and default placement. Keep the decorative icon out of
      the accessibility name. Precache the SVG in `sw.js` and verify hover, visible focus, touch,
      dragging and offline rendering in the browser.

## Progress
- 2026-12-13 plan: created
- 2026-12-13 develop: started
- 2026-12-13 develop: layout helper `src/thumb-layout.js`, added to `sw.js` CORE (cache v3)
- 2026-12-13 develop: layout tests
- 2026-12-13 develop: `#camThumbBox` with a plain resize handle (kept out of the tab order, since keyboard resizing is out of scope); design can restyle it
- 2026-12-13 develop: drag to move and resize (mouse and touch), saved in `camThumbRect`
- 2026-12-13 develop: thumbnail canvas drawn at the displayed size (pixel ratio capped at 2)
- 2026-12-13 develop: README and AGENTS.md structure
- 2026-12-13 develop: browser check in Playwright with a simulated camera (test pattern and landmarks in place of
  `src/pose.js`): default spot, move, resize, limits, reload, window resize, mouse and touch, no jump while
  dragging, `V`/`Esc` mid-drag, round buttons clear, offline load with cache `umbrina-v3`. Not tried with a real
  webcam and person.
- 2026-12-13 develop: open question for the person: the thumbnail is drawn above the calibration and ending cards
  (as before), but it now takes clicks, so at maximum size in the default corner it blocks "Correr de novo"
  (`Enter`, jumping or moving the thumbnail still work). Not changed: the plan doesn't cover it.
- 2026-12-13 develop: done (node --check, node --test, workflow.py check, browser and offline checks)
- 2026-12-15 design: started
- 2026-12-15 design: confirmed the pt-BR thumbnail tooltip in the markup
- 2026-12-15 design: confirmed the pt-BR resize handle label and tooltip in the markup
- 2026-12-15 design: added `assets/icons/camera-resize.svg` and inspected it at 28 px on light and dark backgrounds in Playwright
- 2026-12-15 design: reopened Development for integration of the final handle and drag styles
- 2026-12-15 design: specified the camera frame border and glow for active drags
- 2026-12-15 design: confirmed the existing default thumbnail frame, border and shadow
- 2026-12-15 design: done (SVG visually checked in Playwright; all 26 Node tests passed)

- 2026-12-15 develop: integrated the final resize icon, active frame styling and cache v4; Node tests pass. Playwright verified hover, focus, touch visibility, icon loading and offline SVG fetch, but the live drag and keyboard gameplay checks remain unverified.
- 2026-12-15 develop: Playwright checked the final handle in a run with simulated camera: moving, resizing, active border, no jump or crouch from dragging, and Space and Down controls. Real camera and physical touch device remain to be checked by a person.
- 2026-12-15 develop: done (workflow.py check, Node tests, Playwright simulated camera and offline checks); real camera and physical touch device require human verification.
