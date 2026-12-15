// UMBRINA · 3D runner in Three.js
// The child's shadow came to life and must run to the End-of-Day Lighthouse
// before sunset: jump over puddles, duck under bats and collect fireflies.
// The sky turns from sunset to night as she moves forward. At the lighthouse she
// finds out she doesn't vanish in the dark: she becomes a star.
import * as THREE from 'three';
import { STAGES } from './stages.js';
import { smooth } from './util.js';
import { buildShadow, SCARF_COLORS } from './shadow.js';
import { IMG_TINT, makeTextures, imageSprite, makePuddle, makeBats, makeLighthouse, makeLink } from './props.js';

const CFG = {
  startSpeed: 10,
  maxSpeed: 18,
  speedRamp: 0.2,
  gravity: -26,
  jumpVel: 9.5,          // ~0.73 s in the air
  superJump: 1.3,        // together = 30% stronger jump
  spawnZ: -90,
  despawnZ: 8,
  gapMin: 16,
  gapMax: 26,
  goal: 800,             // metres to the lighthouse
  invulnMs: 1200,
  standH: 1.6,
  crouchH: 0.8,
  puddleH: 0.3,
  batBottom: 1.05,
  jumpBufferMs: 250,
};

export const DIFFICULTY = {
  fast: {},
  calm: { startSpeed: 7, maxSpeed: 12, speedRamp: 0.1, gapMin: 22, gapMax: 32, goal: 450, jumpBufferMs: 400 },
};

const lerp = THREE.MathUtils.lerp;

function skyAt(p, SKY) {
  let i = 0;
  while (i < SKY.length - 2 && p > SKY[i + 1].p) i++;
  const a = SKY[i], b = SKY[i + 1];
  const t = THREE.MathUtils.clamp((p - a.p) / (b.p - a.p), 0, 1);
  const c = (x, y) => new THREE.Color(x).lerp(new THREE.Color(y), t);
  return { top: c(a.top, b.top), bottom: c(a.bottom, b.bottom), sun: c(a.sun, b.sun), light: lerp(a.light, b.light, t) };
}

