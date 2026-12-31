// Pose detection off the main thread, so drawing never waits for it.
import {FilesetResolver,PoseLandmarker} from '@mediapipe/tasks-vision';
let lm=null;
self.onmessage=async({data:d})=>{
  if(d.init){
    try{
      const fs=await FilesetResolver.forVisionTasks(d.wasm);
      // MediaPipe loads its runtime with importScripts, which module workers do not allow: evaluate it ourselves.
      const r=await fetch(fs.wasmLoaderPath);if(!r.ok)throw Error('wasm loader '+r.status);
      (0,eval)(await r.text()+';self.ModuleFactory=ModuleFactory;');
      lm=await PoseLandmarker.createFromOptions({wasmBinaryPath:fs.wasmBinaryPath,wasmLoaderPath:''},{baseOptions:{modelAssetPath:d.task,delegate:'GPU'},runningMode:'VIDEO',numPoses:1});
      // the first detection compiles shaders and can take seconds: do it now, behind the loading screen
      const c=new OffscreenCanvas(256,256);c.getContext('2d').fillRect(0,0,256,256);lm.detectForVideo(c,1);
      self.postMessage({ready:true});
    }catch(e){self.postMessage({error:String(e?.message||e)})}
    return;
  }
  const t=performance.now();
  try{const r=lm.detectForVideo(d.frame,d.time);self.postMessage({id:d.id,L:r.landmarks?.[0]||null,WL:r.worldLandmarks?.[0]||null,w:d.frame.width,h:d.frame.height,ms:performance.now()-t})}
  catch(e){self.postMessage({id:d.id,failed:String(e?.message||e)})}
  finally{d.frame.close()}
};
