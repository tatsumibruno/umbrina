// Umbrina, the shadow character, built from Three.js shapes so it can mirror the
// child's pose from the camera (arms, legs and torso lean).
import * as THREE from 'three';
import { smooth } from './util.js';

export const SHADOW_COLOR = 0x2b2147;
export const SCARF_COLORS = [0xffae74, 0x75e5d1];

// Small, dark, rounded figure. When there is a camera pose, arms, legs and torso
// lean copy the child (like a mirror). Otherwise it plays a running animation.

const POSE = { LS: 11, RS: 12, LE: 13, RE: 14, LW: 15, RW: 16, LH: 23, RH: 24, LK: 25, RK: 26, LA: 27, RA: 28 };

export function buildShadow(tex, explorer, scarfColor = SCARF_COLORS[0]) {
  // Close tones keep it reading as a shadow, even under night lighting.
  const fabric = (color) => new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.28 });
  const mat = fabric(SHADOW_COLOR);
  const hair = fabric(0x42203f), curls = fabric(0x562b50);
  const plum = fabric(0x863856), lining = fabric(0xad5068), leather = fabric(0x58324c);
  const peach = fabric(scarfColor);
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