// Dispose scene-owned resources, but leave cached image and shared canvas textures alone.
function disposeObject(root) {
  const geometries = new Set(), materials = new Set();
  root.traverse((obj) => {
    if (obj.geometry) geometries.add(obj.geometry);
    for (const mat of (Array.isArray(obj.material) ? obj.material : [obj.material])) if (mat) materials.add(mat);
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
}

export class Game {
  /** assets = optional images from the assets/ folder (see src/assets.js and docs/images/README.md). */
  constructor(canvas, assets = {}) {
    this.cfg = { ...CFG };
    this.stage = 'path';
    this.assets = assets;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0xffd9a0, 35, 110);

    this.camera = new THREE.PerspectiveCamera(60, 1, 0.1, 400);
    this.camera.position.set(0, 3.2, 6.8);
    this.camera.lookAt(0, 1.3, -8);

    this.hemi = new THREE.HemisphereLight(0xffffff, 0x445566, 1.1);
    this.scene.add(this.hemi);
    this.sunLight = new THREE.DirectionalLight(0xffe0b0, 1.5);
    this.sunLight.position.set(-6, 10, -10);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    Object.assign(this.sunLight.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 });
    this.scene.add(this.sunLight);

    this.tex = makeTextures();
    // images from assets/ replace the textures drawn in code
    const A = assets;
    if (A.path) { const t = A.path.tex; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 50); this.tex.path.dispose(); this.tex.path = t; }
    if (A.firefly) { this.tex.firefly.dispose(); this.tex.firefly = A.firefly.tex; this.tex.fireflyImg = true; }
    if (A.star) { this.tex.star.dispose(); this.tex.star = A.star.tex; this.tex.starImg = true; }
    this._buildStageScene();

    this.obstacles = [];
    this.fireflies = [];
    this.lighthouse = null;
    this.shadows = [];
    this.setPlayers(1);

    this.link = makeLink(this.tex.glow);
    this.scene.add(this.link);

    this.onHit = () => {};
    this.onCollect = () => {};
    this.onWin = () => {};
    this.together = false;
    this.reset();
    this.resize();
    addEventListener('resize', () => this.resize());
  }

  _buildStageScene() {
    const before = new Set(this.scene.children);
    this._buildSky(); this._buildGround(); this._buildScenery(); this._buildWeather();
    this.stageObjects = this.scene.children.filter((child) => !before.has(child));
  }

  setStage(id, assets) {
    this.stage = Object.hasOwn(STAGES, id) ? id : 'path';
    for (const root of this.stageObjects) {
      this.scene.remove(root);
      disposeObject(root);
    }
    // Asset textures are cached and shared; only dispose textures created for the scene.
    for (const key of ['path', 'glow', 'firefly', 'star']) {
      if (!Object.values(this.assets).some((asset) => asset?.tex === this.tex[key])) this.tex[key]?.dispose();
    }
    this.assets = assets;
    this.tex = makeTextures(STAGES[this.stage].ground, this.stage);
    if (assets.path) { const t = assets.path.tex; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 50); this.tex.path.dispose(); this.tex.path = t; }
    if (assets.firefly) { this.tex.firefly.dispose(); this.tex.firefly = assets.firefly.tex; this.tex.fireflyImg = true; }
    if (assets.star) { this.tex.star.dispose(); this.tex.star = assets.star.tex; this.tex.starImg = true; }
    this.scene.remove(this.link); disposeObject(this.link);
    this.link = makeLink(this.tex.glow); this.scene.add(this.link);
    this._buildStageScene();
    this.setPlayers(this.nPlayers);
    this.reset();
  }

  // ---------- settings ----------
  setDifficulty(name) {
    this.cfg = { ...CFG, ...(DIFFICULTY[name] || {}) };
    if (!this.running) this.reset();
  }

  setPlayers(n) {
    for (const s of this.shadows) { this.scene.remove(s.root); disposeObject(s.root); }
    this.shadows = [];
    for (let i = 0; i < n; i++) {
      const s = buildShadow(this.tex, i === 0 ? this.assets.explorer : this.assets.explorer2, SCARF_COLORS[i]);
      this.scene.add(s.root);
      this.shadows.push(s);
    }
    this.nPlayers = n;
    if (!this.running) this.reset();
  }

  reset() {
    for (const o of this.obstacles) { this.scene.remove(o.mesh); disposeObject(o.mesh); }
    for (const f of this.fireflies) { this.scene.remove(f.mesh); disposeObject(f.mesh); }
    if (this.lighthouse) { this.scene.remove(this.lighthouse); disposeObject(this.lighthouse); }
    this.lighthouse = null;
    this.obstacles = [];
    this.fireflies = [];
    this.speed = this.cfg.startSpeed;
    this.distance = 0;
    this.nextSpawnIn = 30;
    this.nextFlyIn = 18;
    this.hits = 0;
    this.collected = 0;
    this.cleared = 0;
    this.running = false;
    this.won = false;
    this.winT = 0;
    this.t = 0;
    for (const s of this.shadows) Object.assign(s.state, { y: 0, vy: 0, crouch: false, invulnUntil: 0, buffered: -Infinity });
    for (const s of this.shadows) s.resetPose();
    this._resetWeather();
    this._applySky(0);
  }

  start() { this.reset(); this.running = true; if (this.weather) this.weather.visible = true; }

  get progress() { return Math.min(1, this.distance / this.cfg.goal); }

  resize() {
    const c = this.renderer.domElement;
    const w = c.clientWidth || innerWidth, h = c.clientHeight || innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /** Makes shadow i jump (or all of them if i is undefined). Together = superjump for both. */
  jump(i, now = performance.now()) {
    if (!this.running) return false;
    const idx = i == null || this.together ? this.shadows.map((_, k) => k) : [i];
    let any = false;
    for (const k of idx) {
      const s = this.shadows[k]; if (!s) continue;
      if (s.state.y > 0.0001) { s.state.buffered = now; continue; }
      s.state.vy = this.cfg.jumpVel * (this.together ? this.cfg.superJump : 1);
      s.state.buffered = -Infinity;
      any = true;
    }
    return any;
  }

  /**
   * inputs[i] = { crouch }, poses[i] = MediaPipe landmarks (or null).
   */
  update(dt, now, inputs = [], poses = []) {
    dt = Math.min(dt, 0.05);
    this.t += dt;
    const cfg = this.cfg;
    const n = this.shadows.length;
    if (this.running) this._updateWeather(dt);

    // sideways position of the shadows (together = close, holding hands)
    const spread = n === 1 ? 0 : this.together ? 0.62 : 1.15;

    if (this.running) {
      this.speed = Math.min(cfg.maxSpeed, this.speed + cfg.speedRamp * dt);
      const dz = this.speed * dt;
      this.distance += dz;

      this.shadows.forEach((s, i) => {
        const st = s.state;
        const crouch = !!(inputs[i] || inputs[0] || {}).crouch;
        st.vy += cfg.gravity * dt * (crouch && st.y > 0 ? 2.2 : 1);
        st.y = Math.max(0, st.y + st.vy * dt);
        if (st.y === 0) {
          st.vy = 0;
          if (now - st.buffered < cfg.jumpBufferMs) {
            st.vy = cfg.jumpVel * (this.together ? cfg.superJump : 1); st.buffered = -Infinity;
          }
        }
        st.crouch = crouch;
      });

      // spawn obstacles and fireflies (stops near the lighthouse)
      const remaining = cfg.goal - this.distance;
      this.nextSpawnIn -= dz;
      if (this.nextSpawnIn <= 0 && remaining > 40) {
        this._spawnObstacle();
        const tight = Math.min(1, this.distance / cfg.goal);
        this.nextSpawnIn = lerp(cfg.gapMax, cfg.gapMin, tight) * (0.85 + Math.random() * 0.4);
        this.nextFlyIn = Math.min(this.nextFlyIn, this.nextSpawnIn * 0.5);
      }
      this.nextFlyIn -= dz;
      if (this.nextFlyIn <= 0 && remaining > 30) {
        this._spawnFireflies();
        this.nextFlyIn = 40 + Math.random() * 30;
      }
      if (!this.lighthouse && remaining < 110) {
        this.lighthouse = makeLighthouse(this.tex, this.assets.lighthouse, STAGES[this.stage].lighthouse, this.stage);
        this.scene.add(this.lighthouse);
      }
      if (this.lighthouse) this.lighthouse.position.set(-3.6, 0, -remaining - 12); // beside the end of the path

      for (const o of this.obstacles) {
        o.mesh.position.z += dz;
        if (!o.passed && o.mesh.position.z > 1) { o.passed = true; if (!o.hit) this.cleared++; }
        this.shadows.forEach((s, i) => {
          if (o.hitBy.has(i) || now < s.state.invulnUntil) return;
          if (this._collides(o, s)) {
            o.hitBy.add(i); o.hit = true;
            s.state.invulnUntil = now + cfg.invulnMs;
            this.hits++;
            this.speed = Math.max(cfg.startSpeed, this.speed * 0.85);
            this.onHit(i, o.type);
          }
        });
      }
      this.obstacles = this.obstacles.filter((o) => {
        if (o.mesh.position.z > cfg.despawnZ) { this.scene.remove(o.mesh); disposeObject(o.mesh); return false; }
        return true;
      });

      for (const f of this.fireflies) {
        f.mesh.position.z += dz;
        if (f.got) continue;
        for (const s of this.shadows) {
          const st = s.state, h = st.crouch ? cfg.crouchH : cfg.standH;
          const p = f.mesh.position;
          if (Math.abs(p.z) < 0.7 && Math.abs(p.x - s.root.position.x) < 0.9 && p.y > st.y - 0.2 && p.y < st.y + h + 0.4) {
            f.got = true; f.gotT = this.t; this.collected++; this.onCollect();
            break;
          }
        }
      }
      this.fireflies = this.fireflies.filter((f) => {
        if (f.mesh.position.z > cfg.despawnZ || (f.got && this.t - f.gotT > 0.5)) { this.scene.remove(f.mesh); disposeObject(f.mesh); return false; }
        return true;
      });

      for (const surface of this.groundSurfaces) {
        const map = surface.material.map;
        if (map) map.offset.y += dz * map.repeat.y / surface.geometry.parameters.height;
      }
      for (const s of this.scenery) {
        s.position.z += dz;
        if (s.position.z > 12) s.position.z -= 130;
      }

      if (this.distance >= cfg.goal) this._win();
    }

    // animate obstacles and fireflies
    for (const o of this.obstacles) o.anim?.(this.t);
    for (const f of this.fireflies) {
      const s = f.got ? 1 + (this.t - f.gotT) * 4 : 1 + Math.sin(this.t * 6 + f.phase) * 0.15;
      f.mesh.scale.setScalar(0.55 * s);
      f.mesh.material.opacity = f.got ? Math.max(0, 1 - (this.t - f.gotT) * 2) : 0.95;
      f.mesh.position.y = f.baseY + Math.sin(this.t * 2 + f.phase) * 0.12 + (f.got ? (this.t - f.gotT) * 2 : 0);
    }
    if (this.lighthouse) this.lighthouse.userData.anim(this.t);

    this._applySky(this.won ? 1 : this.progress);

    // shadows
    this.shadows.forEach((s, i) => {
      const x = n === 1 ? 0 : (i === 0 ? -spread : spread);
      s.root.position.x += (x - s.root.position.x) * 0.15;
      const holding = this.together && n === 2 ? (i === 0 ? 1 : -1) : 0; // inner arm reaches toward the other one
      s.animate(this.t, {
        y: s.state.y, crouch: s.state.crouch, running: this.running, speed: this.speed,
        blink: now < s.state.invulnUntil, pose: poses[i] || null, holding,
        night: this.won ? 1 : this.progress, win: this.won ? this.t - this.winT : -1,
      });
    });
    this._updateLink();

    this.renderer.render(this.scene, this.camera);
  }

  nextObstacle() {
    if (!this.running) return null;
    let best = null;
    for (const o of this.obstacles) {
      const z = o.mesh.position.z;
      if (z < 0.5 && (!best || z > best.mesh.position.z)) best = o;
    }
    return best ? { type: best.type, dist: -best.mesh.position.z } : null;
  }

  get stars() { return this.hits <= 1 ? 3 : this.hits <= 4 ? 2 : 1; }

  // ---------- internals ----------
  _win() {
    this.running = false;
    this.won = true;
    this.winT = this.t;
    for (const s of this.shadows) { s.state.crouch = false; }
    setTimeout(() => this.onWin({ hits: this.hits, fireflies: this.collected, stars: this.stars }), 3200);
  }

  _collides(o, s) {
    const z = o.mesh.position.z;
    if (Math.abs(z) > o.depth / 2 + 0.3) return false;
    const st = s.state;
    const h = st.crouch ? this.cfg.crouchH : this.cfg.standH;
    return st.y + h > o.y0 && st.y < o.y1;
  }

  _spawnObstacle() {
    const type = Math.random() < 0.5 ? 'low' : 'high';
    const mesh = type === 'low' ? makePuddle(this.tex, this.assets.puddle, this.stage) : makeBats(this.assets.bat, this.stage);
    mesh.position.z = this.cfg.spawnZ;
    this.scene.add(mesh);
    const o = type === 'low'
      ? { type, mesh, depth: 1.6, y0: 0, y1: this.cfg.puddleH }
      : { type, mesh, depth: 0.6, y0: this.cfg.batBottom, y1: 4 };
    o.hitBy = new Set();
    o.anim = mesh.userData.anim;
    this.obstacles.push(o);
  }

  _spawnFireflies() {
    // a little row: sometimes low, sometimes high (needs a jump)
    const high = Math.random() < 0.45;
    const lanes = this.shadows.length === 1 ? [0] : [-1.15, 1.15];
    const count = 4;
    for (let k = 0; k < count; k++) {
      const mesh = new THREE.Sprite(new THREE.SpriteMaterial({
        map: this.tex.firefly, transparent: true, depthWrite: false,
        blending: this.tex.fireflyImg ? THREE.NormalBlending : THREE.AdditiveBlending,
      }));
      const lane = lanes[k % lanes.length];
      const baseY = high ? 1.6 + Math.sin((k / (count - 1)) * Math.PI) * 0.8 : 0.9;
      mesh.position.set(lane, baseY, this.cfg.spawnZ - k * 2.2);
      this.scene.add(mesh);
      this.fireflies.push({ mesh, baseY, phase: Math.random() * 6, got: false });
    }
  }

  _updateLink() {
    const show = this.together && this.shadows.length === 2;
    this.link.visible = show;
    if (!show) return;
    const a = new THREE.Vector3(), b = new THREE.Vector3();
    this.shadows[0].handR.getWorldPosition(a);
    this.shadows[1].handL.getWorldPosition(b);
    this.link.userData.set(a, b, this.t);
  }

  _applySky(p) {
    const c = skyAt(p, STAGES[this.stage].sky);
    this.skyMat.uniforms.top.value.copy(c.top);
    this.skyMat.uniforms.bottom.value.copy(c.bottom);
    this.skyMat.uniforms.mixN.value = smooth(0.35, 0.95, p);
    this.scene.fog.color.copy(c.bottom);
    if (!this.assets.sun) this.sun.material.color.copy(c.sun);
    this.sunGlow.material.color.copy(c.sun);
    const sy = (this.stage === 'forest' || this.stage === 'snow') ? lerp(42, 33, smooth(0, 1, p)) : lerp(this.stage === 'beach' ? 10 : 26, -6, smooth(0, 1, p));
    this.sun.position.y = sy; this.sunGlow.position.y = sy;
    this.hemi.intensity = 0.35 + c.light * 0.9;
    this.hemi.color.copy(c.top).lerp(new THREE.Color(0xffffff), 0.5);
    this.sunLight.intensity = c.light * 1.6;
    this.sunLight.color.copy(c.sun);
    this.starField.material.opacity = this.stage === 'forest' ? 0.38 + 0.48 * smooth(0, 1, p) : smooth(0.55, 1, p);
    IMG_TINT.setRGB(1, 1, 1).lerp(new THREE.Color(...STAGES[this.stage].tint), smooth(0.3, 1, p));
    for (const l of this.lamps) l.material.opacity = smooth(0.4, 0.8, p);
  }

  _buildSky() {
    // Sky: gradient drawn in code, or the sky-day / sky-night images
    // (2:1 panoramas) if they exist, blending from sunset to night.
    const A = this.assets;
    const raw = (a) => { if (!a) return null; a.tex.colorSpace = THREE.NoColorSpace; a.tex.needsUpdate = true; return a.tex; };
    const dayT = raw(A.skyDay), nightT = raw(A.skyNight);
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        top: { value: new THREE.Color() }, bottom: { value: new THREE.Color() },
        dayTex: { value: dayT }, nightTex: { value: nightT },
        hasDay: { value: dayT ? 1 : 0 }, hasNight: { value: nightT ? 1 : 0 }, mixN: { value: 0 },
      },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `
        uniform vec3 top; uniform vec3 bottom; uniform sampler2D dayTex; uniform sampler2D nightTex;
        uniform float hasDay; uniform float hasNight; uniform float mixN; varying vec3 vP;
        void main(){
          vec3 d = normalize(vP);
          float h = smoothstep(-0.05, 0.6, d.y);
          vec3 grad = mix(bottom, top, h);
          // panorama: the image centre is straight ahead (where the shadow runs)
          vec2 uv = vec2(atan(d.x, -d.z) / 6.2831853 + 0.5, asin(clamp(d.y, -1.0, 1.0)) / 3.14159265 + 0.5);
          vec3 day = hasDay > 0.5 ? texture2D(dayTex, uv).rgb : grad;
          vec3 night = hasNight > 0.5 ? texture2D(nightTex, uv).rgb : grad;
          vec3 col = (hasDay > 0.5 || hasNight > 0.5) ? mix(day, night, mixN) : grad;
          gl_FragColor = vec4(col, 1.0);
        }`,
    });
    this.scene.add(new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), this.skyMat));

    this.sun = A.sun
      ? new THREE.Mesh(new THREE.PlaneGeometry((this.stage === 'forest' || this.stage === 'snow' || this.stage === 'rain') ? 10 : 20, ((this.stage === 'forest' || this.stage === 'snow' || this.stage === 'rain') ? 10 : 20) / A.sun.aspect), new THREE.MeshBasicMaterial({ map: A.sun.tex, transparent: true, fog: false, depthWrite: false }))
      : new THREE.Mesh(new THREE.CircleGeometry((this.stage === 'forest' || this.stage === 'snow' || this.stage === 'rain') ? 5 : 9, 32), new THREE.MeshBasicMaterial({ fog: false }));
    this.sun.position.set(-30, 20, -250);
    this.sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex.glow, fog: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.sunGlow.scale.setScalar((this.stage === 'forest' || this.stage === 'snow' || this.stage === 'rain') ? 28 : 70);
    this.sunGlow.position.set(-30, 20, -252);
    this.scene.add(this.sun, this.sunGlow);
    if (this.stage === 'rain' && !A.skyDay && !A.skyNight) {
      for (let i=0; i<7; i++) {
        const cloud = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({color:0x748394, transparent:true, opacity:.35, fog:false}));
        cloud.scale.set(24 + i%3*8, 4 + i%2*2, 1); cloud.position.set(-80+i*27, 42+i%2*8, -200); this.scene.add(cloud);
      }
    }

    const pts = [];
    for (let i = 0; i < 500; i++) {
      const th = Math.random() * Math.PI * 2, ph = Math.random() * Math.PI * 0.45;
      pts.push(Math.cos(th) * Math.cos(ph) * 280, Math.sin(ph) * 280 + 10, Math.sin(th) * Math.cos(ph) * 280);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    this.starField = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xfff6d5, size: 1.6, fog: false, transparent: true, opacity: 0, depthWrite: false }));
    this.scene.add(this.starField);
  }

  _buildGround() {
    const path = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 220), new THREE.MeshLambertMaterial({ map: this.tex.path }));
    path.rotation.x = -Math.PI / 2;
    path.position.z = -100;
    path.receiveShadow = true;
    let grassMat = new THREE.MeshLambertMaterial({ color: STAGES[this.stage].sides });
    if (this.assets.grass) {
      const t = this.assets.grass.tex; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(45, 45);
      grassMat = new THREE.MeshLambertMaterial({ map: t });
    }
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), grassMat);
    grass.rotation.x = -Math.PI / 2;
    grass.position.set(0, -0.01, -100);
    grass.receiveShadow = true;
    this.groundSurfaces = [path, grass];
    this.scene.add(path, grass);
    if (this.stage === 'beach') {
      const sea = new THREE.Mesh(new THREE.PlaneGeometry(123, 260), new THREE.MeshLambertMaterial({ color: 0x458b9c }));
      sea.rotation.x = -Math.PI / 2; sea.position.set(-68.5, 0, -100); this.scene.add(sea);
      const shallows = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 260), new THREE.MeshLambertMaterial({ color: 0x73b7b1 }));
      shallows.rotation.x = -Math.PI / 2; shallows.position.set(-7.1, .01, -100); this.scene.add(shallows);
      for (let z = -220; z < 20; z += 7) {
        const foam = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.18, 24, 1, .3, 2.2), new THREE.MeshBasicMaterial({ color: 0xf5e1d4, side: THREE.DoubleSide }));
        foam.rotation.x = -Math.PI / 2; foam.scale.set(.35, 1.4, 1); foam.position.set(-7.8, .02, z); this.scene.add(foam);
      }
    }
  }

  _buildWeather() {
    this.weather = null;
    if (this.stage !== 'rain' && this.stage !== 'snow') return;
    const rain = this.stage === 'rain', count = rain ? 64 : 48;
    const positions = new Float32Array(count * (rain ? 6 : 3));
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const material = rain
      ? new THREE.LineBasicMaterial({color:0xc1d9ec, transparent:true, opacity:.23, depthWrite:false})
      : new THREE.PointsMaterial({color:0xe7f1ff, map:this.tex.glow, size:7, sizeAttenuation:false, transparent:true, opacity:.48, depthWrite:false});
    this.weather = rain ? new THREE.LineSegments(geometry, material) : new THREE.Points(geometry, material);
    this.weather.userData.particles = Array.from({length:count}, () => ({
      x: 0, y: Math.random() * 10, z: -4 - Math.random() * 25,
      speed: rain ? 8 + Math.random() * 3 : .7 + Math.random() * .6,
      length: .18 + Math.random() * .16, phase: Math.random() * Math.PI * 2,
    }));
    for (const p of this.weather.userData.particles) {
      p.x = (Math.random() - .5) * 18;
      if (p.z > -8 && Math.abs(p.x) < 2.6) p.x = (p.x < 0 ? -1 : 1) * (2.6 + Math.random() * 6.4);
    }
    this.weather.frustumCulled = false; this.weather.visible = false;
    this.scene.add(this.weather);
    this._updateWeather(0);
  }

  _resetWeather() {
    if (!this.weather) return;
    this.weather.visible = false;
    for (const p of this.weather.userData.particles) p.y = Math.random() * 10;
    this._updateWeather(0);
  }

  _updateWeather(dt) {
    if (!this.weather) return;
    const rain = this.stage === 'rain', position = this.weather.geometry.attributes.position;
    this.weather.userData.particles.forEach((p, i) => {
      p.y -= p.speed * dt;
      if (rain) { p.x += 1.2 * dt; if (p.x > 9) p.x -= 18; }
      if (p.y < 0) p.y += 10;
      if (p.z > -8 && Math.abs(p.x) < 2.8) p.x = 2.8;
      const x = p.x + (rain ? 0 : Math.sin((this.t || 0) + p.phase) * .2);
      if (rain) { position.setXYZ(i * 2, x, p.y, p.z); position.setXYZ(i * 2 + 1, x - .025, p.y + p.length, p.z); }
      else position.setXYZ(i, x, p.y, p.z);
    });
    position.needsUpdate = true;
  }

  _buildScenery() {
    this.scenery = [];
    this.lamps = [];
    const trunk = new THREE.MeshLambertMaterial({ color: 0x8a5a3b });
    const leaves = [0x5fbf6a, 0x4caf5e, 0x7bd18a, 0x9ad07a].map((c) => new THREE.MeshLambertMaterial({ color: c }));
    const flowerMats = [0xff8fb1, 0xffd166, 0xffffff, 0xb39dff].map((c) => new THREE.MeshLambertMaterial({ color: c }));
    const treeImgs = [this.assets.tree1, this.assets.tree2, this.assets.tree3].filter(Boolean);
    let treeIndex = 0;
    for (let i = 0; i < 44; i++) {
      const side = this.stage !== 'path' && i % 3 === 0 ? (Math.floor(i / 6) % 2 ? 1 : -1) : (i % 2 ? 1 : -1);
      const g = new THREE.Group();
      const kind = i % 6;
      if (kind === 0) {
        // lamp post with a little lantern (lights up at night)
        const height = this.stage === 'path' ? 2.4 : 1.3;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, height, 6), new THREE.MeshLambertMaterial({ color: this.stage === 'beach' ? 0x6b536e : this.stage === 'forest' ? 0x645b7b : 0x4b3b5c }));
        post.position.y = height / 2;
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), new THREE.MeshBasicMaterial({ color: this.stage === 'path' ? 0xffe08a : 0xffe0a3 }));
        lamp.position.y = height + .1;
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex.glow, color: 0xffd27a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
        glow.scale.set(2.6, 2.6, 1); glow.position.y = height + .1;
        if (this.stage === 'forest') { const housing = new THREE.Mesh(new THREE.SphereGeometry(.3, 12, 8), new THREE.MeshLambertMaterial({color:0x645b7b})); housing.position.y = height + .1; housing.scale.z = .65; g.add(housing); lamp.position.z = .2; }
        this.lamps.push(glow);
        g.add(post, lamp, glow);
        g.position.set(side * 2.8, 0, -i * 3 + 10);
      } else if (kind === 3 && this.assets.flowers) {
        g.add(imageSprite(this.assets.flowers, 0.9));
        g.position.set(side * (3 + Math.random() * 2), 0, -i * 3 + 10);
      } else if (kind !== 3 && treeImgs.length) {
        // image tree (always facing the camera, paper cut-out style)
        const variant = this.stage === 'path' ? i : treeIndex++;
        g.add(imageSprite(treeImgs[variant % treeImgs.length], 4.5 + Math.random() * 2));
        const offset = this.stage === 'beach' && side < 0 ? 4.6 + Math.random() : 4 + Math.random() * 9;
        g.position.set(side * offset, 0, -i * 3 + 10);
      } else if (kind === 3 && (this.stage === 'rain' || this.stage === 'snow')) {
        for (let k = 0; k < 5; k++) {
          const x = (k - 2) * .3;
          if (this.stage === 'rain') {
            const reed = new THREE.Mesh(new THREE.ConeGeometry(.08,.65,6), new THREE.MeshLambertMaterial({color:k%2 ? 0x548577 : 0x80aa96})); reed.position.set(x,.32,0); reed.rotation.z=(k-2)*.15; g.add(reed);
          } else {
            const shrub = new THREE.Mesh(new THREE.SphereGeometry(.22,10,8), new THREE.MeshLambertMaterial({color:0xaa506f})); shrub.position.set(x,.17,0); g.add(shrub);
            const cap = new THREE.Mesh(new THREE.SphereGeometry(.17,10,8), new THREE.MeshLambertMaterial({color:0xe8f4ff})); cap.scale.y=.4; cap.position.set(x,.33,0); g.add(cap);
          }
        }
        g.position.set(side * 3.5, 0, -i * 3 + 10);
      } else if (kind === 3 && this.stage !== 'path') {
        const forest = this.stage === 'forest';
        for (let k = 0; k < 5; k++) {
          const x = (k - 2) * .28, z = (k % 2) * .2;
          if (forest) {
            const stem = new THREE.Mesh(new THREE.CylinderGeometry(.07,.09,.25,8), new THREE.MeshLambertMaterial({color:0xd6b8a9})); stem.position.set(x,.125,z); g.add(stem);
          }
          const cap = new THREE.Mesh(new THREE.SphereGeometry(.18, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({color: forest ? [0xbc82a0,0xd69683][k%2] : [0xf3b5a4,0xffe2bc,0xcda7c8][k%3]}));
          cap.scale.set(1.2, .6, 1); cap.position.set(x, forest ? .25 : .05, z); g.add(cap);
          if (!forest) for (let j = -2; j <= 2; j++) { const rib = new THREE.Mesh(new THREE.TorusGeometry(.13,.008,4,16,Math.PI), new THREE.MeshLambertMaterial({color:0xffe2bc})); rib.rotation.set(Math.PI / 2,0,j*.18); rib.position.set(x,.06,z); g.add(rib); }
        }
        if (forest) for (const x of [-.6,.6]) { const moss = new THREE.Mesh(new THREE.SphereGeometry(.22,10,8), new THREE.MeshLambertMaterial({color:0x658a74})); moss.scale.y=.35; moss.position.set(x,.07,.1); g.add(moss); }
        g.position.set(side * 3.5, 0, -i * 3 + 10);
      } else if (kind === 3) {
        // flower bed
        for (let k = 0; k < 6; k++) {
          const f = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), flowerMats[k % 4]);
          f.position.set((Math.random() - 0.5) * 1.4, 0.15, (Math.random() - 0.5) * 1.4);
          g.add(f);
        }
        g.position.set(side * (3 + Math.random() * 2), 0, -i * 3 + 10);
      } else if (this.stage === 'rain' || this.stage === 'snow') {
        const tree = new THREE.Group(), rain = this.stage === 'rain';
        const bark = new THREE.MeshLambertMaterial(rain ? {color:0x795c50} : {color:0xe3e9f2, emissive:0xb4bdc9});
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.14,.23,3.4,8), bark); trunk.position.y=1.7; trunk.rotation.z=rain ? (i%2 ? .08 : -.08) : 0; tree.add(trunk);
        if (rain) {
          for (let k=0;k<5;k++) { const crown=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),new THREE.MeshLambertMaterial({color:k%2 ? 0x34675e : 0x548577})); crown.scale.set(.75,1.1,.65); crown.position.set((k-2)*.5,3.4-Math.abs(k-2)*.25,0); tree.add(crown); }
        } else {
          for (let k=0;k<4;k++) { const mark=new THREE.Mesh(new THREE.BoxGeometry(.2,.07,.03),new THREE.MeshBasicMaterial({color:0x65677f})); mark.position.set(k%2 ? .08 : -.08,.6+k*.65,.2); tree.add(mark); }
          const snow = new THREE.MeshLambertMaterial({color:0xe8f4ff, emissive:0xb4c2d0});
          for (let k=0;k<3;k++) {
            const side = k%2 ? -1 : 1, y = 2+k*.55;
            const branch = new THREE.Mesh(new THREE.CylinderGeometry(.06,.1,.8,8), bark);
            branch.position.set(side*.36,y,0); branch.rotation.z=-side*1.15; tree.add(branch);
            const cap = new THREE.Mesh(new THREE.SphereGeometry(.42,12,8),snow);
            cap.scale.set(1.25,.7,.8); cap.position.set(side*.65,y+.2,0); tree.add(cap);
          }
        }
        tree.scale.setScalar(1.1 + Math.random()*.5); g.add(tree); g.position.set(side*(4+Math.random()*9),0,-i*3+10);
      } else if (this.stage !== 'path') {
        const forest = this.stage === 'forest';
        const tree = new THREE.Group();
        if (forest) {
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.18,.26,2,8), new THREE.MeshLambertMaterial({color:0x614b53})); trunk.position.y=1; tree.add(trunk);
          for (let k = 0; k < 3; k++) { const crown = new THREE.Mesh(new THREE.ConeGeometry(1.4-k*.25,2.1,12), new THREE.MeshLambertMaterial({color:[0x345d59,0x42746a,0x568079][k]})); crown.position.y=2+k*.9; tree.add(crown); }
        } else {
          const lean = (i % 4 < 2 ? 1 : -1) * .12;
          for (let k = 0; k < 3; k++) { const segment = new THREE.Mesh(new THREE.CylinderGeometry(.19-k*.025,.24-k*.025,1.1,9), new THREE.MeshLambertMaterial({color:0x9e6c56})); segment.rotation.z=lean; segment.position.set(-lean * (k+.5),.55+k,0); tree.add(segment); }
          for (let k = 0; k < 6; k++) { const angle=k*Math.PI/3; const frond=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),new THREE.MeshLambertMaterial({color:[0x4b887b,0x609c86,0x78ac8b][k%3]})); frond.scale.set(.35,.12,1.3); frond.position.set(-lean*3+Math.sin(angle)*.85,3.15,Math.cos(angle)*.85); frond.rotation.y=angle; frond.rotation.x=.12; tree.add(frond); }
        }
        tree.scale.setScalar(1.3 + Math.random() * .5); g.add(tree);
        const x = !forest && side < 0 ? 5.5 : 4 + Math.random() * 9;
        g.position.set(side * x, 0, -i * 3 + 10);
      } else {
        // round little tree
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.8, 7), trunk);
        tr.position.y = 0.9;
        const r = 1.2 + Math.random() * 0.6;
        const crown = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), leaves[i % 4]);
        crown.position.y = 1.8 + r * 0.8;
        crown.castShadow = true;
        g.add(tr, crown);
        g.position.set(side * (4 + Math.random() * 9), 0, -i * 3 + 10);
        g.scale.setScalar(0.8 + Math.random() * 0.5);
      }
      this.scene.add(g);
      this.scenery.push(g);
    }
  }
}
