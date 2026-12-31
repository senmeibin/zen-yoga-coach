// Replays joint values measured on a real person (phone upright, front camera, 2026-12-31) through the rules:
// what they did well must score well, and standing upright must not pass as a side bend. Usage: npm test
import {pose} from '../src/poses.js';
import {evaluate} from '../src/scoring.js';

// hands above the head, and (for the tree) a foot above the other knee
const up = {nose: {y: 1}, lw: {y: 0}, rw: {y: 0}, ls: {y: 2}, rs: {y: 2}, lh: {y: 3}, rh: {y: 3}, la: {y: 4}, ra: {y: 4}, lk: {y: 5}, rk: {y: 5}, sh: 1};
const legs = 177, T = {lElb: 175, rElb: 175}, reach = s => ({[s + 'w']: {y: 4}}); // lower hand below the hip
const lean = a => ({tilt: a, tiltL: a, tiltR: -a});
const cases = [ // name, pose, side, measured values, lowest and highest acceptable score
  ['上举山式 中位数', 'mountain', '', {lKnee: 175, rKnee: 176.2, lElb: 150.7, rElb: 157.3, stance: .86, ...lean(-.9)}, 90, 100],
  ['星式 中位数', 'star', '', {stance: 1.8, lKnee: 175.6, rKnee: 177.4, lArm: 112.9, rArm: 111.4, lElb: 168.9, rElb: 172.2}, 90, 100],
  ['左侧弯 中位数', 'sidebend', 'l', {lKnee: 176.9, rKnee: 176.4, stance: .59, ...lean(11)}, 90, 100],
  ['右侧弯 中位数', 'sidebend', 'r', {lKnee: 173.2, rKnee: 176.2, stance: .64, ...lean(-8.6)}, 85, 99],
  ['站直不弯（左）', 'sidebend', 'l', {lKnee: 177, rKnee: 177, stance: .6, ...lean(0)}, 0, 74],
  ['站直不弯（右）', 'sidebend', 'r', {lKnee: 177, rKnee: 177, stance: .6, ...lean(0)}, 0, 74],
  ['星式 双脚并拢', 'star', '', {stance: .9, lKnee: 177, rKnee: 177, lArm: 113, rArm: 113, lElb: 172, rElb: 172}, 0, 74],
  ['树式（左）中位数', 'tree', 'l', {rKnee: 177.3, lKnee: 84, ...lean(-6.2)}, 90, 100],
  ['树式（右）中位数', 'tree', 'r', {lKnee: 176.3, rKnee: 91.5, ...lean(3)}, 90, 100],
  ['战士二式（左）中位数', 'warrior2', 'l', {stance: 2.35, lKnee: 119.2, rKnee: 174.5, lArm: 86.7, rArm: 83.9, lElb: 174, rElb: 175.8, ...lean(.9)}, 90, 100],
  ['战士二式（右）中位数', 'warrior2', 'r', {stance: 2.75, rKnee: 108.7, lKnee: 174.5, lArm: 90.5, rArm: 95, lElb: 176, rElb: 178, ...lean(-3.5)}, 90, 100],
  ['女神式 中位数', 'goddess', '', {stance: 2.28, lKnee: 129.8, rKnee: 136.7, lArm: 71.3, rArm: 73.2, lElb: 62.8, rElb: 68.3}, 90, 100],
  ['三角式（左）中位数', 'triangle', 'l', {stance: 3.58, lKnee: 178.8, rKnee: 173.4, ...lean(28.5), ...reach('l')}, 88, 99],
  ['三角式（右）中位数', 'triangle', 'r', {stance: 3.97, lKnee: 175, rKnee: 178, ...lean(-29), ...reach('r')}, 88, 99],
  // half-hearted versions must not count as holding the pose (75)
  ['战士二式 不屈膝', 'warrior2', 'l', {stance: 2.6, lKnee: legs, rKnee: legs, lArm: 90, rArm: 90, ...T, ...lean(0)}, 0, 74],
  ['女神式 不下蹲', 'goddess', '', {stance: 2.6, lKnee: legs, rKnee: legs, lArm: 90, rArm: 90, lElb: 90, rElb: 90}, 0, 74],
  ['三角式 几乎不侧倾', 'triangle', 'l', {stance: 3, lKnee: legs, rKnee: legs, ...lean(8), ...reach('l')}, 0, 74],
  ['树式 双脚着地', 'tree', 'l', {lKnee: legs, rKnee: legs, ...lean(0), la: {y: 9}, ra: {y: 9}}, 0, 74],
];
let bad = 0;
for (const [name, id, side, g, lo, hi] of cases) {
  const {score, hint} = evaluate({...up, ...g}, pose(id, side).checks), ok = score >= lo && score <= hi; if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'BAD ', name, score, `(${lo}–${hi})`, hint || '');
}
if (bad) process.exit(1);
console.log('OK: real measurements');
