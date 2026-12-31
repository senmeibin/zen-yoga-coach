// Flow classes: valid keys, and a follower score that forgives being late but not standing still. Usage: npm test
import {FLOWS, MOVES, single, timeline, places, compare, Follower, flowMinutes} from '../src/flows.js';
import {POSES} from '../src/poses.js';
import {limbScores, LIMBS} from '../src/limbs.js';
import {body, evaluate} from '../src/scoring.js';
import {pose} from '../src/poses.js';
import {landmarks} from '../src/poses-more.js';
const errors = [], ok = (c, m) => { if (!c) errors.push(m); };
for (const id in MOVES) for (const k of MOVES[id].keys) {
  ok(k.sec >= 1.5 && /^(in|out)$/.test(k.breath), `${id}: bad key`);
  if (k.fig) ok(POSES[k.fig[0]] && !POSES[k.fig[0]].free, `${id}: ${k.fig[0]} is not a standing front pose`);
  else for (const h of [k.l, k.r]) ok(Math.hypot(...h) <= 1.02 && Math.hypot(...h) > .4, `${id}: hand out of reach ${h} ${Math.hypot(...h).toFixed(2)}`);
}
for (const c of FLOWS) { const t = timeline(c); ok(t.keys.every((k, i) => !i || Math.abs(k.from - t.keys[i - 1].at) < 1e-9), `${c.name}: gap in time`); }
// a stick figure whose arms circle, followed late, badly and not at all
const at = t => { const a = t * .8, j = {ls: [-.35, 1], rs: [.35, 1], lh: [-.2, 0], rh: [.2, 0], lk: [-.25, -.9], rk: [.25, -.9], la: [-.3, -1.8], ra: [.3, -1.8]}; for (const [s, d] of [['l', -1], ['r', 1]]) { j[s + 'e'] = [d * (.35 + .55 * Math.sin(a)), 1 - .55 * Math.cos(a)]; j[s + 'w'] = [d * (.35 + 1.1 * Math.sin(a)), 1 - 1.1 * Math.cos(a)]; } return places(Object.fromEntries(Object.entries(j).map(([k, [x, y]]) => [k, {x, y}]))); };
const follow = you => { const f = new Follower(); let s = 0, n = 0; for (let t = 0; t < 16; t += .1) { f.coach(t, at(t)); if (t > 2) { s += f.score(t, you(t)).score; n++; } } return s / n; };
const exact = follow(at), late = follow(t => at(t - .8)), still = follow(() => at(0)), wrong = follow(t => at(t + 4));
ok(exact > 97, `exact ${exact}`); ok(late > 93, `0.8 s late ${late}`); ok(still < 65, `standing still ${still}`); ok(wrong < 65, `out of step ${wrong}`);
// every rule of every pose points at a limb, and an arm that hangs down is reported as an arm
for (const id in POSES) { const p = pose(id, POSES[id].sided ? 'l' : ''), g = body(landmarks(p.fig), 1000, 1000), e = evaluate(g, p.checks); for (const x of e.parts) ok(Object.keys(limbScores([x], g)).length && Object.keys(limbScores([x], g)).every(k => LIMBS.includes(k)), `${id}: rule ${x.c.m || x.c.hint} has no limb`); }
{ const p = pose('warrior2', 'l'), fig = {...p.fig, le: [.38, .42], lw: [.37, .56]}, g = body(landmarks(fig), 1000, 1000), l = limbScores(evaluate(g, p.checks).parts, g); ok(l.lArm < .3 && l.rArm > .9 && l.lLeg > .9, `left arm down: ${JSON.stringify(l)}`); }
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`OK: flows (${FLOWS.map(c => c.name + ' ' + flowMinutes(c) + ' min').join(', ')}; exact ${exact.toFixed(0)}, late ${late.toFixed(0)}, still ${still.toFixed(0)}, out of step ${wrong.toFixed(0)})`);
