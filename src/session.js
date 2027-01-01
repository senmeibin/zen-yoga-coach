import * as THREE from 'three';
import {$,esc,cfg,store,hist,today,show} from './util.js';
import {pose,REST} from './poses.js';
import {body,evaluate} from './scoring.js';
import {V,Mannequin,fig3,worldP} from './mannequin.js';
import {AvatarSmoother,Palms} from './motion.js';
import {Coach,freePose,ground,restPose,still} from './coach.js';
import {makeStage,frame} from './stage.js';
import {THUMB} from './home.js';
import {KINDS,steps,readTime} from './library.js';
import {FlowMotion} from './flow-motion.js';
import {Follower,places} from './flows.js';
import {limbScores} from './limbs.js';
import {Stability} from './stability.js';
const BALANCE=new Set(KINDS.find(k=>k.id==='balance').poses);
import {goHome,initNav,redraw} from './nav.js';
import {say} from './speech.js';
import {music} from './sound.js';
import {MAX_RECORDS} from './progress-data.js';
import {loadMP,detect,drawSkeleton,cam,stopCam,flipCam,keepAwake} from './camera.js';
import {gesturesWanted,crossProgress,feedHand,moveCursor,hideCursor,carryOn,stopGestures} from './gesture.js';
import {applyTuning,debug} from './debug.js';

