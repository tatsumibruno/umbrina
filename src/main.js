// Sombrinha · liga câmera/voz/teclado ao jogo.
import { Game } from './game.js';
import { GestureDetector, measure } from './gestures.js';
import { HandDetector, measureHands } from './hands.js';
import { Sound } from './audio.js';
import { VoiceControl, SoundTrigger } from './voice.js';
import { loadAssets } from './assets.js';

const $ = (id) => document.getElementById(id);
// imagens opcionais da pasta assets/ (o que faltar usa o visual desenhado em código)
const assets = await loadAssets();
if (assets.logo) $('menu').querySelector('h1').innerHTML = `<img src="${assets.logo.url}" alt="Sombrinha" class="logo">`;
const game = new Game($('game'), assets);
window.game = game; // útil pra debug no console
const sound = new Sound();

let pose = null;            // PoseTracker (carregado só se usar câmera)
let mode = 'menu';          // menu | calibrating | playing | win
let useCamera = false;
let players = +(localStorage.getItem('players') || 1);
let control = localStorage.getItem('control') || 'corpo'; // corpo | mao | voz
let detectors = [];         // um por jogador (câmera)
const measurers = { corpo: measure, mao: measureHands };
const keys = { crouch: false };
let gestureCrouch = [false, false];
let playerPoses = [];       // landmarks de cada jogador (pra sombra imitar)
let together = false;

function makeDetectors() {
  detectors = Array.from({ length: players }, () => (control === 'mao' ? new HandDetector() : new GestureDetector()));
  gestureCrouch = [false, false];
}

// ---------- telas / HUD ----------
const show = (id) => ['menu', 'calib', 'over'].forEach((p) => $(p).classList.toggle('hidden', p !== id));
let flashT = 0;
function flash(text, color) {
  const a = $('action');
  a.textContent = text; a.style.color = color; flashT = performance.now();
}

game.onHit = () => { flash('💦 opa!', '#fca5a5'); sound.hit(); };
game.onCollect = () => sound.collect();
let overAt = 0;
game.onWin = ({ fireflies, stars }) => {
  mode = 'win';
  overAt = performance.now();
  sound.stopMusic();
  sound.win();
  $('starsRow').textContent = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
  $('final').textContent = `Você juntou ${fireflies} vaga-lume${fireflies === 1 ? '' : 's'} no caminho.`;
  show('over');
};

function startRun() {
  mode = 'playing';
  show(null);
  game.start();
  sound.unlock();
  sound.start();
  sound.startMusic();
}

// ---------- teclado ----------
addEventListener('pointerdown', () => sound.unlock());
function syncMute() { $('btnSound').textContent = sound.muted ? '🔇' : '🔊'; }
$('btnSound').onclick = (e) => { e.stopPropagation(); sound.unlock(); sound.setMuted(!sound.muted); syncMute(); };
syncMute();

addEventListener('keydown', (e) => {
  sound.unlock();
  if (e.repeat) return;
  if (e.code === 'KeyM') { sound.setMuted(!sound.muted); syncMute(); }
  if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); doJump(null, 'teclado'); }
  if (e.code === 'ArrowDown') { e.preventDefault(); keys.crouch = true; }
  if (e.code === 'KeyD') $('debug').classList.toggle('hidden');
  if (e.code === 'KeyC' && useCamera) beginCalibration();
  if (e.code === 'Enter' && mode === 'win') startRun();
  if (e.code === 'KeyL') downloadLog();
  if (e.code === 'Escape' && mode !== 'menu') backToMenu();
});
addEventListener('keyup', (e) => { if (e.code === 'ArrowDown') keys.crouch = false; });

/** i = jogador (null = todos). */
function doJump(i, src) {
  if (mode === 'win') { if (performance.now() - overAt > 2000) startRun(); return; }
  if (mode !== 'playing') return;
  if (game.jump(i, performance.now())) sound.jump();
  flash(game.together ? '⬆⬆ SUPERPULO!' : `⬆ PULO${src ? ' (' + src + ')' : ''}`, '#86efac');
}

