// Runs the MediaPipe Pose Landmarker off the main page (in a Worker), so loading
// the model and analysing each frame never freezes the game.
// Everything stays 100% local: camera frames only travel from the page to this worker.
/* global importScripts, self */

const BASE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0';
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task';

// "classic" build of the package: creates the global Vision variable
importScripts(`${BASE}/vision_bundle.js`);
const { FilesetResolver, PoseLandmarker } = self.Vision;

let landmarker = null;
let lastT = 0;

async function init() {
  const fileset = await FilesetResolver.forVisionTasks(`${BASE}/wasm`);
  const make = (delegate) => PoseLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: MODEL_URL, delegate },
    runningMode: 'VIDEO',
    numPoses: 2, // detects up to 2; the game uses as many as it needs
    minPoseDetectionConfidence: 0.5,
    minPosePresenceConfidence: 0.5,
    minTrackingConfidence: 0.5,
  });
  let delegate = 'GPU';
  try {
    landmarker = await make('GPU');
  } catch (e) {
    console.warn('[Umbrina] GPU failed in the worker, using CPU', e);
    landmarker = await make('CPU');
    delegate = 'CPU';
  }
  // the first detection is the slowest (it warms up the GPU): do it here, before the game starts
  const warm = new OffscreenCanvas(64, 48);
  warm.getContext('2d').fillRect(0, 0, 64, 48);
  detect(warm);
  return delegate;
}

function detect(image) {
  const t = Math.max(performance.now(), lastT + 1); // MediaPipe requires strictly increasing timestamps
  lastT = t;
  return landmarker.detectForVideo(image, t);
}

self.onmessage = async ({ data }) => {
  if (data.type === 'init') {
    try {
      const delegate = await init();
      self.postMessage({ type: 'ready', delegate: delegate + ' (worker)' });
    } catch (e) {
      self.postMessage({ type: 'error', message: String(e && e.message || e) });
    }
  } else if (data.type === 'frame') {
    let landmarks = [];
    try {
      landmarks = detect(data.bitmap).landmarks || [];
    } catch (e) {
      console.warn('[Umbrina] failed to analyse frame', e);
    }
    data.bitmap.close();
    self.postMessage({ type: 'result', landmarks });
  }
};
