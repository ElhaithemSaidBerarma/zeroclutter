// Run with: npm test (node's test runner through tsx; no test library needed).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { squarify } from './treemap';

const area = (r: { width: number; height: number }) => r.width * r.height;

test('blocks fill the rectangle exactly, proportional to values', () => {
  const rects = squarify(
    [6, 6, 4, 3, 2, 2, 1].map((v, i) => ({ value: v, data: i })),
    600,
    400,
  );
  const total = rects.reduce((s, r) => s + area(r), 0);
  assert.ok(Math.abs(total - 600 * 400) < 1e-6);
  for (const r of rects) assert.ok(Math.abs(area(r) - (r.value / 24) * 600 * 400) < 1e-6);
});

test('blocks stay inside and never overlap', () => {
  const rects = squarify(
    Array.from({ length: 50 }, (_, i) => ({ value: (i % 7) + 1, data: i })),
    320,
    220,
  );
  for (const r of rects) {
    assert.ok(r.x >= -1e-9 && r.y >= -1e-9 && r.x + r.width <= 320 + 1e-6 && r.y + r.height <= 220 + 1e-6);
  }
  for (let i = 0; i < rects.length; i++)
    for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i];
      const b = rects[j];
      const ox = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
      assert.ok(ox <= 1e-6 || oy <= 1e-6, `blocks ${i} and ${j} overlap`);
    }
});

test('the paper example gives squarish blocks', () => {
  const rects = squarify(
    [6, 6, 4, 3, 2, 2, 1].map((v) => ({ value: v, data: v })),
    6,
    4,
  );
  const worst = Math.max(...rects.map((r) => Math.max(r.width / r.height, r.height / r.width)));
  assert.ok(worst < 3, `worst aspect ${worst}`);
});

test('zero values and empty input are handled', () => {
  assert.deepEqual(squarify([], 100, 100), []);
  assert.equal(
    squarify(
      [
        { value: 0, data: 'a' },
        { value: 5, data: 'b' },
      ],
      100,
      100,
    ).length,
    1,
  );
});

test('2,000 blocks lay out fast', () => {
  const items = Array.from({ length: 2000 }, (_, i) => ({ value: 1 + ((i * 7919) % 1000), data: i }));
  const t0 = performance.now();
  const rects = squarify(items, 360, 240);
  assert.equal(rects.length, 2000);
  assert.ok(performance.now() - t0 < 200);
});