// ---------- voz ----------
// Palavras ("pula"/"abaixa") + SOM pelo microfone (curto = pula, longo = abaixa),
// que funciona mesmo quando o reconhecedor não entende a voz da criança.
const VOICE_CROUCH_MS = 1200;
let voiceCrouchUntil = 0;
let soundCrouch = false;
let voiceHeardAt = 0;
let lastVoiceJump = 0;
let voiceWarn = '';
function voiceJump(src) {
  const now = performance.now();
  voiceHeardAt = now;
  if (now - lastVoiceJump < 450) return; // palavra + som do mesmo "pula" contam uma vez só
  lastVoiceJump = now;
  voiceCrouchUntil = 0;
  doJump(null, src);
}
const voice = new VoiceControl((cmd) => {
  if (cmd === 'jump') voiceJump('voz');
  else { voiceHeardAt = performance.now(); voiceCrouchUntil = performance.now() + VOICE_CROUCH_MS; }
});
const mic = new SoundTrigger((ev) => {
  if (ev.jump && performance.now() > sound.sfxUntil) voiceJump('som'); // ignora os efeitos do próprio jogo
  soundCrouch = ev.crouch;
});

async function startVoice() {
  busy('Ligando o microfone…');
  voiceWarn = '';
  try {
    if (!mic.active) await mic.start();
  } catch (e) {
    console.error(e);
    $('err').textContent = 'Não consegui usar o microfone: ' + (e.message || e) + '. Confira a permissão do navegador.';
    busy(null);
    return;
  }
  if (VoiceControl.supported() && !voice.active) {
    try { await voice.start(); } catch (e) { console.warn(e); voiceWarn = 'só som (' + (e.message || e) + ')'; }
  } else if (!VoiceControl.supported()) voiceWarn = 'só som (navegador sem reconhecimento de fala)';
  sound.unlock();
  sound.setMusicLevel(0); // sem música no modo voz: o microfone ouviria a batida como comando
  busy(null);
  startRun();
}

// ---------- câmera ----------
async function startCamera() {
  busy('Abrindo a câmera…');
  try {
    if (!pose) {
      const { PoseTracker } = await import('./pose.js');
      pose = new PoseTracker($('video'), players);
      await pose.start();
    }
    pose.numPoses = players;
    useCamera = true;
    busy(null);
    beginCalibration();
  } catch (e) {
    console.error(e);
    $('err').textContent = 'Não consegui abrir a câmera: ' + (e.message || e) +
      '. Confira a permissão de câmera do navegador e se a página está em http://localhost ou https.';
    busy(null);
  }
}

function beginCalibration() {
  mode = 'calibrating';
  game.running = false;
  makeDetectors();
  const now = performance.now();
  detectors.forEach((d) => d.startCalibration(now));
  show('calib');
}

/** Escolhe as pessoas: 1 jogador = a mais perto (ombros maiores); 2 = as duas mais perto, da esquerda pra direita. */
function pickPlayers(list, n) {
  const size = (lm) => Math.abs(lm[11].x - lm[12].x);
  const chosen = list.slice().sort((a, b) => size(b) - size(a)).slice(0, n);
  const cx = (lm) => 1 - (lm[11].x + lm[12].x) / 2;
  return chosen.sort((a, b) => cx(a) - cx(b));
}

// ---------- menu ----------
function busy(text) {
  $('btnStart').disabled = !!text;
  $('err').textContent = text ? '' : $('err').textContent;
  syncStartButton(text);
}
function syncStartButton(text) {
  $('btnStart').textContent = text || (control === 'voz' ? 'Jogar com a voz 🎤' : 'Jogar com a câmera 📷');
  $('howto').innerHTML = {
    corpo: 'Fique a uns 2 m da câmera. <b>Pule</b> de verdade pras poças e <b>agache</b> pros morcegos. Sua sombra imita você!',
    mao: 'Mão na frente do peito. <b>Erga a mão</b> acima da cabeça pra pular e <b>solte o braço</b> pra baixo pra abaixar.',
    voz: 'Fale <b>"PULA!"</b> curtinho pra pular e <b>"abaaaaixa"</b> comprido pra abaixar. Fone de ouvido ajuda.',
  }[control] + (players === 2 && control !== 'voz' ? '<br>Dois jogadores: fiquem lado a lado. <b>Pertinho um do outro</b>, as sombras dão as mãos e ganham superpulo!' : '');
}
$('btnStart').onclick = () => (control === 'voz' ? startVoice() : startCamera());
$('btnKeys').onclick = () => { useCamera = false; startRun(); };
$('btnAgain').onclick = () => startRun();
$('btnMenu').onclick = () => backToMenu();
function backToMenu() {
  mode = 'menu';
  game.reset();
  sound.stopMusic();
  show('menu');
}

