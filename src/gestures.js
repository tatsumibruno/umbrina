// JUMP and CROUCH detection that tunes itself to each person.
// Pure (no DOM), so it can be tested in isolation.
//
// How it works:
// 1. Guided calibration: standing still (measures position and camera noise), 2
//    sample jumps (measures this person's jump size) and 1 crouch (measures the
//    depth). Thresholds come from these measurements, no slider.
// 2. During the game, every detected jump/crouch updates those measurements, the
//    reference position follows the person and the scale follows the distance.
// 3. If the person settles somewhere else (steps back or closer, the camera moves),
//    the signal stays away from the reference; after a few seconds the reference
//    jumps to the new spot, so the shadow never stays crouched by itself.
//
// Signal: average vertical offset of the shoulders and nose (whatever is
// visible) from the reference, divided by the "body scale". MediaPipe's y grows
// DOWNWARD, so dy > 0 = went down, dy < 0 = went up.

const L = { NOSE: 0, L_SHOULDER: 11, R_SHOULDER: 12, L_HIP: 23, R_HIP: 24 };

export const DEFAULTS = {
  minVisibility: 0.3,
  stillMs: 2000,          // time standing still during calibration
  demoJumps: 2,           // sample jumps
  demoTimeoutMs: 9000,    // gives up on the sample after this and uses defaults
  crouchHoldMs: 600,      // time crouched in the sample
  jumpRatio: 0.4,         // threshold = 40% of the person's typical jump
  crouchRatio: 0.5,       // threshold = 50% of the typical crouch
  noiseK: 4,              // threshold never below 4x the noise measured while still
  defaultJumpAmp: 0.25,
  defaultCrouchDepth: 0.5,
  jumpCooldownMs: 350,
  crouchConfirmMs: 90,    // must stay past the threshold this long to count
  crouchMinHoldMs: 450,   // once crouched, hold for at least this long
  landingIgnoreMs: 550,   // bending the knees on landing doesn't count as a crouch
  adaptRate: 0.2,
  rebaseMs: 3000,         // away from the reference (or crouched) this long = new standing spot
};

