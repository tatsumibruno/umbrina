// Controle pela MÃO: mão acima da cabeça = pular, mão solta pra baixo = abaixar.
// Usa os pulsos do próprio MediaPipe Pose (não precisa de outro modelo).
//
// Sem calibração: as zonas vêm do próprio corpo, então funcionam pra qualquer
// tamanho de pessoa e distância da câmera.
//   PULO    → algum pulso acima do nariz (da cabeça)
//   NORMAL  → mão na frente da barriga/peito
//   ABAIXAR → a mão mais alta está perto/abaixo do quadril (braços soltos)
// Usa a mão MAIS ALTA: dá pra jogar com uma mão só e deixar a outra solta.
// Se a mão some da imagem por baixo, conta como abaixar.

const L = { NOSE: 0, L_SHOULDER: 11, R_SHOULDER: 12, L_WRIST: 15, R_WRIST: 16, L_HIP: 23, R_HIP: 24 };

export const HAND_DEFAULTS = {
  minVisibility: 0.3,
  wristVisibility: 0.4,
  confirmFrames: 2,       // frames seguidos na zona pra valer (evita tremida)
  startHoldMs: 250,       // segurar a mão em cima pra começar
};

const visOk = (p, min) => p && (p.visibility ?? 1) >= min;

/**
 * Medidas em "larguras de ombro" (sw), positivas pra cima, relativas aos ombros.
 * Retorna null se os ombros não aparecem.
 */
export function measureHands(landmarks, aspect, minVis = HAND_DEFAULTS.minVisibility) {
  if (!landmarks) return null;
  const ls = landmarks[L.L_SHOULDER], rs = landmarks[L.R_SHOULDER];
  if (!visOk(ls, minVis) || !visOk(rs, minVis)) return null;
  const shoulderY = (ls.y + rs.y) / 2;
  const sw = Math.hypot((ls.x - rs.x) * aspect, ls.y - rs.y) || 0.1;
  const rel = (y) => (shoulderY - y) / sw;
  const wv = HAND_DEFAULTS.wristVisibility;
  const w = (p) => (visOk(p, wv) && p.y < 1.02 ? rel(p.y) : null);
  const nose = landmarks[L.NOSE];
  const lh = landmarks[L.L_HIP], rh = landmarks[L.R_HIP];
  return {
    shoulderY, sw,
    left: w(landmarks[L.L_WRIST]),
    right: w(landmarks[L.R_WRIST]),
    // linha do pulo: nariz (ou ~0,7 sw acima dos ombros se não achar o nariz)
    head: visOk(nose, minVis) ? rel(nose.y) : 0.7,
    // linha do abaixar: 80% do caminho ombro→quadril (o pulso do braço solto fica
    // perto do quadril; a mão no peito fica bem acima). Sem quadril: ~1,4 sw abaixo.
    hip: 0.8 * (visOk(lh, minVis) && visOk(rh, minVis) ? rel((lh.y + rh.y) / 2) : -1.4),
  };
}

export class HandDetector {
  constructor(opts = {}) {
    this.opts = { ...HAND_DEFAULTS, ...opts };
    this.log = [];
    this.reset();
  }

  reset() {
    this.phase = 'idle';      // idle | waitStart | ready
    this.phaseStart = 0;
    this.zone = 'none';       // up | mid | down | none
    this.cand = 'none'; this.candFrames = 0;
    this.hand = null;         // 'left' | 'right' (a mais alta agora)
    this.h = 0;               // altura da mão mais alta (sw)
    this.level = 0.5;         // 0 = linha de abaixar, 1 = linha de pulo (pro medidor)
    this.lastSeenH = 0;
    this.crouching = false;
    this.upSince = 0;
    this.lost = true;
    this.last = null;
    this.message = '';
  }

  get ready() { return this.phase === 'ready'; }

  startCalibration(now) {
    const keep = this.log; this.reset(); this.log = keep;
    this.phase = 'waitStart';
    this.phaseStart = now;
    this.message = 'Erga a mão acima da cabeça pra começar!';
  }

  calibrationProgress(now) {
    if (this.phase === 'ready') return 1;
    if (this.phase !== 'waitStart' || !this.upSince) return 0;
    return Math.min(1, (now - this.upSince) / this.opts.startHoldMs);
  }

  _rawZone(m) {
    if (!m) return 'none';
    const hs = [m.left, m.right].filter((v) => v != null);
    if (!hs.length) {
      // nenhuma mão visível: se a última vista estava baixa, saiu por baixo → abaixar
      return this.lastSeenH < (m.hip * 0.6) ? 'down' : 'none';
    }
    const top = Math.max(...hs);
    this.hand = top === m.left ? 'left' : 'right';
    this.h = top;
    this.lastSeenH = top;
    // posição no medidor: 0 no quadril, 1 na cabeça
    this.level = (top - m.hip) / (m.head - m.hip || 1);
    // margens pequenas pra não ficar no limite
    if (top > m.head) return 'up';
    if (top < m.hip) return 'down';
    return 'mid';
  }

  update(m, now) {
    const out = { jump: false, crouch: this.crouching, calibrated: false };
    this.lost = !m;
    this.last = m;
    if (this.phase === 'idle') return out;

    const raw = this._rawZone(m);
    if (raw === this.cand) this.candFrames++;
    else { this.cand = raw; this.candFrames = 1; }
    const prev = this.zone;
    if (this.candFrames >= this.opts.confirmFrames && raw !== 'none') this.zone = raw;

    if (this.phase === 'waitStart') {
      if (this.zone === 'up') {
        if (!this.upSince) this.upSince = now;
        if (now - this.upSince >= this.opts.startHoldMs) {
          this.phase = 'ready';
          this.message = '';
          out.calibrated = true;
        }
      } else this.upSince = 0;
      this._log(now, out);
      return out;
    }

    // PULO: entrou na zona de cima (uma vez por subida)
    if (this.zone === 'up' && prev !== 'up') out.jump = true;
    // ABAIXAR: fica abaixado enquanto a mão estiver embaixo
    this.crouching = this.zone === 'down';
    out.crouch = this.crouching;
    this._log(now, out);
    return out;
  }

  /** Linhas pro painel de debug, em y normalizado da imagem. */
  debugLines() {
    const m = this.last;
    if (!m) return [];
    const y = (rel) => m.shoulderY - rel * m.sw;
    return [
      { y: y(m.head), color: '#4ade80', label: 'pulo (acima da cabeça)' },
      { y: y(m.hip), color: '#f59e0b', label: 'abaixar (mão solta)' },
    ];
  }

  debugText() {
    const names = { left: 'esquerda', right: 'direita' };
    return `zona: ${this.zone} · mão ${this.hand ? names[this.hand] : '—'} · altura ${this.h.toFixed(2)}\n` +
      (this.last ? `cabeça ${this.last.head.toFixed(2)} · quadril ${this.last.hip.toFixed(2)}` : 'sem pessoa');
  }

  _log(now, out) {
    const m = this.last;
    this.log.push({
      t: Math.round(now), phase: this.phase, seen: !!m, zone: this.zone,
      left: m?.left != null ? +m.left.toFixed(3) : null, right: m?.right != null ? +m.right.toFixed(3) : null,
      head: m ? +m.head.toFixed(3) : null, hip: m ? +m.hip.toFixed(3) : null,
      jump: out.jump || undefined, crouch: out.crouch || undefined,
    });
    if (this.log.length > 1800) this.log.splice(0, this.log.length - 1800);
  }
}
