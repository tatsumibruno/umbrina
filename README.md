<h1 align="center"><img src="assets/logo.png" alt="Umbrina" width="600"></h1>

*What if your shadow came to life and ran off on an adventure?*

*Umbrina* is Latin for "little shadow" (*sombrinha* in Portuguese).

Night is coming, and shadows can't live in the dark. Umbrina has to run to the **End-of-Day Lighthouse**
before the sun sets: jump over **puddles** 💧, duck under **bats** 🦇 and collect **fireflies** ✨. The sky turns
from sunset to night as she moves forward, and at the lighthouse she finds out she doesn't vanish in the dark:
**she becomes a star**.

The game runs entirely in the browser. The camera sees the child, and the shadow on screen **mirrors their pose**
(arms, legs, lean) while jumping and crouching along. You can also play with the keyboard.
There is no "game over": hits only take stars off the ending (⭐⭐⭐ = at most 1 hit).

The game's on-screen text is in Brazilian Portuguese.

## Where to play

The game is a static site published on GitHub Pages: **https://tatsumibruno.github.io/umbrina/**

Open it in Chrome or Safari. The camera requires HTTPS, which GitHub Pages already provides. It needs internet to
download Three.js, MediaPipe and the model from the CDN.

**Publishing a change:** commit and push to `main`. GitHub Pages publishes it on its own in about a minute.
There is no build and no server: the folder is served as is.

## How to play

In the menu, choose **who plays** (*Quem joga*: 1 or 2 kids) and the **pace** (*Ritmo*). Then play with the
camera (body) or the keyboard.

**Show camera** (*Ver câmera*, off by default): shows a camera thumbnail in the bottom-left corner with the skeleton
the game is seeing (P1 in blue, P2 in pink, anyone in the picture who isn't playing in grey) and each player's
jump, base and crouch lines. It helps check that detection is working. The `V` key toggles it during the game.

### Body (default)

1. Click **Jogar com a câmera** and allow access.
2. Stand about **2 m** from the camera (kids: ~1.5 m), with head and shoulders in view.
3. 3-step warm-up: **stand still** for 2 s, **jump twice** and **crouch** a little. The game learns the size of the
   player's jump and crouch and starts by itself.
4. Really jump over puddles and crouch under bats. The shadow copies your arms and legs.

### 2 kids

Stand side by side in front of the camera: whoever is on the left is the left shadow. Each one controls their own.
When they stand **close to each other**, the shadows **hold hands** (a thread of light appears) and get a **superjump**:
when one jumps, both jump higher together. The game rewards staying together, not beating each other.

### Sound

Background music and sound effects are generated on the fly with Web Audio (original melody, no files).
The 🔊 button in the bottom-right corner or the `M` key toggles it.

Keyboard (fallback and testing): `Space`/`↑` jump · hold `↓` crouch · `Enter` restart.
`D` shows/hides the camera panel · `V` shows/hides the camera thumbnail · `C` recalibrates · `L` downloads the debug log · `M` toggles sound · `Esc` back to the menu.

## Automatic tuning

There is no slider: detection tunes itself.
- During calibration it measures the camera noise while still, the size of the 2 sample jumps and the crouch depth.
  The jump threshold is 40% of the typical jump and the crouch threshold 50% of the typical crouch (never below the noise).
- During the game, every detected jump and crouch updates those measurements, the reference position
  follows the person while they stand still and the scale follows them moving closer or farther.
- The signal is the average offset of the shoulders and nose, for stability.
- A jump also counts as a quick rise from a small crouch (kids tend to bend before jumping),
  and bending on landing doesn't count as a crouch.

The **pace** button (*Calminho*/*Rapidinho*) only changes the speed and the length of the path.

## If it still doesn't pick you up well

Press **L** during the game: it downloads an `umbrina-log-….json` file to Downloads with the last ~60 s of the signal
(position, thresholds, when it detected). Send that file and it shows exactly what happened.
The camera panel (`D`) shows the jump/crouch lines and the learned values.

## Structure

```
index.html          page, HUD and screens
src/main.js         menu, camera/keyboard, 1 or 2 players, HUD, debug log
src/pose.js         camera + MediaPipe Pose Landmarker (up to 2 people) + skeleton drawing
src/pose-worker.js  runs MediaPipe in a Worker, so the game doesn't freeze while loading or on each frame
src/gestures.js     body control: jump/crouch with calibration and automatic tuning (no DOM)
src/audio.js        music and sound effects with Web Audio
src/game.js         Three.js scene: sky from sunset to night, lighthouse, posed shadows, puddles, bats, fireflies
src/style.css       styles
src/assets.js       list of optional images in assets/
assets/             optional images (see AGENTS.md)
```

By default, all visuals are made from Three.js shapes and textures drawn on canvas. To make it prettier with images
(generated with ChatGPT, for example), just put the files in `assets/` with the right names:
see the **Images** section of **[AGENTS.md](AGENTS.md)**, which has the names, sizes and prompts for each image.
