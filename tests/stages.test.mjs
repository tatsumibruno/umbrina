import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGES } from '../src/stages.js';

test('all five stages have complete visual palettes', () => {
  assert.deepEqual(Object.keys(STAGES).sort(), ['beach', 'forest', 'path', 'rain', 'snow']);
  for (const stage of Object.values(STAGES)) {
    assert.equal(stage.sky[0].p, 0);
    assert.equal(stage.sky.at(-1).p, 1);
    assert.equal(stage.ground.length, 3);
    assert.equal(stage.lighthouse.length, 2);
  }
});
