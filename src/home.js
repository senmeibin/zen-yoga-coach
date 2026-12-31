import {$,esc,cfg,store,hist,today} from './util.js';
import {POSES,pose} from './poses.js';
import {COURSES,KINDS,TIPS,TUTORIALS,kindOf,lessons,minutes} from './library.js';
import {back,go,page,redraw} from './nav.js';
import {Mannequin} from './mannequin.js';
import {makeStage,frame} from './stage.js';
import {Coach,still} from './coach.js';
import {monday,streaks} from './progress-data.js';

let startClass=()=>{};
export const THUMB={};let hero=null,heroCoach=null,heroMove=null,heroSeq=[],heroI=0,heroAt=0,heroLast=0;
const singles=()=>Object.keys(POSES).flatMap(id=>POSES[id].sided?[[id,'l'],[id,'r']]:[[id,'']]);
function makeThumbs(){
  const c=document.createElement('canvas');c.width=360;c.height=360;c.style.cssText='position:fixed;left:-9999px;width:360px;height:360px';document.body.appendChild(c);
  const st=makeStage(c,{shadows:true});st.r.setPixelRatio(1);st.r.setSize(360,360,false);st.cam.aspect=1;st.cam.updateProjectionMatrix();
  const m=new Mannequin('coach');st.sc.add(m.root);
  const low=p=>p.free&&!['stand','fold'].includes(p.at);
  const shot=(p,w,key,az)=>{still(m,p);const fl=low(p),h=fl?1.35:2.1,cy=fl?.5:.85;st.pads[0].rotation.z=p.view==='side'||p.id==='sidePlank'?Math.PI/2:0;st.cam.position.copy(frame(st.cam,w,h,0,cy,az));st.cam.lookAt(0,cy,0);st.r.render(st.sc,st.cam);THUMB[key]=c.toDataURL('image/jpeg',.85);
    for(const i of document.querySelectorAll(`img[data-k="${key}"]`))i.src=THUMB[key]};
    // a few at a time, so the page opens at once; the pictures on the home page come first
  c.width=300;c.height=300;c.style.width=c.style.height='300px';st.r.setSize(300,300,false);st.cam.aspect=1;st.cam.updateProjectionMatrix();
  const first=KINDS.map(k=>k.cover),todo=singles().sort((a,b)=>first.includes(b.join(''))-first.includes(a.join('')));const next=()=>{const t=performance.now();while(todo.length&&performance.now()-t<14){const [id,s]=todo.shift(),p=pose(id,s);shot(p,low(p)||p.view==='side'?2.05:2,p.key,p.free?(s==='r'?-.22:.22):.35)}
    if(todo.length)setTimeout(next,$('session').classList.contains('on')?400:16);else{st.r.dispose();c.remove()}};setTimeout(next,60);
}
export function renderHome(){
  const h=hist();
  const wks=today(monday(new Date()));
  $('stStreak').textContent=streaks(h).current;
  $('stWeek').textContent=Math.round(h.filter(r=>r.date>=wks).reduce((a,r)=>a+r.min,0));
  const l5=h.filter(r=>r.score!=null).slice(-5);$('stAvg').textContent=l5.length?Math.round(l5.reduce((a,r)=>a+r.score,0)/l5.length):'–';
  const rec=h.length?COURSES[(h.length-1)%COURSES.length]:TUTORIALS[0];$('recName').textContent=rec.name;$('recDesc').textContent=`${rec.desc} · 约 ${minutes(rec)} 分钟`;$('recGo').onclick=()=>startClass(rec);
  heroSeq=rec.items.map(([id,s])=>pose(id,s));heroI=0;heroAt=0;
}

/* ================= pages: categories, lists, details ================= */
const pic=k=>`<img alt="" data-k="${k}"${THUMB[k]?` src="${THUMB[k]}"`:''}>`;
const keyOf=([id,s])=>id+s,firstKey=id=>id+(POSES[id].sided?'l':'');
function cards(el,list){ // [{key,title,note,open,wide}]
  el.innerHTML=list.map((x,i)=>`<button class="${x.wide?'cl row':'pz'}" data-i="${i}">${pic(x.key)}<div><b>${esc(x.title)}</b>${x.note?`<span>${esc(x.note)}</span>`:''}</div></button>`).join('');
  el.querySelectorAll('button').forEach(b=>b.onclick=list[+b.dataset.i].open);
}
const classCard=c=>({key:keyOf(c.cover),title:c.name,note:`${lessons(c).length} 个动作 · 约 ${minutes(c)} 分钟`,wide:true,open:()=>go('class',c.id)});
const LISTS={tutorials:['教程','逐个讲清要领和常见错误，再带你跟练',TUTORIALS],courses:['课程','不讲解，直接跟着连贯地练',COURSES]};
function drawTiles(){cards($('tiles'),[
  {key:keyOf(TUTORIALS[0].cover),title:'教程',note:`${TUTORIALS.length} 套，先学后练`,open:()=>go('list','tutorials')},
  {key:keyOf(COURSES[4].cover),title:'课程',note:`${COURSES.length} 节，直接跟练`,open:()=>go('list','courses')}]);
  cards($('kinds'),KINDS.map(k=>({key:k.cover,title:k.name,note:`${k.poses.length} 个 · ${k.desc}`,open:()=>go('list',k.id)})))}
