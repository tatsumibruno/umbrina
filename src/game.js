// UMBRINA · 3D runner in Three.js
// The child's shadow came to life and must run to the End-of-Day Lighthouse
// before sunset: jump over puddles, duck under bats and collect fireflies.
// The sky turns from sunset to night as she moves forward. At the lighthouse she
// finds out she doesn't vanish in the dark: she becomes a star.
import * as THREE from 'three';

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

// Sky colours along the path (0 = start, 1 = lighthouse)
const SKY = [
  { p: 0.0, top: 0x78a6e8, bottom: 0xffd9a0, sun: 0xfff1b8, light: 1.0 },
  { p: 0.35, top: 0xe58aa0, bottom: 0xffb36b, sun: 0xffc46b, light: 0.8 },
  { p: 0.7, top: 0x5a3f8f, bottom: 0xf08a6c, sun: 0xff7a59, light: 0.5 },
  { p: 1.0, top: 0x0d1238, bottom: 0x2f2a5c, sun: 0xff6a4d, light: 0.28 },
];
const SHADOW_COLOR = 0x2b2147;
// Images (sprites) don't receive light; this shared colour darkens them all together
// as night falls. White = image as drawn.
const IMG_TINT = new THREE.Color(1, 1, 1);
const NIGHT_TINT = new THREE.Color(0.42, 0.42, 0.66);
const tinted = (mat) => { mat.color = IMG_TINT; return mat; };
const lerp = THREE.MathUtils.lerp;
const smooth = (a, b, x) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

function skyAt(p) {
  let i = 0;
  while (i < SKY.length - 2 && p > SKY[i + 1].p) i++;
  const a = SKY[i], b = SKY[i + 1];
  const t = THREE.MathUtils.clamp((p - a.p) / (b.p - a.p), 0, 1);
  const c = (x, y) => new THREE.Color(x).lerp(new THREE.Color(y), t);
  return { top: c(a.top, b.top), bottom: c(a.bottom, b.bottom), sun: c(a.sun, b.sun), light: lerp(a.light, b.light, t) };
}

export class Game {
  /** assets = optional images from the assets/ folder (see src/assets.js and the Images section of AGENTS.md). */
  constructor(canvas, assets = {}) {
    this.cfg = { ...CFG };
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
    if (A.path) { const t = A.path.tex; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 50); this.tex.path = t; }
    if (A.firefly) { this.tex.firefly = A.firefly.tex; this.tex.fireflyImg = true; }
    if (A.star) { this.tex.star = A.star.tex; this.tex.starImg = true; }
    this._buildSky();
    this._buildGround();
    this._buildScenery();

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

  // ---------- settings ----------
  setDifficulty(name) {
    this.cfg = { ...CFG, ...(DIFFICULTY[name] || {}) };
    if (!this.running) this.reset();
  }

  setPlayers(n) {
    for (const s of this.shadows) this.scene.remove(s.root);
    this.shadows = [];
    for (let i = 0; i < n; i++) {
      const s = buildShadow(this.tex, this.assets.explorer);
      this.scene.add(s.root);
      this.shadows.push(s);
    }
    this.nPlayers = n;
    if (!this.running) this.reset();
  }

  reset() {
    for (const o of this.obstacles) this.scene.remove(o.mesh);
    for (const f of this.fireflies) this.scene.remove(f.mesh);
    if (this.lighthouse) this.scene.remove(this.lighthouse);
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
    this._applySky(0);
  }

