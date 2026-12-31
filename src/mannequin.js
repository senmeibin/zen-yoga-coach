import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import {asset} from './assets.js';
import {J} from './scoring.js';
import {restyle} from './outfit.js';
import {Contact} from './contact.js';

// 2D pose figure → 3D points
export const fig3=f=>{const P={};for(const k in f)P[k]=new THREE.Vector3((f[k][0]-.5)*2,(.92-f[k][1])*2,(f[k][2]||0)*2);return P};
// world landmarks (metres, x→image right, y down, z away) → mirror-view points like fig3
export function worldP(WL){const P={},at=i=>new THREE.Vector3(-WL[i].x,-WL[i].y,-WL[i].z);for(const k in J)if(k!=='nose')P[k]=at(J[k]);
  P.head=at(7).lerp(at(8),.5);P.lt=at(31);P.rt=at(32);return P}

export const V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion();
const _a=V(),_b=V(),_u=V(),_v=V(),_q=Q(),_bq=Q(),_pq=Q(),_rq=Q();
let SRC=null,REST_GAP=0;
// hands held together in the source pose: 1 when the wrists almost touch, 0 when they are apart or crossed
export const palmsMeet=P=>{const x=P.rw.x-P.lw.x,d=P.lw.distanceTo(P.rw)/(P.ls.distanceTo(P.rs)||1);return(1-THREE.MathUtils.smoothstep(d,.35,.65))*THREE.MathUtils.smoothstep(x/(P.ls.distanceTo(P.rs)||1),-.35,-.12)};
export const armsCross=P=>1-THREE.MathUtils.smoothstep((P.rw.x-P.lw.x)/(P.ls.distanceTo(P.rs)||1),-.35,-.12);
export class Mannequin{
  constructor(kind='coach'){
    this.kind=kind;this.root=SkeletonUtils.clone(SRC);this.mats=[];
    this.root.traverse(n=>{if(n.isMesh){n.castShadow=true;n.frustumCulled=false;
      const m=n.material=n.material.clone();m.roughness=.75;m.metalness=0;
      if(kind==='you'){m.transparent=true;m.opacity=0;m.emissive=new THREE.Color('#e9b27a');m.emissiveIntensity=.35}
      this.mats.push(m)}});
    this.ring=new THREE.Mesh(new THREE.RingGeometry(.36,.45,64),new THREE.MeshBasicMaterial({color:kind==='you'?'#e0a45c':'#5fae8c',transparent:true,opacity:.7}));
    this.ring.rotation.x=-Math.PI/2;this.ring.position.y=.007;
    const g=n=>this.root.getObjectByName('mixamorig'+n)||this.root.getObjectByName('mixamorig:'+n);
    this.b={};for(const n of ['Hips','Spine','Spine2','Neck','Head','LeftArm','LeftForeArm','LeftHand','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase','RightUpLeg','RightLeg','RightFoot','RightToeBase','HeadTop_End','LeftHandThumb1','LeftHandThumb4','RightHandThumb1','RightHandThumb4','LeftHandMiddle1','LeftHandMiddle4','RightHandMiddle1','RightHandMiddle4'])this.b[n]=g(n);
    this.rest=[];this.root.traverse(n=>{if(n.isBone)this.rest.push([n,n.quaternion.clone()])});
    this.floor=0;this.contact=new Contact(this);
  }
  aim(bone,child,dir){if(dir.lengthSq()>1e-8)this.aimWorld(bone,child,dir.clone().normalize().applyQuaternion(_rq))}
  aimWorld(bone,child,dir){
    if(!bone||!child||dir.lengthSq()<1e-8)return;
    bone.getWorldPosition(_a);child.getWorldPosition(_b);_u.subVectors(_b,_a).normalize();
    _v.copy(dir).normalize();_q.setFromUnitVectors(_u,_v);
    bone.getWorldQuaternion(_bq);_bq.premultiply(_q);bone.parent.getWorldQuaternion(_pq);
    bone.quaternion.copy(_pq.invert().multiply(_bq));bone.updateMatrixWorld(true);
  }
  reset(){for(const [n,q] of this.rest)n.quaternion.copy(q)}
  begin(){this.root.getWorldQuaternion(_rq)} // aim() directions are relative to the root's facing
  pose(P,dt=0){
    this.reset();this.root.updateMatrixWorld(true);this.begin();const b=this.b,d=V();
    const mid=(x,y)=>V().addVectors(x,y).multiplyScalar(.5);
    this.aim(b.Spine,b.Neck,d.subVectors(mid(P.ls,P.rs),mid(P.lh,P.rh)));
    for(const s of ['l','r']){const S=s==='l'?'Right':'Left'; // mirror coach: person's left drives model's right
      this.aim(b[S+'Arm'],b[S+'ForeArm'],d.subVectors(P[s+'e'],P[s+'s']));
      this.aim(b[S+'ForeArm'],b[S+'Hand'],d.subVectors(P[s+'w'],P[s+'e']));
      this.aim(b[S+'UpLeg'],b[S+'Leg'],d.subVectors(P[s+'k'],P[s+'h']));
      this.aim(b[S+'Leg'],b[S+'Foot'],d.subVectors(P[s+'a'],P[s+'k']));
    }
    this.contact.legs(true);this.contact.arms(palmsMeet(P),dt,armsCross(P));
    // keep feet on the floor
    let m=1e9;for(const n of ['LeftFoot','RightFoot','LeftToeBase','RightToeBase']){b[n].getWorldPosition(_a);m=Math.min(m,_a.y)}
    this.root.position.y+=this.floor+REST_GAP-m;
  }
  tint(c,dt){const a=1-Math.exp(-dt*6);this.ring.material.color.lerp(c,a);if(this.kind==='you')for(const m of this.mats)m.emissive.lerp(c,a)}
  fade(to,dt){let o=0;for(const m of this.mats)o=m.opacity=THREE.MathUtils.damp(m.opacity,to,5,dt);this.ring.material.opacity=o*.8;this.root.visible=this.ring.visible=o>.02}
}

// Load the shared character once; every Mannequin clones it.
export async function loadCharacter(onProgress){
  const g=await new GLTFLoader().loadAsync(asset('models/Michelle.glb'),onProgress);
  SRC=g.scene;restyle(SRC);SRC.updateMatrixWorld(true);
  const bone=n=>SRC.getObjectByName('mixamorig'+n)||SRC.getObjectByName('mixamorig:'+n);
  const top=bone('HeadTop_End').getWorldPosition(V()).y;let bot=1e9;for(const n of ['LeftToeBase','RightToeBase','LeftFoot','RightFoot'])bot=Math.min(bot,bone(n).getWorldPosition(V()).y);
  SRC.scale.multiplyScalar(1.72/(top-bot+.05));SRC.position.set(0,0,0);SRC.updateMatrixWorld(true);REST_GAP=bot*1.72/(top-bot+.05); // height of the lowest foot bone above the sole
}
