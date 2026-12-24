import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  blurryPhotos,
  greyMatch,
  groupDuplicates,
  hammingDistance,
  parseGrey,
  pickBest,
  type ScoredPhoto,
} from './duplicates';

const H = 60 * 60 * 1000;
const photo = (id: string, hash: string, createdAt: number, extra: Partial<ScoredPhoto> = {}): ScoredPhoto => ({
  id,
  hash,
  createdAt,
  sharpness: 100,
  width: 1000,
  height: 1000,
  sizeBytes: 1000,
  ...extra,
});

test('hamming distance counts different bits', () => {
  assert.equal(hammingDistance('0000000000000000', '0000000000000000'), 0);
  assert.equal(hammingDistance('0000000000000000', 'ffffffffffffffff'), 64);
  assert.equal(hammingDistance('0000000000000001', '0000000000000003'), 1);
  assert.equal(hammingDistance('8000000000000000', '0000000000000000'), 1);
});

test('look-alikes taken close together are grouped, chains join', () => {
  const groups = groupDuplicates([
    photo('a', '0f0f0f0f0f0f0f0f', 0),
    photo('b', '0f0f0f0f0f0f0f0e', 1000), // 1 bit from a
    photo('c', '0f0f0f0f0f0f0f0c', 2000), // 1 bit from b
    photo('d', 'f0f0f0f0f0f0f0f0', 3000), // different picture
    photo('e', '0f0f0f0f0f0f0f0f', 10 * H), // same as a but 10 hours later
  ]);
  assert.deepEqual(
    groups.map((g) => g.map((p) => p.id)),
    [['a', 'b', 'c']],
  );
});

test('plain graphics with an almost empty hash are not grouped without grey copies', () => {
  assert.equal(groupDuplicates([photo('a', '0000000000000001', 0), photo('b', '0000000000000003', 1)]).length, 0);
});

// 16x16 grey copies: a dark shape on white, at a given spot.
const shape = (x0: number, y0: number, size: number, ink = 30, noise = 0) => {
  let hex = '';
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const inside = x >= x0 && x < x0 + size && y >= y0 && y < y0 + size;
      const v = Math.max(0, Math.min(255, (inside ? ink : 250) + (noise ? ((x * 7 + y * 13) % noise) - noise / 2 : 0)));
      hex += v.toString(16).padStart(2, '0');
    }
  return hex;
};

test('grey copies: two different logos on white are not duplicates', () => {
  const groups = groupDuplicates([
    photo('logo1', '0f0f0f0f0f0f0f0f', 0, { grey: shape(2, 2, 6) }),
    photo('logo2', '0f0f0f0f0f0f0f0e', 1000, { grey: shape(8, 8, 6) }),
  ]);
  assert.equal(groups.length, 0);
});

test('grey copies: the same shot with small changes is a duplicate', () => {
  const groups = groupDuplicates([
    photo('a', '0f0f0f0f0f0f0f0f', 0, { grey: shape(4, 4, 8) }),
    photo('b', '0f0f0f0f0f0f0f0e', 1000, { grey: shape(4, 4, 8, 40, 10) }),
  ]);
  assert.equal(groups.length, 1);
});

test('grey copies: blank images never match', () => {
  const blank = 'fa'.repeat(256);
  assert.equal(greyMatch(parseGrey(blank)!, parseGrey(blank)!), false);
});

test('different shapes (portrait vs landscape) are not duplicates', () => {
  const groups = groupDuplicates([
    photo('a', '0f0f0f0f0f0f0f0f', 0, { width: 3000, height: 4000 }),
    photo('b', '0f0f0f0f0f0f0f0f', 1000, { width: 4000, height: 3000 }),
  ]);
  assert.equal(groups.length, 0);
});

test('unscored photos are ignored', () => {
  assert.equal(groupDuplicates([photo('a', '', 0), photo('b', '', 1)]).length, 0);
});

test('best = sharpest, then most pixels, then biggest', () => {
  assert.equal(pickBest([photo('a', 'x', 0, { sharpness: 50 }), photo('b', 'x', 0, { sharpness: 90 })]).id, 'b');
  assert.equal(pickBest([photo('a', 'x', 0, { width: 2000 }), photo('b', 'x', 0)]).id, 'a');
  assert.equal(pickBest([photo('a', 'x', 0), photo('b', 'x', 0, { sizeBytes: 5000 })]).id, 'b');
});

test('blurry: lowest sharpness first, screenshots left out', () => {
  const list = blurryPhotos(
    [
      { ...photo('a', 'x', 0, { sharpness: 40 }), screenshot: false },
      { ...photo('b', 'x', 0, { sharpness: 10 }), screenshot: false },
      { ...photo('c', 'x', 0, { sharpness: 5 }), screenshot: true },
      { ...photo('d', 'x', 0, { sharpness: 500 }), screenshot: false },
    ],
    60,
  );
  assert.deepEqual(
    list.map((p) => p.id),
    ['b', 'a'],
  );
});
