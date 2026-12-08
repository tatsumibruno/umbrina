// Música de fundo e efeitos gerados na hora com Web Audio (nada de arquivo).
// A melodia é original, um loopzinho alegre em Dó maior (C – Am – F – G).
// Tocado com timbres suaves (triângulo/seno) pra combinar com o entardecer.

const BPM = 116;
const STEP = 60 / BPM / 2; // colcheia

// notas MIDI; null = pausa. 8 compassos x 8 colcheias.
const MELODY = [
  72, null, 76, 79, 76, null, 72, 74,   // C
  76, null, 72, 69, 72, null, 76, null, // Am
  77, null, 76, 74, 72, null, 69, 72,   // F
  74, null, 79, 77, 76, 74, 71, null,   // G
  72, 76, 79, 84, 79, null, 76, 74,     // C
  76, 72, 69, 72, 76, null, 79, null,   // Am
  81, null, 79, 77, 76, 74, 72, 69,     // F
  71, null, 74, 77, 79, null, null, null, // G
];
const CHORDS = [48, 45, 41, 43, 48, 45, 41, 43]; // fundamentais (C, A, F, G)
const BASS = [0, null, 12, null, 7, null, 12, 7];  // padrão sobre a fundamental

const freq = (n) => 440 * Math.pow(2, (n - 69) / 12);

export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem('muted') === '1';
    this.playing = false;
    this.step = 0;
    this.nextTime = 0;
    this.timer = null;
    this.sfxUntil = 0;   // até quando um efeito está tocando (o microfone ignora)
  }

  /** Precisa ser chamado num clique/tecla (regra de autoplay do navegador). */
  unlock() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = this.musicLevel ?? 0.35;
      this.musicBus.connect(this.master);
      // ruído pro chimbal / batida
      const len = this.ctx.sampleRate * 0.5;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  setMuted(m) {
    this.muted = m;
    localStorage.setItem('muted', m ? '1' : '0');
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.5, this.ctx.currentTime, 0.05);
  }

  setMusicLevel(v) {
    this.musicLevel = v;
    if (this.musicBus) this.musicBus.gain.setTargetAtTime(v, this.ctx.currentTime, 0.1);
  }

  startMusic() {
    if (!this.ctx || this.playing) return;
    this.playing = true;
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.1;
    this.timer = setInterval(() => this._schedule(), 25);
  }

  stopMusic() {
    this.playing = false;
    clearInterval(this.timer);
  }

  _schedule() {
    while (this.nextTime < this.ctx.currentTime + 0.12) {
      const i = this.step % MELODY.length;
      const bar = Math.floor(i / 8), beat = i % 8;
      const t = this.nextTime;
      const m = MELODY[i];
      if (m != null) this._tone(freq(m), t, STEP * 1.4, 'triangle', 0.22, this.musicBus);
      const b = BASS[beat];
      if (b != null) this._tone(freq(CHORDS[bar] + b - 12), t, STEP * 0.8, 'sine', 0.4, this.musicBus);
      if (beat % 2 === 1) this._hat(t, 0.06);
      if (beat === 0 || beat === 4) this._kick(t);
      this.nextTime += STEP;
      this.step++;
    }
  }

  _tone(f, t, dur, type, vol, dest = this.master) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(dest);
    o.start(t); o.stop(t + dur + 0.02);
    return o;
  }

  _hat(t, vol) {
    const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    s.buffer = this.noise; f.type = 'highpass'; f.frequency.value = 7000;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    s.connect(f).connect(g).connect(this.musicBus);
    s.start(t); s.stop(t + 0.06);
  }

  _kick(t) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    o.connect(g).connect(this.musicBus);
    o.start(t); o.stop(t + 0.16);
  }

  // ---- efeitos ----
  _mark(ms) { this.sfxUntil = Math.max(this.sfxUntil, performance.now() + ms); }

  jump() {
    if (!this.ctx) return;
    this._mark(350);
    const t = this.ctx.currentTime;
    const o = this._tone(400, t, 0.18, 'square', 0.15);
    o.frequency.setValueAtTime(400, t);
    o.frequency.exponentialRampToValueAtTime(900, t + 0.15);
  }

  hit() {
    if (!this.ctx) return;
    this._mark(450);
    const t = this.ctx.currentTime;
    const o = this._tone(220, t, 0.3, 'sawtooth', 0.2);
    o.frequency.exponentialRampToValueAtTime(60, t + 0.3);
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain();
    s.buffer = this.noise;
    g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    s.connect(g).connect(this.master); s.start(t); s.stop(t + 0.2);
  }

  gameOver() {
    if (!this.ctx) return;
    this._mark(1000);
    const t = this.ctx.currentTime;
    [72, 67, 64, 60].forEach((n, i) => this._tone(freq(n), t + i * 0.18, 0.25, 'square', 0.15));
  }

  collect() {
    if (!this.ctx) return;
    this._mark(250);
    const t = this.ctx.currentTime;
    [88, 93].forEach((n, i) => this._tone(freq(n), t + i * 0.06, 0.12, 'sine', 0.12));
  }

  win() {
    if (!this.ctx) return;
    this._mark(2500);
    const t = this.ctx.currentTime;
    // arpejo subindo + brilho (a sombra virando estrela)
    [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => this._tone(freq(n), t + i * 0.12, 0.5, 'triangle', 0.14));
    [96, 100, 103, 108].forEach((n, i) => this._tone(freq(n), t + 1.0 + i * 0.15, 0.6, 'sine', 0.06));
  }

  start() {
    if (!this.ctx) return;
    this._mark(500);
    const t = this.ctx.currentTime;
    [60, 64, 67, 72].forEach((n, i) => this._tone(freq(n), t + i * 0.08, 0.15, 'square', 0.12));
  }
}