  start() { this.reset(); this.running = true; }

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
        this.lighthouse = makeLighthouse(this.tex, this.assets.lighthouse);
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
        if (o.mesh.position.z > cfg.despawnZ) { this.scene.remove(o.mesh); return false; }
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
        if (f.mesh.position.z > cfg.despawnZ || (f.got && this.t - f.gotT > 0.5)) { this.scene.remove(f.mesh); return false; }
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
    const mesh = type === 'low' ? makePuddle(this.tex, this.assets.puddle) : makeBats(this.assets.bat);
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
    const c = skyAt(p);
    this.skyMat.uniforms.top.value.copy(c.top);
    this.skyMat.uniforms.bottom.value.copy(c.bottom);
    this.skyMat.uniforms.mixN.value = smooth(0.35, 0.95, p);
    this.scene.fog.color.copy(c.bottom);
    if (!this.assets.sun) this.sun.material.color.copy(c.sun);
    this.sunGlow.material.color.copy(c.sun);
    const sy = lerp(26, -6, smooth(0, 1, p));
    this.sun.position.y = sy; this.sunGlow.position.y = sy;
    this.hemi.intensity = 0.35 + c.light * 0.9;
    this.hemi.color.copy(c.top).lerp(new THREE.Color(0xffffff), 0.5);
    this.sunLight.intensity = c.light * 1.6;
    this.sunLight.color.copy(c.sun);
    this.starField.material.opacity = smooth(0.55, 1, p);
    IMG_TINT.setRGB(1, 1, 1).lerp(NIGHT_TINT, smooth(0.3, 1, p));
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
      ? new THREE.Mesh(new THREE.PlaneGeometry(20, 20 / A.sun.aspect), new THREE.MeshBasicMaterial({ map: A.sun.tex, transparent: true, fog: false, depthWrite: false }))
      : new THREE.Mesh(new THREE.CircleGeometry(9, 32), new THREE.MeshBasicMaterial({ fog: false }));
    this.sun.position.set(-30, 20, -250);
    this.sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex.glow, fog: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.sunGlow.scale.set(70, 70, 1);
    this.sunGlow.position.set(-30, 20, -252);
    this.scene.add(this.sun, this.sunGlow);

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
    let grassMat = new THREE.MeshLambertMaterial({ color: 0x7cc46a });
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
  }

  _buildScenery() {
    this.scenery = [];
    this.lamps = [];
    const trunk = new THREE.MeshLambertMaterial({ color: 0x8a5a3b });
    const leaves = [0x5fbf6a, 0x4caf5e, 0x7bd18a, 0x9ad07a].map((c) => new THREE.MeshLambertMaterial({ color: c }));
    const flowerMats = [0xff8fb1, 0xffd166, 0xffffff, 0xb39dff].map((c) => new THREE.MeshLambertMaterial({ color: c }));
    const treeImgs = [this.assets.tree1, this.assets.tree2, this.assets.tree3].filter(Boolean);
    for (let i = 0; i < 44; i++) {
      const side = i % 2 ? 1 : -1;
      const g = new THREE.Group();
      const kind = i % 6;
      if (kind === 0) {
        // lamp post with a little lantern (lights up at night)
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.4, 6), new THREE.MeshLambertMaterial({ color: 0x4b3b5c }));
        post.position.y = 1.2;
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffe08a }));
        lamp.position.y = 2.5;
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex.glow, color: 0xffd27a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
        glow.scale.set(2.6, 2.6, 1); glow.position.y = 2.5;
        this.lamps.push(glow);
        g.add(post, lamp, glow);
        g.position.set(side * 2.8, 0, -i * 3 + 10);
      } else if (kind === 3 && this.assets.flowers) {
        g.add(imageSprite(this.assets.flowers, 0.9));
        g.position.set(side * (3 + Math.random() * 2), 0, -i * 3 + 10);
      } else if (kind !== 3 && treeImgs.length) {
        // image tree (always facing the camera, paper cut-out style)
        g.add(imageSprite(treeImgs[i % treeImgs.length], 4.5 + Math.random() * 2));
        g.position.set(side * (4 + Math.random() * 9), 0, -i * 3 + 10);
      } else if (kind === 3) {
        // flower bed
        for (let k = 0; k < 6; k++) {
          const f = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), flowerMats[k % 4]);
          f.position.set((Math.random() - 0.5) * 1.4, 0.15, (Math.random() - 0.5) * 1.4);
          g.add(f);
        }
        g.position.set(side * (3 + Math.random() * 2), 0, -i * 3 + 10);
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

