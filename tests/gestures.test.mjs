// Tests for the jump/crouch detector (src/gestures.js).
// Run from the project root with: node --test
// No dependencies: uses Node's built-in test runner.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GestureDetector, measure } from '../src/gestures.js';

const FPS = 30;
const FRAME = 1000 / FPS;

/** A standing person: shoulders at y = 0.3, hips at 0.5, nose at 0.2 (y grows downward). */
const standing = { shoulderY: 0.3, shoulderW: 0.2, hipY: 0.5, noseY: 0.2 };
/** Moves the whole upper body by dy (negative = up, positive = down). */
const shifted = (dy) => ({ ...standing, shoulderY: standing.shoulderY + dy, noseY: standing.noseY + dy });

/** Feeds `ms` of frames to the detector and returns every output, with a tiny deterministic jitter. */
function feed(d, clock, ms, frame) {
  const outs = [];
  for (let t = 0; t < ms; t += FRAME) {
    clock.now += FRAME;
    const jitter = Math.sin(clock.now / 37) * 0.001;
    const m = frame && { ...frame, shoulderY: frame.shoulderY + jitter };
    outs.push(d.update(m, clock.now));
  }
  return outs;
}

function jump(d, clock) {
  return [...feed(d, clock, 300, shifted(-0.08)), ...feed(d, clock, 500, standing)];
}

/** Runs the whole guided calibration: still → 2 jumps → crouch. */
function calibrate() {
  const d = new GestureDetector();
  const clock = { now: 0 };
  d.startCalibration(clock.now);
  feed(d, clock, 2200, standing);
  assert.equal(d.phase, 'jumpDemo');
  jump(d, clock);
  jump(d, clock);
  assert.equal(d.phase, 'crouchDemo');
  const outs = feed(d, clock, 900, shifted(0.06));
  assert.ok(outs.some((o) => o.calibrated), 'calibration should finish after the crouch');
  feed(d, clock, 1200, standing); // stand back up
  return { d, clock };
}

test('measure() returns null without a person or without visible shoulders', () => {
  assert.equal(measure(null, 4 / 3), null);
  const lm = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 1 }));
  lm[11] = { x: 0.6, y: 0.3, visibility: 0.1 };
  lm[12] = { x: 0.4, y: 0.3, visibility: 1 };
  assert.equal(measure(lm, 4 / 3), null);
});

test('measure() reads shoulders, hips and nose', () => {
  const lm = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 1 }));
  lm[0] = { x: 0.5, y: 0.2, visibility: 1 };
  lm[11] = { x: 0.6, y: 0.3, visibility: 1 };
  lm[12] = { x: 0.4, y: 0.3, visibility: 1 };
  lm[23] = { x: 0.55, y: 0.6, visibility: 1 };
  lm[24] = { x: 0.45, y: 0.6, visibility: 1 };
  const m = measure(lm, 1);
  assert.ok(Math.abs(m.shoulderY - 0.3) < 1e-9);
  assert.ok(Math.abs(m.shoulderW - 0.2) < 1e-9);
  assert.ok(Math.abs(m.hipY - 0.6) < 1e-9);
  assert.ok(Math.abs(m.noseY - 0.2) < 1e-9);
});

test('guided calibration learns the jump size and gets ready', () => {
  const { d } = calibrate();
  assert.ok(d.ready);
  assert.ok(d.jumpAmp > 0.3 && d.jumpAmp < 0.5, `jumpAmp = ${d.jumpAmp}`);
  assert.ok(d.crouchDepth > 0.2 && d.crouchDepth < 0.4, `crouchDepth = ${d.crouchDepth}`);
});

test('standing still triggers nothing', () => {
  const { d, clock } = calibrate();
  const outs = feed(d, clock, 3000, standing);
  assert.ok(!outs.some((o) => o.jump || o.crouch));
});

test('a jump is detected once', () => {
  const { d, clock } = calibrate();
  const jumps = jump(d, clock).filter((o) => o.jump).length;
  assert.equal(jumps, 1);
});

test('crouching is detected and released when standing up', () => {
  const { d, clock } = calibrate();
  const down = feed(d, clock, 800, shifted(0.06));
  assert.ok(down.at(-1).crouch, 'should be crouching');
  assert.ok(!down.some((o) => o.jump));
  const up = feed(d, clock, 800, standing);
  assert.ok(!up.at(-1).crouch, 'should stand back up');
});

test('losing the person does not trigger anything', () => {
  const { d, clock } = calibrate();
  const outs = feed(d, clock, 1000, null);
  assert.ok(d.lost);
  assert.ok(!outs.some((o) => o.jump));
});

test('a normal crouch is held while the child stays down', () => {
  const { d, clock } = calibrate();
  const down = feed(d, clock, 2000, shifted(0.06));
  assert.ok(down.at(-1).crouch, 'a 2 s crouch should still count');
});

test('stepping back does not leave the shadow crouched forever', () => {
  const { d, clock } = calibrate();
  // the child steps back: the shoulders settle lower in the image and stay there
  const away = feed(d, clock, 5000, shifted(0.06));
  assert.ok(!away.at(-1).crouch, 'should stand up again after re-anchoring');
  assert.ok(away.some((o) => o.rebase), 'should re-anchor the reference');
  // from the new spot, jumping and crouching still work
  const jumped = [...feed(d, clock, 300, shifted(0.06 - 0.08)), ...feed(d, clock, 500, shifted(0.06))];
  assert.equal(jumped.filter((o) => o.jump).length, 1);
  const down = feed(d, clock, 800, shifted(0.12));
  assert.ok(down.at(-1).crouch, 'should crouch from the new spot');
});

test('stepping closer does not block the next jumps', () => {
  const { d, clock } = calibrate();
  feed(d, clock, 5000, shifted(-0.06));
  const outs = [...feed(d, clock, 300, shifted(-0.06 - 0.08)), ...feed(d, clock, 500, shifted(-0.06))];
  assert.equal(outs.filter((o) => o.jump).length, 1);
});