function drawList(id){
  const L=LISTS[id],k=KINDS.find(x=>x.id===id);$('lsT').textContent=L?L[0]:k.name;$('lsD').textContent=L?L[1]:k.desc;$('lsBody').className=L?'cls':'grid';
  cards($('lsBody'),L?L[2].map(classCard):k.poses.map(p=>({key:firstKey(p),title:POSES[p].name,note:POSES[p].timed?'放松，不打分':POSES[p].sided?'左右两侧':'',open:()=>go('pose',p)})));return'list';
}
function drawClass(id){
  const c=[...TUTORIALS,...COURSES].find(x=>x.id===id),ls=lessons(c);$('dtT').textContent=c.name;$('dtPic').innerHTML=pic(keyOf(c.cover));
  $('dtD').textContent=c.desc;$('dtMeta').textContent=`${c.teach?'教程':'课程'} · ${ls.length} 个动作 · 约 ${minutes(c)} 分钟`;
  $('dtGo').innerHTML='<button>开始</button>';$('dtGo').firstChild.onclick=()=>startClass(c);$('dtTips').innerHTML='';$('dtH').textContent='包含的动作';
  $('dtBody').hidden=$('dtH').hidden=false;cards($('dtBody'),ls.map((p,i)=>({key:keyOf(c.items.find(x=>x[0]===p)),title:`${i+1}. ${POSES[p].name}`,note:POSES[p].sided?'左右两侧':'',open:()=>go('pose',p)})));return'detail';
}
function drawPose(id){
  const p=POSES[id],sides=p.sided?['l','r']:[''],hold=p.timed?40:30,run=(name,items,teach)=>()=>startClass({id:'single',name,teach,items});
  $('dtT').textContent=p.name;$('dtPic').innerHTML=sides.map(s=>pic(id+s)).join('');$('dtD').textContent=p.desc(sides[0]).replace(/^身体转向.侧，侧面对着镜头。/,'');
  $('dtMeta').textContent=[kindOf(id).name,p.view==='side'?'侧面对着镜头':'正面对着镜头',p.timed?'只计时，不打分':''].filter(Boolean).join(' · ');
  const B=[['先学后练',run(p.name,sides.map(s=>[id,s,20]),true)],...(p.sided?[['两侧直接练',run(p.name,sides.map(s=>[id,s,hold]))],['只练左侧',run(pose(id,'l').name,[[id,'l',hold]])],['只练右侧',run(pose(id,'r').name,[[id,'r',hold]])]]:[['直接练',run(p.name,[[id,'',hold]])]])];
  $('dtGo').innerHTML=B.map(([t],i)=>`<button class="${i?'sec':''}">${t}</button>`).join('');$('dtGo').querySelectorAll('button').forEach((b,i)=>b.onclick=B[i][1]);
  $('dtTips').innerHTML=TIPS[id].map((t,i)=>`<li><b>${i<2?'要点':'注意'}</b>${esc(t)}</li>`).join('');$('dtBody').hidden=$('dtH').hidden=true;return'detail';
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
  page('home',()=>{renderHome();drawTiles();return'home'});page('list',drawList);page('class',drawClass);page('pose',drawPose);page('settings',()=>'settings');
  $('goSettings').onclick=()=>go('settings');document.querySelectorAll('.goBack').forEach(b=>b.onclick=back);
  redraw();requestAnimationFrame(heroLoop);
}

/* ================= settings ================= */
$('weight').value=cfg.weight;$('voice').checked=cfg.voice;$('lite').checked=!!cfg.lite;
$('weight').onchange=()=>{cfg.weight=Math.max(30,Math.min(200,+$('weight').value||65));store.set('zc_cfg',cfg)};
$('voice').onchange=()=>{cfg.voice=$('voice').checked;store.set('zc_cfg',cfg)};
$('lite').onchange=()=>{cfg.lite=$('lite').checked;store.set('zc_cfg',cfg);$('bootP').textContent='切换省电模式，重新载入…';location.reload()};
