// Roda o MediaPipe Pose Landmarker fora da página principal (num Worker),
// pra carregar o modelo e analisar cada quadro sem travar o jogo.
// Tudo continua 100% local: o quadro da câmera só passa da página para este worker.
/* global importScripts, self */

const BASE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0';
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task';

// versão "clássica" do pacote: cria a variável global Vision
importScripts(`${BASE}/vision_bundle.js`);
const { FilesetResolver, PoseLandmarker } = self.Vision;

let landmarker = null;
let lastT = 0;

async function init() {
  const fileset = await FilesetResolver.forVisionTasks(`${BASE}/wasm`);
  const make = (delegate) => PoseLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: MODEL_URL, delegate },
    runningMode: 'VIDEO',
    numPoses: 2, // detecta até 2; o jogo usa quantas precisar
    minPoseDetectionConfidence: 0.5,
    minPosePresenceConfidence: 0.5,
    minTrackingConfidence: 0.5,
  });
  let delegate = 'GPU';
  try {
    landmarker = await make('GPU');
  } catch (e) {
    console.warn('[Sombrinha] GPU falhou no worker, usando CPU', e);
    landmarker = await make('CPU');
    delegate = 'CPU';
  }
  // a primeira análise é a mais lenta (prepara a GPU): faz aqui, antes do jogo começar
  const warm = new OffscreenCanvas(64, 48);
  warm.getContext('2d').fillRect(0, 0, 64, 48);
  detect(warm);
  return delegate;
}

function detect(image) {
  const t = Math.max(performance.now(), lastT + 1); // o MediaPipe exige tempo sempre crescente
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
      console.warn('[Sombrinha] falha ao analisar quadro', e);
    }
    data.bitmap.close();
    self.postMessage({ type: 'result', landmarks });
  }
};
