<h1 align="center"><img src="assets/logo.png" alt="Umbrina" width="600"></h1>

<p align="center"><b>What if your shadow came to life and ran off on an adventure?</b></p>

<p align="center"><a href="https://tatsumibruno.github.io/umbrina/"><b>▶ Play in the browser</b></a></p>

Night is coming, and shadows can't live in the dark. Umbrina has to run to the **End-of-Day Lighthouse**
before the sun sets: jump over **puddles** 💧, duck under **bats** 🦇 and collect **fireflies** ✨. The sky turns
from sunset to night as she runs, and at the lighthouse she finds out she doesn't vanish in the dark:
**she becomes a star**. 🌟

You play with your whole body. The webcam sees the child, and the shadow on screen **mirrors their pose** (arms,
legs, lean) while they really jump and crouch. There is no "game over": bumping into things only takes stars off
the ending, so little kids can always reach the lighthouse.

*Umbrina* is Latin for "little shadow". The game's on-screen text is in Brazilian Portuguese.

## Privacy

The camera image is processed **only in your browser**. No video, image or data is sent anywhere, and there are
no analytics or ads.

## How to play

Open **https://tatsumibruno.github.io/umbrina/** in Chrome or Safari on a computer with a webcam.

1. In the menu, choose **who plays** (*Quem joga*: 1 or 2 kids) and the **pace** (*Ritmo*: 🐢 *Calminho* or 🐇 *Rapidinho*).
2. Click **Jogar com a câmera** and allow camera access.
3. Stand about **2 m** from the camera (small kids: ~1.5 m), with head and shoulders in view.
4. A 3-step warm-up teaches the game how you move: **stand still** for 2 s, **jump twice**, then **crouch** for a moment.
   The run starts by itself.
5. Really jump over puddles and crouch under bats!

No webcam? Click **Jogar com o teclado** and use the keyboard.

### Two kids

Stand side by side: whoever is on the left controls the left shadow. When you stand **close together**, the
shadows **hold hands** (a thread of light appears) and get a **superjump**: when one jumps, both jump higher.
The game rewards staying together, not beating each other.

### Keyboard

| Key | Action |
|---|---|
| `Space` / `↑` | jump |
| hold `↓` | crouch |
| `Enter` | run again (on the ending screen) |
| `Esc` | back to the menu |
| `M` | sound on/off (or the 🔊 button) |
| `V` | camera thumbnail with the detected skeleton |
| `D` | camera debug panel |
| `C` | redo the camera warm-up |
| `L` | download a debug log |

## Troubleshooting

- **The camera doesn't open:** check the browser's camera permission for the site. The page must be on HTTPS
  (GitHub Pages already is).
- **Jumps or crouches aren't detected:** step back until head and shoulders are clearly in view, make sure the
  room is well lit, and press `C` to redo the warm-up. Turning on **Ver câmera** (or `V`) shows what the game sees.
- **Still not right:** press `L` during the game. It downloads an `umbrina-log-….json` file with the last ~60 s of
  the signal (position, thresholds, detections), which shows exactly what happened.

## For developers

Umbrina is a pure static site: HTML, ES modules and CSS, with no build step, no bundler and no server.
[Three.js](https://threejs.org/) draws the scene and [MediaPipe Pose](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker)
tracks up to 2 people, both loaded from a CDN. Music and sound effects are generated live with Web Audio.

```
index.html          page, HUD and screens
src/main.js         wires everything: menu, camera/keyboard, 1 or 2 players, HUD, debug log, main loop
src/game.js         Three.js scene and game rules: sky from sunset to night, scenery, obstacles, fireflies
src/shadow.js       the Umbrina character, which mirrors the camera pose
src/props.js        puddles, bats, the lighthouse and other props
src/util.js         small shared helpers
src/gestures.js     jump/crouch detection with guided calibration and automatic tuning (pure, no DOM)
src/pose.js         camera + MediaPipe Pose Landmarker + skeleton drawing
src/pose-worker.js  runs MediaPipe in a Worker so the game never freezes
src/audio.js        original music and sound effects with Web Audio
src/assets.js       list of optional images in assets/
src/style.css       styles
assets/             optional illustrated images
tests/              tests for the jump/crouch detection
```

- **Publishing:** commit and push to `main`. GitHub Pages deploys in about a minute.
- **Tests:** `node --test` from the project root (Node 22 or newer, no install needed).
- **Running locally:** serve the folder with any static file server on `localhost` (browsers allow the camera there).
- **How detection works:** calibration measures the camera noise, the player's jump size and crouch depth, and sets
  the thresholds from them (no sliders). During the game every jump and crouch keeps refining them, and the
  reference follows the player as they move closer or farther. Details at the top of `src/gestures.js`.
- **Images:** every visual works without images, drawn in code. Files in `assets/` with the right names replace
  them. The names, sizes and image-generation prompts are in the Images section of **[AGENTS.md](AGENTS.md)**,
  which also holds the project rules for coding agents.

## License

[MIT](LICENSE) © 2026 Bruno Yokio Tatsumi
