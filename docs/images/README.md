# Images guide

How the optional images in `assets/` work: file slots, interface icons, how to add or swap one, gotchas and where
their sizes live in code. Prompts and per-stage art direction are in separate files:

| Stage | Folder | Prompts and art direction |
|---|---|---|
| Bosque (path) | `assets/` | [bosque.md](bosque.md) |
| Praia (beach), Floresta (forest) | `assets/beach/`, `assets/forest/` | [beach-forest.md](beach-forest.md) |
| Chuva (rain), Neve (snow) | `assets/rain/`, `assets/snow/` | [rain-snow.md](rain-snow.md): also palettes, precipitation and menu copy |

Read this file plus only the stage file you are working on.

## How images work

All visuals work without images: they are built from Three.js shapes and textures drawn on canvas.
The images in `assets/` are optional and replace those visuals for Bosque, the path stage. Praia, Floresta, Chuva and Neve use the same filenames in `assets/beach/`, `assets/forest/`, `assets/rain/` and `assets/snow/`. Missing stage images use that stage’s code-drawn visuals. `puddle.png` and `bat.png` are the jump and duck obstacle slots in every stage. The logo and explorer are shared from `assets/`. `src/assets.js` looks for each name in the `ASSETS`
list (with `HEAD`); whatever exists is used and anything missing keeps the visuals from code. A 404 in the console
for an image that doesn't exist is normal. To undo a swap, just delete the file.

The beach palette is peach, sea-glass teal, rose and lilac; the forest palette is indigo, moss green, dusty violet and warm golden lights. Keep the same cozy picture-book style and real transparency for sprites. In the stage folders the tree slots depict palms or pines, `flowers.png` depicts shells or mushrooms, `puddle.png` depicts a sea pool or log, `bat.png` depicts gulls or owls, and `sun.png` is a moon in the forest. The shared firefly and lighthouse remain recognizable.

## Files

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
| `explorer-back-2.png` | player 2 painted back view, shared across stages; mint scarf | transparent PNG, 700×768, same framing as `explorer-back.png` |
| `logo.png` | "Umbrina" title in the menu | transparent PNG, landscape, e.g. 1200×400 |

## Interface icons

| File | Where it shows up | Format and design |
|---|---|---|
| `assets/icons/camera-resize.svg` | Top-right handle on the camera thumbnail | Self-contained 28 × 28 SVG with a rounded peach-to-coral face, a lilac rim and a dark plum diagonal double arrow. Center it in a 44 × 44 px touch target. |

## How to swap an image

1. Generate the image in the same style as the others (style prompt and prompts in the stage file; generate them all in the
   same image-generator conversation to keep the look consistent).
2. Save it in `assets/` for Bosque or in the stage folder listed above, with the **exact name** from the table (lowercase, no accents, hyphenated) and in the given format.
3. Commit it on the feature branch (skill `design`). After the person merges the PR, open the site with **Cmd+Shift+R** and look for this console line:
   `[Umbrina] images found in assets/: …`.

## Adding a new image

A slot that isn't in the table yet: register the name in `ASSETS` (`src/assets.js`), use it in
`src/game.js` keeping the code-drawn visuals as the fallback (development), and add it to the
table above and its prompt to the stage file (design).

## Gotchas

- **Truly transparent background:** if the image comes with a drawn checkerboard or a white background, ask
  "redo it with a real transparent background (PNG with alpha channel)". A white background becomes a white rectangle in the game.
- **Object touching the bottom:** trees, flowers and the lighthouse are positioned by the image's bottom edge. If
  there's empty space below, they'll look like they're floating: crop the image.
- **Sky:** if a vertical "seam" shows behind, the image doesn't wrap at the edges. Ask again, stressing
  "left and right edges seamless". The center of the image is what shows in front of the player.
- **Ground textures:** if repeating "squares" show up, the texture isn't seamless. Ask again.
- The game darkens all images by itself as night falls, so draw everything in daytime colors.

## Sizes in code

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
