import assert from 'node:assert/strict';
import { test } from 'node:test';

import { MAX_WEEDS, weedSpot, weedsFor } from './weeds';

test('weeds grow with new photos and stop at the max', () => {
  assert.equal(weedsFor(0), 0);
  assert.equal(weedsFor(1), 1);
  assert.equal(weedsFor(10), 1);
  assert.equal(weedsFor(11), 2);
  assert.equal(weedsFor(10_000), MAX_WEEDS);
});

test('weeds sit on the lower half of the circle', () => {
  for (let i = 0; i < 5; i++) {
    const { top } = weedSpot(i, 5, 176, 0);
    assert.ok(top >= 88, `weed ${i} at ${top}`);
  }
});