const PALMS=new Set(['mountain','tree','sidebend']); // front-facing poses with joined hands
const _a=V(),_b=V();
let W=1,H=1;
let stage=null,coach=null,you=null,move=null,S=null,running=false;
const camPos=V(),camLook=V();
const {damp}=THREE.MathUtils;
function ensureStage(){
  if(stage)return;stage=makeStage($('gl'),{mats:[-.82,.82]});
  coach=new Mannequin('coach');you=new Mannequin('you');
  stage.sc.add(coach.root,you.root,coach.ring,you.ring);you.pose(fig3(REST));move=new Coach(coach);
  stage.resize();stage.r.render(stage.sc,stage.cam); // compile both characters before the session starts
}
export async function startClass(cls){
  hideCursor();$('menu').classList.remove('on');
  show('session');ensureStage();$('loading').style.display='flex';$('ldBack').style.display='none';
  $('ldT').textContent='准备中…';say('准备开始',true);
  try{
    $('ldP').textContent='正在加载姿势识别模型（首次需联网）';await loadMP();
    $('ldP').textContent='正在打开摄像头';await cam();
    await keepAwake();
  }catch(e){$('ldT').textContent='启动失败';$('ldP').textContent=(e.message||e)+'。请允许摄像头权限，并用 https 网址打开本页。';$('ldBack').style.display='inline-flex';return}
  $('loading').style.display='none';
  const flow=cls.flow?new FlowMotion(coach,cls):null;if(flow)flow.base=move.base;
  S={cls,flow,limbs:null,items:flow?flow.line.moves.map(m=>({name:m.name,key:'flow_'+m.id,tip:m.tip,checks:[],from:m.from,to:m.to,sum:0,n:0})):cls.items.map(([id,s,h],i)=>({...applyTuning(pose(id,s)),hold:h,teach:cls.teach&&cls.items.findIndex(x=>x[0]===id)===i})),i:0,phase:'scan',t0:performance.now(),scanT:0,results:[],start:performance.now(),avatar:new AvatarSmoother(),palms:new Palms(),lastDet:0,score:0,snap:true,paused:null,lost:0};move.go(restPose());you.fade(0,9);
  music.start();setHud('身体扫描','','–');say('请站到画面中央，双手自然下垂，让全身进入画面',true);
  if(!running){running=true;requestAnimationFrame(loop)}
}
function setHud(name,step,score){$('pName').textContent=name;$('pStep').textContent=step;$('score').textContent=score;setRing(0);$('fill').style.width='0';$('breath').classList.remove('on')}
function setRing(v,col){const f=$('ringFg');f.style.strokeDashoffset=213.6*(1-v/100);f.style.stroke=col||'var(--ok)'}
function beginItem(i,hint=''){
  S.still=BALANCE.has(S.items[i].id)?new Stability():null;$('sway').classList.remove('on');
  const now=performance.now();S.i=i;S.phase='demo';S.t0=now;S.hold=0;S.sum=0;S.n=0;S.best=0;S.reached=false;
  const it=S.items[i];setHud(it.name,`${i+1} / ${S.items.length}`,'–');S.demo=Math.max(7,move.go(it)+3.6);
  S.lesson=it.teach?{list:steps(it),i:0,t0:now}:null;
  msg('看教练示范','var(--ink)');say(hint+(it.teach?'下面学习':'')+it.name+'。'+it.desc,true);
}
/* ---- petals leave the hands that do well: along the way when they move, now and then when they hold ---- */
const hands={};
function petals(dt){
  if(!S.lit||!dt)return;
  for(const [who,bone,limb] of [[you,'RightHandMiddle4','lArm'],[you,'LeftHandMiddle4','rArm'],...(S.phase==='flow'?[[coach,'RightHandMiddle4',null],[coach,'LeftHandMiddle4',null]]:[])]){
    if(!who.root.visible)continue;const id=who.kind+bone,h=hands[id]??={p:V(),v:V(),due:0,on:false};who.b[bone].getWorldPosition(_a);
    if(h.on){_b.subVectors(_a,h.p).divideScalar(dt);if(_b.lengthSq()<25)h.v.lerp(_b,1-Math.exp(-dt*8))}h.p.copy(_a);h.on=true;
    const good=limb?(S.lit[limb]??1)>=.8&&S.score>=75:true,sp=h.v.length();h.due+=good?dt*(sp>.12?Math.min(11,2+sp*14):S.phase==='follow'?.9:0)*(limb?1:.45):0;
    if(h.due>=1){h.due=0;stage.petal(_a,h.v)}}
}
/* ---- flowing classes: the coach's clock runs on its own, there is nothing to hold ---- */
function beginFlow(){
  const now=performance.now();S.phase='flow';S.t0=now;S.i=-1;S.follow=new Follower();S.level=null;S.said='';S.cue=0;
  setHud(S.cls.name,'','–');msg('不用停下来，跟着教练慢慢动','var(--ink)');say((gesturesWanted()?'想暂停时，双臂在胸前交叉两秒。':'')+'不用停下来，跟着教练慢慢动，慢半拍也没关系。',true);
}
const coachPlaces=()=>{const at=n=>{coach.b[n].getWorldPosition(_a);return{x:_a.x,y:_a.y}};return places({ls:at('RightArm'),rs:at('LeftArm'),le:at('RightForeArm'),re:at('LeftForeArm'),lw:at('RightHand'),rw:at('LeftHand'),lh:at('RightUpLeg'),rh:at('LeftUpLeg'),lk:at('RightLeg'),rk:at('LeftLeg'),la:at('RightFoot'),ra:at('LeftFoot')})};
const yourPlaces=g=>places(Object.fromEntries(['ls','rs','le','re','lw','rw','lh','rh','lk','rk','la','ra'].map(k=>[k,{x:-g[k].x,y:-g[k].y}])));
const LIMB_NAME={lArm:'左手',rArm:'右手',lLeg:'左腿',rLeg:'右腿',trunk:'身体'};
function flowStep(now,dt,det,newFrame,L,visible){
  const f=S.flow,t=f.time,i=f.moveAt(t);
  if(i!==S.i&&t>.5){S.i=i;const it=S.items[i];$('pName').textContent=it.name;$('pStep').textContent=`${i+1} / ${S.items.length}`;say(it.name+'。'+it.tip,true);S.tipUntil=now+6500}
  const it=S.items[Math.max(0,S.i)],b=$('breath'),br=f.breathAt(t),going=t>=f.line.moves[0].from;
  b.classList.toggle('on',going);b.textContent=br.kind==='in'?'吸气':'呼气';b.style.transform=`scale(${br.kind==='in'?1.3:1})`;
  $('fill').style.width=Math.min(100,t/f.line.end*100)+'%';
  S.log=(S.log||0)+dt;if(S.log>.09){S.log=0;S.follow.coach(t,coachPlaces())}
  if(newFrame&&visible&&going){
    const m=S.follow.score(t,yourPlaces(body(L,W,H)));
    if(m){const a=1-Math.exp(-Math.max(det,.03)*2.2);S.level??={score:m.score,...m.limbs};S.level.score+=(m.score-S.level.score)*a;for(const k in m.limbs)S.level[k]+=(m.limbs[k]-S.level[k])*a;
      S.limbs=S.level;S.score=Math.round(S.level.score);it.sum+=S.score;it.n++;const col=S.score>=75?'var(--ok)':S.score>=50?'var(--mid)':'var(--ng)';$('score').textContent=S.score;setRing(S.score,col);
      const worst=Object.keys(LIMB_NAME).sort((x,y)=>S.level[x]-S.level[y])[0],off=S.level[worst]<.5;S.offFor=off?(S.offFor||0)+det:0;
      if(now>(S.tipUntil||0)){msg(S.offFor>1.5?`看看教练的${LIMB_NAME[worst]}`:br.kind==='in'?'吸气，跟着向上或打开':'呼气，慢慢放松落下',S.offFor>1.5?'var(--ng)':'var(--ok)');if(S.offFor>3&&now-S.cue>12000){S.cue=now;say(`看看教练的${LIMB_NAME[worst]}`)}}
      else msg(it.tip,'var(--ink)')}
  }else if(!visible&&newFrame)msg('请让全身进入画面','var(--ng)');
  if(t>=f.end)finishFlow();
}
function finishFlow(){S.results=S.items.filter(x=>x.n>5).map(x=>({name:x.name,key:x.key,score:Math.round(x.sum/x.n),held:0}));endSession()}
function finishItem(){
  const it=S.items[S.i];const score=S.n?Math.round(S.sum/S.n):Math.round(S.best*.8);
  S.results.push({name:it.name,key:it.key,score:it.timed?null:score,held:Math.round(S.hold),still:S.still?.score??null}); // timed poses have no score
  if(S.i+1<S.items.length)say(S.hold>=it.hold?'完成，休息一下':'我们进入下一个',true);
  nextItem();
}
function nextItem(){if(S.i+1<S.items.length)beginItem(S.i+1);else endSession()}
function endSession(){
  if(!S)return;if(S.paused)unpause(performance.now());document.body.classList.remove('low');const s=S;S=null;debug.save();music.stop();
  $('sway').classList.remove('on');hideCursor();$('crossHint').classList.remove('on');if(gesturesWanted())carryOn();else stopCam();
  const min=(performance.now()-s.start)/60000,r=s.results;
  const sc=r.filter(x=>x.score!=null),avg=sc.length?Math.round(sc.reduce((a,x)=>a+x.score,0)/sc.length):null,kcal=Math.round(3*cfg.weight*min/60);
  if(r.length){const h=hist();h.push({t:Date.now(),date:today(),name:s.cls.name,min:+min.toFixed(1),score:avg,kcal,poses:s.flow?[]:sc.map(x=>({k:x.key,s:x.score,h:x.held,...(x.still!=null?{b:x.still}:{})}))});
    if(!store.set('zc_hist',h.slice(-MAX_RECORDS)))alert('手机存储空间不足，这次练习没有保存');
    navigator.storage?.persist?.().catch(()=>{})} // ask the browser not to clear the history on its own
  $('sumTitle').textContent=r.length?'练习完成':'练习已结束';$('sumSub').textContent=s.cls.name;
  $('sumScore').textContent=avg??'–';$('sumMin').textContent=min.toFixed(1);$('sumKcal').textContent=kcal;
  const stars=x=>x>=90?'★★★':x>=75?'★★☆':x>=60?'★☆☆':'☆☆☆';
  $('sumRows').innerHTML=r.map(x=>`<div><img alt="" src="${THUMB[x.key]||''}"><b>${esc(x.name)}</b><span class="stars">${x.score==null?'':stars(x.score)}</span><span>${x.score==null?'已完成':esc(x.score)+' 分'}${x.still==null?'':`<small>稳定度 ${x.still}</small>`}</span></div>`).join('')||'<div><span></span><span>这次没有完成任何体式</span></div>';
  $('sumAgain').onclick=()=>startClass(s.cls);
  if(r.length)say(avg==null?'练习完成，辛苦了':`练习完成，平均${avg}分，辛苦了`,true);
  show('summary');
}
// a phone standing upright sees much more height from the same spot
const TURN=()=>W>H?'；退不开就把手机竖着放':'';
/* Pausing stops every clock: demo, hold, time limit and total practice time. */
function pause(why,since){
  if(!S||S.paused)return;S.paused={why,since,back:0};$('sway').classList.remove('on');$('breath').classList.remove('on');$('crossHint').classList.remove('on');
  const away=why==='away';$('menu').classList.toggle('away',away);$('menu').classList.add('on');music.soften(true);
  $('menuP').textContent=away?'没有看到你的全身，回到画面中会自动继续':gesturesWanted()?'举起一只手移动光标，停在按钮上 1.5 秒确认':'';
  say(away?'已暂停，回到画面中会自动继续':'已暂停',true);
}
function unpause(now){
  const d=now-S.paused.since;S.t0+=d;S.start+=d;if(S.lesson)S.lesson.t0+=d;S.paused=null;S.lost=0;music.soften(false);hideCursor();$('menu').classList.remove('on');
}
const msg=(t,c)=>{$('msg').textContent=t;$('msg').style.color=c};
const C_OK=new THREE.Color('#4fae86'),C_IDLE=new THREE.Color('#e9b27a');
function place(lbl,m,show){const e=$(lbl);if(!show){e.style.display='none';return}
  _a.set(m.ring.position.x,(S.vh??2.15)*.94,0);_a.project(stage.cam);const c=$('gl');
  e.style.display='block';e.style.left=((_a.x+1)/2*c.clientWidth)+'px';e.style.top=Math.max(82,(1-_a.y)/2*c.clientHeight)+'px'}

