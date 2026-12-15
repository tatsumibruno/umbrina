# Praia and Floresta images

File slots, formats and gotchas are in [README.md](README.md).

Beach images go in `assets/beach/`, forest images in `assets/forest/`, with the same file names as the [Files table](README.md#files).
The names are slots, not subjects: `puddle.png` is the jump obstacle (sea pool / log), `bat.png` the duck obstacle
(gull / owl), `tree-1..3.png` the tall scenery (palms / pines), `flowers.png` the low scenery (shells / mushrooms) and,
in the forest, `sun.png` is the moon. A missing stage image uses that stage's code-drawn visual, never the Bosque image.
The logo and `explorer-back.png` are shared from `assets/`. Generate each set in one conversation, starting with this style prompt:

```
Create a set of images for the children's browser game Umbrina. A child's shadow runs to the End-of-Day Lighthouse, this time along a beach at dusk or through a moonlit forest. Match the existing children's picture-book style across both places: cozy rounded silhouettes, simple shapes, gentle digital gouache or watercolor texture, and soft edges. Use peach, sea-glass teal, rose and lilac at the beach. Use indigo, moss green, dusty violet and warm golden lights in the forest. Give obstacles a clear silhouette and keep every animal friendly. Paint sprites in clear local colors because the game darkens them as the run progresses. For transparent images, deliver a PNG with a real alpha channel, the whole object in frame, and no painted background, checkerboard or cast shadow. Leave out text, frames and watermarks.
```

## Praia (`assets/beach/`)

| File | Prompt |
| --- | --- |
| `sky-day.jpg` | 360° equirectangular beach-dusk sky, 2:1 JPG, 2048 × 1024. Muted lavender overhead, wide peach and rose band at the horizon, a few thin softly brushed pink clouds. Horizon at half height, lower half flat peach, seamless left and right edges. Sky alone, without a sun, ocean or shore. |
| `sky-night.jpg` | Matching 360° equirectangular night sky, 2:1 JPG, 2048 × 1024. Deep maritime indigo overhead fading to dusty lilac, airy cloud wisps and small ivory stars. Horizon at half height, lower half flat dusty lilac, seamless left and right edges. Sky alone, without a sun, moon, ocean or shore. |
| `sun.png` | Golden-peach round sun at dusk with a soft coral halo that fades to alpha. Center it on a transparent 512 × 512 PNG. |
| `path.png` | Square 512 × 512 PNG, seamless on all four edges. Top-down compact beach sand, pale peach with tiny shell flecks and soft powdery grain. Subtle tones and even lighting. |
| `grass.png` | Square 512 × 512 PNG, seamless on all four edges. Top-down slightly darker rose-tan sand with sparse grains and tiny shell chips. Even lighting. The sea and foam are drawn in the scene. |
| `tree-1.png` | Rounded palm with a gently leaning cinnamon-brown trunk and five wide sea-glass green fronds, straight-on view. Transparent 768 × 1024 PNG, full crown visible, base of trunk touching the bottom edge. |
| `tree-2.png` | Tall, nearly upright palm with layered sage and teal fronds and a segmented warm-brown trunk, straight-on view. Transparent 768 × 1024 PNG, whole tree visible, base touching the bottom edge. |
| `tree-3.png` | Shorter palm with a curved trunk and a broad crown of jade fronds with soft peach tips in the dusk light, straight-on view. Transparent 768 × 1024 PNG, whole tree visible, base touching the bottom edge. |
| `flowers.png` | Low, wide group of small ribbed peach, ivory and lilac seashells seen from the front. Transparent 1024 × 512 PNG, bases touching the bottom edge. |
| `puddle.png` | Top-down shallow turquoise pool left by a wave, irregular wide oval, thin wet-sand rim, pale reflection and two ivory foam crescents. Transparent 1024 × 512 PNG, filling almost the whole width. |
| `bat.png` | Front view of a friendly little ivory gull, long smooth open wings with lavender-gray tips in a shallow V, round body, short gold beak and two shiny plum eyes. Transparent 1024 × 512 PNG, wings spanning the width. |
| `firefly.png` | Small round friendly firefly with a yellow-green glowing abdomen, tiny soft wings, and a delicate halo. Centered transparent 256 × 256 PNG. Match the firefly used on Bosque. |
| `star.png` | Rounded golden five-pointed star with a small smiling face and a gentle warm halo. Centered transparent 512 × 512 PNG. Match the star used on Bosque. |
| `lighthouse.png` | End-of-Day Lighthouse seen from the front, tall tapering tower with cream and sea-glass teal stripes, small teal roof and yellow lit lantern near 82% of image height measured from the base. Transparent 512 × 1536 PNG, entire tower visible with its base touching the bottom edge. |

## Floresta (`assets/forest/`)

| File | Prompt |
| --- | --- |
| `sky-day.jpg` | 360° equirectangular early-night sky, 2:1 JPG, 2048 × 1024. Slate indigo above, muted periwinkle at the horizon, a few pale stars and very thin lavender clouds. Horizon at half height, lower half flat periwinkle, seamless left and right edges. Sky alone, without a moon, trees or ground. |
| `sky-night.jpg` | Matching 360° equirectangular late-night sky, 2:1 JPG, 2048 × 1024. Deep ink blue above, muted blue-violet near the horizon, small warm ivory stars scattered unevenly, a few high mist streaks. Horizon at half height, lower half flat blue-violet, seamless left and right edges. Sky alone, without a moon, trees or ground. |
| `sun.png` | Small round ivory-blue moon, a few barely visible pale lavender craters, a soft cool halo that fades to alpha. Centered transparent 512 × 512 PNG. |
| `path.png` | Square 512 × 512 PNG, seamless on all four edges. Top-down warm taupe packed forest soil with tiny muted leaves and warm pebble flecks. Keep the pattern low contrast with even lighting. |
| `grass.png` | Square 512 × 512 PNG, seamless on all four edges. Top-down forest floor covered in soft moss, muted teal-green tufts and a few little brown needles. Soft detail with even lighting. |
| `tree-1.png` | Straight-on rounded pine with three flared tiers in moss and muted teal, short plum-brown trunk. Transparent 768 × 1024 PNG, whole tree visible, base touching the bottom edge. |
| `tree-2.png` | Straight-on tall slender pine with loosely layered blue-green tiers and a few sage highlights, short plum-brown trunk. Transparent 768 × 1024 PNG, whole tree visible, base touching the bottom edge. |
| `tree-3.png` | Straight-on stout pine with broad padded layers, muted jade foliage and subtle dusty violet shadows, short plum-brown trunk. Transparent 768 × 1024 PNG, whole tree visible, base touching the bottom edge. |
| `flowers.png` | Low, wide group of round dusty-pink and pale peach mushrooms on a few mossy cushions, front view. Transparent 1024 × 512 PNG, bases touching the bottom edge. |
| `puddle.png` | Top-down view of one low fallen branch spanning horizontally across the image, warm plum-brown bark, subtle pale grooves, two small moss patches and a light band where the outer bark curls away near the ends. Broad, rounded shape, transparent 1024 × 512 PNG, filling almost the whole width. |
| `bat.png` | Front view of a sleepy friendly little owl in flight, rounded mauve body, pink-beige belly, two cream face discs with large plum pupils, tiny gold beak and gently spread fan-shaped violet wings. Transparent 1024 × 512 PNG, wings spanning the width. |
| `firefly.png` | Small round friendly firefly with a yellow-green glowing abdomen, tiny soft wings, and a delicate halo. Centered transparent 256 × 256 PNG. Match the firefly used on Bosque. |
| `star.png` | Rounded golden five-pointed star with a small smiling face and a gentle warm halo. Centered transparent 512 × 512 PNG. Match the star used on Bosque. |
| `lighthouse.png` | End-of-Day Lighthouse seen from the front, tall tapering tower with cream and dusty violet stripes, a small violet roof and a warm golden lantern near 82% of image height measured from the base. Transparent 512 × 1536 PNG, entire tower visible with its base touching the bottom edge. |
