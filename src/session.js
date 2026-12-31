import * as THREE from 'three';
import {$,esc,cfg,store,hist,today,show} from './util.js';
import {pose,REST} from './poses.js';
import {body,evaluate} from './scoring.js';
import {V,Mannequin,fig3,worldP,lerpP} from './mannequin.js';
import {makeStage,frame} from './stage.js';
import {THUMB,renderHome} from './home.js';
import {say} from './speech.js';
import {vid,cv,ctx,MP,lm,du,loadMP,cam,stopCam,flipCam,keepAwake} from './camera.js';
import {applyTuning,debug} from './debug.js';

const _a=V(),_b=V();
let W=1,H=1;
let stage=null,coach=null,you=null,S=null,running=false;
const camPos=V(),camLook=new THREE.Vector3(0,.9,0);
function ensureStage(){
  if(stage)return;stage=makeStage($('gl'));
  coach=new Mannequin('coach');you=new Mannequin('you');
  stage.sc.add(coach.root,you.root,coach.ring,you.ring);coach.pose(fig3(REST));you.pose(fig3(REST));
}
export async function startClass(cls){
  show('session');ensureStage();$('loading').style.display='flex';$('ldBack').style.display='none';
  $('ldT').textContent='准备中…';say('准备开始',true);
  try{
    $('ldP').textContent='正在加载姿势识别模型（首次需联网）';await loadMP();
    $('ldP').textContent='正在打开摄像头';await cam();
    await keepAwake();
  }catch(e){$('ldT').textContent='启动失败';$('ldP').textContent=(e.message||e)+'。请允许摄像头权限，并用 https 网址打开本页。';$('ldBack').style.display='inline-flex';return}
  $('loading').style.display='none';
  S={cls,items:cls.items.map(([id,s,h])=>({...applyTuning(pose(id,s)),hold:h})),i:0,phase:'scan',t0:performance.now(),scanT:0,results:[],start:performance.now(),youP:null,coachFrom:fig3(REST),coachTo:fig3(REST),coachT0:0,score:0,snap:true};
  setHud('身体扫描','','–');say('请站到画面中央，双手自然下垂，让全身进入画面',true);
  if(!running){running=true;requestAnimationFrame(loop)}
}
function setHud(name,step,score){$('pName').textContent=name;$('pStep').textContent=step;$('score').textContent=score;setRing(0);$('fill').style.width='0';$('breath').classList.remove('on')}
function setRing(v,col){const f=$('ringFg');f.style.strokeDashoffset=213.6*(1-v/100);f.style.stroke=col||'var(--ok)'}
function coachTo(P,now){S.coachFrom=coach.P?Object.fromEntries(Object.entries(coach.P).map(([k,v])=>[k,v.clone()])):fig3(REST);S.coachTo=P;S.coachT0=now}
function beginItem(i){
  const now=performance.now();S.i=i;S.phase='demo';S.t0=now;S.hold=0;S.sum=0;S.n=0;S.best=0;S.reached=false;
  const it=S.items[i];setHud(it.name,`${i+1} / ${S.items.length}`,'–');coachTo(fig3(it.fig),now);
  msg('看教练示范','var(--ink)');say(it.name+'。'+it.desc,true);
}
function finishItem(){
  const it=S.items[S.i];const score=S.n?Math.round(S.sum/S.n):Math.round(S.best*.8);
  S.results.push({name:it.name,key:it.key,score});
  if(S.i+1<S.items.length){say(S.hold>=it.hold?'完成，休息一下':'我们进入下一个',true);beginItem(S.i+1)}else endSession();
}
function endSession(){
  if(!S)return;const s=S;S=null;stopCam();debug.save();
  const min=(performance.now()-s.start)/60000,r=s.results;
  const avg=r.length?Math.round(r.reduce((a,x)=>a+x.score,0)/r.length):0,kcal=Math.round(3*cfg.weight*min/60);
  if(r.length){const h=hist();h.push({date:today(),name:s.cls.name,min:+min.toFixed(1),score:avg,kcal});store.set('zc_hist',h.slice(-200))}
  $('sumTitle').textContent=r.length?'练习完成':'练习已结束';$('sumSub').textContent=s.cls.name;
  $('sumScore').textContent=r.length?avg:'–';$('sumMin').textContent=min.toFixed(1);$('sumKcal').textContent=kcal;
  const stars=x=>x>=90?'★★★':x>=75?'★★☆':x>=60?'★☆☆':'☆☆☆';
  $('sumRows').innerHTML=r.map(x=>`<div><img alt="" src="${THUMB[x.key]||''}"><b>${esc(x.name)}</b><span class="stars">${stars(x.score)}</span><span>${esc(x.score)} 分</span></div>`).join('')||'<div><span></span><span>这次没有完成任何体式</span></div>';
  $('sumAgain').onclick=()=>startClass(s.cls);
  if(r.length)say(`练习完成，平均${avg}分，辛苦了`,true);
  renderHome();show('summary');
}
const msg=(t,c)=>{$('msg').textContent=t;$('msg').style.color=c};
const C_OK=new THREE.Color('#9af0c4'),C_MID=new THREE.Color('#ffd36e'),C_NG=new THREE.Color('#ff9a70'),C_IDLE=new THREE.Color('#ffb45c');
function place(lbl,m,show){const e=$(lbl);if(!show){e.style.display='none';return}
  _a.copy(m.root.position);_a.y+=1.95;_a.project(stage.cam);const c=$('gl');
  e.style.display='block';e.style.left=((_a.x+1)/2*c.clientWidth)+'px';e.style.top=((1-_a.y)/2*c.clientHeight)+'px'}

