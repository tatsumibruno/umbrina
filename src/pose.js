// Câmera + MediaPipe Pose Landmarker (roda 100% local no navegador).
import {
  FilesetResolver,
  PoseLandmarker,
} from 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/vision_bundle.mjs';

const WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm';
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task';

// Conexões do esqueleto (só tronco, braços, pernas)
const CONNECTIONS = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
  [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28],
];

export class PoseTracker {
  constructor(video, numPoses = 1) {
    this.video = video;
    this.numPoses = numPoses;
    this.landmarker = null;
    this.landmarks = null;      // jogador 1
    this.landmarksList = [];    // todos, do lado esquerdo da tela pro direito
    this.lastVideoTime = -1;
    this.fps = 0;
    this._frames = 0;
    this._fpsT = performance.now();
    this.delegate = '';
  }

  async start() {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
      audio: false,
    });
    this.video.srcObject = stream;
    await this.video.play();

    const fileset = await FilesetResolver.forVisionTasks(WASM_URL);
    const make = (delegate) => PoseLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: MODEL_URL, delegate },
      runningMode: 'VIDEO',
      numPoses: 2, // detecta até 2; o jogo usa quantas precisar
      minPoseDetectionConfidence: 0.5,
      minPosePresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });
    try {
      this.landmarker = await make('GPU');
      this.delegate = 'GPU';
    } catch (e) {
      console.warn('GPU delegate falhou, usando CPU', e);
      this.landmarker = await make('CPU');
      this.delegate = 'CPU';
    }
  }

  get aspect() {
    return (this.video.videoWidth || 4) / (this.video.videoHeight || 3);
  }

  /** Roda a inferência se houver frame novo. Retorna true se atualizou. */
  tick(now) {
    if (!this.landmarker || this.video.readyState < 2) return false;
    if (this.video.currentTime === this.lastVideoTime) return false;
    this.lastVideoTime = this.video.currentTime;
    const res = this.landmarker.detectForVideo(this.video, now);
    // ordena pela posição na tela (espelhada): jogador 1 = quem está à esquerda
    const cx = (lm) => 1 - (lm[11].x + lm[12].x) / 2;
    this.landmarksList = (res.landmarks || []).slice().sort((a, b) => cx(a) - cx(b));
    this.landmarks = this.landmarksList[0] || null;
    this._frames++;
    if (now - this._fpsT > 1000) {
      this.fps = (this._frames * 1000) / (now - this._fpsT);
      this._frames = 0;
      this._fpsT = now;
    }
    return true;
  }

  /** Desenha vídeo espelhado + esqueleto + linhas de referência no canvas de debug. */
  draw(ctx, detector) {
    const { width: w, height: h } = ctx.canvas;
    ctx.save();
    ctx.translate(w, 0);
    ctx.scale(-1, 1); // espelho
    ctx.drawImage(this.video, 0, 0, w, h);
    ctx.restore();

    const X = (p) => (1 - p.x) * w;
    const Y = (p) => p.y * h;

    // linhas de referência (pulo / base / abaixar), vindas do detector ativo
    for (const { y, color, label } of detector.debugLines()) {
      ctx.strokeStyle = color; ctx.setLineDash([6, 4]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, y * h); ctx.lineTo(w, y * h); ctx.stroke();
      ctx.setLineDash([]); ctx.fillStyle = color; ctx.font = '12px system-ui';
      ctx.fillText(label, 4, y * h - 3);
    }

    const colors = ['#22d3ee', '#f472b6'];
    this.landmarksList.slice(0, this.numPoses).forEach((lm, k) => {
      ctx.strokeStyle = colors[k % 2]; ctx.lineWidth = 3;
      for (const [a, b] of CONNECTIONS) {
        if ((lm[a].visibility ?? 1) < 0.4 || (lm[b].visibility ?? 1) < 0.4) continue;
        ctx.beginPath(); ctx.moveTo(X(lm[a]), Y(lm[a])); ctx.lineTo(X(lm[b]), Y(lm[b])); ctx.stroke();
      }
      ctx.fillStyle = '#fff';
      for (const i of [0, 11, 12, 15, 16, 23, 24]) {
        if ((lm[i].visibility ?? 1) < 0.4) continue;
        ctx.beginPath(); ctx.arc(X(lm[i]), Y(lm[i]), 4, 0, Math.PI * 2); ctx.fill();
      }
      const my = (lm[11].y + lm[12].y) / 2, mx = (lm[11].x + lm[12].x) / 2;
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc((1 - mx) * w, my * h, 7, 0, Math.PI * 2); ctx.fill();
      ctx.font = 'bold 14px system-ui'; ctx.fillText('J' + (k + 1), (1 - mx) * w + 10, my * h - 10);
    });
  }
}
