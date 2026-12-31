import {asset} from './assets.js';
import {$,cfg} from './util.js';
import {OPTIONS,PoseTracker} from './pose-tracker.js';

export const vid=$('vid'),cv=$('cv'),ctx=cv.getContext('2d');
let worker=null,lm=null,stream=null,facing='user',wake=null;
let busy=false,shotAt=0,sentShot=0,result=null,run=0,lastVT=-1;
const wasm=asset('wasm'),task=asset(`models/pose_landmarker_${cfg.lite?'lite':'full'}.task`); // the full model is needed for floor poses

function startWorker(){
  return new Promise((ok,no)=>{
    const w=new Worker(new URL('./pose-worker.js',import.meta.url),{type:'module'});
    w.onerror=e=>{e.preventDefault?.();w.terminate();no(Error(e.message||'worker failed'))};
    w.onmessage=({data:d})=>{if(d.ready){w.onmessage=onResult;w.onerror=()=>dropWorker('crashed');ok(w)}else{w.terminate();no(Error(d.error))}};
    w.postMessage({init:true,wasm,task});
  });
}
async function startMain(){ // for browsers without OffscreenCanvas WebGL in workers
  const MP=await import('@mediapipe/tasks-vision');
  lm=await MP.PoseLandmarker.createFromOptions(await MP.FilesetResolver.forVisionTasks(wasm),OPTIONS(task));lm=new PoseTracker(lm);
}
let failures=0;
function onResult({data:d}){
  busy=false;if(d.failed){if(++failures>=5)dropWorker(d.failed);return}
  failures=0;if(d.id===run){d.t=sentShot;result=d}
}
function dropWorker(why){if(!worker)return;console.warn('pose worker:',why);worker.terminate();worker=null;busy=true;startMain().finally(()=>{busy=false})}
let loading=null;
export function loadMP(){
  if(worker||lm)return Promise.resolve();
  return loading??=startWorker().then(w=>{worker=w},e=>{console.warn('pose worker unavailable, using main thread:',e.message);return startMain()}).finally(()=>{loading=null});
}
// Call every drawn frame: returns a new detection when one is ready, and keeps the detector fed.
let lastSent=0;
export function detect(now,gap=0){ // gap: minimum ms between detections, to save power
  if(!busy&&now-lastSent>=gap&&vid.readyState>=2&&vid.videoWidth&&vid.currentTime!==lastVT){lastVT=vid.currentTime;lastSent=now;sentShot=shotAt||now;
    if(worker){busy=true;const id=run;createImageBitmap(vid).then(f=>{if(worker)worker.postMessage({id,frame:f,time:now},[f]);else f.close()}).catch(()=>{busy=false})}
    else if(lm){const t=performance.now(),r=lm.detect(vid,vid.videoWidth,vid.videoHeight,now);result={...r,w:vid.videoWidth,h:vid.videoHeight,ms:performance.now()-t,t:sentShot}}
  }
  const r=result;result=null;return r;
}

const BONES=[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28],[27,31],[28,32]];
const LIMB_OF=[['trunk',0],['lArm',1],['lArm',1],['rArm',1],['rArm',1],['trunk',0],['trunk',0],['trunk',0],['lLeg',1],['lLeg',1],['rLeg',1],['rLeg',1],['lLeg',1],['rLeg',1]];
const colour=v=>v==null?'#ffffffe0':v>=.9?'#5fd3a0':v>=.55?'#f2b134':'#f0642d';
export function drawSkeleton(L,w,h,limbs){
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;$('pip').style.aspectRatio=w/h}else ctx.clearRect(0,0,w,h);
  if(!L)return;
  ctx.lineCap='round';ctx.lineWidth=h/90;BONES.forEach(([a,b],i)=>{ctx.strokeStyle=colour(limbs?.[LIMB_OF[i][0]]);ctx.beginPath();ctx.moveTo(L[a].x*w,L[a].y*h);ctx.lineTo(L[b].x*w,L[b].y*h);ctx.stroke()});
  ctx.fillStyle='#3f9b78';for(let i=11;i<29;i++){if(i>16&&i<23)continue;ctx.beginPath();ctx.arc(L[i].x*w,L[i].y*h,h/75,0,7);ctx.fill()}
}

let opening=null,wanted=false;
// Opens the camera, or keeps the one already running.
export function cam(){wanted=true;if(opening)return opening;if(stream?.active)return Promise.resolve();return opening=open().finally(()=>{opening=null})}
/* Get the widest view the phone offers, so small rooms work: the full 4:3 sensor (16:9 crops the top and
   bottom), an ultra-wide lens where the browser names one, and the lowest zoom. */
const get=which=>navigator.mediaDevices.getUserMedia({video:{...which,width:{ideal:1280},height:{ideal:960},frameRate:{ideal:30}},audio:false});
const end=s=>s?.getTracks().forEach(t=>t.stop());
async function ultraWide(current){ // lens names are only readable once the camera is allowed
  const side=facing==='user'?/front|前/i:/back|rear|后|後/i;
  const all=await navigator.mediaDevices.enumerateDevices().catch(()=>[]);
  return all.find(d=>d.kind==='videoinput'&&d.deviceId&&d.deviceId!==current&&side.test(d.label)&&/ultra.?wide|超广角|超廣角|超広角/i.test(d.label));
}
// when the frame on screen was taken, to measure the real delay
function watchFrames(){vid.requestVideoFrameCallback?.((now,m)=>{shotAt=m.captureTime||now;watchFrames()})}
watchFrames();
export let view='';
async function open(){
  end(stream);let s=await get({facingMode:facing});
  const wide=await ultraWide(s.getVideoTracks()[0]?.getSettings?.().deviceId);
  if(wide){end(s);s=await get({deviceId:{exact:wide.deviceId}}).catch(()=>get({facingMode:facing}))}
  if(!wanted){end(s);throw Error('已取消')}
  const t=s.getVideoTracks()[0],zoom=t?.getCapabilities?.().zoom;
  if(zoom)await t.applyConstraints({advanced:[{zoom:zoom.min}]}).catch(()=>{});
  view=(wide?'超广角':facing==='user'?'前置':'后置')+(zoom?` 变焦${zoom.min}`:'');
  stream=s;$('pip').classList.add('on');run++;result=null;lastVT=-1;
  vid.srcObject=stream;await vid.play();
  for(const el of [vid,cv])el.classList.toggle('mirror',facing==='user');
}
export function stopCam(){wanted=false;$('pip').classList.remove('on');run++;result=null;stream?.getTracks().forEach(t=>t.stop());stream=null;try{wake?.release()}catch(e){}wake=null}
export async function flipCam(){facing=facing==='user'?'environment':'user';await open()}
export async function keepAwake(){try{wake=await navigator.wakeLock?.request('screen')}catch(e){}}
