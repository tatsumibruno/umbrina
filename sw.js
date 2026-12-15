// Service worker: lets Umbrina be installed (PWA) and played offline, e.g. on tablets.
// It only caches the game's own files and its pinned CDN dependencies; nothing is ever sent anywhere.
//
// Strategy
// - Game files (same origin): network first, so a push to GitHub Pages shows up on the next load;
//   offline (or after a short timeout) the cached copy is used.
// - CDN files (three.js, MediaPipe, pose model): cache first. Their URLs are pinned, so they never change.
// - On install everything is downloaded once. The game files must all succeed; the camera files
//   (MediaPipe, ~30 MB) are best effort, and are also cached the first time camera mode is used.

const CACHE = 'umbrina-v4';
const NETWORK_TIMEOUT_MS = 4000;

const CORE = [
  './',
  'index.html',
  'manifest.webmanifest',
  'src/style.css',
  'src/main.js',
  'src/game.js',
  'src/stages.js',
  'src/shadow.js',
  'src/props.js',
  'src/util.js',
  'src/pose.js',
  'src/pose-worker.js',
  'src/gestures.js',
  'src/players.js',
  'src/audio.js',
  'src/assets.js',
  'src/thumb-layout.js',
  'assets/fonts/fredoka.ttf',
  'assets/icons/camera-resize.svg',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/icon-maskable-512.png',
  'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js',
];

// Optional images (see src/assets.js): any that don't exist are simply skipped.
const STAGE_IMAGES = [
  'sky-day.jpg', 'sky-night.jpg', 'sun.png', 'path.png', 'grass.png',
  'tree-1.png', 'tree-2.png', 'tree-3.png', 'flowers.png', 'puddle.png', 'bat.png',
  'firefly.png', 'star.png', 'lighthouse.png',
];
const IMAGES = [
  'assets/explorer-back.png', 'assets/explorer-back-2.png', 'assets/logo.png',
  ...['assets', 'assets/beach', 'assets/forest', 'assets/rain', 'assets/snow']
    .flatMap((folder) => STAGE_IMAGES.map((file) => `${folder}/${file}`)),
];

// Camera mode (keep in sync with src/pose.js and src/pose-worker.js)
const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0';
const CAMERA = [
  `${MP}/vision_bundle.js`,
  `${MP}/vision_bundle.mjs`,
  `${MP}/wasm/vision_wasm_internal.js`,
  `${MP}/wasm/vision_wasm_internal.wasm`,
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task',
];

const isCdn = (url) => url.origin !== self.location.origin;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(CORE);
    await Promise.all([...IMAGES, ...CAMERA].map((u) => cache.add(u).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('umbrina-') && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return;
  if (req.method === 'HEAD') {
    // src/assets.js checks whether each optional image exists with HEAD before loading it
    event.respondWith(head(req));
  } else if (req.method === 'GET') {
    event.respondWith(isCdn(url) ? cacheFirst(req) : networkFirst(req));
  }
});

async function cacheFirst(req) {
  const cached = await caches.match(req, { ignoreVary: true });
  if (cached) return cached;
  const res = await fetch(req);
  if (res.ok) (await caches.open(CACHE)).put(req, res.clone());
  return res;
}

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  const network = fetch(req).then((res) => {
    if (res.ok) cache.put(req, res.clone());
    return res;
  });
  const cached = await cache.match(req, { ignoreSearch: req.mode === 'navigate' });
  if (!cached) return network;
  const timeout = new Promise((resolve) => setTimeout(() => resolve(cached), NETWORK_TIMEOUT_MS));
  return Promise.race([network.catch(() => cached), timeout]);
}

async function head(req) {
  // the Cache API only stores GET: answer from the cached GET if there is one
  const cached = await caches.match(req.url);
  if (cached) return new Response(null, { status: 200, headers: cached.headers });
  try {
    return await fetch(req);
  } catch {
    return new Response(null, { status: 404 });
  }
}
