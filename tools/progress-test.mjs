// Statistics and backup merging for the practice history. Usage: npm test
import assert from 'node:assert/strict';
import {streaks, weekly, poseStats, merge, clean, day} from '../src/progress-data.js';
const r = (date, o = {}) => ({date, name: '晨间唤醒', min: 4, score: 80, kcal: 13, ...o}), now = new Date(2027, 0, 1), keys = ['star', 'treel'];

assert.deepEqual(streaks([], now), {current: 0, best: 0});
assert.deepEqual(streaks([r('2026-12-30'), r('2026-12-31'), r('2026-12-31'), r('2027-01-01')], now), {current: 3, best: 3}, 'streak crosses the new year');
assert.deepEqual(streaks([r('2026-12-30'), r('2026-12-31')], now), {current: 2, best: 2}, 'today not done yet keeps the streak');
assert.deepEqual(streaks([r('2026-12-01'), r('2026-12-02'), r('2026-12-03'), r('2026-12-29')], now), {current: 0, best: 3});

const w = weekly([r('2026-12-28'), r('2027-01-01'), r('2026-12-27', {min: 10})], 3, now);
assert.deepEqual(w.map(x => [x.from, x.min, x.count]), [['2026-12-14', 0, 0], ['2026-12-21', 10, 1], ['2026-12-28', 8, 2]], 'weeks start on Monday');

const p = poseStats([r('2026-12-01'), r('2026-12-02', {poses: [{k: 'star', s: 70, h: 20}, {k: 'treel', s: 0, h: 0}]}), r('2026-12-03', {poses: [{k: 'star', s: 90, h: 20}, {k: 'star', s: 85, h: 20}]})]);
assert.deepEqual(p, {star: {scores: [70, 90, 85], last: 85, best: 90, count: 3}}, 'old records and skipped poses are ignored');

const mine = [r('2026-12-31'), r('2027-01-01', {t: 5})], file = JSON.parse(JSON.stringify([...mine, r('2026-12-30', {t: 3, poses: [{k: 'star', s: 88, h: 20}, {k: 'evil', s: 1, h: 1}]}), {date: '2026-02-31', min: 1, score: 1}, {date: '<img>', min: 1, score: 1}, r('2026-12-29', {min: '4'}), null]));
const m = merge(mine, file, keys);
assert.equal(m.added, 1); assert.equal(m.skipped, 6);
assert.deepEqual(m.all.map(x => x.date), ['2026-12-30', '2026-12-31', '2027-01-01']); assert.equal(m.all[0].poses.length, 1);
assert.equal(merge(m.all, file, keys).added, 0, 'importing twice adds nothing');
assert.equal(merge([], m.all, keys).added, 3, 'restoring on a new phone');
assert.throws(() => merge(mine, undefined, keys)); assert.equal(clean(r('2026-12-31', {score: 1e9}), keys).score, 100); assert.equal(day(now), '2027-01-01');
console.log('OK: progress');
