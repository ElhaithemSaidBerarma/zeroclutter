import assert from 'node:assert/strict';
import { test } from 'node:test';

import { blurryPhotos, groupDuplicates, hammingDistance, pickBest, type ScoredPhoto } from './duplicates';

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
    photo('a', '00000000000000ff', 0),
    photo('b', '00000000000001ff', 1000), // 1 bit from a
    photo('c', '00000000000003ff', 2000), // 1 bit from b
    photo('d', 'ffffffff00000000', 3000), // different picture
    photo('e', '00000000000000ff', 10 * H), // same as a but 10 hours later
  ]);
  assert.deepEqual(
    groups.map((g) => g.map((p) => p.id)),
    [['a', 'b', 'c']],
  );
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
