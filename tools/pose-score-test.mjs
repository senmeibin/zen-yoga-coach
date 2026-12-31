// Feeds each pose's coach figure into the scorer as fake landmarks and prints a
// cross-score matrix. Diagonal (pose scored against itself) should be >= 90.
// Usage: npm test
import {POSES, REST, pose} from '../src/poses.js';
import {J, METRICS, body, evaluate} from '../src/scoring.js';

// fig is mirror-view (person's left at small x); raw camera image has it at large x
const toL = f => {
  const L = Array.from({length: 33}, () => ({x: .5, y: .5, visibility: 1}));
  for (const k in J) { const p = f[k === 'nose' ? 'head' : k]; L[J[k]] = {x: 1 - p[0], y: p[1], visibility: 1}; }
  return L;
};
const all = Object.keys(POSES).flatMap(id => (POSES[id].sided ? ['l', 'r'] : ['']).map(s => pose(id, s)));
let fail = 0;
for (const p of all) {
  const g = body(toL(p.fig), 1000, 1000);
  for (const c of p.checks) if (c.m && !(c.m in METRICS && Number.isFinite(g[c.m]))) { fail++; console.error(`${p.name}: unknown metric ${c.m}`); }
  const row = all.map(q => evaluate(g, q.checks).score), self = row[all.indexOf(p)];
  if (self < 90) { fail++; console.error(`${p.name}: ${self} against its own figure`); }
  // just standing there must not pass as the pose
  const idle = evaluate(body(toL(REST), 1000, 1000), p.checks).score;
  if (p.id !== 'stand' && !p.timed && idle >= 75) { fail++; console.error(`${p.name}: standing still scores ${idle}`); }
  if (p.free) console.log(p.name.padEnd(10, '　'), String(self).padStart(3), ' standing', String(idle).padStart(3)); else console.log(p.name.padEnd(10, '　'), String(self).padStart(3), ' | ', row.slice(0, 11).map(v => String(v).padStart(3)).join(' '));
}
if (fail) { console.error(`\n${fail} problem(s): a pose scores < 90 against its own figure, or a rule is broken`); process.exit(1); }
console.log('\nOK: every pose scores >= 90 against its own figure');