function setChoice(cls, attr, value) {
  document.querySelectorAll('.' + cls).forEach((b) => b.classList.toggle('active', b.dataset[attr] === String(value)));
}
let playerMode = localStorage.getItem('playerMode') || 'crianca';
function setMode(m) { playerMode = m; localStorage.setItem('playerMode', m); game.setDifficulty(m); setChoice('mode', 'mode', m); }
function setPlayers(n) {
  players = n; localStorage.setItem('players', n);
  game.setPlayers(n); setChoice('plr', 'plr', n);
  if (pose) pose.numPoses = n;
  syncStartButton();
}
function setControl(c) {
  control = c; localStorage.setItem('control', c);
  if (c !== 'voz' && (voice.active || mic.active)) { voice.stop(); mic.stop(); sound.setMusicLevel(0.35); }
  setChoice('ctrl', 'ctrl', c);
  syncStartButton();
  if (useCamera && c !== 'voz' && mode !== 'menu') beginCalibration();
}
document.querySelectorAll('.mode').forEach((b) => (b.onclick = () => setMode(b.dataset.mode)));
document.querySelectorAll('.plr').forEach((b) => (b.onclick = () => setPlayers(+b.dataset.plr)));
document.querySelectorAll('.ctrl').forEach((b) => (b.onclick = () => setControl(b.dataset.ctrl)));
setMode(playerMode);
setPlayers(players);
setControl(control);

// ---------- log de debug (tecla L) ----------
function downloadLog() {
  const data = {
    when: new Date().toISOString(),
    userAgent: navigator.userAgent,
    video: pose ? { w: pose.video.videoWidth, h: pose.video.videoHeight, fps: pose.fps, delegate: pose.delegate } : null,
    control, players,
    detectors: control === 'voz' ? null : detectors.map((d) => ({ text: d.debugText(), frames: d.log })),
    voice: control === 'voz' ? { local: voice.local, active: voice.active, error: voice.error, warn: voiceWarn,
      history: voice.history, floorDb: mic.gate.floor, thresholdDb: mic.gate.threshold } : undefined,
  };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
  a.download = `sombrinha-log-${Date.now()}.json`;
  a.click();
  flash('📄 log salvo em Downloads', '#93c5fd');
}

// ---------- loop principal ----------
const dctx = $('debugCanvas').getContext('2d');
let last = performance.now();

