import {asset} from './assets.js';
import {$} from './util.js';

export const vid=$('vid'),cv=$('cv'),ctx=cv.getContext('2d');
export let MP=null,lm=null,du=null;
let stream=null,facing='user',wake=null;
export async function loadMP(){
  if(lm)return;MP=await import('@mediapipe/tasks-vision');
  const fs=await MP.FilesetResolver.forVisionTasks(asset('wasm'));
  lm=await MP.PoseLandmarker.createFromOptions(fs,{baseOptions:{modelAssetPath:asset('models/pose_landmarker_lite.task'),delegate:'GPU'},runningMode:'VIDEO',numPoses:1});
  du=new MP.DrawingUtils(ctx);
}
export async function cam(){
  stream?.getTracks().forEach(t=>t.stop());
  stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:facing,width:{ideal:1280},height:{ideal:720}},audio:false});
  vid.srcObject=stream;await vid.play();
  for(const el of [vid,cv])el.classList.toggle('mirror',facing==='user');
}
export function stopCam(){stream?.getTracks().forEach(t=>t.stop());stream=null;try{wake?.release()}catch(e){}wake=null}
export async function flipCam(){facing=facing==='user'?'environment':'user';await cam()}
export async function keepAwake(){try{wake=await navigator.wakeLock?.request('screen')}catch(e){}}
