// Runs MediaPipe on camera frames and keeps hold of people who are not upright.
// Its person finder expects an upright body: once tracking is lost while bending or lying down it often never
// recovers. So after a loss we also look at the picture turned by a quarter, starting with the turn that would
// put the last known trunk upright, and turn the result back.
const BACK={ // turned picture → original: [normalised x,y], [metres x,y]
  0:[(x,y)=>[x,y],(x,y)=>[x,y]],
  90:[(x,y)=>[y,1-x],(x,y)=>[y,-x]],
  180:[(x,y)=>[1-x,1-y],(x,y)=>[-x,-y]],
  270:[(x,y)=>[1-y,x],(x,y)=>[-y,x]],
};
export const OPTIONS=(task,conf=.4)=>({baseOptions:{modelAssetPath:task,delegate:'GPU'},runningMode:'VIDEO',numPoses:1,minPoseDetectionConfidence:.5,minPosePresenceConfidence:conf,minTrackingConfidence:conf});
export class PoseTracker{
  constructor(lm,{turn=true}={}){this.lm=lm;this.turn=turn;this.rot=0;this.lost=0;this.trunk=0;this.canvas=null}
  frame(img,w,h,rot){
    if(!rot)return img;const s=rot===180,W=s?w:h,H=s?h:w;
    this.canvas??=typeof OffscreenCanvas==='function'?new OffscreenCanvas(W,H):document.createElement('canvas');
    if(this.canvas.width!==W)this.canvas.width=W;if(this.canvas.height!==H)this.canvas.height=H;
    const g=this.canvas.getContext('2d');g.setTransform(1,0,0,1,0,0);g.translate(W/2,H/2);g.rotate(rot*Math.PI/180);g.drawImage(img,-w/2,-h/2,w,h);return this.canvas;
  }
  // order to try after a loss: as is, the turn that rights the last trunk, then the others
  plan(){const best=[0,90,180,270].map(r=>[Math.abs(((this.trunk+r+180)%360+360)%360-180),r]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);return[0,...best.filter(r=>r)]}
  detect(img,w,h,time){
    if(this.turn&&this.lost){const p=this.plan();this.rot=this.lost<3?this.rot:p[Math.floor((this.lost-3)/2)%p.length]}
    const r=this.lm.detectForVideo(this.frame(img,w,h,this.rot),time),n=r.landmarks?.[0],m=r.worldLandmarks?.[0];
    if(!n){this.lost++;return{L:null,WL:null}}
    this.lost=0;const [fn,fm]=BACK[this.rot];
    const L=n.map(p=>{const [x,y]=fn(p.x,p.y);return{x,y,z:p.z,visibility:p.visibility}}),WL=m?m.map(p=>{const [x,y]=fm(p.x,p.y);return{x,y,z:p.z,visibility:p.visibility}}):null;
    const sx=(L[11].x+L[12].x-L[23].x-L[24].x)*w,sy=(L[11].y+L[12].y-L[23].y-L[24].y)*h;this.trunk=Math.atan2(sx,-sy)*180/Math.PI; // clockwise from upright
    return{L,WL};
  }
}