let lastVT=-1,lastNow=0;
function loop(now){
  if(!S){running=false;return}
  requestAnimationFrame(loop);
  const dt=Math.min(.1,(now-(lastNow||now))/1000);lastNow=now;
  stage.resize();
  // ---- landmarks (only on new video frames) ----
  let L=S.L,newFrame=false;
  if(vid.readyState>=2&&vid.currentTime!==lastVT){lastVT=vid.currentTime;newFrame=true;
    if(cv.width!==vid.videoWidth){cv.width=vid.videoWidth;cv.height=vid.videoHeight}W=vid.videoWidth;H=vid.videoHeight;
    const d0=performance.now(),r=lm.detectForVideo(vid,now);debug.detected(performance.now()-d0);L=S.L=r.landmarks?.[0]||null;
    const WL=r.worldLandmarks?.[0];
    if(WL){const P=worldP(WL);if(!S.youP)S.youP=P;else for(const k in P)S.youP[k].lerp(P[k],.45)}
    ctx.clearRect(0,0,cv.width,cv.height);
    if(L){du.drawConnectors(L,MP.PoseLandmarker.POSE_CONNECTIONS,{color:'#6fe3a8',lineWidth:4});du.drawLandmarks(L.slice(11),{color:'#ffd36e',radius:3})}
  }
  const key=[0,11,12,23,24,25,26,27,28];
  const visible=L&&key.every(i=>(L[i].visibility??1)>.5);
  const narrow=stage.cam.aspect<1;
  let mode='both',az=0;

  if(S.phase==='scan'){
    mode='you';
    if(!visible){S.scanT=0;msg(L?'请后退一点，让头到脚都在画面里':'没有检测到人，请站到画面中央','var(--ng)')}
    else{const ht=Math.max(L[27].y,L[28].y)-L[0].y;
      if(ht>.92){S.scanT=0;msg('太近了，请后退一点','var(--ng)')}
      else if(ht<.4){S.scanT=0;msg('太远了，请靠近一点','var(--ng)')}
      else if(newFrame){S.scanT+=dt*1;msg(`正在扫描身体… ${Math.min(100,Math.round(S.scanT/3*100))}%`,'var(--ok)');$('fill').style.width=Math.min(100,S.scanT/3*100)+'%';
        if(S.scanT>=3){say('扫描完成',true);beginItem(0)}}}
  }else if(S.phase==='demo'){
    mode='coach';const t=(now-S.t0)/1000;az=Math.sin(t*.9)*.7;
    msg(t<4.5?S.items[S.i].desc:`准备，${Math.ceil(7-t)}`,'var(--ink)');
    if(t>=7){S.phase='follow';S.t0=now;say('开始，跟着教练做',true)}
  }else if(S.phase==='follow'&&newFrame){
    const it=S.items[S.i],t=(now-S.t0)/1000;
    if(!visible){msg('请让全身进入画面','var(--ng)');say('请让全身进入画面');$('breath').classList.remove('on')}
    else{
      const {score,hint}=evaluate(body(L,W,H),it.checks);S.best=Math.max(S.best,score);S.score=score;
      const col=score>=75?'var(--ok)':score>=50?'var(--mid)':'var(--ng)';$('score').textContent=score;setRing(score,col);
      if(score>=75){
        S.hold+=dt;S.sum+=score;S.n++;
        if(!S.reached){S.reached=true;say('很好，保持住，跟着呼吸',true)}
        const left=Math.max(0,Math.ceil(it.hold-S.hold));msg(hint&&score<90?`保持 ${left} 秒 · ${hint}`:`很好，保持 ${left} 秒`,'var(--ok)');
        const b=$('breath'),ph=(S.hold%8)<4;b.classList.add('on');b.textContent=ph?'吸气':'呼气';b.style.transform=`scale(${ph?1.3:1})`;
      }else{$('breath').classList.remove('on');msg(hint||'调整姿势','var(--ng)');if(t>2.5)say(hint)}
      $('fill').style.width=Math.min(100,S.hold/it.hold*100)+'%';
      if(!debug.locked()&&(S.hold>=it.hold||t>75))finishItem();
    }
  }
  if(!S)return;
  if(newFrame)debug.frame({phase:S.phase,item:S.items[S.i],L,visible,g:L&&body(L,W,H)});
  // ---- 3D ----
  const k=Math.min(1,(now-S.coachT0)/1400),e=k<.5?2*k*k:1-(-2*k+2)**2/2;
  const CP=lerpP(S.coachFrom,S.coachTo,e);const br=Math.sin(now/1300)*.012;CP.lw.y+=br;CP.rw.y+=br;CP.head.y+=br*.5;
  const gap=narrow?.55:.82;
  coach.root.visible=mode!=='you';you.root.visible=mode!=='coach'&&!!S.youP;
  coach.root.position.x=THREE.MathUtils.lerp(coach.root.position.x,mode==='coach'?0:-gap,.12);coach.root.position.z=0;
  you.root.position.x=THREE.MathUtils.lerp(you.root.position.x,mode==='you'?0:gap,.12);
  coach.pose(CP);
  for(const m of [coach,you]){m.ring.position.x=m.root.position.x;m.ring.visible=m.root.visible}
  if(S.youP){you.pose(S.youP);you.tint(S.phase==='follow'&&visible?(S.score>=75?C_OK:S.score>=50?C_MID:C_NG):C_IDLE)}
  const w=mode==='both'?(narrow?2.8:3.7):2.1;
  frame(stage.cam,w,2.15,0,.9,az,_b);if(S.snap){camPos.copy(_b);S.snap=false}else camPos.lerp(_b,.08);stage.cam.position.copy(camPos);stage.cam.lookAt(camLook);
  stage.r.render(stage.sc,stage.cam);
  place('lblCoach',coach,coach.root.visible);place('lblYou',you,you.root.visible);
}

/* ================= controls ================= */
$('bSkip').onclick=()=>{if(!S)return;if(S.phase==='scan')beginItem(0);else if(S.phase==='demo'){S.phase='follow';S.t0=performance.now()}else finishItem()};
$('bEnd').onclick=()=>endSession();
$('bFlip').onclick=async()=>{try{await flipCam()}catch(e){}};
$('ldBack').onclick=()=>{S=null;stopCam();show('home')};
$('sumHome').onclick=()=>show('home');
document.addEventListener('visibilitychange',async()=>{if(document.visibilityState==='visible'&&S)await keepAwake()});
