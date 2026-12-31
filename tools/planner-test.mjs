// Planned classes and the stillness score. Usage: npm test
import {plan, LEVELS, FOCUS, level} from '../src/planner.js';
import {POSES} from '../src/poses.js';
import {minutes} from '../src/library.js';
import {Stability} from '../src/stability.js';
const errors = [], ok = (c, m) => { if (!c) errors.push(m); };
const floor = id => !['stand', 'fold', undefined].includes(POSES[id].at); let n = 0, off = 0;
for (const min of [5, 10, 15, 20, 30]) for (let lv = 0; lv < 3; lv++) for (const focus in FOCUS) for (let seed = 1; seed < 6; seed++) {
  const c = plan({min, lv, focus, seed}), t = minutes(c, true), who = `${c.name} ${LEVELS[lv]} #${seed}`; n++; off = Math.max(off, Math.abs(t - min) / min);
  ok(t >= min * .8 && t <= min * 1.12, `${who}: ${t.toFixed(1)} min`);
  ok(c.items.every(([id, s, h]) => POSES[id] && (POSES[id].sided ? /[lr]/.test(s) : s === '') && h >= 5), `${who}: bad item`);
  ok(c.items.every(([id]) => level(id) <= lv + 1), `${who}: too hard`); ok(c.items.at(-1)[0] === 'savasana', `${who}: ends at rest`);
  c.items.forEach(([id, s], i) => { if (s === 'l') ok(c.items[i + 1]?.[0] === id && c.items[i + 1][1] === 'r', `${who}: ${id} needs both sides`); });
  let down = false; for (const [id] of c.items) { if (floor(id)) down = true; else ok(!down, `${who}: ${id} stands up again`); }
}
ok(plan({seed: 1}).items.join() !== plan({seed: 2}).items.join(), 'another seed gives another class'); ok(plan({seed: 7}).items.join() === plan({seed: 7}).items.join(), 'same seed, same class');
{ const skip = ['mountain', 'downDog', 'plank', 'savasana', 'tree']; for (let seed = 1; seed < 20; seed++) ok(!plan({min: 20, lv: 2, seed, skip}).items.some(i => skip.includes(i[0])), 'skipped pose came back'); }
{ const c = f => { let k = 0, a = 0; for (let seed = 1; seed < 12; seed++) for (const [id] of plan({min: 15, lv: 1, focus: f, seed}).items) { a++; if (['plank', 'forearmPlank', 'boat', 'table', 'birdDog', 'chair', 'crescent', 'kneeLift', 'locust', 'legRaise'].includes(id)) k++; } return k / a; }; ok(c('core') > c('neck') * 1.5, `focus changes the class: ${c('core')} ${c('neck')}`); }
// stillness: camera noise alone must still count as steady
const stand = (sway, noise, hz = .7) => { const s = new Stability(); let r = 1; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647 - .5; for (let t = 0; t < 20; t += .06) { const x = sway * Math.sin(2 * Math.PI * hz * t), p = (a, b) => ({x: 500 + a * 100 + x * 100 + rnd() * noise * 200, y: b * 100 + rnd() * noise * 200}); s.push({ls: p(.35, 1), rs: p(-.35, 1), lh: p(.2, 2), rh: p(-.2, 2), la: {x: 500 + rnd() * noise * 200, y: 380}, ra: {x: 540, y: 300}}, .06, t > 2); } return s.score; };
const still = stand(0, .02), little = stand(.04, .02), wobble = stand(.12, .02), drift = stand(.1, .02, .03);
ok(still > 90, `still ${still}`); ok(little < still && little > 60, `little ${little}`); ok(wobble < 40, `wobble ${wobble}`); ok(drift > 75, `drift ${drift}`);
if (errors.length) { console.error([...new Set(errors)].slice(0, 25).join('\n'), errors.length); process.exit(1); }
console.log(`OK: planner (${n} classes, at most ${(off * 100).toFixed(0)}% off the chosen time; stillness ${still}/${little}/${wobble}, drifting ${drift})`);
