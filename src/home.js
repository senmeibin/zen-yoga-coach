import {$,esc,cfg,store,hist,today} from './util.js';
import {POSES,CLASSES,REST,pose} from './poses.js';
import {Mannequin,fig3} from './mannequin.js';
import {makeStage,frame} from './stage.js';
import {CoachMotion} from './motion.js';

let startClass=()=>{};
export const THUMB={};let hero=null,heroCoach=null,heroMove=null,heroSeq=[],heroI=0,heroAt=0,heroLast=0;
function makeThumbs(){
  const c=document.createElement('canvas');c.width=360;c.height=360;c.style.cssText='position:fixed;left:-9999px;width:360px;height:360px';document.body.appendChild(c);
  const st=makeStage(c,{shadows:true});st.r.setPixelRatio(1);st.r.setSize(360,360,false);st.cam.aspect=1;st.cam.updateProjectionMatrix();
  const m=new Mannequin('coach');st.sc.add(m.root);
  const shot=(P,w,h,key,az=.35)=>{m.root.position.set(0,0,0);m.pose(P);st.cam.position.copy(frame(st.cam,w,h,0,.85,az));st.cam.lookAt(0,.85,0);st.r.render(st.sc,st.cam);THUMB[key]=c.toDataURL('image/jpeg',.85)};
  for(const id in POSES)for(const s of POSES[id].sided?['l','r']:['']){const p=pose(id,s);shot(fig3(p.fig),2,2.1,p.key)}
  // course covers 16:10
  c.width=480;c.height=300;c.style.width='480px';c.style.height='300px';st.r.setSize(480,300,false);st.cam.aspect=1.6;st.cam.updateProjectionMatrix();
  for(const cl of CLASSES){const p=pose(...cl.cover);shot(fig3(p.fig),2.4,2.1,'cover_'+cl.id,.6)}
  st.r.dispose();c.remove();
}
export function renderHome(){
  const h=hist();
  const days=new Set(h.map(r=>r.date));let st=0;const d=new Date();if(!days.has(today(d)))d.setDate(d.getDate()-1);
  while(days.has(today(d))){st++;d.setDate(d.getDate()-1)}
  const wk=new Date();wk.setDate(wk.getDate()-((wk.getDay()+6)%7));const wks=today(wk);
  $('stStreak').textContent=st;
  $('stWeek').textContent=Math.round(h.filter(r=>r.date>=wks).reduce((a,r)=>a+r.min,0));
  const l5=h.slice(-5);$('stAvg').textContent=l5.length?Math.round(l5.reduce((a,r)=>a+r.score,0)/l5.length):'–';
  const rec=CLASSES[h.length%3];$('recName').textContent=rec.name;$('recDesc').textContent=rec.desc;$('recGo').onclick=()=>startClass(rec);
  heroSeq=rec.items.map(([id,s])=>fig3(pose(id,s).fig));heroI=0;heroAt=0;
  $('clsList').innerHTML=CLASSES.map((c,i)=>`<button class="cl" data-c="${i}"><img alt="" src="${THUMB['cover_'+c.id]||''}"><div><b>${esc(c.name)}</b><span>${esc(c.desc)} · ${c.items.length} 个体式</span></div></button>`).join('');
  $('clsList').querySelectorAll('button').forEach(b=>b.onclick=()=>startClass(CLASSES[+b.dataset.c]));
  const singles=Object.keys(POSES).flatMap(id=>POSES[id].sided?[[id,'l'],[id,'r']]:[[id,'']]);
  $('pzGrid').innerHTML=singles.map(([id,s],i)=>{const p=pose(id,s);return`<button class="pz" data-i="${i}"><img alt="" src="${THUMB[p.key]||''}">${esc(p.name)}</button>`}).join('');
  $('pzGrid').querySelectorAll('button').forEach(b=>{const [id,s]=singles[+b.dataset.i];b.onclick=()=>startClass({id:'single',name:pose(id,s).name,items:[[id,s,30]]})});
  $('hist').innerHTML=h.length?h.slice(-8).reverse().map(r=>`<div><b>${esc(r.name)}</b><span>${esc(r.date)} · ${esc(r.min.toFixed(1))} 分钟 · ${esc(r.score)} 分</span></div>`).join(''):'<div><span>还没有练习记录，从上面的推荐开始吧</span></div>';
}
// the hero coach flows through the recommended class
function heroLoop(now){
  requestAnimationFrame(heroLoop);
  if(!$('home').classList.contains('on')||document.hidden){heroLast=0;return}
  const t=now/1000,dt=heroLast?Math.min(.1,t-heroLast):0;heroLast=t;heroAt-=dt;
  if(heroAt<=0){heroMove.go(heroSeq[heroI]);heroI=(heroI+1)%heroSeq.length;heroAt=5.5}
  hero.resize();hero.tick(t);heroCoach.root.rotation.y=Math.sin(t/3.2)*.3;heroMove.update(dt);
  hero.cam.position.copy(frame(hero.cam,2.2,2.15,0,.95,0));hero.cam.lookAt(0,.95,0);hero.r.render(hero.sc,hero.cam);
}
export function initHome(onStart){
  startClass=onStart;makeThumbs();
  hero=makeStage($('heroGL'));heroCoach=new Mannequin('coach');hero.sc.add(heroCoach.root);heroMove=new CoachMotion(heroCoach,fig3(REST));
  renderHome();requestAnimationFrame(heroLoop);
}

/* ================= settings ================= */
$('weight').value=cfg.weight;$('voice').checked=cfg.voice;$('lite').checked=!!cfg.lite;
$('weight').onchange=()=>{cfg.weight=Math.max(30,Math.min(200,+$('weight').value||65));store.set('zc_cfg',cfg)};
$('voice').onchange=()=>{cfg.voice=$('voice').checked;store.set('zc_cfg',cfg)};
$('lite').onchange=()=>{cfg.lite=$('lite').checked;store.set('zc_cfg',cfg);$('bootP').textContent='切换省电模式，重新载入…';location.reload()};
