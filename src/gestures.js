// Detecção de PULO e AGACHAMENTO que se ajusta sozinha a cada pessoa.
// Puro (sem DOM), pra dar pra testar isolado.
//
// Como funciona:
// 1. Calibração guiada: parado (mede a posição e o ruído da câmera), 2 pulos de
//    exemplo (mede o tamanho do pulo dessa pessoa) e 1 agachamento (mede a
//    profundidade). Os limiares saem dessas medidas, sem slider.
// 2. Durante o jogo, cada pulo/agachamento detectado atualiza essas medidas, a
//    posição de referência acompanha a pessoa e a escala acompanha a distância.
//
// Sinal: média do deslocamento vertical dos ombros e do nariz (o que estiver
// visível) em relação à referência, dividido pela "escala do corpo". y do
// MediaPipe cresce pra BAIXO, então dy > 0 = desceu, dy < 0 = subiu.

const L = { NOSE: 0, L_SHOULDER: 11, R_SHOULDER: 12, L_HIP: 23, R_HIP: 24 };

export const DEFAULTS = {
  minVisibility: 0.3,
  stillMs: 2000,          // tempo parado na calibração
  demoJumps: 2,           // pulos de exemplo
  demoTimeoutMs: 9000,    // desiste do exemplo depois disso e usa padrão
  crouchHoldMs: 600,      // tempo agachado no exemplo
  jumpRatio: 0.4,         // limiar = 40% do pulo típico da pessoa
  crouchRatio: 0.5,       // limiar = 50% do agachamento típico
  noiseK: 4,              // limiar nunca abaixo de 4x o ruído medido parado
  defaultJumpAmp: 0.25,
  defaultCrouchDepth: 0.5,
  jumpCooldownMs: 350,
  crouchConfirmMs: 90,    // precisa ficar abaixo do limiar esse tempo pra contar
  crouchMinHoldMs: 450,   // depois de abaixar, segura pelo menos isso
  landingIgnoreMs: 550,   // a flexão ao aterrissar não conta como agachar
  adaptRate: 0.2,
};

