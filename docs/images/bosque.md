# Bosque images (`assets/`)

Prompts for the path stage and the shared images (logo, explorer). File slots, formats and gotchas
are in [README.md](README.md).

## Style prompt (send before the prompts for each image)

```
You are going to create a set of images for a children's browser game called "Umbrina".
Story: a child's shadow comes to life and runs along a dirt path to a lighthouse,
while day turns into night (sunset → dusk → starry night).

Style for ALL images (keep it the same across them):
- children's picture-book illustration, cute and cozy, soft rounded lines, simple shapes
- digital painting with a light gouache/watercolor texture, no thick black outlines
- sunset palette: peach, coral, pink, lilac and midnight blue, with soft greens for nature
- nothing scary: even the bats are cute
- no text, no letters, no watermark, no frame
- when I ask for a "transparent background", deliver a PNG with a truly transparent background (alpha channel),
  the whole object inside the image, centered, no shadow on the ground and no scenery behind

I'll ask for one image at a time. Confirm you understood.
```

## Prompts for each image

### sky-day.jpg
```
360° panoramic sky in equirectangular projection (2:1 ratio, 2048x1024) to use as a game background.
Sunset: low sun, sky in a gradient from peach and coral near the horizon up to pink and lilac at the top,
soft rounded clouds tinted pink. The horizon line sits exactly at half the image height;
the bottom half can be a flat peach tone. The left and right edges must join seamlessly.
No sun drawn (the sun is a separate image), no ground, no trees, no text.
```

### sky-night.jpg
```
Same 2:1 equirectangular panoramic sky (2048x1024), now at night: deep midnight blue at the top, dark lilac
near the horizon, lots of twinkling little stars of different sizes, a few thin clouds lit by the moon,
calm and cozy mood (nothing scary). Horizon at half height, bottom half a flat dark lilac tone.
Left and right edges seamless. No big moon, no ground, no text.
```

### sun.png
```
Sunset sun, an orange-golden circle with a soft glow around it, in the style of the set. Transparent background, 512x512.
```

### path.png
```
Square 512x512 texture that tiles seamlessly on all four sides (seamless tile), seen from above:
a light packed-dirt path, sand/peach colored, with small pebbles and a few little leaves,
in the painted style of the set. No strong shadows and no large objects.
```

### grass.png
```
Square 512x512 texture that tiles seamlessly on all four sides (seamless tile), seen from above:
soft green grass with little tufts and a few tiny flowers, in the painted style of the set, no strong shadows.
```

### tree-1.png / tree-2.png / tree-3.png  (generate three variations)
```
Cute, rounded tree seen from the front, big soft crown, short trunk, picture-book style.
Variation 1: round green crown. Variation 2: taller teardrop-shaped crown. Variation 3: crown with some
pink flowers. Transparent background, the whole tree in the image with the base of the trunk touching the bottom edge, 768x1024.
```

### flowers.png
```
A low little flower bed (pink, yellow, white and lilac flowers) with small leaves, seen from the front, very low and
wide. Transparent background, the flowers touching the bottom edge, 1024x512.
```

### puddle.png
```
Water puddle seen exactly from above (top-down), irregular rounded oval shape, light blue reflecting
the pink sky with a white shine, a very thin rim of wet dirt. Transparent background, 1024x512, filling almost
the whole width.
```

### bat.png
```
Cute baby bat, front view, wings open, round dark-lilac body, big shiny eyes,
rosy cheeks, a little smile. Nothing scary. Transparent background, 1024x512, wings spanning the width.
```

### firefly.png
```
Small cute firefly with its bottom glowing yellow-green and a soft halo of light around it.
Transparent background, 256x256, centered.
```

### star.png
```
Chubby, rounded five-pointed star, golden and shiny, with a smiling little face and a glow
around it (it's the child's shadow that turned into a star). Transparent background, 512x512.
```

### lighthouse.png
```
Cute, tall lighthouse striped white and coral, with a lit yellow lantern at the top and a little coral roof,
front view, picture-book style. Transparent background, the whole lighthouse in the image with its base touching
the bottom edge, very tall and narrow image (512x1536). The lit lantern sits near the top.
```

### explorer-back.png / explorer-back-2.png
```
Back view of the same child-shadow explorer, with dark plum curly hair and a soft purple cape,
painted in the picture-book style. Transparent background; portrait 700x768. Keep the same
pose, scale and framing for both players so the image lines up on the 3D body.
For explorer-back.png, use a peach scarf; for explorer-back-2.png, use a mint scarf (#75e5d1).
```

### logo.png
```
Logo with the word "Umbrina" in rounded, cute letters, in a peach, pink and lilac gradient,
with a small smiling child-shadow silhouette next to it and a few little stars. Transparent background, 1200x400.
```
(Here the text is wanted: check that the generator spelled "Umbrina" correctly.)
