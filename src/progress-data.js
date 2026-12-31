// Practice history: what a record looks like, statistics, and merging a backup. Pure, tested by tools/progress-test.mjs.
// record: {t: end time ms, date: 'YYYY-MM-DD', name, min, score (null: only timed poses), kcal, poses?: [{k: pose key, s: score, h: seconds held, b?: stillness 0-100, balance poses}]}
// Records from before 2027 have no t and no poses.
export const MAX_RECORDS=3000,MIN_HELD=5; // a pose counts once it was held this long
export const day=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const parse=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const shift=(d,n)=>{const r=new Date(d);r.setDate(r.getDate()+n);return r};
export const monday=d=>shift(d,-((d.getDay()+6)%7));

export function streaks(h,now=new Date()){
  const days=new Set(h.map(r=>r.date));let cur=0,d=days.has(day(now))?now:shift(now,-1);while(days.has(day(d))){cur++;d=shift(d,-1)}
  let best=0;for(const s of days){if(days.has(day(shift(parse(s),-1))))continue;let n=0,e=parse(s);while(days.has(day(e))){n++;e=shift(e,1)}best=Math.max(best,n)}
  return{current:cur,best};
}
export function weekly(h,n=8,now=new Date()){
  return Array.from({length:n},(_,i)=>{const a=shift(monday(now),(i-n+1)*7),from=day(a),to=day(shift(a,6)),rs=h.filter(r=>r.date>=from&&r.date<=to);
    return{from,to,min:rs.reduce((x,r)=>x+r.min,0),count:rs.length}});
}
export function byDay(h){const m={};for(const r of h)(m[r.date]??=[]).push(r);return m}
export function poseStats(h){
  const m={},still={};for(const r of h)for(const p of r.poses||[]){if(p.h<MIN_HELD)continue;if(p.s!=null)(m[p.k]??=[]).push(p.s);if(p.b!=null)(still[p.k]??=[]).push(p.b)}
  return Object.fromEntries(Object.entries(m).map(([k,s])=>[k,{scores:s,last:s.at(-1),best:Math.max(...s),count:s.length,...(still[k]?{still:still[k]}:{})}]));
}

const num=(v,a,b)=>typeof v==='number'&&Number.isFinite(v)?Math.min(b,Math.max(a,v)):null;
// Accepts only well-formed records: a backup file can come from anywhere.
export function clean(r,keys){
  if(!r||typeof r!=='object'||typeof r.date!=='string'||!/^\d{4}-\d\d-\d\d$/.test(r.date)||day(parse(r.date))!==r.date)return null;
  const min=num(r.min,0,600),score=r.score===null?null:num(r.score,0,100);if(min==null||score==null&&r.score!==null)return null;
  const o={date:r.date,name:String(r.name??'练习').slice(0,40),min,score,kcal:num(r.kcal,0,9999)??0},t=num(r.t,0,4e12);if(t)o.t=t;
  if(Array.isArray(r.poses))o.poses=r.poses.slice(0,60).filter(p=>p&&keys.includes(p.k)&&num(p.s,0,100)!=null).map(p=>({k:p.k,s:num(p.s,0,100),h:num(p.h,0,3600)??0,...(num(p.b,0,100)!=null?{b:num(p.b,0,100)}:{})}));
  return o;
}
const id=r=>r.t?'t'+r.t:[r.date,r.name,r.min,r.score].join('|');
export function merge(mine,theirs,keys){
  if(!Array.isArray(theirs))throw Error('不是有效的备份文件');
  const seen=new Set(mine.map(id)),added=[];for(const x of theirs){const r=clean(x,keys);if(r&&!seen.has(id(r))){seen.add(id(r));added.push(r)}}
  const all=[...mine,...added].map((r,i)=>[r,i]).sort(([a,i],[b,j])=>a.date<b.date?-1:a.date>b.date?1:(a.t||0)-(b.t||0)||i-j).map(x=>x[0]);
  return{all:all.slice(-MAX_RECORDS),added:added.length,skipped:theirs.length-added.length};
}
