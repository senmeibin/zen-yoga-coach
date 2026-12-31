// Checks that no pose, and no point on the way between two poses, looks like the crossed-arms gesture,
// and that the hand cursor moves the way a mirror would. Usage: npm test
import {POSES, REST, F, pose} from '../src/poses.js';
import {J, body} from '../src/scoring.js';
import {crossed, handPoint} from '../src/gesture-math.js';

const joints = f => { const L = []; for (const k in J) { const p = f[k === 'nose' ? 'head' : k]; L[J[k]] = {x: 1 - p[0], y: p[1]}; } return body(L, 1000, 1000); };
const mix = (a, b, t) => Object.fromEntries(Object.keys(a).filter(k => b[k]).map(k => [k, [0, 1].map(i => a[k][i] + (b[k][i] - a[k][i]) * t)]));
const all = [['站立', REST], ...Object.keys(POSES).flatMap(id => (POSES[id].sided ? ['l', 'r'] : ['']).map(s => { const p = pose(id, s); return [p.name, p.fig]; }))];
const errors = [], ok = (c, m) => { if (!c) errors.push(m); };

let n = 0;
for (const [an, a] of all) for (const [bn, b] of all) for (let t = 0; t <= 1; t += .1) { n++; ok(!crossed(joints(mix(a, b, t))), `${an} → ${bn} @${t.toFixed(1)} looks like crossed arms`); }
const prayer = F({le: [.39, .36], lw: [.49, .30], re: [.61, .36], rw: [.51, .30]});
ok(!crossed(joints(prayer)), 'hands together at the chest must not open the menu');
ok(crossed(joints(F({le: [.41, .36], lw: [.56, .25], re: [.59, .36], rw: [.44, .25]}))), 'arms crossed over the chest must be recognised');
ok(crossed(joints(F({le: [.40, .37], lw: [.54, .35], re: [.60, .37], rw: [.46, .35]}))), 'low crossed arms must be recognised');

ok(handPoint(joints(REST)) === null, 'hands down: no cursor');
for (const [s, x0] of [['l', .30], ['r', .70]]) {
  const at = (x, y) => handPoint(joints(F({[s + 'w']: [x, y]})));
  ok(at(x0, .2)?.side === s, `${s}: raised hand is found`);
  ok(at(x0 + .05, .2).x > at(x0 - .05, .2).x, `${s}: moving right on screen moves the cursor right`);
  ok(at(x0, .25).y > at(x0, .1).y, `${s}: lowering the hand moves the cursor down`);
  const xs = [0, 1].map(e => at(s === 'l' ? .40 - .32 + e * .42 : .60 - .1 + e * .42, .2).x); ok(xs[0] < .1 && xs[1] > .9, `${s}: one hand reaches both screen edges (${xs})`);
}
if (errors.length) { console.error(errors.slice(0, 20).join('\n')); process.exit(1); }
console.log(`OK: gestures (${n} pose positions checked, none opens the menu)`);
