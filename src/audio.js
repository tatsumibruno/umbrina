// Background music and sound effects generated on the fly with Web Audio (no files).
// The melody is original, a cheerful little loop in C major (C – Am – F – G),
// played with soft timbres (triangle/sine) to match the sunset mood.

const BPM = 116;
const STEP = 60 / BPM / 2; // eighth note

// MIDI notes; null = rest. 8 bars x 8 eighth notes.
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
const CHORDS = [48, 45, 41, 43, 48, 45, 41, 43]; // roots (C, A, F, G)
const BASS = [0, null, 12, null, 7, null, 12, 7];  // pattern over the root

const MUSIC = {
  beach: { bpm: 100, melody: [74,null,78,81,null,78,76,null,74,null,71,73,74,null,78,null,79,null,78,76,null,74,71,null,73,76,null,81,78,null,76,null,78,null,81,83,81,null,78,76,74,null,78,76,74,null,71,null,71,74,null,79,78,null,76,74,73,null,76,78,76,null,73,null], roots: [50,47,43,45,50,47,43,45], bass: [0,null,null,7,12,null,7,null], type:'triangle', leadLength:1.25, leadGain:.19, bassLength:.95, bassGain:.32 },
  forest: { bpm: 84, melody: [76,null,null,71,74,null,76,null,78,null,73,null,76,null,null,null,74,null,null,79,78,null,74,null,69,null,74,null,73,null,null,null,76,null,79,null,83,null,81,79,78,null,null,76,73,null,76,null,74,null,71,null,74,null,79,null,78,null,76,74,73,null,null,null], roots: [52,45,43,50,52,45,43,50], bass: [0,null,null,null,7,null,null,null], type:'sine', leadLength:1.55, leadGain:.20, bassLength:1.3, bassGain:.27 },
};

const freq = (n) => 440 * Math.pow(2, (n - 69) / 12);

export class Sound {
  constructor() {
    this.stage = 'path';
    this.ctx = null;
    this.muted = localStorage.getItem('muted') === '1';
    this.playing = false;
    this.step = 0;
    this.nextTime = 0;
    this.timer = null;
  }

  /** Must be called from a click/key press (browser autoplay rule). */
  unlock() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.35;
      this.musicBus.connect(this.master);
      // noise for the hi-hat / hit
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

  setStage(stage) { this.stopMusic(); this.stage = stage; }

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
      const music = MUSIC[this.stage];
      const melody = music?.melody || MELODY, bass = music?.bass || BASS, roots = music?.roots || CHORDS;
      const step = music ? 60 / music.bpm / 2 : STEP;
      const i = this.step % melody.length;
      const bar = Math.floor(i / 8), beat = i % 8, t = this.nextTime;
      if (melody[i] != null) this._tone(freq(melody[i]), t, step * (music?.leadLength || 1.4), music?.type || 'triangle', music?.leadGain || .22, this.musicBus);
      if (bass[beat] != null) this._tone(freq(roots[bar] + bass[beat] - 12), t, step * (music?.bassLength || .8), 'sine', music?.bassGain || .4, this.musicBus);
      if (this.stage === 'path') { if (beat % 2 === 1) this._hat(t, .06); if (beat === 0 || beat === 4) this._kick(t); }
      if (this.stage === 'beach') { if (beat === 3 || beat === 7) this._brush(t); if (beat === 0) this._kick(t); }
      this.nextTime += step;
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

  _brush(t) {
    const source = this.ctx.createBufferSource(), filter = this.ctx.createBiquadFilter(), gain = this.ctx.createGain();
    source.buffer = this.noise; filter.type = 'lowpass'; filter.frequency.value = 1800;
    gain.gain.setValueAtTime(.035, t); gain.gain.exponentialRampToValueAtTime(.001, t + .14);
    source.connect(filter).connect(gain).connect(this.musicBus); source.start(t); source.stop(t + .15);
  }

  _kick(t) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    o.connect(g).connect(this.musicBus);
    o.start(t); o.stop(t + 0.16);
  }

  // ---- sound effects ----
  jump() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this._tone(400, t, 0.18, 'square', 0.15);
    o.frequency.setValueAtTime(400, t);
    o.frequency.exponentialRampToValueAtTime(900, t + 0.15);
  }

  hit() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this._tone(220, t, 0.3, 'sawtooth', 0.2);
    o.frequency.exponentialRampToValueAtTime(60, t + 0.3);
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain();
    s.buffer = this.noise;
    g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    s.connect(g).connect(this.master); s.start(t); s.stop(t + 0.2);
  }

  collect() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [88, 93].forEach((n, i) => this._tone(freq(n), t + i * 0.06, 0.12, 'sine', 0.12));
  }

  win() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    // rising arpeggio + sparkle (the shadow turning into a star)
    [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => this._tone(freq(n), t + i * 0.12, 0.5, 'triangle', 0.14));
    [96, 100, 103, 108].forEach((n, i) => this._tone(freq(n), t + 1.0 + i * 0.15, 0.6, 'sine', 0.06));
  }

  start() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [60, 64, 67, 72].forEach((n, i) => this._tone(freq(n), t + i * 0.08, 0.15, 'square', 0.12));
  }
}