function visOk(p, min) { return p && (p.visibility ?? 1) >= min; }
const median = (arr) => { const s = [...arr].sort((a, b) => a - b); return s[s.length >> 1]; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Extrai medidas do frame. Retorna null se os ombros não estiverem visíveis. */
export function measure(landmarks, aspect, minVis = DEFAULTS.minVisibility) {
  if (!landmarks) return null;
  const ls = landmarks[L.L_SHOULDER], rs = landmarks[L.R_SHOULDER];
  if (!visOk(ls, minVis) || !visOk(rs, minVis)) return null;
  const shoulderY = (ls.y + rs.y) / 2;
  const shoulderW = Math.hypot((ls.x - rs.x) * aspect, ls.y - rs.y);
  const lh = landmarks[L.L_HIP], rh = landmarks[L.R_HIP];
  const hipY = visOk(lh, minVis) && visOk(rh, minVis) ? (lh.y + rh.y) / 2 : null;
  const nose = landmarks[L.NOSE];
  const noseY = visOk(nose, minVis) ? nose.y : null;
  return { shoulderY, shoulderW, hipY, noseY };
}

export class GestureDetector {
  constructor(opts = {}) {
    this.opts = { ...DEFAULTS, ...opts };
    this.log = [];
    this.reset();
  }

  reset() {
    this.phase = 'idle';      // idle | still | jumpDemo | crouchDemo | ready
    this.phaseStart = 0;
    this.samples = [];
    this.base = null;         // { shoulderY, noseY, scale, shoulderW }
    this.scale = 1;
    this.noise = 0.02;
    this.jumpAmp = this.opts.defaultJumpAmp;
    this.crouchDepth = this.opts.defaultCrouchDepth;
    this.demoJumps = [];
    this.demoCrouchMax = 0;
    this.demoCrouchSince = 0;
    this.dy = 0; this.vel = 0;
    this.sdy = null;
    this.hist = [];           // [t, dy] últimos ~500 ms
    this.excursion = null;    // pico de um pulo em andamento
    this.crouching = false;
    this.crouchCandSince = 0;
    this.crouchSince = 0;
    this.crouchPeak = 0;
    this.suppressCrouchUntil = 0;
    this.jumpArmed = true;
    this.lastJumpAt = -Infinity;
    this.lost = true;
    this.message = '';
  }

  get jumpTh() { return Math.max(this.opts.noiseK * this.noise, this.opts.jumpRatio * this.jumpAmp); }
  get crouchTh() { return Math.max(this.opts.noiseK * this.noise * 1.2, this.opts.crouchRatio * this.crouchDepth); }
  get ready() { return this.phase === 'ready'; }

  startCalibration(now) {
    const keepLog = this.log;
    this.reset();
    this.log = keepLog;
    this._enter('still', now);
  }

  _enter(phase, now) {
    this.phase = phase;
    this.phaseStart = now;
    this.message = {
      still: 'Fique parado, em pé, olhando pra câmera.',
      jumpDemo: `Agora PULE ${this.opts.demoJumps} vezes!`,
      crouchDemo: 'Agora ABAIXE e fique abaixado um pouquinho.',
      ready: '',
    }[phase];
  }

  /** Progresso da calibração (0..1). */
  calibrationProgress(now) {
    const o = this.opts;
    switch (this.phase) {
      case 'still': return Math.min(1, (now - this.phaseStart) / o.stillMs) / 3;
      case 'jumpDemo': return 1 / 3 + (this.demoJumps.length / o.demoJumps) / 3;
      case 'crouchDemo': return 2 / 3 + (this.demoCrouchSince ? Math.min(1, (now - this.demoCrouchSince) / o.crouchHoldMs) : 0) / 3;
      case 'ready': return 1;
      default: return 0;
    }
  }

  /** Converte medidas do frame em dy (deslocamento normalizado, + = desceu). */
  _signal(m) {
    const b = this.base;
    // escala acompanha a distância (largura dos ombros muda se chegar perto/longe)
    const sNow = b.scale * (m.shoulderW / b.shoulderW);
    this.scale += (sNow - this.scale) * 0.05;
    let sum = m.shoulderY - b.shoulderY, n = 1;
    if (m.noseY != null && b.noseY != null) { sum += m.noseY - b.noseY; n++; }
    const raw = sum / n / this.scale;
    this.sdy = this.sdy == null ? raw : this.sdy + (raw - this.sdy) * 0.6;
    return this.sdy;
  }

  update(m, now) {
    const out = { jump: false, crouch: this.crouching, calibrated: false };
    this.lost = !m;
    if (this.phase === 'idle') return out;

    if (this.phase === 'still') {
      if (!m) { this.samples = []; this.phaseStart = now; return out; }
      this.samples.push(m);
      if (now - this.phaseStart >= this.opts.stillMs && this.samples.length >= 10) this._finishStill(now);
      return out;
    }

    if (!m) { this._log(now, null, out); return out; }

    const dy = this._signal(m);
    this.dy = dy;
    this.hist.push([now, dy]);
    while (this.hist.length > 2 && now - this.hist[0][0] > 500) this.hist.shift();
    const recent = this.hist.filter(([t]) => now - t <= 150);
    const [t0, d0] = recent[0];
    this.vel = now - t0 > 30 ? ((dy - d0) * 1000) / (now - t0) : 0;

    if (this.phase === 'jumpDemo') this._jumpDemo(dy, now);
    else if (this.phase === 'crouchDemo') { if (this._crouchDemo(dy, now)) out.calibrated = true; }
    else if (this.phase === 'ready') this._detect(dy, now, out);

    this._log(now, m, out);
    return out;
  }

  _finishStill(now) {
    const s = this.samples;
    const shoulderY = median(s.map((x) => x.shoulderY));
    const shoulderW = median(s.map((x) => x.shoulderW));
    const noses = s.map((x) => x.noseY).filter((v) => v != null);
    const noseY = noses.length > s.length * 0.7 ? median(noses) : null;
    const hips = s.map((x) => x.hipY).filter((v) => v != null);
    const torso = hips.length > s.length / 2 ? median(hips) - shoulderY : null;
    const scale = torso && torso > shoulderW * 0.6 ? torso : shoulderW * 1.2;
    this.base = { shoulderY, noseY, scale, shoulderW };
    this.scale = scale;
    // ruído: desvio padrão do sinal parado
    const vals = s.map((x) => {
      let sum = x.shoulderY - shoulderY, n = 1;
      if (x.noseY != null && noseY != null) { sum += x.noseY - noseY; n++; }
      return sum / n / scale;
    });
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    const sd = Math.sqrt(vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length);
    this.noise = clamp(sd, 0.005, 0.06);
    this.sdy = 0;
    this._enter('jumpDemo', now);
  }

  _jumpDemo(dy, now) {
    const o = this.opts;
    const cand = Math.max(5 * this.noise, 0.04);
    const up = -dy;
    if (!this.excursion && up > cand) this.excursion = { start: now, peak: up };
    if (this.excursion) {
      this.excursion.peak = Math.max(this.excursion.peak, up);
      if (up < cand * 0.5) {
        if (now - this.excursion.start < 1200) this.demoJumps.push(this.excursion.peak);
        this.excursion = null;
        this.message = `Pulo ${this.demoJumps.length} de ${o.demoJumps} ✓`;
      }
    }
    const timeout = now - this.phaseStart > o.demoTimeoutMs;
    if (this.demoJumps.length >= o.demoJumps || timeout) {
      if (this.demoJumps.length) this.jumpAmp = median(this.demoJumps);
      this.excursion = null;
      this._enter('crouchDemo', now);
    }
  }

  _crouchDemo(dy, now) {
    const o = this.opts;
    const cand = Math.max(5 * this.noise, 0.1);
    if (dy > cand) {
      if (!this.demoCrouchSince) this.demoCrouchSince = now;
      this.demoCrouchMax = Math.max(this.demoCrouchMax, dy);
    } else if (dy < cand * 0.5) this.demoCrouchSince = 0;
    const held = this.demoCrouchSince && now - this.demoCrouchSince > o.crouchHoldMs;
    if (held || now - this.phaseStart > o.demoTimeoutMs) {
      if (held) this.crouchDepth = this.demoCrouchMax;
      this._enter('ready', now);
      this.crouching = false;
      this.suppressCrouchUntil = now + 800; // tempo pra levantar
      return true;
    }
    return false;
  }

  _detect(dy, now, out) {
    const o = this.opts;
    const jumpTh = this.jumpTh, crouchTh = this.crouchTh;
    const up = -dy;

    // ---- PULO ----
    // Vale: acima do limiar, OU subida rápida a partir do ponto mais baixo dos
    // últimos 500 ms (criança costuma agachar antes de pular).
    const lowest = Math.max(...this.hist.map(([, d]) => d));
    const rise = lowest - dy;
    if (up < jumpTh * 0.4) this.jumpArmed = true;
    const jumpNow = up > jumpTh || (rise > jumpTh * 1.3 && up > jumpTh * 0.25);
    if (this.jumpArmed && jumpNow && now - this.lastJumpAt > o.jumpCooldownMs) {
      this.jumpArmed = false;
      this.lastJumpAt = now;
      out.jump = true;
      this.crouching = false;                       // pulo cancela o agachar
      this.crouchCandSince = 0;
      this.suppressCrouchUntil = now + o.landingIgnoreMs;
      this.excursion = { start: now, peak: up };
    }
    // aprende o tamanho real dos pulos dessa pessoa
    if (this.excursion) {
      this.excursion.peak = Math.max(this.excursion.peak, up);
      if (up < jumpTh * 0.4 || now - this.excursion.start > 1200) {
        const p = clamp(this.excursion.peak, this.jumpAmp * 0.5, this.jumpAmp * 2);
        this.jumpAmp += (p - this.jumpAmp) * o.adaptRate;
        this.excursion = null;
      }
    }

    // ---- AGACHAR ----
    if (!this.crouching) {
      if (dy > crouchTh && now > this.suppressCrouchUntil && this.vel > -0.5) {
        if (!this.crouchCandSince) this.crouchCandSince = now;
        if (now - this.crouchCandSince >= o.crouchConfirmMs) {
          this.crouching = true; this.crouchSince = now; this.crouchPeak = dy;
        }
      } else this.crouchCandSince = 0;
    } else {
      this.crouchPeak = Math.max(this.crouchPeak, dy);
      if (dy < crouchTh * 0.6 && now - this.crouchSince > o.crouchMinHoldMs) {
        this.crouching = false;
        this.crouchCandSince = 0;
        const p = clamp(this.crouchPeak, this.crouchDepth * 0.5, this.crouchDepth * 2);
        this.crouchDepth += (p - this.crouchDepth) * o.adaptRate;
      }
    }

    // ---- referência acompanha a pessoa quando ela está parada ----
    // (também absorve quando a criança chega mais perto/longe ou muda de lugar devagar)
    const [ht, hd] = this.hist[0];
    const slowVel = now - ht > 200 ? ((dy - hd) * 1000) / (now - ht) : 0;
    if (Math.abs(dy) < crouchTh * 0.8 && Math.abs(slowVel) < 0.5 && !this.excursion && !this.crouching && !this.crouchCandSince) {
      const k = 0.03 * dy * this.scale;
      this.base.shoulderY += k;
      if (this.base.noseY != null) this.base.noseY += k;
      this.sdy -= dy * 0.03;
    }

    out.crouch = this.crouching;
  }

  /** Linhas pro painel de debug, em y normalizado da imagem. */
  debugLines() {
    if (!this.base) return [];
    const y0 = this.base.shoulderY, sc = this.scale;
    return [
      { y: y0 - this.jumpTh * sc, color: '#4ade80', label: 'pulo' },
      { y: y0, color: '#ffffffaa', label: 'base' },
      { y: y0 + this.crouchTh * sc, color: '#f59e0b', label: 'abaixar' },
    ];
  }

  debugText() {
    return `dy: ${this.dy.toFixed(2)} · vel: ${this.vel.toFixed(1)}/s\n` +
      `limiar auto: pulo < ${(-this.jumpTh).toFixed(2)} · abaixar > ${this.crouchTh.toFixed(2)}\n` +
      `aprendido: pulo ${this.jumpAmp.toFixed(2)} · agachar ${this.crouchDepth.toFixed(2)} · ruído ${this.noise.toFixed(3)}`;
  }

  _log(now, m, out) {
    this.log.push({
      t: Math.round(now), phase: this.phase, seen: !!m,
      dy: +this.dy.toFixed(3), vel: +this.vel.toFixed(2),
      jumpTh: +this.jumpTh.toFixed(3), crouchTh: +this.crouchTh.toFixed(3),
      noise: +this.noise.toFixed(3), jumpAmp: +this.jumpAmp.toFixed(3), crouchDepth: +this.crouchDepth.toFixed(3),
      jump: out.jump || undefined, crouch: out.crouch || undefined,
      nose: m ? m.noseY != null : undefined, hip: m ? m.hipY != null : undefined,
    });
    if (this.log.length > 1800) this.log.splice(0, this.log.length - 1800); // ~60 s
  }
}