function loop(now) {
  const dt = (now - last) / 1000; last = now;
  const camOn = useCamera && pose && control !== 'voz';

  if (camOn && pose.tick(now)) {
    playerPoses = pickPlayers(pose.landmarksList, players);
    // com 2 jogadores e só 1 pessoa na imagem, não sabemos quem é quem: usa pela posição
    if (players === 2 && playerPoses.length === 1) {
      const cx = 1 - (playerPoses[0][11].x + playerPoses[0][12].x) / 2;
      playerPoses = cx < 0.5 ? [playerPoses[0], null] : [null, playerPoses[0]];
    }
    let allCalibrated = true, anyJustCalibrated = false;
    detectors.forEach((d, i) => {
      const lm = playerPoses[i] || null;
      const m = measurers[control](lm, pose.aspect, d.opts.minVisibility);
      const ev = d.update(m, now);
      gestureCrouch[i] = ev.crouch;
      if (ev.calibrated) anyJustCalibrated = true;
      if (!d.ready) allCalibrated = false;
      if (ev.jump) doJump(players === 1 ? null : i, control === 'mao' ? 'mão' : '');
    });
    if (mode === 'calibrating' && allCalibrated && anyJustCalibrated) startRun();

    // juntos? (2 jogadores perto um do outro → mãos dadas + superpulo)
    if (players === 2 && playerPoses[0] && playerPoses[1]) {
      const c = (lm) => ({ x: (lm[11].x + lm[12].x) / 2 * pose.aspect, w: Math.abs(lm[11].x - lm[12].x) * pose.aspect });
      const a = c(playerPoses[0]), b = c(playerPoses[1]);
      const gap = Math.abs(a.x - b.x) / ((a.w + b.w) / 2);
      together = together ? gap < 2.9 : gap < 2.2;
    } else together = false;

    if (mode === 'calibrating') {
      const d0 = detectors.find((d) => !d.ready) || detectors[0];
      const idx = detectors.indexOf(d0);
      const prog = detectors.reduce((s, d) => s + d.calibrationProgress(now), 0) / detectors.length;
      const step = Math.min(3, Math.floor(d0.calibrationProgress(now) * 3) + 1);
      $('calibStep').textContent = (players === 2 ? `Jogador ${idx + 1} · ` : '') +
        (control === 'mao' ? 'Controle pela mão' : `Preparando · passo ${step} de 3`);
      $('calibBar').style.width = `${prog * 100}%`;
      $('calibMsg').textContent = d0.lost
        ? (players === 2 ? 'Preciso ver as duas crianças, lado a lado.' : 'Não estou te vendo. Afaste-se até a cabeça e os ombros aparecerem.')
        : d0.message;
    }
  } else if (!camOn) { together = false; playerPoses = []; }
  game.together = together && mode === 'playing';

  if (pose && camOn && !$('debug').classList.contains('hidden')) {
    pose.draw(dctx, detectors[0]);
    $('debugInfo').textContent = detectors.map((d, i) =>
      `J${i + 1}: ${d.lost ? '— sem pessoa —' : gestureCrouch[i] ? 'ABAIXADO' : 'EM PÉ'}\n${d.debugText()}`).join('\n') +
      `\npose: ${pose.fps.toFixed(0)} fps · ${pose.delegate}` + (players === 2 ? ` · juntos: ${together ? 'sim' : 'não'}` : '');
  }

  // entradas por jogador
  const voiceOn = control === 'voz' && mic.active;
  const shared = keys.crouch || (voiceOn && (soundCrouch || now < voiceCrouchUntil));
  const inputs = Array.from({ length: players }, (_, i) => ({ crouch: shared || (camOn && gestureCrouch[i]) }));

  // ação na tela
  if (mode === 'playing') {
    const anyCrouch = inputs.some((x) => x.crouch);
    $('action').textContent = anyCrouch ? '⬇ ABAIXADO' : (now - flashT < 600 ? $('action').textContent : '');
    if (anyCrouch) $('action').style.color = '#fcd34d';
  }
  $('action').style.visibility = mode === 'playing' && $('action').textContent ? 'visible' : 'hidden';
  $('together').classList.toggle('hidden', !game.together);

  // voz: indicador + medidor do microfone
  const vh = $('voiceHud');
  vh.classList.toggle('hidden', !voiceOn);
  $('micMeter').classList.toggle('hidden', !voiceOn);
  if (voiceOn) {
    vh.classList.toggle('heard', now - voiceHeardAt < 800);
    const recent = voice.history.slice(-3).map((h) => (h.cmd ? '✓ ' : '· ') + h.alts[0]).join('   ');
    const words = voice.active ? `palavras: “${voice.lastText.slice(-25)}”` + (recent ? `   |   ${recent}` : '') : (voiceWarn || 'palavras desligadas');
    vh.textContent = `🎤 ${words}` + (voice.error && voice.error !== 'no-speech' ? ` · erro: ${voice.error}` : '');
    $('micFill').style.width = `${mic.level * 100}%`;
    $('micFill').style.background = soundCrouch ? '#f59e0b' : mic.gate.on ? '#4ade80' : '#93c5fd';
    $('micTh').style.left = `${mic.thresholdLevel * 100}%`;
  }

  // dica do próximo obstáculo
  const nx = mode === 'playing' ? game.nextObstacle() : null;
  const hint = $('hint');
  if (nx && nx.dist < 28) {
    hint.textContent = nx.type === 'low' ? '💧 PULA!' : '🦇 ABAIXA!';
    hint.style.color = nx.type === 'low' ? '#7dd3fc' : '#d8b4fe';
    hint.style.opacity = 1;
  } else hint.style.opacity = 0;

  // medidores da mão (um por jogador)
  ['gauge', 'gauge2'].forEach((id, i) => {
    const d = detectors[i];
    const on = camOn && control === 'mao' && d && d.last && mode !== 'menu';
    $(id).classList.toggle('hidden', !on);
    if (on) {
      const pct = Math.max(0, Math.min(1, (d.level + 0.5) / 2));
      $(id).querySelector('.hand').style.bottom = `calc(${pct * 100}% - 16px)`;
      $(id).dataset.zone = d.zone;
    }
  });

  // progresso até o farol
  const inGame = mode === 'playing' || mode === 'win';
  $('hud').classList.toggle('hidden', !inGame);
  $('progMarker').style.left = `${game.progress * 100}%`;
  $('fireflies').textContent = `✨ ${game.collected}`;

  game.update(dt, now, inputs, camOn ? playerPoses : []);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