function visOk(p, min) { return p && (p.visibility ?? 1) >= min; }
const median = (arr) => { const s = [...arr].sort((a, b) => a - b); return s[s.length >> 1]; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Extracts measurements from a frame. Returns null if the shoulders aren't visible. */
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
    this.hist = [];           // [t, dy] for the last ~500 ms
    this.excursion = null;    // peak of a jump in progress
    this.crouching = false;
    this.crouchCandSince = 0;
    this.crouchSince = 0;
    this.crouchPeak = 0;
    this.suppressCrouchUntil = 0;
    this.jumpArmed = true;
    this.lastJumpAt = -Infinity;
    this.awaySince = 0;       // since when the signal is outside the drift band
    this.rebases = 0;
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

  /** Calibration progress (0..1). */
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

  /** Converts frame measurements into dy (normalized offset, + = went down). */
  _signal(m) {
    const b = this.base;
    // scale follows the distance (shoulder width changes when moving closer/farther)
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
    // noise: standard deviation of the signal while still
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
      this.suppressCrouchUntil = now + 800; // time to stand back up
      return true;
    }
    return false;
  }

  _detect(dy, now, out) {
    const o = this.opts;
    const jumpTh = this.jumpTh, crouchTh = this.crouchTh;
    const up = -dy;

    // ---- JUMP ----
    // Counts when: above the threshold, OR a quick rise from the lowest point of the
    // last 500 ms (kids tend to crouch before jumping).
    const lowest = Math.max(...this.hist.map(([, d]) => d));
    const rise = lowest - dy;
    if (up < jumpTh * 0.4) this.jumpArmed = true;
    const jumpNow = up > jumpTh || (rise > jumpTh * 1.3 && up > jumpTh * 0.25);
    if (this.jumpArmed && jumpNow && now - this.lastJumpAt > o.jumpCooldownMs) {
      this.jumpArmed = false;
      this.lastJumpAt = now;
      out.jump = true;
      this.crouching = false;                       // a jump cancels the crouch
      this.crouchCandSince = 0;
      this.suppressCrouchUntil = now + o.landingIgnoreMs;
      this.excursion = { start: now, peak: up };
    }
    // learns the real size of this person's jumps
    if (this.excursion) {
      this.excursion.peak = Math.max(this.excursion.peak, up);
      const landed = up < jumpTh * 0.4;
      if (landed || now - this.excursion.start > 1200) {
        // only real jumps (that came back down) teach the size; a timeout is a posture change
        if (landed) {
          const p = clamp(this.excursion.peak, this.jumpAmp * 0.5, this.jumpAmp * 2);
          this.jumpAmp += (p - this.jumpAmp) * o.adaptRate;
        }
        this.excursion = null;
      }
    }

    // ---- CROUCH ----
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

    // ---- the person settled somewhere else: move the reference there ----
    // The slow follow below only works for small offsets. A bigger one (the child
    // stepped back, so the shoulders sit lower in the image) used to read as a
    // crouch forever, and no jump could get past the threshold either.
    if (Math.abs(dy) < crouchTh * 0.8 && !this.crouching) this.awaySince = 0;
    else if (!this.awaySince) this.awaySince = now;
    else if (now - this.awaySince > o.rebaseMs) {
      this._rebase(dy, now);
      out.crouch = false;
      out.rebase = true;
      return;
    }

    // ---- the reference follows the person while they stand still ----
    // (also absorbs the child slowly moving closer/farther or changing places)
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

  /** Takes the current position as the new standing reference. */
  _rebase(dy, now) {
    const k = dy * this.scale;
    this.base.shoulderY += k;
    if (this.base.noseY != null) this.base.noseY += k;
    this.sdy = 0;
    this.dy = 0;
    this.hist = [[now, 0]];
    this.excursion = null;
    this.crouching = false;
    this.crouchCandSince = 0;
    this.suppressCrouchUntil = now + this.opts.landingIgnoreMs;
    this.jumpArmed = true;
    this.awaySince = 0;
    this.rebases++;
  }

  /** Lines for the debug panel, in normalized image y. */
  debugLines() {
    if (!this.base) return [];
    const y0 = this.base.shoulderY, sc = this.scale;
    return [
      { y: y0 - this.jumpTh * sc, color: '#4ade80', label: 'jump' },
      { y: y0, color: '#ffffffaa', label: 'base' },
      { y: y0 + this.crouchTh * sc, color: '#f59e0b', label: 'crouch' },
    ];
  }

  debugText() {
    return `dy: ${this.dy.toFixed(2)} · vel: ${this.vel.toFixed(1)}/s\n` +
      `auto threshold: jump < ${(-this.jumpTh).toFixed(2)} · crouch > ${this.crouchTh.toFixed(2)}\n` +
      `learned: jump ${this.jumpAmp.toFixed(2)} · crouch ${this.crouchDepth.toFixed(2)} · noise ${this.noise.toFixed(3)}` +
      ` · re-anchored ${this.rebases}x`;
  }

  _log(now, m, out) {
    this.log.push({
      t: Math.round(now), phase: this.phase, seen: !!m,
      dy: +this.dy.toFixed(3), vel: +this.vel.toFixed(2),
      jumpTh: +this.jumpTh.toFixed(3), crouchTh: +this.crouchTh.toFixed(3),
      noise: +this.noise.toFixed(3), jumpAmp: +this.jumpAmp.toFixed(3), crouchDepth: +this.crouchDepth.toFixed(3),
      jump: out.jump || undefined, crouch: out.crouch || undefined, rebase: out.rebase || undefined,
      nose: m ? m.noseY != null : undefined, hip: m ? m.hipY != null : undefined,
    });
    if (this.log.length > 1800) this.log.splice(0, this.log.length - 1800); // ~60 s
  }
}
