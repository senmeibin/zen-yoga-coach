// Pose detection off the main thread, so drawing never waits for it.
import {FilesetResolver,PoseLandmarker} from '@mediapipe/tasks-vision';
import {OPTIONS,PoseTracker} from './pose-tracker.js';
let lm=null,tracker=null;
self.onmessage=async({data:d})=>{
  if(d.init){
    try{
      const fs=await FilesetResolver.forVisionTasks(d.wasm);
      // MediaPipe loads its runtime with importScripts, which module workers do not allow: evaluate it ourselves.
      const r=await fetch(fs.wasmLoaderPath);if(!r.ok)throw Error('wasm loader '+r.status);
      (0,eval)(await r.text()+';self.ModuleFactory=ModuleFactory;');
      lm=await PoseLandmarker.createFromOptions({wasmBinaryPath:fs.wasmBinaryPath,wasmLoaderPath:''},OPTIONS(d.task));
      // the first detection compiles shaders and can take seconds: do it now, behind the loading screen
      const c=new OffscreenCanvas(256,256);c.getContext('2d').fillRect(0,0,256,256);lm.detectForVideo(c,1);tracker=new PoseTracker(lm);
      self.postMessage({ready:true});
    }catch(e){self.postMessage({error:String(e?.message||e)})}
    return;
  }
  const t=performance.now();
  try{const r=tracker.detect(d.frame,d.frame.width,d.frame.height,d.time);self.postMessage({id:d.id,...r,w:d.frame.width,h:d.frame.height,ms:performance.now()-t})}
  catch(e){self.postMessage({id:d.id,failed:String(e?.message||e)})}
  finally{d.frame.close()}
};
