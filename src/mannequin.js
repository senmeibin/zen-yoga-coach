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
  P.head=at(7).lerp(at(8),.5);P.lt=at(31);P.rt=at(32);P.lf=at(17).lerp(at(19),.5);P.rf=at(18).lerp(at(20),.5);return P}

export const V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion();
const _c=new THREE.Color(),LIMB_OK=new THREE.Color('#3fae7c'),LIMB_NEAR=new THREE.Color('#f2b134'),LIMB_OFF=new THREE.Color('#f0642d');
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
      if(kind==='you')this.paint(n,m);this.mats.push(m)}});
    this.ring=new THREE.Mesh(new THREE.RingGeometry(.36,.45,64),new THREE.MeshBasicMaterial({color:kind==='you'?'#e0a45c':'#5fae8c',transparent:true,opacity:.7}));
    this.ring.rotation.x=-Math.PI/2;this.ring.position.y=.007;
    const g=n=>this.root.getObjectByName('mixamorig'+n)||this.root.getObjectByName('mixamorig:'+n);
    this.b={};for(const n of ['Hips','Spine','Spine2','Neck','Head','LeftArm','LeftForeArm','LeftHand','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase','RightUpLeg','RightLeg','RightFoot','RightToeBase','HeadTop_End','LeftHandThumb1','LeftHandThumb4','RightHandThumb1','RightHandThumb4','LeftHandMiddle1','LeftHandMiddle4','RightHandMiddle1','RightHandMiddle4'])this.b[n]=g(n);
    this.rest=[];this.root.traverse(n=>{if(n.isBone)this.rest.push([n,n.quaternion.clone()])});
    this.floor=0;this.contact=new Contact(this);
  }
  // colour per bone (rgb + strength), blended with the skin weights so it fades softly across the joints
  paint(mesh,mat){
    const N=mesh.skeleton.bones.length,part=n=>{n=n.replace(/^mixamorig:?/,'');const s=/^Left/.test(n)?'r':/^Right/.test(n)?'l':'';return/Arm|Hand/.test(n)?s+'Arm':/Leg|Foot|Toe/.test(n)?s+'Leg':/Spine|Hips|Neck|Shoulder/.test(n)?'trunk':''};
    this.boneLimb=mesh.skeleton.bones.map(b=>part(b.name));this.glow=Array.from({length:N},()=>new THREE.Vector4(0,0,0,0));
    mat.onBeforeCompile=sh=>{sh.uniforms.glow={value:this.glow};
      sh.vertexShader=sh.vertexShader.replace('void main() {',`uniform vec4 glow[${N}];varying vec4 vGlow;\nvoid main() {\n vGlow=glow[int(skinIndex.x)]*skinWeight.x+glow[int(skinIndex.y)]*skinWeight.y+glow[int(skinIndex.z)]*skinWeight.z+glow[int(skinIndex.w)]*skinWeight.w;`);
      sh.fragmentShader=sh.fragmentShader.replace('void main() {','varying vec4 vGlow;\nvoid main() {').replace('#include <opaque_fragment>','outgoingLight=mix(outgoingLight,vGlow.rgb/max(vGlow.a,.001)*(.55+.45*dot(outgoingLight,vec3(.4))),clamp(vGlow.a,0.,1.)*.82);\n#include <opaque_fragment>')};
    mat.customProgramCacheKey=()=>'glow'+N;
  }
  // limbs: {lArm: 0..1, …} (1 = right, missing = nothing to say) or null; what is wrong pulses so it stands out
  highlight(limbs,dt,t){
    const a=1-Math.exp(-dt*5),pulse=.82+.18*Math.sin(t*5);this.level??={};
    for(const k of ['lArm','rArm','lLeg','rLeg','trunk']){const v=limbs?.[k],l=this.level[k]??={v:1,on:0};l.on+=((limbs&&v!=null?1:0)-l.on)*a;if(v!=null)l.v+=(v-l.v)*a}
    this.glow.forEach((g,i)=>{const l=this.level[this.boneLimb[i]];if(!l){g.set(0,0,0,0);return}const bad=1-THREE.MathUtils.smoothstep(l.v,.55,.92),w=l.on*(bad>.05?(.35+.65*bad)*(bad>.4?pulse:1):.32);
      _c.copy(LIMB_OK).lerp(LIMB_NEAR,Math.min(1,bad*2)).lerp(LIMB_OFF,Math.max(0,bad*2-1));g.set(_c.r*w,_c.g*w,_c.b*w,w)});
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
  // meet: how far the palms are joined, 0..1; worked out from the points when left out
  pose(P,dt=0,meet=palmsMeet(P)){
    this.reset();this.root.updateMatrixWorld(true);this.begin();const b=this.b,d=V();
    const mid=(x,y)=>V().addVectors(x,y).multiplyScalar(.5);
    this.aim(b.Spine,b.Neck,d.subVectors(mid(P.ls,P.rs),mid(P.lh,P.rh)));
    for(const s of ['l','r']){const S=s==='l'?'Right':'Left'; // mirror coach: person's left drives model's right
      this.aim(b[S+'Arm'],b[S+'ForeArm'],d.subVectors(P[s+'e'],P[s+'s']));
      this.aim(b[S+'ForeArm'],b[S+'Hand'],d.subVectors(P[s+'w'],P[s+'e']));
      this.aim(b[S+'UpLeg'],b[S+'Leg'],d.subVectors(P[s+'k'],P[s+'h']));
      this.aim(b[S+'Leg'],b[S+'Foot'],d.subVectors(P[s+'a'],P[s+'k']));
    }
    this.contact.legs(true);this.contact.arms(meet,dt,armsCross(P)*(1-meet));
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