let lastNow=0;
function loop(now){
  if(!S){running=false;return}
  requestAnimationFrame(loop);
  const dt=Math.min(.1,(now-(lastNow||now))/1000);lastNow=now;debug.drawn(dt);
  stage.resize();
  // ---- landmarks: arrive from the worker at their own pace; det = seconds since the previous one ----
  let L=S.L,det=0;const R=detect(now),newFrame=!!R;
  if(R){det=S.lastDet?Math.min(.5,(now-S.lastDet)/1000):0;S.lastDet=now;
    W=R.w;H=R.h;L=S.L=R.L;debug.detected(R.ms,now-R.t);drawSkeleton(L,W,H,S.lit);
    if(R.WL)S.avatar.push(worldP(R.WL),det);
  }
  const key=[0,11,12,23,24,25,26,27,28];
  const cur=S.phase==='scan'?null:S.items[Math.max(0,S.i)],free=!!cur?.free,floor=free&&!['stand','fold'].includes(cur.at);
  // side-on and on the floor half the body is hidden, so one clear side is enough
  const side=s=>Math.min(...[11,23,25,27].map(i=>L[i+s].visibility??1)),visible=!!L&&(free?Math.max(side(0),side(1))>.35:key.every(i=>(L[i].visibility??1)>.5));
  const narrow=stage.cam.aspect<1;
  let mode='both',az=0;

  if(newFrame){feedHand(L,W,H);
    if(!S.paused){const p=crossProgress(L,W,H,det);$('crossHint').classList.toggle('on',p>.15&&p<1);$('crossFill').style.transform=`scaleX(${p})`;if(p===1)pause('menu',now)}}
  // leaving the picture while following along pauses the class
  if((S.phase==='flow'||S.phase==='follow')&&!S.paused&&newFrame&&!cur?.timed){// bending or on the floor the body is easily half hidden: only pause when nobody is there at all
    if(visible||(free&&L))S.lost=0;else{S.lost||=now;if(now-S.lost>(free?6000:2500))pause('away',S.lost)}}

  if(S.paused){
    if(S.phase==='scan')mode='you';
    if(S.paused.why==='menu'){if(gesturesWanted())moveCursor($('menu'),dt,false)}
    else if(newFrame){S.paused.back=(visible||(free&&L))?S.paused.back+det:0;if(S.paused.back>1){unpause(now);say('欢迎回来，继续',true)}}
    if(!S)return; // the menu may have ended the class
  }else if(S.phase==='scan'){
    mode='you';
    if(S.lastDet&&W>H&&!S.tipped&&!S.scanT&&now-S.start>8000){S.tipped=true;say('如果退不开，把手机竖着放，可以拍到更高的范围',true)}
    if(!S.lastDet)msg('正在准备识别，请稍等…','var(--ink)');
    else if(!visible){S.scanT=0;msg(L?'请后退一点，让头到脚都在画面里'+TURN():'没有检测到人，请站到画面中央','var(--ng)')}
    else{const ht=Math.max(L[27].y,L[28].y)-L[0].y;
      if(ht>.92){S.scanT=0;msg('太近了，请后退一点'+TURN(),'var(--ng)')}
      else if(ht<.28){S.scanT=0;msg('太远了，请靠近一点','var(--ng)')}
      else if(newFrame){S.scanT+=det;msg(`正在扫描身体… ${Math.min(100,Math.round(S.scanT/3*100))}%`,'var(--ok)');$('fill').style.width=Math.min(100,S.scanT/3*100)+'%';
        if(S.scanT>=3){say('扫描完成',true);if(S.flow)beginFlow();else beginItem(0,gesturesWanted()?'想暂停时，双臂在胸前交叉两秒。':'')}}}
  }else if(S.phase==='flow'){flowStep(now,dt,det,newFrame,L,visible);
  }else if(S.phase==='demo'){
    if(S.lesson){ // one point at a time: move on when it has been read out, then count down
      const l=S.lesson,u=(now-l.t0)/1000,need=readTime(l.list[l.i])+(l.i?0:1.5),talking=cfg.voice&&window.speechSynthesis?.speaking;S.demo=(now-S.t0)/1000+99;
      if(u>need*1.45||(u>need*(cfg.voice?.7:1)&&!talking)){if(++l.i<l.list.length){l.t0=now;say(l.list[l.i],true)}else{S.lesson=null;S.t0=now-7000;S.demo=10.2}}}
    mode='coach';const t=(now-S.t0)/1000;az=S.lesson?Math.sin(t/4.5)*.5:Math.sin(t/S.demo*Math.PI*2)*.5;
    msg(S.lesson?S.lesson.list[S.lesson.i]:t<S.demo-3.2?S.items[S.i].desc:`准备，${Math.ceil(S.demo-t)}`,'var(--ink)');
    if(t>=S.demo){S.phase='follow';S.t0=now;say(cur.timed?'开始，跟着教练放松，这个动作不打分':'开始，跟着教练做',true)}
  }else if(S.phase==='follow'&&cur.timed){
    S.hold+=dt;const left=Math.max(0,Math.ceil(cur.hold-S.hold));msg(`跟着呼吸放松 · 还剩 ${left} 秒`,'var(--ok)');$('score').textContent='–';
    const b=$('breath'),ph=(S.hold%8)<4;b.classList.add('on');b.textContent=ph?'吸气':'呼气';b.style.transform=`scale(${ph?1.3:1})`;$('fill').style.width=Math.min(100,S.hold/cur.hold*100)+'%';
    if(!debug.locked()&&S.hold>=cur.hold)finishItem();
  }else if(S.phase==='follow'&&newFrame){
    const it=S.items[S.i],t=(now-S.t0)/1000;
    if(!visible){const m=free?(L?'看不太清，请调整一下位置或角度':'正在重新找你，请保持动作'):'请让全身进入画面';msg(m,'var(--ng)');if(!free||now-S.lost>3000)say(m);$('breath').classList.remove('on')}
    else{
      const g=body(L,W,H),{score,hint,parts}=evaluate(g,it.checks);S.limbs=limbScores(parts,g);
      if(S.still){const now=S.still.push(g,det,score>=75);$('sway').classList.toggle('on',score>=75);$('swayDot').style.transform=`translate(${Math.max(-26,Math.min(26,S.still.dx*230))}px,${Math.max(-26,Math.min(26,S.still.dy*230))}px)`;$('swayDot').className=now>=75?'':now>=45?'mid':'off'}S.best=Math.max(S.best,score);S.score=score;
      const col=score>=75?'var(--ok)':score>=50?'var(--mid)':'var(--ng)';$('score').textContent=score;setRing(score,col);
      if(score>=75){
        S.hold+=det;S.sum+=score;S.n++;
        if(!S.reached){S.reached=true;say('很好，保持住，跟着呼吸',true)}
        const left=Math.max(0,Math.ceil(it.hold-S.hold));msg(hint&&(score<90||Math.min(...Object.values(S.limbs))<.55)?`保持 ${left} 秒 · ${hint}`:`很好，保持 ${left} 秒`,'var(--ok)');
        const b=$('breath'),ph=(S.hold%8)<4;b.classList.add('on');b.textContent=ph?'吸气':'呼气';b.style.transform=`scale(${ph?1.3:1})`;
      }else{$('breath').classList.remove('on');$('sway').classList.remove('on');msg(hint||'调整姿势','var(--ng)');if(t>2.5)say(hint)}
      $('fill').style.width=Math.min(100,S.hold/it.hold*100)+'%';
      if(!debug.locked()&&(S.hold>=it.hold||t>75))finishItem();
    }
  }
  if(!S)return;
  if(newFrame)debug.frame({phase:S.paused?'pause':S.phase,item:S.items[Math.max(0,S.i)],L,visible,g:L&&body(L,W,H)});
  // ---- 3D ----
  // both people keep their place on the deck; the camera glides between them
  const wide=free&&(cur.view==='side'||floor)||cur?.id==='sidePlank',low=document.body.classList.toggle('low',wide&&S.phase!=='scan'),gap=S.gap=damp(S.gap??.82,wide?1.08:narrow?.55:.82,2,dt),holding=$('breath').classList.contains('on');
  move.base.x=-gap;you.root.position.x=gap;stage.pads[0].position.x=-gap;stage.pads[1].position.x=gap;for(const p of stage.pads)p.rotation.z=damp(p.rotation.z,wide?Math.PI/2:0,2.5,dt);
  if(S.phase==='flow')S.flow.update(S.paused?0:dt);else move.update(dt,holding?((S.hold%8)<4?1:0):null);
  const lit=!S.paused&&visible&&!cur?.timed&&['follow','flow'].includes(S.phase)?S.limbs:null;you.highlight(lit,dt,now/1000);S.lit=lit;you.tint(lit?C_OK:C_IDLE,dt);
  // folded up in a resting pose the joints cannot be made out: show the coach's shape in place of a wrong guess
  const guide=!!cur?.timed&&S.phase==='follow';if(guide&&newFrame)S.sure=damp(S.sure??0,L&&evaluate(body(L,W,H),cur.checks).score>=70?1:0,3,Math.max(det,.03));
  const P=S.avatar.update(dt);S.outline=guide&&!(P&&S.sure>.5);
  if(S.outline){you.root.position.set(0,0,0);still(you,cur);you.root.position.x+=gap;you.tint(C_IDLE,dt)}
  else if(P){const ask=!!cur&&!!(cur.o?.palms||PALMS.has(cur.id)),meet=free&&!ask?0:S.palms.update(P,dt,ask); // from the side, hands on the floor look joined too
    if(free){you.root.position.y=0;freePose(you,P,{},meet);you.root.position.set(gap,0,0);ground(you)}else you.pose(P,dt,meet);}
  you.fade(S.outline?.5:P&&mode!=='coach'?.86:0,dt);$('lblYou').textContent=S.outline?'你（示意）':'你';
  coach.ring.position.x=-gap;you.ring.position.x=gap;
  const h=S.vh=damp(S.vh??2.15,floor?(cur.at==='four'||cur.at==='kneel'?1.75:1.45):2.15,2,dt),cy=h*.43;
  const w=mode==='both'?(wide?4.1:narrow?2.8:3.7):wide?2.3:2.1,cx=mode==='coach'?-gap:mode==='you'?gap:0;
  frame(stage.cam,w,h,cx,cy,az,_b);_a.set(cx,cy,0);
  if(S.snap){camPos.copy(_b);camLook.copy(_a);S.snap=false}
  else for(const k of ['x','y','z']){camPos[k]=damp(camPos[k],_b[k],2.6,dt);camLook[k]=damp(camLook[k],_a[k],2.6,dt)}
  stage.cam.position.copy(camPos);stage.cam.lookAt(camLook);stage.tick(now/1000);petals(dt);stage.drift(dt);
  stage.r.render(stage.sc,stage.cam);
  place('lblCoach',coach,coach.root.visible);place('lblYou',you,you.root.visible);
}

