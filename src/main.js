// Umbrina · wires the camera (body) and keyboard to the game.
// Everything the child reads on screen stays in Brazilian Portuguese on purpose.
import { Game } from './game.js';
import { GestureDetector, measure } from './gestures.js';
import { Sound } from './audio.js';
import { loadAssets } from './assets.js';
import { STAGES } from './stages.js';
import { THUMB, clampThumb, defaultThumb, resizeThumb, parseThumb } from './thumb-layout.js';

const $ = (id) => document.getElementById(id);
// optional images from assets/ (anything missing uses the visuals drawn in code)
const assets = await loadAssets();
if (assets.logo) $('menu').querySelector('h1').innerHTML = `<img src="${assets.logo.url}" alt="Umbrina" class="logo">`;
for (const icon of document.querySelectorAll('[data-art]')) {
  const asset = assets[icon.dataset.art];
  if (asset) {
    icon.style.backgroundImage = `url("${asset.url}")`;
    icon.classList.add('illustrated');
  }
}
const game = new Game($('game'), assets);
window.game = game; // handy for debugging in the console
const sound = new Sound();

const copy = {
  path: { intro:'A noite está chegando, e sombra não vive no escuro!', action:'antes do sol se pôr: pule as <b>poças</b>{puddle}, abaixe dos <b>morcegos</b>{bat}', how:'<b>Pule</b> de verdade pras poças e <b>agache</b> pros morcegos.', hints:['PULA!','ABAIXA!'] },
  beach: { intro:'O céu da praia ficou cor-de-rosa!', action:': pule as <b>poças do mar</b>{puddle}, passe por baixo das <b>gaivotas</b>{bat}', how:'<b>Pule</b> por cima das poças do mar e <b>agache</b> pra passar por baixo das gaivotas.', hints:['PULE A POÇA!','GAIVOTAS! ABAIXA!'] },
  rain: { intro:'A chuva fez poças pelo caminho!', action:': pule as <b>poças</b>{puddle}, passe por baixo dos <b>passarinhos</b>{bat}', how:'<b>Pule</b> por cima das poças e <b>agache</b> pra passar por baixo dos passarinhos.', hints:['PULE A POÇA!','PASSARINHO! ABAIXA!'] },
  snow: { intro:'A neve cobriu o caminho!', action:': pule os <b>montinhos de neve</b>{puddle}, passe por baixo das <b>pipas</b>{bat}', how:'<b>Pule</b> por cima dos montinhos de neve e <b>agache</b> pra passar por baixo das pipas.', hints:['PULE O MONTINHO!','PIPA! ABAIXA!'] },
  forest: { intro:'A lua já apareceu entre as árvores!', action:': pule os <b>troncos</b>{puddle}, passe por baixo das <b>corujas</b>{bat}', how:'<b>Pule</b> por cima dos troncos e <b>agache</b> pra passar por baixo das corujas.', hints:['PULE O TRONCO!','CORUJAS! ABAIXA!'] },
};
let stage = Object.hasOwn(STAGES, localStorage.getItem('stage')) ? localStorage.getItem('stage') : 'path';
let stageRequest = 0;
async function setStage(id) {
  stage = Object.hasOwn(STAGES, id) ? id : 'path';
  const selected = stage, request = ++stageRequest;
  localStorage.setItem('stage', stage); setChoice('stage', 'stage', stage);
  const c = copy[stage];
  const fallback = { rain: { puddle:'💧', bat:'🐦', firefly:'✨' }, snow: { puddle:'❄️', bat:'🪁', firefly:'✨' } };
  const icon = (name, art) => art[name] ? `<span class="art illustrated" style="background-image:url('${art[name].url}')" aria-hidden="true"></span>` : (fallback[selected]?.[name] ? `<span aria-hidden="true"> ${fallback[selected][name]}</span>` : '');
  const renderStory = (art) => { $('menu').querySelector('.story').innerHTML = `${c.intro}<br>Corra com a sua sombra até o <b>Farol do Fim do Dia</b>${stage === 'path' ? ' ' : ''}${c.action.replace('{puddle}', icon('puddle', art)).replace('{bat}', icon('bat', art))} e junte <b>vaga-lumes</b>${icon('firefly', art)}.`; };
  renderStory({}); syncStartButton();
  $('btnStart').disabled = $('btnKeys').disabled = true;
  const art = await loadAssets(selected);
  if (request !== stageRequest) return;
  renderStory(art);
  game.setStage(selected, { ...art, explorer: assets.explorer }); sound.setStage(selected);
  $('btnStart').disabled = $('btnKeys').disabled = false;
}

