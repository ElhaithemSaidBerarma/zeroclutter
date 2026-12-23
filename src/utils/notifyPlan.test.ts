import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  clampTime,
  ignoredInARow,
  pickMessage,
  planNotifications,
  pushRecent,
  type PlanInput,
  type Pools,
} from './notifyPlan';

const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m);
const base: PlanInput = {
  now: at(10, 8),
  time: '19:00',
  tone: 'gentle',
  todayMet: false,
  streak: 0,
  missedRun: 0,
  ignoredRun: 0,
  lastSentAt: null,
  wiltAfter: 2,
};
const show = (p: { type: string; at: Date }[]) =>
  p.map(
    (x) =>
      `${x.at.getDate()} ${String(x.at.getHours()).padStart(2, '0')}:${String(x.at.getMinutes()).padStart(2, '0')} ${x.type}`,
  );

test('quiet hours clamp the chosen time', () => {
  assert.deepEqual(clampTime('07:15'), [9, 0]);
  assert.deepEqual(clampTime('23:00'), [21, 30]);
  assert.deepEqual(clampTime('19:00'), [19, 0]);
});

test('one nudge a day, none during quiet hours', () => {
  const p = planNotifications({ ...base, time: '06:00' });
  assert.ok(p.every((x) => x.at.getHours() >= 9 && x.at.getHours() < 22));
  assert.equal(new Set(p.map((x) => x.at.getDate())).size, p.length);
});

test('never more than 3 unopened in a row: 3 daily, then one a week later', () => {
  assert.deepEqual(show(planNotifications(base)), [
    '10 19:00 nudge',
    '11 19:00 nudge',
    '12 19:00 wilt',
    '19 19:00 nudge',
  ]);
  assert.deepEqual(show(planNotifications({ ...base, ignoredRun: 2 })), ['10 19:00 nudge', '17 19:00 nudge']);
});

test('goal met today: nothing today', () => {
  const p = planNotifications({ ...base, todayMet: true });
  assert.ok(p.every((x) => x.at.getDate() !== 10));
});

test('time already passed today: starts tomorrow', () => {
  const p = planNotifications({ ...base, now: at(10, 20) });
  assert.equal(p[0].at.getDate(), 11);
});

test('streak at risk: nudge + 20:30 warning today (max 2)', () => {
  const p = planNotifications({ ...base, streak: 5 });
  assert.deepEqual(show(p).slice(0, 2), ['10 19:00 nudge', '10 20:30 risk']);
  assert.equal(p.filter((x) => x.at.getDate() === 10).length, 2);
});

test('late nudge on a risk day is replaced by the warning', () => {
  const p = planNotifications({ ...base, streak: 5, time: '21:00' });
  assert.deepEqual(
    show(p).filter((x) => x.startsWith('10 ')),
    ['10 20:30 risk'],
  );
});

test('wilting after 2 missed days, savage after 1', () => {
  const p = planNotifications({ ...base, missedRun: 2 });
  assert.equal(p[0].type, 'wilt');
  const day1 = planNotifications({ ...base, missedRun: 0 });
  assert.deepEqual(show(day1).slice(0, 3), ['10 19:00 nudge', '11 19:00 nudge', '12 19:00 wilt']);
  const savage = planNotifications({ ...base, tone: 'savage', missedRun: 1 });
  assert.equal(savage[0].type, 'wilt');
});

test('3 ignored in a row: one nudge a week after the last one', () => {
  const p = planNotifications({ ...base, ignoredRun: 3, lastSentAt: at(8, 19) });
  assert.deepEqual(show(p), ['15 19:00 nudge']);
  const old = planNotifications({ ...base, ignoredRun: 3, lastSentAt: at(1, 19) });
  assert.deepEqual(show(old), ['10 19:00 nudge']);
  assert.equal(ignoredInARow([{ opened: false }, { opened: false }, { opened: true }, { opened: false }]), 2);
});

test('messages: tone pool, fallback, no repeat of the last 5', () => {
  const pools: Pools = {
    nudge: { gentle: ['a', 'b'], cheeky: ['c'] },
    risk: { gentle: ['r'] },
    wilt: { savage: ['w'] },
  };
  assert.equal(pickMessage(pools, 'nudge', 'gentle', ['nudge.gentle.0'], () => 0)?.text, 'b');
  assert.equal(pickMessage(pools, 'wilt', 'gentle', [])?.text, 'w');
  assert.equal(pickMessage(pools, 'risk', 'gentle', ['risk.gentle.0'])?.text, 'r');
  assert.deepEqual(pushRecent(['1', '2', '3', '4'], ['5', '6']), ['2', '3', '4', '5', '6']);
});