// ---------- textures drawn on canvas ----------
function canvasTex(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeTextures() {
  const glow = canvasTex(128, (g, s) => {
    const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,0.6)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, s, s);
  });
  const firefly = canvasTex(64, (g, s) => {
    const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    r.addColorStop(0, 'rgba(255,255,220,1)'); r.addColorStop(0.2, 'rgba(230,255,120,0.9)'); r.addColorStop(1, 'rgba(200,255,80,0)');
    g.fillStyle = r; g.fillRect(0, 0, s, s);
  });
  const star = canvasTex(128, (g, s) => {
    const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    r.addColorStop(0, 'rgba(255,250,210,0.9)'); r.addColorStop(1, 'rgba(255,240,160,0)');
    g.fillStyle = r; g.fillRect(0, 0, s, s);
    g.fillStyle = '#fff4b0';
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, rad = i % 2 ? s * 0.13 : s * 0.32;
      g.lineTo(s / 2 + Math.cos(a) * rad, s / 2 + Math.sin(a) * rad);
    }
    g.closePath(); g.fill();
  });
  const path = canvasTex(64, (g) => {
    g.fillStyle = '#e8c79a'; g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#dcb886'; g.fillRect(0, 0, 64, 32);
    g.fillStyle = '#f3d9b1';
    for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(Math.random() * 64, Math.random() * 64, 2, 0, 7); g.fill(); }
  });
  path.wrapS = path.wrapT = THREE.RepeatWrapping;
  path.repeat.set(1, 55);
  return { glow, firefly, star, path };
}

/** Image sprite with its base on the ground (y = 0), height in metres. */
function imageSprite(a, height) {
  const sp = new THREE.Sprite(tinted(new THREE.SpriteMaterial({ map: a.tex, transparent: true, alphaTest: 0.05 })));
  sp.center.set(0.5, 0);
  sp.scale.set(height * a.aspect, height, 1);
  return sp;
}

// ---------- obstacles ----------
function makePuddle(tex, img) {
  if (img) {
    // puddle seen from above, lying on the ground
    const g = new THREE.Group();
    const w = 3.8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / img.aspect),
      tinted(new THREE.MeshBasicMaterial({ map: img.tex, transparent: true, depthWrite: false })));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.02;
    g.add(m);
    g.userData.anim = () => {};
    return g;
  }
  const g = new THREE.Group();
  const water = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: 0x7fc8f8, transparent: true, opacity: 0.9 }));
  water.rotation.x = -Math.PI / 2; water.scale.set(1.9, 0.85, 1); water.position.y = 0.02;
  const shine = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.6 }));
  shine.rotation.x = -Math.PI / 2; shine.scale.set(0.6, 0.15, 1); shine.position.set(-0.5, 0.03, -0.2);
  g.add(water, shine);
  const rings = [];
  for (let i = 0; i < 2; i++) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(i ? 0.7 : -0.4, 0.04, i ? 0.1 : -0.1);
    g.add(ring); rings.push(ring);
  }
  // little warning droplet
  const drop = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.glow, color: 0x8fd3ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  drop.scale.set(1.2, 1.2, 1); drop.position.y = 0.4;
  g.add(drop);
  g.userData.anim = (t) => {
    rings.forEach((r, i) => { const k = (t * 0.8 + i * 0.5) % 1; r.scale.setScalar(0.2 + k * 0.5); r.material.opacity = 0.6 * (1 - k); });
  };
  return g;
}

