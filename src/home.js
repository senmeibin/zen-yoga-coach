import {$,esc,cfg,store,hist,today} from './util.js';
import {POSES,CLASSES,pose} from './poses.js';
import {Mannequin} from './mannequin.js';
import {makeStage,frame} from './stage.js';
import {Coach,still} from './coach.js';
import {monday,streaks} from './progress-data.js';

let startClass=()=>{};
export const THUMB={};let hero=null,heroCoach=null,heroMove=null,heroSeq=[],heroI=0,heroAt=0,heroLast=0;
const singles=()=>Object.keys(POSES).flatMap(id=>POSES[id].sided?[[id,'l'],[id,'r']]:[[id,'']]);
const GROUPS=[['站立 · 面对镜头',p=>p.view!=='side'&&(p.at||'stand')==='stand'],['站立 · 侧身',p=>p.view==='side'&&['stand','fold'].includes(p.at)],['跪姿、支撑和俯卧',p=>['kneel','four','prone'].includes(p.at)],['坐姿和仰卧',p=>['sit','supine'].includes(p.at)]];
function makeThumbs(){
  const c=document.createElement('canvas');c.width=360;c.height=360;c.style.cssText='position:fixed;left:-9999px;width:360px;height:360px';document.body.appendChild(c);
  const st=makeStage(c,{shadows:true});st.r.setPixelRatio(1);st.r.setSize(360,360,false);st.cam.aspect=1;st.cam.updateProjectionMatrix();
  const m=new Mannequin('coach');st.sc.add(m.root);
  const low=p=>p.free&&!['stand','fold'].includes(p.at);
  const shot=(p,w,key,az)=>{still(m,p);const fl=low(p),h=fl?1.35:2.1,cy=fl?.5:.85;st.pads[0].rotation.z=p.view==='side'||p.id==='sidePlank'?Math.PI/2:0;st.cam.position.copy(frame(st.cam,w,h,0,cy,az));st.cam.lookAt(0,cy,0);st.r.render(st.sc,st.cam);THUMB[key]=c.toDataURL('image/jpeg',.85);
    for(const i of document.querySelectorAll(`img[data-k="${key}"]`))i.src=THUMB[key]};
  c.width=480;c.height=300;c.style.width='480px';c.style.height='300px';st.r.setSize(480,300,false);st.cam.aspect=1.6;st.cam.updateProjectionMatrix();
  for(const cl of CLASSES){const p=pose(...cl.cover);shot(p,2.4,'cover_'+cl.id,p.free?.25:.6)}
  // the many single poses follow a few at a time, so the page opens at once
  c.width=300;c.height=300;c.style.width=c.style.height='300px';st.r.setSize(300,300,false);st.cam.aspect=1;st.cam.updateProjectionMatrix();
  const todo=singles();const next=()=>{const t=performance.now();while(todo.length&&performance.now()-t<14){const [id,s]=todo.shift(),p=pose(id,s);shot(p,low(p)||p.view==='side'?2.05:2,p.key,p.free?(s==='r'?-.22:.22):.35)}
    if(todo.length)setTimeout(next,$('session').classList.contains('on')?400:16);else{st.r.dispose();c.remove()}};setTimeout(next,60);
}
export function renderHome(){
  const h=hist();
  const wks=today(monday(new Date()));
  $('stStreak').textContent=streaks(h).current;
  $('stWeek').textContent=Math.round(h.filter(r=>r.date>=wks).reduce((a,r)=>a+r.min,0));
  const l5=h.filter(r=>r.score!=null).slice(-5);$('stAvg').textContent=l5.length?Math.round(l5.reduce((a,r)=>a+r.score,0)/l5.length):'–';
  const rec=CLASSES[h.length%CLASSES.length];$('recName').textContent=rec.name;$('recDesc').textContent=rec.desc;$('recGo').onclick=()=>startClass(rec);
  heroSeq=rec.items.map(([id,s])=>pose(id,s));heroI=0;heroAt=0;
  $('clsList').innerHTML=CLASSES.map((c,i)=>`<button class="cl" data-c="${i}"><img alt="" src="${THUMB['cover_'+c.id]||''}"><div><b>${esc(c.name)}</b><span>${esc(c.desc)} · ${c.items.length} 个体式</span></div></button>`).join('');
  $('clsList').querySelectorAll('button').forEach(b=>b.onclick=()=>startClass(CLASSES[+b.dataset.c]));
  const all=singles();
  $('pzGrid').innerHTML=GROUPS.map(([t,f])=>`<h4>${t}</h4><div class="grid">${all.map(([id,s],i)=>{if(!f(POSES[id]))return'';const p=pose(id,s);return`<button class="pz" data-i="${i}"><img alt="" data-k="${p.key}"${THUMB[p.key]?` src="${THUMB[p.key]}"`:''}>${esc(p.name)}</button>`}).join('')}</div>`).join('');
  $('pzGrid').querySelectorAll('button').forEach(b=>{const [id,s]=all[+b.dataset.i];b.onclick=()=>startClass({id:'single',name:pose(id,s).name,items:[[id,s,30]]})});
  $('hist').innerHTML=h.length?h.slice(-3).reverse().map(r=>`<div><b>${esc(r.name)}</b><span>${esc(r.date)} · ${esc(r.min.toFixed(1))} 分钟${r.score==null?'':` · ${esc(r.score)} 分`}</span></div>`).join(''):'<div><span>还没有练习记录，从上面的推荐开始吧</span></div>';
}
// the hero coach flows through the recommended class
function heroLoop(now){
  requestAnimationFrame(heroLoop);
  if(!$('home').classList.contains('on')||document.hidden){heroLast=0;return}
  const t=now/1000,dt=heroLast?Math.min(.1,t-heroLast):0;heroLast=t;heroAt-=dt;
  if(heroAt<=0){heroAt=heroMove.go(heroSeq[heroI])+2.8;heroI=(heroI+1)%heroSeq.length}
  hero.resize();hero.tick(t);heroCoach.root.rotation.y=Math.sin(t/3.2)*.3;heroMove.update(dt);
  hero.cam.position.copy(frame(hero.cam,2.2,2.15,0,.95,0));hero.cam.lookAt(0,.95,0);hero.r.render(hero.sc,hero.cam);
}
export function initHome(onStart){
  startClass=onStart;makeThumbs();
  hero=makeStage($('heroGL'));heroCoach=new Mannequin('coach');hero.sc.add(heroCoach.root);heroMove=new Coach(heroCoach);
  renderHome();requestAnimationFrame(heroLoop);
}

/* ================= settings ================= */
$('weight').value=cfg.weight;$('voice').checked=cfg.voice;$('lite').checked=!!cfg.lite;
$('weight').onchange=()=>{cfg.weight=Math.max(30,Math.min(200,+$('weight').value||65));store.set('zc_cfg',cfg)};
$('voice').onchange=()=>{cfg.voice=$('voice').checked;store.set('zc_cfg',cfg)};
$('lite').onchange=()=>{cfg.lite=$('lite').checked;store.set('zc_cfg',cfg);$('bootP').textContent='切换省电模式，重新载入…';location.reload()};
