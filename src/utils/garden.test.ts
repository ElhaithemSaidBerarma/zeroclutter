import assert from 'node:assert/strict';
import { test } from 'node:test';

import { addDays, advance, isGoalMet, newGarden, useBonusFreeze, viewOf, weekOf, type GardenState } from './garden';

const START = '2026-12-07'; // a Monday
const begin = () => advance(newGarden(), new Set(), START, 0).state;
/** Runs the garden until `today`, goal met on the given day offsets from START. */
function run(goalOffsets: number[], todayOffset: number, perWeek = 0, from: GardenState = begin()) {
  const goals = new Set(goalOffsets.map((n) => addDays(START, n)));
  return advance(from, goals, addDays(START, todayOffset), perWeek);
}

test('goal: 50 swipes or 100 MB', () => {
  assert.equal(isGoalMet(50, 0), true);
  assert.equal(isGoalMet(49, 100 * 1024 * 1024), true);
  assert.equal(isGoalMet(49, 1000), false);
});

test('dates and weeks', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-03-29', 1), '2026-03-30');
  assert.equal(weekOf('2026-12-13'), '2026-12-07');
  assert.equal(weekOf('2026-12-07'), '2026-12-07');
});

test('each goal day grows the tree one stage', () => {
  const { state } = run([0, 1, 2], 3);
  assert.equal(state.stage, 4);
  assert.equal(state.streak, 3);
});

test('today is never missed, and counts in the view once met', () => {
  const { state } = run([], 0);
  assert.equal(state.missedRun, 0);
  assert.equal(viewOf(state, true, 1, START).stage, 2);
});

test('1 missed day: no wilting, streak kept', () => {
  const { state } = run([0, 2], 3);
  assert.equal(state.missedRun, 0);
  assert.equal(state.streak, 2);
  assert.equal(viewOf(run([0], 2).state, false, 0, addDays(START, 2)).wilting, false);
});

test('2 missed days: wilting', () => {
  const { state } = run([0], 3);
  assert.equal(state.missedRun, 2);
  assert.equal(viewOf(state, false, 0, addDays(START, 3)).wilting, true);
  assert.equal(viewOf(state, true, 0, addDays(START, 3)).wilting, false);
});

test('4 missed days: tree dries, streak resets, new seed', () => {
  const { state, events } = run([0, 1, 2], 7);
  assert.deepEqual(events, [{ kind: 'dried', date: addDays(START, 6) }]);
  assert.equal(state.stage, 1);
  assert.equal(state.streak, 0);
});

test('a weekly freeze covers one missed day automatically', () => {
  const { state } = run([0, 2], 3, 1);
  assert.deepEqual(state.frozen, [addDays(START, 1)]);
  assert.equal(state.weekUsed, 1);
  // Second miss the same week is not covered.
  const later = run([0, 2], 5, 1).state;
  assert.equal(later.missedRun, 2);
});

test('the allowance resets each Monday', () => {
  const { state } = run([0, 2, 3, 4, 5, 6, 8], 9, 1);
  assert.deepEqual(state.frozen, [addDays(START, 1), addDays(START, 7)]);
  assert.equal(state.missedRun, 0);
});

test('an ad freeze rescues a wilting tree', () => {
  const wilting = { ...run([0], 3).state, bonus: 1 };
  const saved = useBonusFreeze(wilting);
  assert.equal(saved.missedRun, 1);
  assert.equal(saved.bonus, 0);
  assert.equal(useBonusFreeze({ ...saved, bonus: 0 }).missedRun, 1);
});

test('stage 7 → planted in the grove the next day, new seed', () => {
  const six = run([0, 1, 2, 3, 4, 5], 6);
  assert.equal(six.state.stage, 7);
  assert.deepEqual(six.events, []);
  const next = run([0, 1, 2, 3, 4, 5, 6], 7);
  assert.deepEqual(next.events, [{ kind: 'grown', date: addDays(START, 5) }]);
  assert.equal(next.state.stage, 2);
  assert.equal(next.state.streak, 7);
});