function makeBats(img) {
  const g = new THREE.Group();
  if (img) {
    const sprites = [-1.3, 0, 1.3].map((x) => {
      const sp = new THREE.Sprite(tinted(new THREE.SpriteMaterial({ map: img.tex, transparent: true, alphaTest: 0.05 })));
      sp.position.set(x, 1.5, 0);
      g.add(sp);
      return sp;
    });
    const h = 0.95;
    g.userData.anim = (t) => sprites.forEach((sp, i) => {
      sp.position.y = 1.5 + Math.sin(t * 3 + i) * 0.08;
      sp.scale.set(h * img.aspect * (0.85 + 0.15 * Math.abs(Math.sin(t * 12 + i))), h, 1); // flaps its wings
    });
    return g;
  }
  const bodyMat = new THREE.MeshLambertMaterial({ color: 0x6a4c93 });
  const wingMat = new THREE.MeshLambertMaterial({ color: 0x4e3870, side: THREE.DoubleSide });
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const dark = new THREE.MeshBasicMaterial({ color: 0x1a1030 });
  const pink = new THREE.MeshBasicMaterial({ color: 0xff9fc0 });
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0); wingShape.lineTo(0.9, 0.35); wingShape.lineTo(0.75, 0.05); wingShape.lineTo(0.55, 0.12);
  wingShape.lineTo(0.4, -0.05); wingShape.lineTo(0.2, 0.05); wingShape.lineTo(0, -0.15);
  const wingGeo = new THREE.ShapeGeometry(wingShape);
  const bats = [];
  for (const x of [-1.3, 0, 1.3]) {
    const b = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), bodyMat);
    body.scale.set(1, 0.95, 0.9);
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 6), bodyMat);
      ear.position.set(s * 0.16, 0.32, 0); ear.rotation.z = -s * 0.3;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), white);
      eye.position.set(s * 0.12, 0.06, 0.26);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), dark);
      pupil.position.set(s * 0.12, 0.05, 0.34);
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), pink);
      cheek.position.set(s * 0.2, -0.08, 0.24);
      b.add(ear, eye, pupil, cheek);
      const wing = new THREE.Mesh(wingGeo, wingMat);
      wing.scale.x = s;
      wing.position.set(s * 0.25, 0, 0);
      wing.userData.side = s;
      b.add(wing);
      (b.userData.wings ||= []).push(wing);
    }
    b.add(body);
    b.position.set(x, 1.5, 0);
    g.add(b);
    bats.push(b);
  }
  g.userData.anim = (t) => {
    bats.forEach((b, i) => {
      b.position.y = 1.5 + Math.sin(t * 3 + i) * 0.08;
      for (const w of b.userData.wings) w.rotation.y = w.userData.side * Math.sin(t * 14 + i) * 0.7;
    });
  };
  return g;
}

