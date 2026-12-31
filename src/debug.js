// Debug panel: live metric / sub-score per rule, on-device threshold tuning, and export of what was measured.
import {$,cfg,store} from './util.js';
import {METRICS,evaluate} from './scoring.js';
import {cv,view} from './camera.js';

/* Tuning is stored per pose and rule index, together with the default it replaced:
   when the default in poses.js changes, the old override is ignored. Both sides of a pose share it. */
let tune=store.get('zc_tune',{});
const base=new WeakMap(); // rule → its default {t,tol}
export function applyTuning(p){
  p.checks.forEach((c,i)=>{if(c.b)return;base.set(c,{t:c.t,tol:c.tol});
    const o=tune[p.id]?.[i];if(o&&o.base.t===c.t&&o.base.tol===c.tol){c.t=o.t;if(c.tol!=null)c.tol=o.tol}});
  return p;
}
const isTuned=c=>{const b=base.get(c);return!!b&&(b.t!==c.t||b.tol!==c.tol)};
function saveTune(p,i){
  const c=p.checks[i];tune[p.id]??={};
  if(isTuned(c))tune[p.id][i]={rule:label(c),t:c.t,tol:c.tol,base:base.get(c)};else delete tune[p.id][i];
  if(!Object.keys(tune[p.id]).length)delete tune[p.id];
  store.set('zc_tune',tune);
}
const label=c=>c.b?c.hint:METRICS[c.m];

/* Values measured during "follow", so you can stand at the mat and read them afterwards. */
const MAX=3000;
let samples=store.get('zc_dbg',{});
const push=(a,v)=>{a.push(v);if(a.length>MAX)a.shift()};
function record(p,res){
  const s=samples[p.key]??={name:p.name,score:[],rules:p.checks.map(()=>[]),labels:p.checks.map(c=>({rule:label(c),op:c.op}))};
  push(s.score,res.score);res.parts.forEach((x,i)=>push(s.rules[i],x.v==null?x.sub:+x.v.toFixed(2)));
}
const pct=(a,q)=>{const s=[...a].sort((x,y)=>x-y);return s[Math.round((s.length-1)*q)]};
const summary=a=>({p10:pct(a,.1),median:pct(a,.5),p90:pct(a,.9)});
async function exportData(){
  const out={date:new Date().toISOString(),ua:navigator.userAgent,speed:store.get('zc_perf',null),camera:`${view} ${cv.width}×${cv.height}`,tuning:tune,measured:{}};
  for(const k in samples){const s=samples[k];if(!s.score.length)continue;
    out.measured[k]={name:s.name,frames:s.score.length,score:summary(s.score),rules:s.rules.map((a,i)=>({i,...(s.labels?.[i]||{}),...summary(a)}))}}
  const text=JSON.stringify(out,null,1);
  try{await navigator.clipboard.writeText(text);alert('调试数据已复制，可以粘贴发送')}catch(e){prompt('请手动复制调试数据',text)}
}

let item=null,rows=[],lastDraw=0,lastT=0,fps=0,ms=0,lag=0,draw=0;
const on=()=>!!cfg.debug;
const num=(c,v)=>c.op?v.toFixed(2):String(Math.round(v));
function build(p){
  item=p;const box=$('dbgRows');box.textContent='';
  rows=p.checks.map((c,i)=>{
    const el=document.createElement('div');el.className='dbgR';
    const cell=(tag,text='')=>{const n=document.createElement(tag);n.textContent=text;el.append(n);return n};
    cell('span',label(c)+(c.w>1?` ×${c.w}`:''));
    const r={el,c,val:cell('b'),steps:[]};
    const stepper=(k,pre,step)=>{const w=cell('div');w.className='stp';const t=document.createElement('span');
      const btn=(s,d)=>{const b=document.createElement('button');b.textContent=s;b.setAttribute('aria-label',`${label(c)} ${pre}${s}`);
        b.onclick=()=>{c[k]=Math.max(k==='tol'?0:-180,+(c[k]+d).toFixed(2));saveTune(p,i);sync(r)};return b};
      w.append(btn('−',-step),t,btn('＋',step));r.steps.push(()=>t.textContent=pre+(c.op?c[k].toFixed(1):c[k]))};
    if(c.b){cell('span');cell('span')}
    else if(c.op){stepper('t',c.op,.1);cell('span')}
    else{stepper('t','',c.m.startsWith('tilt')?1:2);stepper('tol','±',1)}
    r.sub=cell('i');sync(r);box.append(el);return r});
}
function sync(r){r.steps.forEach(f=>f());r.el.classList.toggle('tuned',isTuned(r.c))}

