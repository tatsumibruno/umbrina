# Chuva and Neve: stage design and images

File slots, formats and gotchas are in [README.md](README.md).

Both stages lead to the Farol do Fim do Dia as dusk gives way to night. Use the same rounded picture-book shapes, soft edges and gouache texture as the other stages. Preserve the shared Umbrina character, yellow-green firefly and golden ending star. Use the following palettes and silhouettes for both code-drawn and optional image art.

| Scene element | Chuva (`rain`) | Neve (`snow`) |
| --- | --- | --- |
| Sky | Layered slate clouds. Dusk `#62768C` overhead and `#C69DA4` at the horizon, then night `#1C2B44` and `#46566F`. A small muted apricot sun glows through a break in the clouds. | Open lavender dusk `#8B92C7` overhead and `#F3BCB7` at the horizon, then night `#222B57` and `#646F9C`. A small ivory moon glows above the snow. |
| Path and sides | Wet blue-gray cobbles `#687783` with subdued pale edges `#8D9EA7`. Dark blue-green verges `#365F59` with low tufts of reeds. Confine the cobble sheen to short strokes so the obstacle puddles have a distinct broad reflection. | Packed blue-lavender snow `#A4AFCE` with muted tracks `#8698BB`. Soft ivory-blue drifts `#DCE9F5` sit along the sides, dotted with low berry shrubs `#AA506F`. Keep the lane visibly darker than the banks at night. |
| Trees | Round drooping willow crowns in jade and dark teal (`#548577`, `#34675E`), with curved umber trunks. Vary the width, lean and height. | Slender birches with cool ivory trunks `#E3E9F2`, plum-gray bark marks `#65677F` and rounded clumps of snow on short branches. Vary the shape and number of trunks. |
| Jump obstacle | A wide, irregular teal rain puddle `#318A9C` with a dark rim `#224F62` and two pale ripple arcs `#C9F3F1`. | A broad low mound of snow `#E8F4FF` with a defined blue edge `#546B9A` and a soft lavender shadow. The top-down silhouette spans the lane and stands out from the darker packed snow. |
| Duck obstacle | A friendly swallow with swept wings, a forked tail, an ivory belly `#FAE7CF` and blue wings `#476D9A`. The pale face and belly stay visible against slate skies. | A coral diamond kite `#E77782` with cream panels `#FFF1D6`, rounded corners and a short tied ribbon tail. Keep the diamond prominent at duck height. |
| Lighthouse | Cream and maroon bands (`#FFF0DC`, `#A44F63`), a matching maroon roof and a warm golden lantern. | Cream and periwinkle bands (`#FFF3E5`, `#6274AF`), a snow cap on the roof and a warm golden lantern. |

Keep the strongest contrast in the lane on the jump obstacle, the duck obstacle and the fireflies. Use the existing dusk-to-night progression and check these silhouettes at the darkest point of the run.

## Precipitation

Both effects run continuously from the start of the run until the ending, including the approach to the lighthouse. Draw them in the scene with depth occlusion from characters and obstacles. Keep the closest particles outside the playable lane and distribute particles across both sides and the middle distance. Keep the HUD and hints above the scene. Use a fixed pool per effect and reuse particles as they fall out of view. Clear the effect when leaving the stage or returning to the menu, and reset it on restart. The target counts below are upper bounds, including on tablets.

| Effect | Shape and opacity | Motion and density |
| --- | --- | --- |
| Rain | Thin pale blue-gray streaks `#C1D9EC`, 0.18–0.34 m long, around 18–28% opacity. | Up to 64 streaks. Fall at 8–11 m/s with a steady 1.2 m/s drift to the right. Vary length and spacing so the streaks read as a gentle shower. |
| Snow | Soft matte ivory-blue dots `#E7F1FF`, 0.035–0.08 m in diameter, around 28–48% opacity. The dots stay smaller and cooler than the fireflies. | Up to 48 flakes. Fall at 0.7–1.3 m/s with a slow side-to-side drift of up to 0.2 m. Vary the phase across flakes. |

## Menu and run copy

Use the existing `copy` fields in `src/main.js`. Keep the shared story ending about collecting `vaga-lumes`. Story icons are decorative. Use the stage art when present and the specified icons if the slots are missing.

| Field | Chuva | Neve |
| --- | --- | --- |
| Menu label | Chuva | Neve |
| `intro` | A chuva fez poças pelo caminho! | A neve cobriu o caminho! |
| `action` | `: pule as <b>poças</b>{puddle}, passe por baixo dos <b>passarinhos</b>{bat}` | `: pule os <b>montinhos de neve</b>{puddle}, passe por baixo das <b>pipas</b>{bat}` |
| `how` | `<b>Pule</b> por cima das poças e <b>agache</b> pra passar por baixo dos passarinhos.` | `<b>Pule</b> por cima dos montinhos de neve e <b>agache</b> pra passar por baixo das pipas.` |
| Jump hint | PULE A POÇA! | PULE O MONTINHO! |
| Duck hint | PASSARINHO! ABAIXA! | PIPA! ABAIXA! |
| Story fallback icons (`puddle`, `bat`, `firefly`) | 💧 🐦 ✨ | ❄️ 🪁 ✨ |

## Image prompts

