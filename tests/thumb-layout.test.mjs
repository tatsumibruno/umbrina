import test from 'node:test';
import assert from 'node:assert/strict';
import { THUMB, thumbHeight, clampThumb, defaultThumb, resizeThumb, parseThumb } from '../src/thumb-layout.js';

const screen = { width: 1280, height: 720 };
const aspect = 4 / 3;
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} != ${expected}`);
const onScreen = (r, viewport) => {
  assert.ok(r.x >= 0 && r.y >= 0, `starts off screen: ${JSON.stringify(r)}`);
  assert.ok(r.x + r.w <= viewport.width + 1e-6 && r.y + r.h <= viewport.height + 1e-6, `ends off screen: ${JSON.stringify(r)}`);
};
const keepsAspect = (r, a) => close((r.w - 2 * THUMB.border) / (r.h - 2 * THUMB.border), a);

test('default thumbnail is 240 px wide in the bottom-left corner', () => {
  const r = defaultThumb(aspect, screen);
  assert.equal(r.w, 240);
  assert.equal(r.x, 16);
  close(r.y + r.h, screen.height - 16);
  keepsAspect(r, aspect);
});

test('width stays between 160 px and the smaller of 640 px and 60% of the window', () => {
  assert.equal(clampThumb({ x: 0, y: 0, w: 10 }, aspect, screen).w, 160);
  assert.equal(clampThumb({ x: 0, y: 0, w: 5000 }, aspect, screen).w, 640);
  assert.equal(clampThumb({ x: 0, y: 0, w: 5000 }, aspect, { width: 800, height: 720 }).w, 480);
});

test('height follows the video aspect, wide or tall', () => {
  for (const a of [4 / 3, 16 / 9, 3 / 4]) {
    for (const w of [160, 300, 640]) keepsAspect(clampThumb({ x: 0, y: 0, w }, a, screen), a);
  }
});

test('off-screen positions are pulled back', () => {
  for (const [x, y] of [[-500, -500], [5000, 5000], [-1, 300], [300, 700]]) {
    const r = clampThumb({ x, y, w: 320 }, aspect, screen);
    onScreen(r, screen);
    assert.equal(r.w, 320);
  }
});

test('a small window moves and shrinks the thumbnail', () => {
  const small = { width: 500, height: 400 };
  const r = clampThumb({ x: 900, y: 500, w: 640 }, aspect, small);
  assert.equal(r.w, 300);
  onScreen(r, small);
});

test('fitting on screen wins over the minimum size', () => {
  const tiny = { width: 300, height: 90 };
  const r = clampThumb({ x: 0, y: 0, w: 240 }, aspect, tiny);
  assert.ok(r.w < THUMB.minWidth);
  onScreen(r, tiny);
  keepsAspect(r, aspect);
});

test('resizing keeps the bottom-left corner in place', () => {
  const start = clampThumb({ x: 100, y: 300, w: 240 }, aspect, screen);
  for (const w of [400, 180]) {
    const r = resizeThumb(start, w, aspect, screen);
    assert.equal(r.w, w);
    assert.equal(r.x, start.x);
    close(r.y + r.h, start.y + start.h);
  }
});

test('resizing stops at the screen edges instead of moving the corner', () => {
  const nearTop = clampThumb({ x: 100, y: 20, w: 240 }, aspect, screen);
  const up = resizeThumb(nearTop, 640, aspect, screen);
  close(up.y, 0);
  assert.equal(up.x, nearTop.x);
  close(up.y + up.h, nearTop.y + nearTop.h);

  const nearRight = clampThumb({ x: 1000, y: 400, w: 240 }, aspect, screen);
  const right = resizeThumb(nearRight, 640, aspect, screen);
  assert.equal(right.x, 1000);
  assert.equal(right.w, 280);
});

test('thumbHeight includes the border', () => {
  assert.equal(thumbHeight(240, aspect), 181);
});

test('only a complete saved rect is used', () => {
  assert.deepEqual(parseThumb('{"x":10,"y":20,"w":300}'), { x: 10, y: 20, w: 300 });
  for (const bad of [null, '', 'nope', '42', '{}', '{"x":1,"y":2}', '{"x":"1","y":2,"w":3}', '{"x":1,"y":2,"w":0}', '{"x":1,"y":null,"w":300}']) {
    assert.equal(parseThumb(bad), null, `accepted ${bad}`);
  }
});
