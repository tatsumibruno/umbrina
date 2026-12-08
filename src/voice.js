// Controle por VOZ: falar "pula" faz pular, falar "abaixa" faz abaixar.
// Usa a Web Speech API do navegador (Chrome e Safari no macOS), em pt-BR.
//
// Pra ser rápido: usa resultados PARCIAIS (interimResults). A palavra conta assim
// que aparece no texto parcial, sem esperar a frase terminar. Cada ocorrência
// conta uma vez só, mesmo que o navegador reescreva o texto parcial depois.
//
// No Chrome, se o reconhecimento no próprio aparelho (offline) já estiver
// instalado pra pt-BR, ele é usado (menos atraso). Senão vai pro servidor do
// navegador (Google no Chrome, Apple no Safari).

const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;

// Palavras aceitas (já sem acento, minúsculas).
// "pula" é curtinha e o reconhecedor costuma trocar por pola, bula, pura, puxa,
// lula, pool, pull... então aceita a família fonética toda, além de palavras
// alternativas mais fáceis de reconhecer: "salta", "sobe", "upa", "opa", "hop".
const JUMP_PREFIX = /^(pul|pool|salt|sob[ei]|hop|upa|opa)/;
const JUMP_FUZZY = /^([pb]|l)(u|o|ou)(l|ll|r|x|ch)(a|o|e|ar|ou|ei|ah|aa+)?$/; // pula pola bula pura puxa lula pulo...
const JUMP_EXACT = new Set(['pop', 'pu', 'up', 'op', 'pull', 'pulla', 'bulla', 'push', 'pura', 'poula', 'pola', 'tula', 'gula']);
const CROUCH = /^(abaix|baix|abaich|abach|agach|desc[ei]|abacha|abaxa|abaicha)/;

export function isJump(w) { return JUMP_PREFIX.test(w) || JUMP_FUZZY.test(w) || JUMP_EXACT.has(w); }
export function isCrouch(w) { return CROUCH.test(w); }

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Conta comandos num texto. Exportado pra teste. */
export function countCommands(text) {
  let jump = 0, crouch = 0;
  for (const w of norm(text).split(/[^a-z]+/)) {
    if (!w) continue;
    if (isCrouch(w)) crouch++;
    else if (isJump(w)) jump++;
  }
  return { jump, crouch };
}

export class VoiceControl {
  static supported() { return !!Rec; }

  constructor(onCommand) {
    this.onCommand = onCommand;   // (cmd: 'jump' | 'crouch', text) => void
    this.active = false;
    this.lastText = '';
    this.local = false;
    this.acted = new Map();       // índice do resultado -> { jump, crouch } já disparados
    this.error = '';
    this.history = [];            // últimas frases ouvidas (pra mostrar e pro log)
  }

