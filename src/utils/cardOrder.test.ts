import assert from 'node:assert/strict';
import { test } from 'node:test';

import { orderItems, shuffle } from './cardOrder';

const items = [
  { id: 'a', createdAt: 2, size: 10 },
  { id: 'b', createdAt: 3, size: 5 },
  { id: 'c', createdAt: 1, size: 30 },
];
const ids = (list: { id: string }[]) => list.map((i) => i.id).join('');
const size = (i: { size: number }) => i.size;

test('newest, oldest and biggest', () => {
  assert.equal(ids(orderItems(items, 'newest', size)), 'bac');
  assert.equal(ids(orderItems(items, 'oldest', size)), 'cab');
  assert.equal(ids(orderItems(items, 'biggest', size)), 'cab');
  assert.equal(ids(orderItems(items, 'default', size)), 'abc');
});

test('random keeps every item once and never changes the original list', () => {
  const big = Array.from({ length: 500 }, (_, i) => ({ id: String(i), createdAt: i, size: i }));
  const out = orderItems(big, 'random', size);
  assert.equal(new Set(out.map((i) => i.id)).size, 500);
  assert.equal(big[0].id, '0');
  assert.notEqual(ids(out), ids(big));
});

test('shuffle is fair enough: first slot spread over all items', () => {
  const hits = new Map<number, number>();
  for (let n = 0; n < 3000; n += 1) {
    const first = shuffle([0, 1, 2])[0];
    hits.set(first, (hits.get(first) ?? 0) + 1);
  }
  for (const v of [0, 1, 2]) assert.ok((hits.get(v) ?? 0) > 800, `item ${v} first ${hits.get(v)} times`);
});
