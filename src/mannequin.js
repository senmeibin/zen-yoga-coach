import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import {asset} from './assets.js';
import {J} from './scoring.js';

// 2D pose figure → 3D points
export const fig3=f=>{const P={};for(const k in f)P[k]=new THREE.Vector3((f[k][0]-.5)*2,(.92-f[k][1])*2,(f[k][2]||0)*2);return P};
// world landmarks (metres, x→image right, y down, z away) → mirror-view points like fig3
export function worldP(WL){const P={};for(const k in J){if(k==='nose')continue;const p=WL[J[k]];P[k]=new THREE.Vector3(-p.x,-p.y,-p.z)}return P}

export const V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion();
const _a=V(),_b=V(),_u=V(),_v=V(),_q=Q(),_bq=Q(),_pq=Q(),_rq=Q();
let SRC=null,REST_GAP=0;
export class Mannequin{
  constructor(kind='coach'){
    this.kind=kind;this.root=SkeletonUtils.clone(SRC);this.mats=[];
    this.root.traverse(n=>{if(n.isMesh){n.castShadow=true;n.frustumCulled=false;
      const m=n.material=n.material.clone();m.roughness=.75;m.metalness=0;
      if(kind==='you'){m.transparent=true;m.opacity=.62;m.emissive=new THREE.Color('#ffb45c');m.emissiveIntensity=.45}
      this.mats.push(m)}});
    this.ring=new THREE.Mesh(new THREE.RingGeometry(.36,.45,64),new THREE.MeshBasicMaterial({color:kind==='you'?'#ffd36e':'#6fe3a8',transparent:true,opacity:.85}));
    this.ring.rotation.x=-Math.PI/2;this.ring.position.y=.007;
    const g=n=>this.root.getObjectByName('mixamorig'+n)||this.root.getObjectByName('mixamorig:'+n);
    this.b={};for(const n of ['Hips','Spine','Neck','Head','LeftArm','LeftForeArm','LeftHand','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase','RightUpLeg','RightLeg','RightFoot','RightToeBase'])this.b[n]=g(n);
    this.rest=[];this.root.traverse(n=>{if(n.isBone)this.rest.push([n,n.quaternion.clone()])});
    this.P=null;this.floor=0;
  }
  aim(bone,child,dir){
    if(!bone||!child||dir.lengthSq()<1e-8)return;
    bone.getWorldPosition(_a);child.getWorldPosition(_b);_u.subVectors(_b,_a).normalize();
    _v.copy(dir).normalize().applyQuaternion(_rq);_q.setFromUnitVectors(_u,_v);
    bone.getWorldQuaternion(_bq);_bq.premultiply(_q);bone.parent.getWorldQuaternion(_pq);
    bone.quaternion.copy(_pq.invert().multiply(_bq));bone.updateMatrixWorld(true);
  }
  pose(P){
    this.P=P;for(const [n,q] of this.rest)n.quaternion.copy(q);
    this.root.updateMatrixWorld(true);this.root.getWorldQuaternion(_rq);const b=this.b,d=V();
    const mid=(x,y)=>V().addVectors(x,y).multiplyScalar(.5);
    this.aim(b.Spine,b.Neck,d.subVectors(mid(P.ls,P.rs),mid(P.lh,P.rh)));
    for(const s of ['l','r']){const S=s==='l'?'Right':'Left'; // mirror coach: person's left drives model's right
      this.aim(b[S+'Arm'],b[S+'ForeArm'],d.subVectors(P[s+'e'],P[s+'s']));
      this.aim(b[S+'ForeArm'],b[S+'Hand'],d.subVectors(P[s+'w'],P[s+'e']));
      this.aim(b[S+'UpLeg'],b[S+'Leg'],d.subVectors(P[s+'k'],P[s+'h']));
      this.aim(b[S+'Leg'],b[S+'Foot'],d.subVectors(P[s+'a'],P[s+'k']));
      this.aim(b[S+'Foot'],b[S+'ToeBase'],d.set(s==='l'?-.25:.25,-.3,1));
    }
    // keep feet on the floor
    let m=1e9;for(const n of ['LeftFoot','RightFoot','LeftToeBase','RightToeBase']){b[n].getWorldPosition(_a);m=Math.min(m,_a.y)}
    this.root.position.y+=this.floor+REST_GAP-m;
  }
  tint(c){this.ring.material.color.lerp(c,.15);if(this.kind==='you')for(const m of this.mats)m.emissive.lerp(c,.15)}
}
export const lerpP=(A,B,t)=>{const r={};for(const k in A)r[k]=A[k].clone().lerp(B[k],t);return r};

// Load the shared character once; every Mannequin clones it.
export async function loadCharacter(onProgress){
  const g=await new GLTFLoader().loadAsync(asset('models/Michelle.glb'),onProgress);
  SRC=g.scene;SRC.updateMatrixWorld(true);
  const bone=n=>SRC.getObjectByName('mixamorig'+n)||SRC.getObjectByName('mixamorig:'+n);
  const top=bone('HeadTop_End').getWorldPosition(V()).y;let bot=1e9;for(const n of ['LeftToeBase','RightToeBase','LeftFoot','RightFoot'])bot=Math.min(bot,bone(n).getWorldPosition(V()).y);
  SRC.scale.multiplyScalar(1.72/(top-bot+.05));SRC.position.set(0,0,0);SRC.updateMatrixWorld(true);REST_GAP=.035;
}
