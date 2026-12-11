// Props of the scene: canvas textures, image sprites, obstacles (puddles and bats),
// the lighthouse and the "holding hands" light thread. Each maker uses the optional
// image from assets/ when there is one, and a shape drawn in code otherwise.
import * as THREE from 'three';

// Images (sprites) don't receive light; this shared colour darkens them all together
// as night falls (see Game._applySky). White = image as drawn.
export const IMG_TINT = new THREE.Color(1, 1, 1);
const tinted = (mat) => { mat.color = IMG_TINT; return mat; };

// ---------- textures drawn on canvas ----------
function canvasTex(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeTextures(colors = ['#e8c79a', '#dcb886', '#f3d9b1']) {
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
    g.fillStyle = colors[0]; g.fillRect(0, 0, 64, 64);
    g.fillStyle = colors[1]; g.fillRect(0, 0, 64, 32);
    g.fillStyle = colors[2];
    for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(Math.random() * 64, Math.random() * 64, 2, 0, 7); g.fill(); }
  });
  path.wrapS = path.wrapT = THREE.RepeatWrapping;
  path.repeat.set(1, 55);
  return { glow, firefly, star, path };
}

/** Image sprite with its base on the ground (y = 0), height in metres. */
export function imageSprite(a, height) {
  const sp = new THREE.Sprite(tinted(new THREE.SpriteMaterial({ map: a.tex, transparent: true, alphaTest: 0.05 })));
  sp.center.set(0.5, 0);
  sp.scale.set(height * a.aspect, height, 1);
  return sp;
}

// ---------- obstacles ----------
export function makePuddle(tex, img, stage = 'path') {
  if (!img && stage === 'forest') {
    const g = new THREE.Group();
    const log = new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, 3.8, 16), new THREE.MeshLambertMaterial({ color: 0x745259 }));
    log.rotation.z = Math.PI / 2; log.position.y = .15; g.add(log);
    for (const x of [-1.91, 1.91]) { const end = new THREE.Mesh(new THREE.SphereGeometry(.14, 12, 8), new THREE.MeshLambertMaterial({color:0xddb18d})); end.position.set(x,.15,0); end.scale.x=.1; g.add(end); }
    g.userData.anim = () => {}; return g;
  }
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
  const water = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: stage === 'beach' ? 0x419eae : 0x7fc8f8, transparent: true, opacity: 0.9 }));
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

export function makeBats(img, stage = 'path') {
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
  const bodyMat = new THREE.MeshLambertMaterial({ color: stage === 'beach' ? 0xfff3df : stage === 'forest' ? 0xa589a4 : 0x6a4c93 });
  const wingMat = new THREE.MeshLambertMaterial({ color: stage === 'beach' ? 0xdfddeb : stage === 'forest' ? 0x786b91 : 0x4e3870, side: THREE.DoubleSide });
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
      if (stage === 'path') b.add(ear, cheek);
      b.add(eye, pupil);
      const wing = new THREE.Mesh(wingGeo, wingMat);
      wing.scale.x = s;
      wing.position.set(s * 0.25, 0, 0);
      wing.userData.side = s;
      b.add(wing);
      (b.userData.wings ||= []).push(wing);
    }
    if (stage !== 'path') {
      const beak = new THREE.Mesh(new THREE.ConeGeometry(.07, .16, 8), new THREE.MeshLambertMaterial({color: stage === 'beach' ? 0xf5bb69 : 0xe8af70}));
      beak.rotation.x = Math.PI / 2; beak.position.set(0, -.06, .36); b.add(beak);
      if (stage === 'forest') {
        const belly = new THREE.Mesh(new THREE.SphereGeometry(.22, 12, 10), new THREE.MeshLambertMaterial({color: 0xdfc4be})); belly.scale.set(1, 1.15, .25); belly.position.set(0,-.12,.27); b.add(belly);
      }
    }
    b.add(body);
    b.position.set(x, 1.5, 0);
    g.add(b);
    bats.push(b);
  }
  g.userData.anim = (t) => {
    bats.forEach((b, i) => {
      b.position.y = 1.5 + Math.sin(t * 3 + i) * 0.08;
      for (const w of b.userData.wings) w.rotation.y = w.userData.side * Math.sin(t * (stage === 'path' ? 14 : 5) + i) * (stage === 'path' ? 0.7 : 0.25);
    });
  };
  return g;
}

export function makeLighthouse(tex, img, colors = [0xfdf6ec, 0xe76f6f]) {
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
  const white = new THREE.MeshLambertMaterial({ color: colors[0] });
  const red = new THREE.MeshLambertMaterial({ color: colors[1] });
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

export function makeLink(glowTex) {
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