Start each set with the stage style prompt in [beach-forest.md](beach-forest.md) and use the Chuva or Neve palette in the scene table. Keep precipitation out of the paintings so the moving drops and flakes stay readable. Use true alpha for sprites, with the whole subject in frame. Keep ground tiles seamless on all four edges and keep text and frames out of all art.

| File | Chuva prompt (`assets/rain/`) | Neve prompt (`assets/snow/`) |
| --- | --- | --- |
| `sky-day.jpg` | 360° equirectangular slate-blue dusk sky with broad rounded cloud layers and a muted rose strip at the horizon. Sky only, no sun. Horizon at half height, flat rose below, wrap seamlessly. JPG, 2048 × 1024. | 360° equirectangular winter dusk sky, open lavender with a warm pink horizon and a few wispy clouds. Sky only, no moon. Horizon at half height, flat pink below, wrap seamlessly. JPG, 2048 × 1024. |
| `sky-night.jpg` | 360° equirectangular rainy night sky, soft layered navy cloud cover fading to blue-gray at the horizon. Sky only, no sun. Horizon at half height, flat blue-gray below, wrap seamlessly. JPG, 2048 × 1024. | 360° equirectangular winter night sky, deep violet-blue above and muted periwinkle at the horizon with a few tiny ivory stars. Sky only, no moon. Horizon at half height, flat periwinkle below, wrap seamlessly. JPG, 2048 × 1024. |
| `sun.png` | Small muted apricot dusk sun with a soft halo feathered to alpha. Centered transparent PNG, 512 × 512. | Small ivory winter moon with faint lavender craters and a soft halo feathered to alpha. Centered transparent PNG, 512 × 512. |
| `path.png` | Top-down wet blue-gray rounded cobbles, softly brushed joints and short pale damp highlights. Even lighting, seamless PNG, 512 × 512. | Top-down packed blue-lavender snow with faint shallow tracks and a fine soft grain. Even lighting, seamless PNG, 512 × 512. |
| `grass.png` | Top-down blue-green wet grassy verge with sparse tufts and subtle dark soil. Even lighting, seamless PNG, 512 × 512. | Top-down ivory-blue snow with gently shaded shallow ripples. Even lighting, seamless PNG, 512 × 512. |
| `tree-1.png` | Front-view willow with a wide drooping jade crown and a short curved umber trunk. Transparent PNG, 768 × 1024, trunk touching the bottom edge. | Front-view tall ivory birch with plum-gray bark marks, short branches and a few rounded snow caps. Transparent PNG, 768 × 1024, trunk touching the bottom edge. |
| `tree-2.png` | Front-view tall willow with a narrow dark teal curtain of leaves and a gently leaning umber trunk. Transparent PNG, 768 × 1024, trunk touching the bottom edge. | Front-view pair of slender birch trunks leaning apart, with short rounded snow-covered branches. Transparent PNG, 768 × 1024, trunks touching the bottom edge. |
| `tree-3.png` | Front-view low willow with a broad blue-green crown in two soft lobes and a curved forked trunk. Transparent PNG, 768 × 1024, trunk touching the bottom edge. | Front-view slightly bent birch with a split upper branch, plum-gray bark marks and a soft mantle of snow. Transparent PNG, 768 × 1024, trunk touching the bottom edge. |
| `flowers.png` | Front-view low, wide group of soft mint and teal reeds in three tufts. Transparent PNG, 1024 × 512, bases touching the bottom edge. | Front-view low, wide group of berry shrubs with dusty rose berries and small ivory snow caps. Transparent PNG, 1024 × 512, bases touching the bottom edge. |
| `puddle.png` | Exact top-down broad teal rain puddle with an irregular rounded edge, a dark blue rim and two clear pale ripple arcs. Horizontal silhouette filling most of the width. Transparent PNG, 1024 × 512. | Exact top-down view of one broad low oval snow mound, with a distinct blue rim, soft lavender inner shading and an ivory-blue top. Horizontal silhouette filling most of the width. Transparent PNG, 1024 × 512. |
| `bat.png` | Front-view friendly little swallow in flight. Long swept blue wings, ivory belly, round eyes, small beak and a short visible forked tail. Wings span most of the width. Transparent PNG, 1024 × 512. | Front-view coral-and-cream diamond kite, rounded corners, simple panels and a short ribbon tail with two small bows tucked below the diamond. Fill the available height with the diamond and short tail. Transparent PNG, 1024 × 512. |
| `firefly.png` | Match Caminho’s friendly yellow-green firefly with tiny wings and a warm halo. Centered transparent PNG, 256 × 256. | Match Caminho’s friendly yellow-green firefly with tiny wings and a warm halo. Centered transparent PNG, 256 × 256. |
| `star.png` | Match Caminho’s rounded smiling golden star and soft warm halo. Centered transparent PNG, 512 × 512. | Match Caminho’s rounded smiling golden star and soft warm halo. Centered transparent PNG, 512 × 512. |
| `lighthouse.png` | Front-view tall cream-and-maroon striped tower with a maroon roof and a warm lantern at 82% of the image height from the base. Transparent PNG, 512 × 1536, tower base touching the bottom edge. | Front-view tall cream-and-periwinkle striped tower with a snow-capped roof and a warm lantern at 82% of the image height from the base. Transparent PNG, 512 × 1536, tower base touching the bottom edge. |
