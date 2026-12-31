// Every pose belongs to one category and has its three tips; every class and tutorial is well formed. Usage: npm test
import {POSES} from '../src/poses.js';
import {KINDS, TIPS, TUTORIALS, COURSES, lessons, minutes} from '../src/library.js';
const errors = [], ok = (c, m) => { if (!c) errors.push(m); };
for (const id in POSES) { ok(KINDS.filter(k => k.poses.includes(id)).length === 1, `${id}: must be in exactly one category`); ok(TIPS[id]?.length === 3, `${id}: needs three tips`); }
for (const id in TIPS) ok(POSES[id], `tips for unknown pose ${id}`);
for (const k of KINDS) for (const id of k.poses) ok(POSES[id], `${k.id}: unknown pose ${id}`);
const ids = new Set();
for (const c of [...TUTORIALS, ...COURSES]) {
  ok(!ids.has(c.id), `duplicate id ${c.id}`); ids.add(c.id);
  for (const [id, s, h] of [...c.items, [...c.cover, 1]]) ok(POSES[id] && (POSES[id].sided ? /^[lr]$/.test(s) : s === '') && h > 0, `${c.name}: bad item ${id} ${s}`);
}
for (const t of TUTORIALS) ok(lessons(t).length >= 4, `${t.name}: a tutorial covers several poses`);
// voices: a soft female one on every system, never a male or novelty voice when there is a choice
import {choose} from '../src/voices.js';
const pick = (list, want) => { const all = list.map(([name, lang = 'zh-CN']) => ({name, lang, voiceURI: name})); const got = choose(all, null)?.name; ok(got === want, `voice: ${got} instead of ${want}`); };
pick([['Eddy (中文（中国大陆）)'], ['Grandpa (中文（中国大陆）)'], ['婷婷'], ['Meijia', 'zh-TW'], ['Google 普通话（中国大陆）'], ['Google 國語（臺灣）', 'zh-TW']], '婷婷');
pick([['Tingting'], ['Lilian (Premium)'], ['Yue (Premium)'], ['Han (Premium)']], 'Lilian (Premium)');
pick([['Microsoft Kangkang - Chinese (Simplified, PRC)'], ['Microsoft Huihui - Chinese (Simplified, PRC)'], ['Microsoft Yunxi Online (Natural)'], ['Microsoft Xiaoxiao Online (Natural)']], 'Microsoft Xiaoxiao Online (Natural)');
pick([['Chinese China', 'zh_CN'], ['Chinese Taiwan', 'zh_TW'], ['English', 'en_US']], 'Chinese China');
ok(choose([{name: 'Samantha', lang: 'en-US'}], null) === null, 'voice: nothing Chinese means the system default');
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`OK: library (${[...TUTORIALS, ...COURSES].map(c => c.name + minutes(c)).join(' ')} min)`);