let pose = null;            // PoseTracker (loaded only when the camera is used)
let mode = 'menu';          // menu | calibrating | playing | win
let useCamera = false;
let resumeAfterCalibration = false;
// The 2-kids mode is hidden for now. Set to true to bring back the "Quem joga" choice in the menu.
const TWO_PLAYERS_ENABLED = false;
let players = TWO_PLAYERS_ENABLED ? +(localStorage.getItem('players') || 1) : 1;
let detectors = [];         // one per player (camera)
const keys = { crouch: false };
let gestureCrouch = [false, false];
let playerPoses = [];       // each player's landmarks (for the shadow to mirror)
let together = false;
let showThumb = localStorage.getItem('camThumb') === '1'; // camera thumbnail (off by default)

function makeDetectors() {
  detectors = Array.from({ length: players }, () => new GestureDetector());
  gestureCrouch = [false, false];
}

// ---------- screens / HUD ----------
const show = (id) => ['mobile', 'menu', 'calib', 'over'].forEach((p) => $(p).classList.toggle('hidden', p !== id));
let flashT = 0;
function flash(text, color) {
  const a = $('action');
  a.textContent = text; a.style.color = color; flashT = performance.now();
}

game.onHit = () => { flash('opa!', '#fca5a5'); sound.hit(); };
game.onCollect = () => sound.collect();
let overAt = 0;
game.onWin = ({ fireflies, stars }) => {
  mode = 'win';
  overAt = performance.now();
  sound.stopMusic();
  sound.win();
  const row = $('starsRow');
  row.setAttribute('aria-label', `${stars} de 3 estrelas`);
  Array.from(row.children).forEach((star, i) => star.classList.toggle('unearned', i >= stars));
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

// ---------- keyboard ----------
addEventListener('pointerdown', () => sound.unlock());
function syncMute() {
  const b = $('btnSound');
  b.classList.toggle('muted', sound.muted);
  b.setAttribute('aria-label', sound.muted ? 'Som desligado' : 'Som ligado');
}
$('btnSound').onclick = (e) => { e.stopPropagation(); sound.unlock(); sound.setMuted(!sound.muted); syncMute(); };
$('btnCamera').onclick = (e) => { e.stopPropagation(); setThumb(!showThumb); };
$('btnRecalib').onclick = (e) => { e.stopPropagation(); beginCalibration(); };
syncMute();

addEventListener('keydown', (e) => {
  sound.unlock();
  if (e.repeat) return;
  if (e.code === 'KeyM') { sound.setMuted(!sound.muted); syncMute(); }
  if ((mode === 'playing' || mode === 'win') && (e.code === 'Space' || e.code === 'ArrowUp') && e.target.tagName !== 'BUTTON') { e.preventDefault(); doJump(null, 'teclado'); }
  if (e.code === 'ArrowDown') { e.preventDefault(); keys.crouch = true; }
  if (e.code === 'KeyD') $('debug').classList.toggle('hidden');
  if (e.code === 'KeyV') setThumb(!showThumb);
  if (e.code === 'KeyC' && useCamera && mode !== 'menu') beginCalibration();
  if (e.code === 'Enter' && mode === 'win' && e.target.tagName !== 'BUTTON') startRun();
  if (e.code === 'KeyL') downloadLog();
  if (e.code === 'Escape' && mode !== 'menu') backToMenu();
});
addEventListener('keyup', (e) => { if (e.code === 'ArrowDown') keys.crouch = false; });

/** i = player (null = everyone). */
function doJump(i, src) {
  if (mode === 'win') { if (performance.now() - overAt > 2000) startRun(); return; }
  if (mode !== 'playing') return;
  if (game.jump(i, performance.now())) sound.jump();
  flash(game.together ? 'SUPERPULO!' : `PULO${src ? ' (' + src + ')' : ''}`, '#86efac');
}

// ---------- camera ----------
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
      '. Confira a permissão de câmera do navegador e se a página está em https.';
    busy(null);
  }
}

function beginCalibration() {
  resumeAfterCalibration = resumeAfterCalibration || mode === 'playing';
  $('calibPaused').classList.toggle('hidden', !resumeAfterCalibration);
  mode = 'calibrating';
  game.running = false;
  makeDetectors();
  const now = performance.now();
  detectors.forEach((d) => d.startCalibration(now));
  show('calib');
}

