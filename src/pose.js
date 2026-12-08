// Camera + MediaPipe Pose Landmarker (runs 100% locally in the browser).
// MediaPipe runs in a Worker (src/pose-worker.js) so the game doesn't freeze while loading or on each frame.
// If the browser can't run the worker, it falls back to running on the page itself.

const BASE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0';
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task';

// Skeleton connections (torso, arms and legs only)
const CONNECTIONS = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
  [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28],
];

// waits for the page to paint a frame (so the "Abrindo a câmera…" message shows up before heavy work)
const nextPaint = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

export class PoseTracker {
  constructor(video, numPoses = 1) {
    this.video = video;
    this.numPoses = numPoses;
    this.worker = null;
    this.landmarker = null;     // only in no-worker mode
    this.landmarks = null;      // player 1
    this.landmarksList = [];    // everyone, from the left of the screen to the right
    this.lastVideoTime = -1;
    this.fps = 0;
    this._frames = 0;
    this._fpsT = performance.now();
    this._busy = false;         // waiting for the worker's answer
    this._fresh = false;        // a new result arrived since the last tick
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
      console.warn('[Umbrina] pose worker failed, running on the page', e);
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
      const timer = setTimeout(() => reject(new Error('worker took too long')), 60000);
      w.onerror = (e) => { clearTimeout(timer); reject(new Error(e.message || 'worker error')); };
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
      numPoses: 2, // detects up to 2; the game uses as many as it needs
      minPoseDetectionConfidence: 0.5,
      minPosePresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });
    try {
      this.landmarker = await make('GPU');
      this.delegate = 'GPU';
    } catch (e) {
      console.warn('[Umbrina] GPU delegate failed, using CPU', e);
      this.landmarker = await make('CPU');
      this.delegate = 'CPU';
    }
  }

  get aspect() {
    return (this.video.videoWidth || 4) / (this.video.videoHeight || 3);
  }

  _setResult(list) {
    // sort by position on the (mirrored) screen: player 1 = whoever is on the left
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

  /** Sends the new frame for analysis and tells whether a new result arrived since last time. */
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
   * Draws the mirrored video + skeletons on a canvas (debug panel or thumbnail).
   * poses: landmarks for each player (null = not found), in order P1, P2.
   * detectors: one per player, for the reference lines (jump / base / crouch).
   * People in the picture who aren't playing are drawn in grey.
   */
  draw(ctx, { poses = [], detectors = [], lines = true, labels = true } = {}) {
    const { width: w, height: h } = ctx.canvas;
    ctx.save();
    ctx.translate(w, 0);
    ctx.scale(-1, 1); // mirror
    ctx.drawImage(this.video, 0, 0, w, h);
    ctx.restore();

    const X = (p) => (1 - p.x) * w;
    const Y = (p) => p.y * h;
    const s = w / 320; // strokes scale with the canvas size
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

    // people in the picture who aren't players
    for (const lm of this.landmarksList) {
      if (!poses.includes(lm)) skeleton(lm, '#9ca3afaa', '#9ca3afaa');
    }

    poses.forEach((lm, k) => {
      if (!lm) return;
      const color = colors[k % 2];
      const mx = (1 - (lm[11].x + lm[12].x) / 2) * w, my = (lm[11].y + lm[12].y) / 2 * h;

      // this player's detector reference lines, only around them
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