function makeLighthouse(tex, img) {
  const g = new THREE.Group();
  if (img) {
    const H = 11;
    const sp = imageSprite(img, H);
    sp.material.color = new THREE.Color(0.85, 0.85, 0.95); // the lighthouse stays lit even at night
    g.add(sp);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.glow, color: 0xffe08a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    glow.scale.set(8, 8, 1); glow.position.y = H * 0.82;
    g.add(glow);
    g.userData.anim = (t) => { glow.material.opacity = 0.7 + Math.sin(t * 3) * 0.2; };
    return g;
  }
  const white = new THREE.MeshLambertMaterial({ color: 0xfdf6ec });
  const red = new THREE.MeshLambertMaterial({ color: 0xe76f6f });
  for (let i = 0; i < 5; i++) {
    const r0 = 1.5 - i * 0.18, r1 = 1.5 - (i + 1) * 0.18;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, 1.6, 20), i % 2 ? red : white);
    seg.position.y = 0.8 + i * 1.6;
    g.add(seg);
  }
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.7, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff1a8 }));
  lantern.position.y = 8.6;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.9, 0.9, 16), red);
  roof.position.y = 9.6;
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.glow, color: 0xffe08a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  glow.scale.set(9, 9, 1); glow.position.y = 8.6;
  const beam = new THREE.Mesh(new THREE.ConeGeometry(2.2, 14, 20, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  beam.geometry.translate(0, -7, 0);
  beam.rotation.z = Math.PI / 2;
  const beamPivot = new THREE.Group();
  beamPivot.position.y = 8.6;
  beamPivot.add(beam);
  g.add(lantern, roof, glow, beamPivot);
  g.userData.anim = (t) => { beamPivot.rotation.y = t * 1.2; glow.material.opacity = 0.8 + Math.sin(t * 3) * 0.2; };
  return g;
}

function makeLink(glowTex) {
  // "holding hands": a thread of light between the two shadows
  const g = new THREE.Group();
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 8),
    new THREE.MeshBasicMaterial({ color: 0xfff1a8, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  const spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xfff1a8, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  g.add(bar, spark);
  g.visible = false;
  const up = new THREE.Vector3(0, 1, 0);
  g.userData.set = (a, b, t) => {
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const d = b.clone().sub(a);
    bar.position.copy(mid);
    bar.scale.set(1, d.length(), 1);
    bar.quaternion.setFromUnitVectors(up, d.normalize());
    spark.position.copy(mid);
    spark.scale.setScalar(0.9 + Math.sin(t * 8) * 0.2);
  };
  return g;
}

// ---------- Umbrina (the shadow) ----------
// Small, dark, rounded figure. When there is a camera pose, arms, legs and torso
// lean copy the child (like a mirror). Otherwise it plays a running animation.

const POSE = { LS: 11, RS: 12, LE: 13, RE: 14, LW: 15, RW: 16, LH: 23, RH: 24, LK: 25, RK: 26, LA: 27, RA: 28 };

function buildShadow(tex, explorer) {
  // Close tones keep it reading as a shadow, even under night lighting.
  const fabric = (color) => new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.28 });
  const mat = fabric(SHADOW_COLOR);
  const hair = fabric(0x42203f), curls = fabric(0x562b50);
  const plum = fabric(0x863856), lining = fabric(0xad5068), leather = fabric(0x58324c);
  const peach = fabric(0xffae74);
  peach.emissiveIntensity = 0.78;
  const sphere = new THREE.SphereGeometry(1, 20, 16);
  function oval(parent, material, x, y, z, rx, ry, rz) {
    const mesh = new THREE.Mesh(sphere, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(rx, ry, rz);
    parent.add(mesh);
    return mesh;
  }
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pink = new THREE.MeshBasicMaterial({ color: 0xffa3c4 });

  const root = new THREE.Group();     // feet on the ground
  const body = new THREE.Group();     // crouches / jumps / turns
  root.add(body);
  const hips = new THREE.Group();
  hips.position.y = 0.72;
  body.add(hips);
  const torso = new THREE.Group();    // leans with the pose
  hips.add(torso);

  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.32, 6, 12), mat);
  chest.position.y = 0.36;
  const head = new THREE.Group();
  head.position.y = 1.0;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 14), mat);
  oval(head, hair, 0, 0.09, 0.04, 0.355, 0.32, 0.335);
  for (const side of [-1, 1]) {
    const bun = oval(head, hair, side * 0.295, 0.29, 0.025, 0.18, 0.175, 0.16);
    // Overlapping curls break up the edge of each bun.
    for (let i = 0; i < 7; i++) {
      const angle = i * Math.PI * 2 / 7;
      oval(bun, i % 2 ? hair : curls, 0.68 * Math.cos(angle), 0.68 * Math.sin(angle),
        0.23 + 0.19 * Math.sin(angle * 2), 0.45, 0.48, 0.52);
    }
    oval(head, curls, side * 0.30, 0.09, 0, 0.06, 0.15, 0.085).rotation.z = -side * 0.24;
  }
  // little face (on the front, shows when she turns to the camera at the end)
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8), white);
    eye.scale.set(1, 1.3, 0.6); eye.position.set(s * 0.12, 0.04, -0.31);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), pink);
    cheek.scale.set(1.2, 0.7, 0.5); cheek.position.set(s * 0.2, -0.1, -0.28);
    head.add(eye, cheek);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.015, 6, 12, Math.PI), white);
  smile.rotation.z = Math.PI; smile.position.set(0, -0.08, -0.33);
  head.add(skull, smile);
  torso.add(chest, head);

  // The cape flares at the hem; the short hem keeps the stride visible.
  const profile = [[0.01, -0.13], [0.41, -0.13], [0.46, -0.09], [0.43, -0.045],
    [0.35, 0.16], [0.30, 0.39], [0.32, 0.53], [0.25, 0.63], [0.17, 0.67]];
  const cloth = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 48);
  const pos = cloth.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const angle = Math.atan2(x, z);
    const flare = THREE.MathUtils.clamp((0.5 - y) / 0.63, 0, 1);
    const fold = 1 + flare * 0.065 * Math.cos(7 * angle);
    pos.setXYZ(i, x * fold, y + 0.021 * flare * Math.cos(5 * angle),
      z * fold * 0.81 + 0.065 * flare);
  }
  cloth.computeVertexNormals();
  const cape = new THREE.Mesh(cloth, plum);
  torso.add(cape);
  chest.scale.set(0.82, 0.83, 0.72);
  oval(torso, lining, 0, 0.57, 0.13, 0.31, 0.15, 0.22);
  oval(torso, plum, 0, 0.53, 0.18, 0.27, 0.19, 0.16);
  oval(torso, peach, 0, 0.68, 0, 0.225, 0.065, 0.21);

  const scarf = new THREE.Group();
  scarf.position.set(0.13, 0.68, 0.14);
  torso.add(scarf);
  function ribbon(length, rise) {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.bezierCurveTo(length * 0.38, 0.045, length * 0.56, rise + 0.16, length, rise + 0.07);
    shape.quadraticCurveTo(length - 0.04, rise + 0.025, length - 0.035, rise - 0.015);
    shape.bezierCurveTo(length * 0.68, rise + 0.085, length * 0.45, -0.065, 0, -0.055);
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.015, bevelEnabled: true,
      bevelSegments: 2, steps: 1, bevelSize: 0.009, bevelThickness: 0.009 });
    const tail = new THREE.Mesh(geometry, peach);
    scarf.add(tail);
    return tail;
  }
  const upperTail = ribbon(0.50, 0.12);
  const lowerTail = ribbon(0.43, -0.055);
  lowerTail.rotation.y = -0.32;
  // Painted view while running. In the final turn, the 3D volume reveals the face.
  const costume = new THREE.Group();
  costume.add(...torso.children.slice());
  torso.add(costume);
  let portrait = null;
  if (explorer) {
    const height = 1.55;
    portrait = new THREE.Mesh(
      new THREE.PlaneGeometry(height * explorer.aspect, height),
      new THREE.MeshBasicMaterial({ map: explorer.tex, transparent: true, alphaTest: 0.04 })
    );
    portrait.position.set(0.115, 0.63, 0.11);
    torso.add(portrait);
  }
  function showBack(show) {
    if (!portrait) return;
    portrait.visible = show;
    costume.visible = !show;
  }
  showBack(true);
  // limbs: pivot at shoulder/hip, second pivot at elbow/knee
  const limb = (len1, len2, r, endR) => {
    const p1 = new THREE.Group();
    const a = new THREE.Mesh(new THREE.CapsuleGeometry(r, len1, 4, 8), mat);
    a.position.y = -len1 / 2;
    const p2 = new THREE.Group();
    p2.position.y = -len1;
    const b = new THREE.Mesh(new THREE.CapsuleGeometry(r * 0.9, len2, 4, 8), mat);
    b.position.y = -len2 / 2;
    const end = new THREE.Mesh(new THREE.SphereGeometry(endR, 10, 8), mat);
    end.position.y = -len2;
    p2.add(b, end);
    p1.add(a, p2);
    return { p1, p2, end };
  };
  const armL = limb(0.26, 0.24, 0.075, 0.1), armR = limb(0.26, 0.24, 0.075, 0.1);
  armL.p1.position.set(-0.36, 0.6, 0); armR.p1.position.set(0.36, 0.6, 0);
  torso.add(armL.p1, armR.p1);
  for (const [arm, side] of [[armL, -1], [armR, 1]]) {
    oval(arm.p1, plum, -side * 0.055, -0.035, 0, 0.135, 0.135, 0.125);
  }
  const legL = limb(0.28, 0.26, 0.095, 0.12), legR = limb(0.28, 0.26, 0.095, 0.12);
  legL.p1.position.set(-0.15, 0, 0); legR.p1.position.set(0.15, 0, 0);
  hips.add(legL.p1, legR.p1);
  for (const leg of [legL, legR]) {
    leg.end.material = leather;
    leg.end.scale.set(1, 0.88, 1.4);
    leg.end.position.z = -0.035;
    oval(leg.p2, leather, 0, -0.16, 0, 0.109, 0.14, 0.107);
    oval(leg.p2, lining, 0, -0.10, 0, 0.117, 0.049, 0.115);
  }

  // aura that glows brighter as it gets darker
  const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.glow, color: 0xffe9a8, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false }));
  aura.scale.set(3, 3.6, 1); aura.position.set(0, 1.1, -0.6); // behind her: a rim of light
  body.add(aura);
  // the ending star
  const star = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.star, transparent: true, opacity: 0, blending: tex.starImg ? THREE.NormalBlending : THREE.AdditiveBlending, depthWrite: false, fog: false }));
  star.position.y = 1.2;
  root.add(star);

  root.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  root.scale.setScalar(0.92);

  const state = { y: 0, vy: 0, crouch: false, invulnUntil: 0, buffered: -Infinity };
  let crouchK = 0;
  // current angles (smoothed)
  const cur = { aLu: 0, aLl: 0, aRu: 0, aRl: 0, lLu: 0, lLl: 0, lRu: 0, lRl: 0, lean: 0 };

  function poseAngles(lm) {
    // mirrored screen coords (x to the right, y down)
    const P = (i) => ({ x: (1 - lm[i].x) * 4 / 3, y: lm[i].y, v: lm[i].visibility ?? 1 }); // x corrected for the camera's 4:3
    const ang = (a, b) => Math.atan2(b.x - a.x, b.y - a.y); // 0 = pointing down
    const ok = (...ps) => ps.every((p) => p.v > 0.5);
    const out = {};
    // In the mirrored image (like a mirror), the left side of the body shows on the
    // left of the screen, and the shadow (seen from behind) also has its left side on
    // the left: so left side of the body → left limb of the shadow.
    const sL = P(POSE.LS), eL = P(POSE.LE), wL = P(POSE.LW);
    const sR = P(POSE.RS), eR = P(POSE.RE), wR = P(POSE.RW);
    if (ok(sR, eR, wR)) { const u = ang(sR, eR); out.aRu = u; out.aRl = ang(eR, wR) - u; }
    if (ok(sL, eL, wL)) { const u = ang(sL, eL); out.aLu = u; out.aLl = ang(eL, wL) - u; }
    const hL = P(POSE.LH), kL = P(POSE.LK), fL = P(POSE.LA);
    const hR = P(POSE.RH), kR = P(POSE.RK), fR = P(POSE.RA);
    if (ok(hR, kR, fR)) { const u = ang(hR, kR); out.lRu = u; out.lRl = ang(kR, fR) - u; }
    if (ok(hL, kL, fL)) { const u = ang(hL, kL); out.lLu = u; out.lLl = ang(kL, fL) - u; }
    if (ok(sR, sL, hR, hL)) {
      const sm = { x: (sR.x + sL.x) / 2, y: (sR.y + sL.y) / 2 }, hm = { x: (hR.x + hL.x) / 2, y: (hR.y + hL.y) / 2 };
      out.lean = -Math.atan2(sm.x - hm.x, hm.y - sm.y);
    }
    return out;
  }

  const api = {
    root, state, handL: armL.end, handR: armR.end,
    resetPose() {
      showBack(true);
      body.rotation.set(0, 0, 0); body.position.set(0, 0, 0); body.scale.set(1, 1, 1);
      star.material.opacity = 0; star.scale.set(1, 1, 1); star.position.set(0, 1.2, 0);
      root.visible = true; body.visible = true;
    },
    animate(t, o) {
      // ---- ending: turns to the camera, rises and becomes a star ----
      if (o.win >= 0) {
        const w = o.win;
        body.rotation.y = Math.PI * smooth(0, 0.8, w);
        showBack(body.rotation.y < Math.PI / 4);
        body.position.y = Math.max(0, (w - 1.0) * 2.2);
        const shrink = 1 - smooth(1.2, 2.2, w);
        body.scale.setScalar(Math.max(0.001, shrink));
        body.visible = shrink > 0.01;
        armL.p1.rotation.set(0, 0, -2.6 * smooth(0.6, 1.0, w)); armR.p1.rotation.set(0, 0, 2.6 * smooth(0.6, 1.0, w));
        star.material.opacity = smooth(1.4, 2.0, w);
        const ss = 0.5 + smooth(1.4, 2.4, w) * 1.8 + Math.sin(t * 6) * 0.1;
        star.scale.set(ss, ss, 1);
        star.position.set(0, 1.2 + Math.max(0, w - 1) * 2.2 + smooth(2.4, 4, w) * 8, -smooth(2.4, 4, w) * 20);
        return;
      }

      root.position.y = o.y;
      crouchK += ((o.crouch ? 1 : 0) - crouchK) * 0.35;
      body.scale.y = 1 - crouchK * 0.45;
      body.rotation.x = -crouchK * 0.3;
      aura.material.opacity = 0.1 + o.night * 0.45;

      // target: running animation
      const f = o.running ? t * o.speed * 1.1 : t * 2;
      const amp = o.running ? (o.y > 0 ? 0.15 : 0.8) : 0.08;
      scarf.rotation.y = -0.25 + 0.09 * Math.cos(f);
      upperTail.rotation.z = 0.10 * Math.sin(f);
      lowerTail.rotation.z = 0.13 * Math.sin(f - 0.9);
      cape.rotation.x = 0.035 * Math.cos(f);
      const tgt = {
        aLu: o.y > 0 ? -2.3 : -0.2, aLl: 0, aRu: o.y > 0 ? 2.3 : 0.2, aRl: 0,
        lLu: 0, lLl: 0, lRu: 0, lRl: 0, lean: 0,
      };
      const swingX = { aL: Math.sin(f) * amp, aR: -Math.sin(f) * amp, lL: -Math.sin(f) * amp, lR: Math.sin(f) * amp };
      // the real camera pose overrides whatever is visible
      let posed = {};
      if (o.pose) { posed = poseAngles(o.pose); Object.assign(tgt, posed); }
      // holding the other shadow's hand
      if (o.holding === 1 && posed.aRu == null) { tgt.aRu = 1.3; tgt.aRl = 0.1; }
      if (o.holding === -1 && posed.aLu == null) { tgt.aLu = -1.3; tgt.aLl = -0.1; }
      for (const k in cur) cur[k] += (tgt[k] - cur[k]) * 0.35;

      armL.p1.rotation.set(posed.aLu != null ? 0 : swingX.aL, 0, cur.aLu);
      armL.p2.rotation.set(0, 0, cur.aLl);
      armR.p1.rotation.set(posed.aRu != null ? 0 : swingX.aR, 0, cur.aRu);
      armR.p2.rotation.set(0, 0, cur.aRl);
      legL.p1.rotation.set(posed.lLu != null ? 0 : swingX.lL, 0, cur.lLu);
      legL.p2.rotation.set(posed.lLu != null ? 0 : -Math.max(0, Math.sin(f)) * amp, 0, cur.lLl);
      legR.p1.rotation.set(posed.lRu != null ? 0 : swingX.lR, 0, cur.lRu);
      legR.p2.rotation.set(posed.lRu != null ? 0 : -Math.max(0, -Math.sin(f)) * amp, 0, cur.lRl);
      torso.rotation.z = cur.lean;
      body.position.y = o.running && o.y === 0 && !o.crouch ? Math.abs(Math.sin(f)) * 0.06 : 0;
      head.rotation.z = Math.sin(t * 2) * 0.05;
      root.visible = !o.blink || Math.floor(t * 12) % 2 === 0;
    },
  };
  return api;
}
