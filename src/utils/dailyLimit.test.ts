import assert from 'node:assert/strict';
import { test } from 'node:test';

import { addBonus, addUsed, deletesLeft, forToday, localDay, mergeLimit } from './dailyLimit';

test('a new day starts with 150 deletes', () => {
  assert.equal(deletesLeft(forToday(null, '2026-12-23')), 150);
});

test('deletes count down and never go below zero', () => {
  let s = forToday(null, '2026-12-23');
  s = addUsed(s, 100);
  assert.equal(deletesLeft(s), 50);
  s = addUsed(s, 80);
  assert.equal(deletesLeft(s), 0);
});

test('a rewarded ad adds 150 for today only', () => {
  let s = addUsed(forToday(null, '2026-12-23'), 150);
  s = addBonus(s);
  assert.equal(deletesLeft(s), 150);
  assert.equal(deletesLeft(forToday(s, '2026-12-24')), 150);
  assert.equal(forToday(s, '2026-12-24').bonus, 0);
});

test('the day follows local time', () => {
  assert.equal(localDay(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
  assert.equal(localDay(new Date(2026, 0, 6, 0, 0)), '2026-01-06');
});

test('reinstall: the hidden copy keeps today’s count', () => {
  const fresh = forToday(null, '2026-12-23');
  const saved = { day: '2026-12-23', used: 150, bonus: 0 };
  assert.equal(deletesLeft(mergeLimit(fresh, saved)), 0);
  assert.equal(deletesLeft(mergeLimit(fresh, { ...saved, day: '2026-12-22' })), 150);
  assert.equal(deletesLeft(mergeLimit(fresh, null)), 150);
});
