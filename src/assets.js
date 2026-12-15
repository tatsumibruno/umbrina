// Optional game images. Put the files in the assets/ folder with these exact
// names. Whatever exists is used; anything missing keeps the visuals drawn in
// code. The full guide is in docs/images/README.md.
import * as THREE from 'three';

export const ASSETS = {
  explorer2:  ['explorer-back-2.png'],
  explorer:   ['explorer-back.png'],             // hair, cape and scarf of the illustrated version
  skyDay:     ['sky-day.jpg', 'sky-day.png'],     // sunset sky (2:1 panorama)
  skyNight:   ['sky-night.jpg', 'sky-night.png'], // night sky (2:1 panorama)
  sun:        ['sun.png'],
  path:       ['path.png', 'path.jpg'],           // repeating path texture
  grass:      ['grass.png', 'grass.jpg'],         // repeating grass texture
  tree1:      ['tree-1.png'],
  tree2:      ['tree-2.png'],
  tree3:      ['tree-3.png'],
  flowers:    ['flowers.png'],
  puddle:     ['puddle.png'],
  bat:        ['bat.png'],
  firefly:    ['firefly.png'],
  star:       ['star.png'],
  lighthouse: ['lighthouse.png'],
  logo:       ['logo.png'],                       // menu title (not a 3D texture)
};

const loader = new THREE.TextureLoader();

async function tryLoad(files, folder) {
  for (const f of files) {
    try {
      const url = folder + f;
      // HEAD first: avoids needless downloads and texture errors
      const head = await fetch(url, { method: 'HEAD' });
      if (!head.ok) continue;
      const tex = await loader.loadAsync(url);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      return { tex, url, aspect: tex.image.width / tex.image.height };
    } catch { /* try the next name */ }
  }
  return null;
}

/** Loads every image that exists. Returns { name: {tex, url, aspect} | null }. */
const cache = new Map();
export function loadAssets(stage = 'path') {
  if (!cache.has(stage)) cache.set(stage, loadStageAssets(stage));
  return cache.get(stage);
}
async function loadStageAssets(stage) {
  const folder = stage === 'path' ? 'assets/' : `assets/${stage}/`;
  // Shared images only live in the root assets folder.
  const shared = new Set(['explorer', 'explorer2', 'logo']);
  const entries = await Promise.all(Object.entries(ASSETS).map(async ([k, files]) =>
    [k, stage !== 'path' && shared.has(k) ? null : await tryLoad(files, folder)]));
  const out = Object.fromEntries(entries);
  const found = entries.filter(([, v]) => v).map(([k]) => k);
  console.info('[Umbrina] images found in assets/:', found.length ? found.join(', ') : 'none (using the visuals drawn in code)');
  return out;
}
