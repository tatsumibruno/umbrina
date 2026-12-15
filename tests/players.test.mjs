import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickPlayers, areTogether } from '../src/players.js';

function person(center, width) {
  const landmarks = [];
  landmarks[11] = { x: center - width / 2 };
  landmarks[12] = { x: center + width / 2 };
  return landmarks;
}

test('selects the closest people and orders them on the mirrored screen', () => {
  const left = person(.8, .2), right = person(.2, .3), distant = person(.5, .05);
  assert.deepEqual(pickPlayers([right, distant, left], 2), [left, right]);
  assert.deepEqual(pickPlayers([left, distant, right], 1), [right]);
});

test('assigns a lone person to their side in two-player mode', () => {
  const left = person(.8, .2), right = person(.2, .2);
  assert.deepEqual(pickPlayers([left], 2), [left, null]);
  assert.deepEqual(pickPlayers([right], 2), [null, right]);
  assert.deepEqual(pickPlayers([], 2), []);
});

test('holding hands uses separate entry and release thresholds', () => {
  const left = person(.2, .1);
  const near = person(.4, .1), middle = person(.45, .1), far = person(.5, .1);
  assert.equal(areTogether([left, near], false), true);
  assert.equal(areTogether([left, middle], false), false);
  assert.equal(areTogether([left, middle], true), true);
  assert.equal(areTogether([left, far], true), false);
  assert.equal(areTogether([left, null], true), false);
  assert.equal(areTogether([person(.2, 0), person(.2, 0)], true), false);
});