  async start() {
    if (!Rec) throw new Error('Este navegador não tem reconhecimento de voz (use Chrome ou Safari).');
    const r = new Rec();
    r.lang = 'pt-BR';
    r.continuous = true;
    r.interimResults = true;
    r.maxAlternatives = 3; // olha as alternativas também (às vezes "pula" é a 2ª opção)
    // offline no Chrome, se o pacote de pt-BR já estiver instalado
    try {
      if ('processLocally' in r && Rec.available) {
        const st = await Rec.available({ langs: ['pt-BR'], processLocally: true });
        if (st === 'available') { r.processLocally = true; this.local = true; }
      }
    } catch { /* sem suporte: usa o servidor */ }

    r.onresult = (e) => this._onResult(e);
    r.onerror = (e) => {
      this.error = e.error;
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') this.active = false;
    };
    // o navegador encerra sozinho depois de um tempo/silêncio: reinicia
    r.onend = () => {
      this.acted.clear();
      if (this.active) setTimeout(() => { try { r.start(); } catch {} }, 100);
    };
    this.rec = r;
    this.active = true;

    await new Promise((resolve, reject) => {
      r.onstart = () => { r.onstart = null; resolve(); };
      const failOnce = (e) => {
        this.active = false;
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
          reject(new Error('Permissão de microfone negada (ou, no Safari, o Siri/Ditado está desligado).'));
        } else if (e.error === 'network') {
          reject(new Error('Sem conexão com o serviço de voz do navegador (precisa de internet).'));
        } else reject(new Error('Erro no reconhecimento de voz: ' + e.error));
      };
      r.addEventListener('error', failOnce, { once: true });
      r.addEventListener('start', () => r.removeEventListener('error', failOnce), { once: true });
      r.start();
    });
  }

  stop() {
    this.active = false;
    try { this.rec && this.rec.stop(); } catch {}
  }

  _onResult(e) {
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const res = e.results[i];
      // junta todas as alternativas: conta o máximo de comandos entre elas
      const c = { jump: 0, crouch: 0 };
      let text = res[0].transcript;
      for (let a = 0; a < res.length; a++) {
        const ca = countCommands(res[a].transcript);
        if (ca.jump > c.jump || ca.crouch > c.crouch) text = res[a].transcript;
        c.jump = Math.max(c.jump, ca.jump);
        c.crouch = Math.max(c.crouch, ca.crouch);
      }
      this.lastText = text.trim();
      const done = this.acted.get(i) || { jump: 0, crouch: 0 };
      const newJ = c.jump - done.jump, newC = c.crouch - done.crouch;
      for (let k = 0; k < newJ; k++) this.onCommand('jump', text);
      for (let k = 0; k < newC; k++) this.onCommand('crouch', text);
      // guarda o máximo (texto parcial pode "encolher" quando é corrigido)
      this.acted.set(i, { jump: Math.max(done.jump, c.jump), crouch: Math.max(done.crouch, c.crouch) });
      if (res.isFinal || newJ > 0 || newC > 0) {
        this.history.push({
          t: Math.round(performance.now()), final: !!res.isFinal,
          alts: Array.from(res, (x) => x.transcript.trim()),
          cmd: newJ > 0 ? 'pula' : newC > 0 ? 'abaixa' : '',
        });
        if (this.history.length > 200) this.history.shift();
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Detecção por SOM (não depende de transcrição): funciona mesmo quando o
// reconhecedor não entende a voz (criança, voz baixa ou aguda, barulho).
//   som CURTO (tipo "PU-LA!", palma, "hop")  → pula, assim que o som termina
//   som LONGO (tipo "abaaaaaixa", "aaaaa")    → abaixa enquanto durar
// O nível de ruído do ambiente é medido o tempo todo, então se ajusta sozinho.

export const SOUND_DEFAULTS = {
  onsetDb: 12,        // quantos dB acima do ruído de fundo conta como "som"
  minDb: -50,         // nunca considera som abaixo disso
  shortMaxMs: 450,    // até isso = som curto (pula)
  crouchTailMs: 350,  // continua abaixado um pouquinho depois que o som para
  minGapMs: 80,       // silêncio mínimo pra separar dois sons
  warmupMs: 600,      // no começo só mede o ruído de fundo
};

/** Lógica pura (testável): recebe o nível em dB a cada frame, devolve eventos. */
export class SoundGate {
  constructor(opts = {}) {
    this.o = { ...SOUND_DEFAULTS, ...opts };
    this.floor = -60;   // ruído de fundo (dB)
    this.db = -100;
    this.on = false;
    this.onSince = 0;
    this.offSince = 0;
    this.crouching = false;
    this.crouchUntil = 0;
    this.start = null;
  }

  get threshold() { return Math.max(this.o.minDb, this.floor + this.o.onsetDb); }

  update(db, now) {
    const o = this.o, out = { jump: false, crouch: false };
    this.db = db;
    if (this.start == null) { this.start = now; this.floor = db; }
    if (now - this.start < o.warmupMs) { this.floor += (db - this.floor) * 0.2; return out; }
    const th = this.threshold;
    // ruído de fundo: sobe devagar, desce rápido; não aprende durante um som
    if (!this.on) this.floor += (db - this.floor) * (db > this.floor ? 0.01 : 0.1);

    if (!this.on && db > th) {
      this.on = true; this.onSince = now;
    } else if (this.on && db < th - 4) {         // histerese de 4 dB
      if (!this.offSince) this.offSince = now;
      if (now - this.offSince >= o.minGapMs) {
        const dur = this.offSince - this.onSince;
        this.on = false; this.offSince = 0;
        if (!this.crouching && dur <= o.shortMaxMs && dur >= 60) out.jump = true;
        if (this.crouching) this.crouchUntil = now + o.crouchTailMs;
        this.crouching = false;
      }
    } else if (this.on) this.offSince = 0;

    if (this.on && !this.offSince && !this.crouching && now - this.onSince > o.shortMaxMs) this.crouching = true;
    out.crouch = this.crouching || now < this.crouchUntil;
    return out;
  }
}

/** Microfone + SoundGate. Mede o volume ~60x por segundo. */
export class SoundTrigger {
  constructor(onEvent) {
    this.onEvent = onEvent;   // (ev: {jump, crouch}) => void
    this.gate = new SoundGate();
    this.active = false;
    this.level = 0;           // 0..1 pro medidor
  }

  async start() {
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: true },
    });
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    const src = this.ctx.createMediaStreamSource(this.stream);
    // passa-faixa na região da voz (corta grave da música e chiado)
    const hp = this.ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 200;
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 4000;
    this.an = this.ctx.createAnalyser(); this.an.fftSize = 1024;
    src.connect(hp).connect(lp).connect(this.an);
    this.buf = new Float32Array(this.an.fftSize);
    this.active = true;
    const tick = () => {
      if (!this.active) return;
      this.an.getFloatTimeDomainData(this.buf);
      let sum = 0;
      for (let i = 0; i < this.buf.length; i++) sum += this.buf[i] * this.buf[i];
      const db = 10 * Math.log10(sum / this.buf.length + 1e-10);
      this.level = Math.max(0, Math.min(1, (db + 70) / 60)); // -70..-10 dB → 0..1
      this.onEvent(this.gate.update(db, performance.now()));
      this.raf = requestAnimationFrame(tick);
    };
    tick();
  }

  /** Posição do limiar no medidor (0..1). */
  get thresholdLevel() { return Math.max(0, Math.min(1, (this.gate.threshold + 70) / 60)); }

  stop() {
    this.active = false;
    cancelAnimationFrame(this.raf);
    this.stream?.getTracks().forEach((t) => t.stop());
    this.ctx?.close();
  }
}
