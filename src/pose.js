// Câmera + MediaPipe Pose Landmarker (roda 100% local no navegador).
// O MediaPipe roda num Worker (src/pose-worker.js) pra não travar o jogo ao carregar nem a cada quadro.
// Se o navegador não conseguir rodar o worker, cai pro modo antigo, na própria página.

const BASE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0';
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task';

// Conexões do esqueleto (só tronco, braços, pernas)
const CONNECTIONS = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
  [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28],
];

// espera a página desenhar um quadro (pra mensagem "Abrindo a câmera…" aparecer antes de trabalho pesado)
const nextPaint = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

export class PoseTracker {
  constructor(video, numPoses = 1) {
    this.video = video;
    this.numPoses = numPoses;
    this.worker = null;
    this.landmarker = null;     // só no modo sem worker
    this.landmarks = null;      // jogador 1
    this.landmarksList = [];    // todos, do lado esquerdo da tela pro direito
    this.lastVideoTime = -1;
    this.fps = 0;
    this._frames = 0;
    this._fpsT = performance.now();
    this._busy = false;         // esperando resposta do worker
    this._fresh = false;        // chegou resultado novo desde o último tick
    this.delegate = '';
  }

  async start() {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
      audio: false,
    });
    this.video.srcObject = stream;
    await this.video.play();
    await nextPaint();
    try {
      await this._startWorker();
    } catch (e) {
      console.warn('[Sombrinha] worker de pose falhou, rodando na página', e);
      if (this.worker) this.worker.terminate();
      this.worker = null;
      await nextPaint();
      await this._startInPage();
    }
  }

  _startWorker() {
    return new Promise((resolve, reject) => {
      const w = new Worker(new URL('./pose-worker.js', import.meta.url));
      this.worker = w;
      const timer = setTimeout(() => reject(new Error('worker demorou demais')), 60000);
      w.onerror = (e) => { clearTimeout(timer); reject(new Error(e.message || 'erro no worker')); };
      w.onmessage = ({ data }) => {
        if (data.type === 'ready') {
          clearTimeout(timer);
          this.delegate = data.delegate;
          resolve();
        } else if (data.type === 'error') {
          clearTimeout(timer);
          reject(new Error(data.message));
        } else if (data.type === 'result') {
          this._busy = false;
          this._setResult(data.landmarks);
        }
      };
      w.postMessage({ type: 'init' });
    });
  }

  async _startInPage() {
    const { FilesetResolver, PoseLandmarker } = await import(`${BASE}/vision_bundle.mjs`);
    const fileset = await FilesetResolver.forVisionTasks(`${BASE}/wasm`);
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

  _setResult(list) {
    // ordena pela posição na tela (espelhada): jogador 1 = quem está à esquerda
    const cx = (lm) => 1 - (lm[11].x + lm[12].x) / 2;
    this.landmarksList = (list || []).slice().sort((a, b) => cx(a) - cx(b));
    this.landmarks = this.landmarksList[0] || null;
    this._fresh = true;
    this._frames++;
    const now = performance.now();
    if (now - this._fpsT > 1000) {
      this.fps = (this._frames * 1000) / (now - this._fpsT);
      this._frames = 0;
      this._fpsT = now;
    }
  }

  /** Manda o quadro novo pra análise e diz se chegou resultado novo desde a última vez. */
  tick(now) {
    if (this.video.readyState >= 2 && this.video.currentTime !== this.lastVideoTime) {
      if (this.worker && !this._busy) {
        this.lastVideoTime = this.video.currentTime;
        this._busy = true;
        createImageBitmap(this.video)
          .then((bitmap) => this.worker.postMessage({ type: 'frame', bitmap }, [bitmap]))
          .catch(() => { this._busy = false; });
      } else if (this.landmarker) {
        this.lastVideoTime = this.video.currentTime;
        this._setResult(this.landmarker.detectForVideo(this.video, now).landmarks);
      }
    }
    const fresh = this._fresh;
    this._fresh = false;
    return fresh;
  }

  /**
   * Desenha vídeo espelhado + esqueletos num canvas (painel de debug ou miniatura).
   * poses: landmarks de cada jogador (null = não achado), na ordem J1, J2.
   * detectors: um por jogador, pras linhas de referência (pulo / base / abaixar).
   * Quem aparece na imagem mas não está jogando fica em cinza.
   */
  draw(ctx, { poses = [], detectors = [], lines = true, labels = true } = {}) {
    const { width: w, height: h } = ctx.canvas;
    ctx.save();
    ctx.translate(w, 0);
    ctx.scale(-1, 1); // espelho
    ctx.drawImage(this.video, 0, 0, w, h);
    ctx.restore();

    const X = (p) => (1 - p.x) * w;
    const Y = (p) => p.y * h;
    const s = w / 320; // traços proporcionais ao tamanho do canvas
    const colors = ['#22d3ee', '#f472b6'];

    const skeleton = (lm, color, dot) => {
      ctx.strokeStyle = color; ctx.lineWidth = 3 * s; ctx.lineCap = 'round';
      for (const [a, b] of CONNECTIONS) {
        if ((lm[a].visibility ?? 1) < 0.4 || (lm[b].visibility ?? 1) < 0.4) continue;
        ctx.beginPath(); ctx.moveTo(X(lm[a]), Y(lm[a])); ctx.lineTo(X(lm[b]), Y(lm[b])); ctx.stroke();
      }
      ctx.fillStyle = dot;
      for (const i of [0, 11, 12, 15, 16, 23, 24]) {
        if ((lm[i].visibility ?? 1) < 0.4) continue;
        ctx.beginPath(); ctx.arc(X(lm[i]), Y(lm[i]), 4 * s, 0, Math.PI * 2); ctx.fill();
      }
    };

    // pessoas na imagem que não são jogadores
    for (const lm of this.landmarksList) {
      if (!poses.includes(lm)) skeleton(lm, '#9ca3afaa', '#9ca3afaa');
    }

    poses.forEach((lm, k) => {
      if (!lm) return;
      const color = colors[k % 2];
      const mx = (1 - (lm[11].x + lm[12].x) / 2) * w, my = (lm[11].y + lm[12].y) / 2 * h;

      // linhas de referência do detector deste jogador, só em volta dele
      const d = detectors[k];
      if (lines && d) {
        const half = poses.length > 1 ? w * 0.18 : w / 2;
        const x0 = poses.length > 1 ? Math.max(0, mx - half) : 0;
        const x1 = poses.length > 1 ? Math.min(w, mx + half) : w;
        for (const { y, color: lc, label } of d.debugLines()) {
          ctx.strokeStyle = lc; ctx.setLineDash([6 * s, 4 * s]); ctx.lineWidth = 2 * s;
          ctx.beginPath(); ctx.moveTo(x0, y * h); ctx.lineTo(x1, y * h); ctx.stroke();
          ctx.setLineDash([]);
          if (labels) { ctx.fillStyle = lc; ctx.font = `${12 * s}px system-ui`; ctx.fillText(label, x0 + 4 * s, y * h - 3 * s); }
        }
      }

      skeleton(lm, color, '#fff');
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc(mx, my, 7 * s, 0, Math.PI * 2); ctx.fill();
      ctx.font = `bold ${14 * s}px system-ui`;
      ctx.fillStyle = color;
      ctx.fillText('J' + (k + 1), mx + 10 * s, my - 10 * s);
    });

    if (!poses.some(Boolean)) {
      ctx.fillStyle = '#0008'; ctx.fillRect(0, h - 26 * s, w, 26 * s);
      ctx.fillStyle = '#fff'; ctx.font = `bold ${13 * s}px system-ui`; ctx.textAlign = 'center';
      ctx.fillText('não estou vendo ninguém', w / 2, h - 9 * s);
      ctx.textAlign = 'start';
    }
  }
}