/** Picks the people: 1 player = the closest one (widest shoulders); 2 = the two closest, left to right. */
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
  $('btnStart').querySelector('span').textContent = text || 'Jogar com a câmera';
  $('howto').innerHTML = `Fique a uns 2 m da câmera. ${copy[stage].how} Sua sombra imita você!` +
    (players === 2 ? '<br>Dois jogadores: fiquem lado a lado. <b>Pertinho um do outro</b>, as sombras dão as mãos e ganham superpulo!' : '');
}
$('btnStart').onclick = () => startCamera();
$('btnKeys').onclick = () => { useCamera = false; startRun(); };
$('btnAgain').onclick = () => startRun();
$('btnMenu').onclick = () => backToMenu();
function backToMenu() {
  resumeAfterCalibration = false;
  mode = 'menu';
  game.reset();
  sound.stopMusic();
  show('menu');
}

function setChoice(cls, attr, value) {
  document.querySelectorAll('.' + cls).forEach((button) => {
    const selected = button.dataset[attr] === String(value);
    button.classList.toggle('active', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
}
// older versions saved the pace as 'crianca' / 'adulto'
const LEGACY_PACE = { crianca: 'calm', adulto: 'fast' };
let playerMode = localStorage.getItem('playerMode') || 'calm';
playerMode = LEGACY_PACE[playerMode] || playerMode;
function setMode(m) { playerMode = m; localStorage.setItem('playerMode', m); game.setDifficulty(m); setChoice('mode', 'mode', m); }
function setPlayers(n) {
  players = n; localStorage.setItem('players', n);
  game.setPlayers(n); setChoice('plr', 'plr', n);
  if (pose) pose.numPoses = n;
  syncStartButton();
}
function setThumb(on) {
  showThumb = on; localStorage.setItem('camThumb', on ? '1' : '0'); $('showCamera').checked = on;
  const button = $('btnCamera');
  const label = on ? 'Esconder minha câmera (V)' : 'Mostrar minha câmera (V)';
  button.classList.toggle('camera-visible', on);
  button.setAttribute('aria-label', label); button.title = label;
}
$('showCamera').onchange = (event) => setThumb(event.target.checked);
setThumb(showThumb);
document.querySelectorAll('.stage').forEach((b) => (b.onclick = () => setStage(b.dataset.stage)));
document.querySelectorAll('.mode').forEach((b) => (b.onclick = () => setMode(b.dataset.mode)));
document.querySelectorAll('.plr').forEach((b) => (b.onclick = () => setPlayers(+b.dataset.plr)));
$('playersRow').classList.toggle('hidden', !TWO_PLAYERS_ENABLED);
setMode(playerMode);
setPlayers(players);
await setStage(stage);

// ---------- phone notice ----------
// The game is meant for a computer with a webcam. On a phone, show a notice first,
// but let the player continue (once per visit).
const isPhone = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;
if (isPhone && !sessionStorage.getItem('phoneNoticeSeen')) show('mobile');
$('btnMobileOk').onclick = () => { sessionStorage.setItem('phoneNoticeSeen', '1'); show('menu'); };

// ---------- debug log (L key) ----------
function downloadLog() {
  const data = {
    when: new Date().toISOString(),
    userAgent: navigator.userAgent,
    video: pose ? { w: pose.video.videoWidth, h: pose.video.videoHeight, fps: pose.fps, delegate: pose.delegate } : null,
    players,
    detectors: detectors.map((d) => ({ text: d.debugText(), frames: d.log })),
  };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
  a.download = `umbrina-log-${Date.now()}.json`;
  a.click();
  flash('log salvo em Downloads', '#93c5fd');
}

// ---------- camera thumbnail: move and resize ----------
const thumbBox = $('camThumbBox');
let thumbWanted = parseThumb(localStorage.getItem('camThumbRect')); // null = default corner
let thumbRect = null;       // what is on screen now: thumbWanted kept inside the window
let thumbDrag = null;       // { id, resize, x, y, start, moved }

const viewport = () => ({ width: innerWidth, height: innerHeight });

/** Puts the box where it belongs. Runs every frame, so window and video size changes are followed. */
function layoutThumb() {
  const view = viewport();
  const next = thumbWanted ? clampThumb(thumbWanted, pose.aspect, view) : defaultThumb(pose.aspect, view);
  if (thumbRect && next.x === thumbRect.x && next.y === thumbRect.y && next.w === thumbRect.w) return;
  thumbRect = next;
  Object.assign(thumbBox.style, { left: `${next.x}px`, top: `${next.y}px`, width: `${next.w}px`, bottom: 'auto' });
}

thumbBox.addEventListener('pointerdown', (e) => {
  e.stopPropagation();
  e.preventDefault(); // no focus, text selection or native image drag: Space keeps jumping
  if (thumbDrag || e.button !== 0 || !thumbRect) return;
  const resize = !!e.target.closest('#camThumbResize');
  thumbDrag = { id: e.pointerId, resize, x: e.clientX, y: e.clientY, start: thumbRect, moved: false };
  thumbBox.setPointerCapture(e.pointerId);
  thumbBox.classList.add('dragging');
});

thumbBox.addEventListener('pointermove', (e) => {
  if (thumbDrag?.id !== e.pointerId) return;
  e.stopPropagation();
  const { resize, start } = thumbDrag;
  const dx = e.clientX - thumbDrag.x, dy = e.clientY - thumbDrag.y;
  if (!dx && !dy && !thumbDrag.moved) return;
  thumbDrag.moved = true;
  if (resize) {
    // the finger's movement projected on the box diagonal (dragging up or right grows)
    const grow = (dx - dy / pose.aspect) / (1 + 1 / pose.aspect ** 2);
    thumbWanted = resizeThumb(start, start.w + grow, pose.aspect, viewport());
  } else {
    thumbWanted = clampThumb({ x: start.x + dx, y: start.y + dy, w: start.w }, pose.aspect, viewport());
  }
  layoutThumb();
});

function endThumbDrag() {
  if (!thumbDrag) return;
  const { id, moved } = thumbDrag;
  thumbDrag = null;
  thumbBox.classList.remove('dragging');
  if (thumbBox.hasPointerCapture(id)) thumbBox.releasePointerCapture(id);
  if (!moved) return;
  const { x, y, w } = thumbWanted;
  localStorage.setItem('camThumbRect', JSON.stringify({ x, y, w }));
}
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  thumbBox.addEventListener(type, (e) => { if (thumbDrag?.id === e.pointerId) endThumbDrag(); });
}

/** Draws at the size shown on screen, so a big thumbnail stays sharp. */
function sizeThumbCanvas() {
  const canvas = $('camThumb');
  const w = Math.round((thumbRect.w - 2 * THUMB.border) * Math.min(devicePixelRatio || 1, 2));
  const h = Math.round(w / pose.aspect);
  // only when it changes: setting the size clears the canvas
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
}

// ---------- per-frame steps ----------
const dctx = $('debugCanvas').getContext('2d');
const tctx = $('camThumb').getContext('2d');

/** Reads the new camera frame: picks the players, runs the gesture detectors and checks "together". */
function updateCamera(now) {
  playerPoses = pickPlayers(pose.landmarksList, players);
  // with 2 players and only 1 person in the picture we can't tell who is who: go by position
  if (players === 2 && playerPoses.length === 1) {
    const cx = 1 - (playerPoses[0][11].x + playerPoses[0][12].x) / 2;
    playerPoses = cx < 0.5 ? [playerPoses[0], null] : [null, playerPoses[0]];
  }
  let allCalibrated = true, anyJustCalibrated = false;
  detectors.forEach((d, i) => {
    const lm = playerPoses[i] || null;
    const m = measure(lm, pose.aspect, d.opts.minVisibility);
    const ev = d.update(m, now);
    gestureCrouch[i] = ev.crouch;
    if (ev.calibrated) anyJustCalibrated = true;
    if (!d.ready) allCalibrated = false;
    if (ev.jump) doJump(players === 1 ? null : i, '');
  });
  if (mode === 'calibrating' && allCalibrated && anyJustCalibrated) {
    if (resumeAfterCalibration) {
      resumeAfterCalibration = false;
      mode = 'playing'; show(null); game.running = true;
    } else startRun();
  }

  // together? (2 players close to each other → holding hands + superjump)
  if (players === 2 && playerPoses[0] && playerPoses[1]) {
    const c = (lm) => ({ x: (lm[11].x + lm[12].x) / 2 * pose.aspect, w: Math.abs(lm[11].x - lm[12].x) * pose.aspect });
    const a = c(playerPoses[0]), b = c(playerPoses[1]);
    const gap = Math.abs(a.x - b.x) / ((a.w + b.w) / 2);
    together = together ? gap < 2.9 : gap < 2.2;
  } else together = false;

  if (mode === 'calibrating') updateCalibrationScreen(now);
}

/** Calibration screen: step, progress bar and the message for the player who isn't ready yet. */
function updateCalibrationScreen(now) {
  const d0 = detectors.find((d) => !d.ready) || detectors[0];
  const idx = detectors.indexOf(d0);
  const prog = detectors.reduce((s, d) => s + d.calibrationProgress(now), 0) / detectors.length;
  const step = Math.min(3, Math.floor(d0.calibrationProgress(now) * 3) + 1);
  $('calibStep').textContent = (players === 2 ? `Jogador ${idx + 1} · ` : '') +
    `Preparando · passo ${step} de 3`;
  $('calibBar').style.width = `${prog * 100}%`;
  $('calibMsg').textContent = d0.lost
    ? (players === 2 ? 'Preciso ver as duas crianças, lado a lado.' : 'Não estou te vendo. Afaste-se até a cabeça e os ombros aparecerem.')
    : d0.message;
}

/** Camera thumbnail (V) and debug panel (D). */
function drawCameraViews(camOn) {
  // poses in player order (P1, P2), for drawing
  const drawOpts = { poses: playerPoses.slice(0, players), detectors };
  const thumbOn = showThumb && camOn && mode !== 'menu';
  thumbBox.classList.toggle('hidden', !thumbOn);
  if (!thumbOn) endThumbDrag(); // hidden in the middle of a drag (V or Esc)
  else {
    layoutThumb();
    sizeThumbCanvas();
    pose.draw(tctx, { ...drawOpts, labels: false });
  }
  if (camOn && !$('debug').classList.contains('hidden')) {
    pose.draw(dctx, drawOpts);
    $('debugInfo').textContent = detectors.map((d, i) =>
      `P${i + 1}: ${d.lost ? '— nobody —' : gestureCrouch[i] ? 'CROUCHED' : 'STANDING'}\n${d.debugText()}`).join('\n') +
      `\npose: ${pose.fps.toFixed(0)} fps · ${pose.delegate}` + (players === 2 ? ` · together: ${together ? 'yes' : 'no'}` : '');
  }
}

/** On-screen action, next-obstacle hint and progress to the lighthouse. */
function updateHud(now, inputs) {
  $('btnCamera').classList.toggle('hidden', !useCamera || mode === 'menu');
  $('btnRecalib').classList.toggle('hidden', !useCamera || mode === 'menu');
  if (mode === 'playing') {
    const anyCrouch = inputs.some((x) => x.crouch);
    $('action').textContent = anyCrouch ? 'ABAIXADO' : (now - flashT < 600 ? $('action').textContent : '');
    if (anyCrouch) $('action').style.color = '#fcd34d';
  }
  $('action').style.visibility = mode === 'playing' && $('action').textContent ? 'visible' : 'hidden';
  $('together').classList.toggle('hidden', !game.together);

  const nx = mode === 'playing' ? game.nextObstacle() : null;
  const hint = $('hint');
  if (nx && nx.dist < 28) {
    hint.textContent = copy[stage].hints[nx.type === 'low' ? 0 : 1];
    hint.style.color = nx.type === 'low' ? '#7dd3fc' : '#d8b4fe';
    hint.style.opacity = 1;
  } else hint.style.opacity = 0;

  const inGame = mode === 'playing' || mode === 'win';
  $('hud').classList.toggle('hidden', !inGame);
  $('progMarker').style.left = `${game.progress * 100}%`;
  $('fireflyCount').textContent = game.collected;
}

// ---------- main loop ----------
let last = performance.now();

function loop(now) {
  const dt = (now - last) / 1000; last = now;
  const camOn = !!(useCamera && pose);

  if (camOn && pose.tick(now)) updateCamera(now);
  else if (!camOn) { together = false; playerPoses = []; }
  game.together = together && mode === 'playing';

  drawCameraViews(camOn);

  // inputs per player
  const shared = keys.crouch;
  const inputs = Array.from({ length: players }, (_, i) => ({ crouch: shared || (camOn && gestureCrouch[i]) }));
  updateHud(now, inputs);

  game.update(resumeAfterCalibration && mode === 'calibrating' ? 0 : dt, now, inputs, camOn ? playerPoses : []);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// ---------- offline / install (PWA) ----------
// sw.js caches the game so it can be installed on a tablet and played without internet.
// (registered here, after the images have loaded, so its downloads don't compete with the first load)
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch((e) => console.warn('[Umbrina] service worker failed', e));
}