/* ================= controls ================= */
$('bPause').onclick=()=>pause('menu',performance.now());
$('mGo').onclick=()=>{if(S?.paused){unpause(performance.now());say('继续',true)}};
$('mSkip').onclick=()=>{if(S?.paused){unpause(performance.now());if(S.phase==='flow'){skipMove();return}if(S.phase==='demo')nextItem();else $('bSkip').click()}}; // in the demo, leave the pose out entirely
$('mEnd').onclick=()=>endSession();
function skipMove(){const n=S.items[S.i<0?0:S.i+1];if(n&&S.i>=0)S.flow.seek(n.from);else if(S.i<0)S.flow.seek(S.items[0].from);else finishFlow()}
$('bSkip').onclick=()=>{if(!S)return;if(S.phase==='flow'){skipMove();return}if(S.phase==='scan'&&S.flow){beginFlow();return}if(S.phase==='scan')beginItem(0);else if(S.phase==='demo'){S.phase='follow';S.t0=performance.now()}else finishItem()};
$('bEnd').onclick=()=>endSession();
$('bFlip').onclick=async()=>{try{await flipCam()}catch(e){}};
$('ldBack').onclick=()=>{S=null;stopGestures();redraw()};
$('sumHome').onclick=goHome;
initNav(()=>{if(S)pause('menu',performance.now());else $('ldBack').click()});
document.addEventListener('visibilitychange',async()=>{if(document.visibilityState==='visible'&&S)await keepAwake()});
