import assert from 'node:assert/strict';
import { test } from 'node:test';

import { BIG_FILE_MIN, chooseSmart, type SmartInput } from './smartNotify';

const base: SmartInput = {
  today: '2026-12-24',
  weekday: 4,
  treeGrownSince: false,
  storageUsedShare: 0.5,
  newScreenshots7d: 0,
  biggestUndecidedVideo: 0,
  freedThisWeek: 0,
  lastUsed: {},
};

test('nothing to say: null', () => assert.equal(chooseSmart(base), null));

test('priority: grown, storage, junk, big file, weekly', () => {
  const all = {
    ...base,
    weekday: 0,
    treeGrownSince: true,
    storageUsedShare: 0.95,
    newScreenshots7d: 30,
    biggestUndecidedVideo: BIG_FILE_MIN,
    freedThisWeek: 1,
  };
  assert.equal(chooseSmart(all)?.type, 'grown');
  assert.deepEqual(chooseSmart({ ...all, treeGrownSince: false }), { type: 'storage', n: 95 });
  assert.deepEqual(chooseSmart({ ...all, treeGrownSince: false, storageUsedShare: 0.5 }), { type: 'junk', n: 30 });
  assert.equal(chooseSmart({ ...base, biggestUndecidedVideo: BIG_FILE_MIN })?.type, 'bigFile');
  assert.equal(chooseSmart({ ...base, weekday: 0, freedThisWeek: 5 })?.type, 'weekly');
  assert.equal(chooseSmart({ ...base, weekday: 3, freedThisWeek: 5 }), null);
});

test('same type at most once a week', () => {
  const junk = { ...base, newScreenshots7d: 20 };
  assert.equal(chooseSmart({ ...junk, lastUsed: { junk: '2026-12-20' } }), null);
  assert.equal(chooseSmart({ ...junk, lastUsed: { junk: '2026-12-17' } })?.type, 'junk');
});
