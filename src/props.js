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

export function makeTextures(colors = ['#e8c79a', '#dcb886', '#f3d9b1'], stage = 'path') {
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
    if (stage === 'rain') {
      g.strokeStyle = colors[1]; g.lineWidth = 2;
      for (let y = 0; y <= 64; y += 16) { g.beginPath(); g.moveTo(0,y); g.lineTo(64,y); g.stroke(); for (let x = (y % 32 ? 8 : 0); x < 64; x += 16) { g.beginPath(); g.moveTo(x,y); g.lineTo(x,y+16); g.stroke(); } }
      g.strokeStyle = colors[2]; g.lineWidth = 1; for (let i=0;i<12;i++) { const x=(i*19)%64, y=(i*23)%64; g.beginPath(); g.moveTo(x,y); g.lineTo(x+4,y); g.stroke(); }
      return;
    }
    if (stage === 'snow') { g.fillStyle = colors[1]; g.fillRect(14,0,3,64); g.fillRect(47,0,3,64); return; }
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
  if (!img && (stage === 'rain' || stage === 'snow')) {
    const g = new THREE.Group();
    const oval = (color, x, z, y) => {
      const mesh = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
      mesh.rotation.x = -Math.PI / 2; mesh.scale.set(x, z, 1); mesh.position.y = y; g.add(mesh);
    };
    oval(stage === 'rain' ? 0x224f62 : 0x546b9a, 1.9, .85, .02);
    oval(stage === 'rain' ? 0x318a9c : 0xe8f4ff, 1.78, .73, .03);
    if (stage === 'snow') oval(0xb9b8d9, .8, .14, .04);
    if (stage === 'rain') for (const x of [-.6, .6]) {
      const arc = new THREE.Mesh(new THREE.RingGeometry(.38, .42, 32, 1, .2, 2.4), new THREE.MeshBasicMaterial({color:0xc9f3f1, side:THREE.DoubleSide}));
      arc.rotation.x = -Math.PI / 2; arc.scale.set(1, .5, 1); arc.position.set(x,.04,0); g.add(arc);
    }
    g.userData.anim = () => {}; return g;
  }
  if (!img && stage === 'forest') {
    const g = new THREE.Group();
    const bark = new THREE.MeshLambertMaterial({ color: 0x745259 });
    const log = new THREE.Mesh(new THREE.CylinderGeometry(.14, .16, 3.8, 20), bark);
    log.rotation.z = Math.PI / 2; log.position.y = .15; g.add(log);
    for (const z of [-.07, .07]) {
      const groove = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 3.6, 6), new THREE.MeshLambertMaterial({color: 0x9e7069}));
      groove.rotation.z = Math.PI / 2; groove.position.set(0, .275, z); g.add(groove);
    }
    for (const x of [-1.91, 1.91]) {
      const face = new THREE.Mesh(new THREE.CircleGeometry(.14, 24), new THREE.MeshLambertMaterial({color: 0xddb18d, side: THREE.DoubleSide}));
      face.rotation.y = Math.PI / 2; face.position.set(x, .15, 0); g.add(face);
      for (const radius of [.05, .09]) { const ring = new THREE.Mesh(new THREE.RingGeometry(radius, radius + .008, 24), new THREE.MeshBasicMaterial({color: 0xbe8a75, side: THREE.DoubleSide})); ring.rotation.y = Math.PI / 2; ring.position.set(x * 1.001, .15, 0); g.add(ring); }
    }
    for (const x of [-.9, .8]) { const moss = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshLambertMaterial({color:0x73997c})); moss.scale.set(.5,.035,.1); moss.position.set(x,.25,-.08); g.add(moss); }
    g.userData.anim = () => {}; return g;
  }
  if (!img && stage === 'beach') {
    const g = new THREE.Group();
    const oval = (color, x, z, y) => { const geometry = new THREE.CircleGeometry(1, 48); const pos = geometry.attributes.position; for (let i = 1; i < pos.count; i++) { const a = Math.atan2(pos.getY(i), pos.getX(i)); const r = 1 + .035 * Math.sin(a * 3) + .025 * Math.cos(a * 5); pos.setXY(i, pos.getX(i) * r, pos.getY(i) * r); } const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({color, side:THREE.DoubleSide})); mesh.rotation.x = -Math.PI / 2; mesh.scale.set(x,z,1); mesh.position.y = y; g.add(mesh); return mesh; };
    oval(0xbd8773, 1.9, .85, .02); oval(0x419eae, 1.82, .77, .025);
    const reflection = oval(0xa9e2da, .5, .1, .03); reflection.position.set(-.5,.03,-.2);
    const foam = [];
    for (let i = 0; i < 2; i++) { const arc = new THREE.Mesh(new THREE.RingGeometry(.55,.60,36,1,.2,2.15), new THREE.MeshBasicMaterial({color:0xfff0dc, side:THREE.DoubleSide})); arc.rotation.x = -Math.PI / 2; arc.scale.set(1.1,.45,1); arc.position.set(i ? .65 : -.55,.04,i ? .05 : -.12); g.add(arc); foam.push(arc); }
    g.userData.anim = (t) => foam.forEach((arc,i) => { arc.position.x = (i ? .65 : -.55) + Math.sin(t * 1.5 + i) * .08; });
    return g;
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
  if (stage === 'snow') {
    for (const x of [-1.3, 0, 1.3]) {
      const shape = new THREE.Shape(); shape.moveTo(0,.5); shape.lineTo(.42,0); shape.lineTo(0,-.5); shape.lineTo(-.42,0); shape.closePath();
      const kite = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({color:0xe77782, side:THREE.DoubleSide}));
      kite.position.set(x,1.5,0); g.add(kite);
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(.045,.85), new THREE.MeshBasicMaterial({color:0xfff1d6, side:THREE.DoubleSide})); kite.add(bar);
      const tail = new THREE.Mesh(new THREE.PlaneGeometry(.07,.32), new THREE.MeshBasicMaterial({color:0xfff1d6, side:THREE.DoubleSide})); tail.position.set(.1,-.61,0); tail.rotation.z=.4; kite.add(tail);
    }
    g.userData.anim = (t) => g.children.forEach((kite,i) => { kite.position.y = 1.5 + Math.sin(t * 2 + i) * .08; }); return g;
  }
  const bodyMat = new THREE.MeshLambertMaterial({ color: stage === 'rain' ? 0xfae7cf : stage === 'beach' ? 0xfff3df : stage === 'forest' ? 0xa589a4 : 0x6a4c93 });
  const wingMat = new THREE.MeshLambertMaterial({ color: stage === 'rain' ? 0x476d9a : stage === 'beach' ? 0xdfddeb : stage === 'forest' ? 0x786b91 : 0x4e3870, side: THREE.DoubleSide });
  const white = new THREE.MeshBasicMaterial({ color: stage === 'forest' ? 0xfff0d8 : 0xffffff });
  const dark = new THREE.MeshBasicMaterial({ color: stage === 'forest' ? 0x372b49 : stage === 'beach' ? 0x332d48 : 0x1a1030 });
  const pink = new THREE.MeshBasicMaterial({ color: 0xff9fc0 });
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  if (stage === 'path') {
    wingShape.lineTo(0.9, 0.35); wingShape.lineTo(0.75, 0.05); wingShape.lineTo(0.55, 0.12);
    wingShape.lineTo(0.4, -0.05); wingShape.lineTo(0.2, 0.05); wingShape.lineTo(0, -0.15);
  } else if (stage === 'beach' || stage === 'rain') {
    wingShape.quadraticCurveTo(.5,.28,.92,.32); wingShape.quadraticCurveTo(1,.26,.85,.17); wingShape.quadraticCurveTo(.45,-.08,0,-.14);
  } else {
    wingShape.quadraticCurveTo(.5,.22,.8,.16); wingShape.quadraticCurveTo(.9,.05,.8,-.02); wingShape.quadraticCurveTo(.7,-.16,.6,-.09); wingShape.quadraticCurveTo(.5,-.23,.4,-.13); wingShape.quadraticCurveTo(.2,-.2,0,-.14);
  }
  const wingGeo = new THREE.ShapeGeometry(wingShape);
  const bats = [];
  for (const x of [-1.3, 0, 1.3]) {
    const b = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), bodyMat);
    body.scale.set(1, 0.95, 0.9);
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 6), bodyMat);
      ear.position.set(s * 0.16, 0.32, 0); ear.rotation.z = -s * 0.3;
      const eye = new THREE.Mesh(new THREE.SphereGeometry(stage === 'forest' ? .15 : .09, 10, 8), white);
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
      if (stage === 'beach') {
        const tip = new THREE.Mesh(new THREE.SphereGeometry(.1, 10, 8), new THREE.MeshLambertMaterial({color:0x79748c}));
        tip.scale.set(1.1,.45,.35); tip.position.set(.86,.25,.01); wing.add(tip);
      }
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
    if (stage === 'rain') {
      const tail = new THREE.Shape(); tail.moveTo(0,0); tail.lineTo(-.24,-.4); tail.lineTo(0,-.3); tail.lineTo(.24,-.4); tail.closePath();
      const feathers = new THREE.Mesh(new THREE.ShapeGeometry(tail), wingMat); feathers.position.set(0,-.2,-.02); b.add(feathers);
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

export function makeLighthouse(tex, img, colors = [0xfdf6ec, 0xe76f6f], stage = 'path') {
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
  if (stage === 'snow') { const cap = new THREE.Mesh(new THREE.ConeGeometry(.91, .4, 16), new THREE.MeshLambertMaterial({color:0xe8f4ff})); cap.position.y = 9.88; g.add(cap); }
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
