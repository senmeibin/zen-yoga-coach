// Replays joint values measured on a real person (phone upright, front camera, 2026-12-31) through the rules:
// what they did well must score well, and standing upright must not pass as a side bend. Usage: npm test
import {pose} from '../src/poses.js';
import {evaluate} from '../src/scoring.js';

const up = {nose: {y: 1}, lw: {y: 0}, rw: {y: 0}, ls: {y: 2}, rs: {y: 2}}; // hands above the head
const lean = a => ({tilt: a, tiltL: a, tiltR: -a});
const cases = [ // name, pose, side, measured values, lowest and highest acceptable score
  ['上举山式 中位数', 'mountain', '', {lKnee: 175, rKnee: 176.2, lElb: 150.7, rElb: 157.3, stance: .86, ...lean(-.9)}, 90, 100],
  ['星式 中位数', 'star', '', {stance: 1.8, lKnee: 175.6, rKnee: 177.4, lArm: 112.9, rArm: 111.4, lElb: 168.9, rElb: 172.2}, 90, 100],
  ['左侧弯 中位数', 'sidebend', 'l', {lKnee: 176.9, rKnee: 176.4, stance: .59, ...lean(11)}, 90, 100],
  ['右侧弯 中位数', 'sidebend', 'r', {lKnee: 173.2, rKnee: 176.2, stance: .64, ...lean(-8.6)}, 85, 99],
  ['站直不弯（左）', 'sidebend', 'l', {lKnee: 177, rKnee: 177, stance: .6, ...lean(0)}, 0, 74],
  ['站直不弯（右）', 'sidebend', 'r', {lKnee: 177, rKnee: 177, stance: .6, ...lean(0)}, 0, 74],
  ['星式 双脚并拢', 'star', '', {stance: .9, lKnee: 177, rKnee: 177, lArm: 113, rArm: 113, lElb: 172, rElb: 172}, 0, 74],
];
let bad = 0;
for (const [name, id, side, g, lo, hi] of cases) {
  const {score, hint} = evaluate({...up, ...g}, pose(id, side).checks), ok = score >= lo && score <= hi; if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'BAD ', name, score, `(${lo}–${hi})`, hint || '');
}
if (bad) process.exit(1);
console.log('OK: real measurements');
