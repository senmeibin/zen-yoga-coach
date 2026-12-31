// Hand control: a cursor that follows a raised hand and presses what it rests on, and the crossed-arms gesture.
import {$,cfg,store} from './util.js';
import {body} from './scoring.js';
import {crossed,handPoint} from './gesture-math.js';
import {loadMP,cam,stopCam,keepAwake,detect,drawSkeleton} from './camera.js';
import {say} from './speech.js';

export const DWELL=1.5,CROSS=2;
const IDLE_OFF=180; // seconds without anyone in view before the camera is switched off
const TARGETS='#recGo,.cl,.pz,#sumAgain,#sumHome,#menu button,#goProgress,#goSettings,.goBack,#dtGo button,#plGo button,.chip,#pgBack,#calPrev,#calNext';
export const gesturesWanted=()=>cfg.gesture!==false;

let hand=null,goal=null,pos=null,target=null,held=0,off=0,edge=0,blocked=null,fresh=false,screen='';
let crossT=0,crossMiss=0,seen=0,lastDet=0;

function feed(L,W,H){const g=L&&body(L,W,H);
  goal=g?handPoint(g,hand):null;hand=goal?.side||null}
export function hideCursor(){goal=pos=hand=null;screen='';aim(null);$('cursor').classList.remove('on')}
function aim(el){if(el===target)return;target?.classList.remove('aim');target=el;held=0;off=0;el?.classList.add('aim')}

// the button under the cursor, or the nearest one within reach
function find(root,x,y){
  let best=null,bd=26;
  for(const el of root.querySelectorAll(TARGETS)){const r=el.getBoundingClientRect();if(!r.width||r.bottom<0||r.top>innerHeight)continue;
    const d=Math.hypot(Math.max(r.left-x,0,x-r.right),Math.max(r.top-y,0,y-r.bottom))-(el===target?34:0);if(d<bd){bd=d;best=el}}
  return best;
}
// Move the cursor and run the dwell timer. Call once per drawn frame while a screen accepts hand input.
export function moveCursor(root,dt,scroll){
  const c=$('cursor');
  if(root.id!==screen){screen=root.id;aim(null);blocked=null;fresh=true} // new screen: a hand that is already up must move or drop first
  if(!goal){pos=null;aim(null);c.classList.remove('on');blocked=null;fresh=false;return}
  const gx=goal.x*innerWidth,gy=goal.y*innerHeight;
  if(!pos)pos={x:gx,y:gy};else{ // slow and steady when aiming, quick when travelling
    const far=Math.hypot(gx-pos.x,gy-pos.y)/innerWidth,a=1-Math.exp(-dt*(4+Math.min(14,far*90)));pos.x+=(gx-pos.x)*a;pos.y+=(gy-pos.y)*a}
  if(fresh){fresh=false;blocked={...pos}}
  let arrow='';
  if(scroll){const e=document.scrollingElement,max=e.scrollHeight-innerHeight,dir=goal.y>.95&&e.scrollTop<max-2?1:goal.y<.05&&e.scrollTop>2?-1:0;
    edge=dir?edge+dt:0; // passing over the edge does not scroll, resting there does
    if(edge>.5){e.scrollTop+=dir*Math.max(1,dt*380);arrow=dir>0?'↓':'↑'}}
  if(blocked&&Math.hypot(pos.x-blocked.x,pos.y-blocked.y)>70)blocked=null;
  const el=arrow||blocked?null:find(root,pos.x,pos.y);
  if(el===target||arrow||!target){aim(el);off=0;if(target)held+=dt}
  else if((off+=dt)>.35)aim(el); // a short slip off the button keeps the progress
  c.classList.add('on');c.style.transform=`translate(${pos.x}px,${pos.y}px)`;
  $('cursorArrow').textContent=arrow;$('cursorFg').style.strokeDashoffset=151*(1-Math.min(1,held/DWELL));
  if(held>=DWELL){const el=target;aim(null);blocked={...pos};el.click()}
}

// 0..1: how long the arms have been crossed; brief tracking losses are forgiven. Call once per detection.
export function crossProgress(L,W,H,det){
  if(!gesturesWanted())return 0;
  if(L&&crossed(body(L,W,H))){crossT+=det;crossMiss=0}else if((crossMiss+=det)>.35)crossT=0;
  if(crossT>=CROSS){crossT=0;return 1}
  return crossT/CROSS;
}
export const feedHand=feed;

/* ---- home and summary: the camera runs only while gestures are switched on, and the preview shows it ---- */
let active=false,starting=false,looping=false,last=0;
function status(){
  const b=$('gBtn');b.style.display=gesturesWanted()?'':'none';
  b.textContent=starting?'正在开启…':active?'关闭手势':'开启手势操作';
  $('gTip').textContent=!active?'':seen?'举起一只手移动光标，停在按钮上 1.5 秒确认；移到屏幕上下边缘可滚动':'没有看到人，请站到摄像头前';
  document.body.classList.toggle('hands',active);
}
export async function startGestures(){
  if(active||starting)return;starting=true;status();
  try{await loadMP();await cam();await keepAwake();carryOn();say('手势已开启。举起一只手移动光标，停在按钮上确认',true)}
  catch(e){alert('无法开启手势操作：'+(e.message||e)+'。请允许摄像头权限，并用 https 网址打开本页。')}
  finally{starting=false;status()}
}
// keep using a camera that is already running (after a class)
export function carryOn(){active=true;lastDet=performance.now();seen=1;last=0;status();if(!looping){looping=true;requestAnimationFrame(loop)}}
export function stopGestures(){active=false;hideCursor();stopCam();status()}
function loop(now){
  if(!active){looping=false;return}
  requestAnimationFrame(loop);
  if($('session').classList.contains('on')){last=0;lastDet=now;return} // the session reads the camera itself
  const dt=last?Math.min(.1,(now-last)/1000):0;last=now;
  const R=detect(now,60);
  if(R){feed(R.L,R.w,R.h);drawSkeleton(R.L,R.w,R.h);if(R.L)lastDet=now;const s=R.L?1:now-lastDet<1500?seen:0;if(s!==seen){seen=s;status()}}
  if(now-lastDet>IDLE_OFF*1000){stopGestures();return}
  moveCursor(document.querySelector('.scr.on'),dt,true);
}
export function initGestures(){
  $('gesture').checked=gesturesWanted();status();
  $('gBtn').onclick=()=>active?stopGestures():startGestures();
  $('gesture').onchange=()=>{cfg.gesture=$('gesture').checked;store.set('zc_cfg',cfg);if(!cfg.gesture)stopGestures();else status()};
  let resume=false;
  document.addEventListener('visibilitychange',()=>{ // never keep the camera on behind another app
    if($('session').classList.contains('on'))return;
    if(document.hidden){resume=active;if(active)stopGestures()}else if(resume){resume=false;startGestures()}});
}