export const debug={
  locked:()=>on()&&$('dbgLock').checked,
  detected(t,d){ms=ms?ms*.9+t*.1:t;lag=lag?lag*.9+d*.1:d},
  drawn(dt){if(dt)draw=draw?draw*.97+dt*.03:dt},
  // once per camera frame
  frame({phase,item:p,L,visible,g}){
    if(!on())return;
    const now=performance.now();if(lastT)fps=fps*.9+100/Math.max(1,now-lastT);lastT=now;
    if(p!==item)build(p);
    const res=g?evaluate(g,p.checks):null;
    if(phase==='follow'&&visible&&res)record(p,res);
    if(now-lastDraw<150)return;lastDraw=now;
    const vis=L?Math.min(...[0,11,12,23,24,25,26,27,28].map(i=>L[i].visibility??1)):0;
    const ht=L?Math.max(L[27].y,L[28].y)-L[0].y:0;
    $('dbgInfo').textContent=`${{scan:'扫描',demo:'示范',follow:'跟练',pause:'暂停'}[phase]} · 识别 ${ms.toFixed(0)}ms / ${fps.toFixed(0)}fps · 延迟 ${Math.round(lag)}ms · 画面 ${draw?Math.round(1/draw):0}fps · 可见度 ${vis.toFixed(2)} · 身高占比 ${ht.toFixed(2)} · 总分 ${res?res.score:'–'} · ${view} ${cv.width}×${cv.height}`;
    rows.forEach((r,i)=>{const x=res?.parts[i];
      r.val.textContent=!x?'–':x.v==null?(x.sub?'✓':'✗'):num(x.c,x.v);
      r.sub.textContent=x?Math.round(x.sub*100):'–';r.sub.style.color=!x?'':x.sub>=1?'var(--ok)':x.sub>=.5?'var(--mid)':'var(--ng)'});
  },
  save(){lastT=0;if(on()){store.set('zc_dbg',samples);store.set('zc_perf',{detectMs:Math.round(ms),detectFps:Math.round(fps),delayMs:Math.round(lag),drawFps:draw?Math.round(1/draw):0})}},
};

function syncPanel(){$('debugPanel').classList.toggle('on',on());$('dbgExportHome').style.display=on()?'':'none'}
export function initDebug(){
  if(new URLSearchParams(location.search).has('debug')){cfg.debug=true;store.set('zc_cfg',cfg)}
  $('debug').checked=on();syncPanel();
  $('debug').onchange=()=>{cfg.debug=$('debug').checked;store.set('zc_cfg',cfg);syncPanel()};
  $('dbgMin').onclick=()=>{$('dbgMin').textContent=$('debugPanel').classList.toggle('min')?'调试':'收起'};
  $('dbgExport').onclick=$('dbgExportHome').onclick=exportData;
  $('dbgReset').onclick=()=>{if(!confirm('清除所有已调整的阈值和测量数据？'))return;
    tune={};samples={};store.set('zc_tune',tune);store.set('zc_dbg',samples);
    for(const r of rows){const b=base.get(r.c);if(b){r.c.t=b.t;if(r.c.tol!=null)r.c.tol=b.tol}sync(r)}};
}
