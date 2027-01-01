// Poses in any position (side-on, kneeling, lying…) and the movement between them.
// Standing poses facing the camera keep using CoachMotion; everything else is a set of bone rotations that are
// blended through natural in-between positions (standing → folded → hands and knees → lying, and so on).
import * as THREE from 'three';
import {fig3} from './mannequin.js';
import {CoachMotion} from './motion.js';
import {POSES,REST,pose} from './poses.js';

const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),{clamp,lerp,damp}=THREE.MathUtils,Q=()=>new THREE.Quaternion();
const SIDE={l:'Right',r:'Left'},OUT={l:-1,r:1};
const ease=u=>{u=clamp(u,0,1);return u*u*u*(u*(u*6-15)+10)};
// distance from each bone to the skin that would touch the floor
const SKIN={Hips:.1,Neck:.075,Head:.09,HeadTop_End:.09};for(const S of ['Left','Right'])Object.assign(SKIN,{[S+'UpLeg']:.1,[S+'Leg']:.062,[S+'Foot']:.05,[S+'ToeBase']:.028,[S+'Arm']:.06,[S+'ForeArm']:.038,[S+'Hand']:.026,[S+'HandMiddle4']:.012});
const TOUCH={w:'Hand',e:'ForeArm',s:'Arm',h:'UpLeg',k:'Leg',a:'Foot',t:'ToeBase'};
const MOVED=['Hips','Spine','Spine2','Neck',...['Left','Right'].flatMap(S=>['Arm','ForeArm','Hand','HandThumb1','UpLeg','Leg','Foot'].map(x=>S+x))];

// Set the skeleton to 3D points (person's left drives the model's right, like a mirror). The feet and hands follow `o`.
export function freePose(m,P,o={},meet=o.palms?1:0){
  const b=m.b,root=m.root;m.reset();root.position.set(0,0,0);const turn=root.quaternion.clone();root.quaternion.identity();root.updateMatrixWorld(true);
  const mid=(p,q)=>V().addVectors(p,q).multiplyScalar(.5),hip=mid(P.lh,P.rh),neck=mid(P.ls,P.rs),spine=V().subVectors(neck,hip).normalize();
  // pelvis: sideways axis from the hips, tilt shared between the trunk and the thighs
  const lat=V().subVectors(P.rh,P.lh).normalize(),thigh=V();for(const s of ['l','r'])thigh.add(V().subVectors(P[s+'k'],P[s+'h']).normalize().multiplyScalar(.5));
  const low=P.ch?V().subVectors(P.ch,hip).normalize():spine,up=low.clone().multiplyScalar(.72).addScaledVector(thigh,-.28);if(up.lengthSq()<.05)up.copy(low);
  up.addScaledVector(lat,-up.dot(lat)).normalize();const fwd=V().crossVectors(lat,up);
  const hq=Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(lat,up,fwd)).multiply(b.Hips.getWorldQuaternion(Q()));
  b.Hips.quaternion.copy(b.Hips.parent.getWorldQuaternion(Q()).invert().multiply(hq));b.Hips.updateMatrixWorld(true);
  if(P.ch){m.aimWorld(b.Spine,b.Spine2,V().subVectors(P.ch,hip));m.aimWorld(b.Spine2,b.Neck,V().subVectors(neck,P.ch))}else m.aimWorld(b.Spine,b.Neck,spine);
  // shoulders may be turned against the hips (the tracked person)
  const across=V().subVectors(b.LeftArm.getWorldPosition(V()),b.RightArm.getWorldPosition(V())),want=V().subVectors(P.rs,P.ls),axis=spine.clone();
  const tw=m.contact.angle(across,want,axis);if(Math.abs(tw)<1.2)m.contact.roll(b.Spine2,axis,tw*.8);
  if(P.head)m.aimWorld(b.Neck,b.Head,V().subVectors(P.head,neck));
  const chest=V().crossVectors(V().subVectors(b.LeftArm.getWorldPosition(V()),b.RightArm.getWorldPosition(V())).normalize(),spine).normalize();
  for(const s of ['l','r']){const S=SIDE[s],d=(x,y)=>V().subVectors(P[s+x],P[s+y]);
    m.aimWorld(b[S+'Arm'],b[S+'ForeArm'],d('e','s'));m.aimWorld(b[S+'ForeArm'],b[S+'Hand'],d('w','e'));
    m.aimWorld(b[S+'UpLeg'],b[S+'Leg'],d('k','h'));
    // turn the thigh so the knee hinge matches the way the shin bends, or the kneecap faces the front of the body
    const th=d('k','h').normalize(),sh=d('a','k').normalize(),bend=sh.clone().addScaledVector(th,-sh.dot(th)),k=clamp(bend.length()*2.5-.25,0,1),face=fwd.clone().addScaledVector(th,-fwd.dot(th)).addScaledVector(up,Math.max(0,th.dot(fwd))*.9).normalize();
    const cap=face.clone().lerp(bend.multiplyScalar(-1).normalize(),k*.85).normalize(),now=V(0,0,1).applyQuaternion(b[S+'UpLeg'].getWorldQuaternion(Q()).multiply(m.contact.bind[S+'UpLeg']));
    m.contact.roll(b[S+'UpLeg'],th,m.contact.angle(now,cap,th));
    m.aimWorld(b[S+'Leg'],b[S+'Foot'],sh);
    // feet
    const f=o['foot'+s]??o.foot??'flat',slope=-m.contact.toe[s].y,flat=Math.sqrt(1-slope*slope),front=V(fwd.x,0,fwd.z);if(front.lengthSq()<.05||o.supine)front.copy(o.ahead||V(0,0,1));front.normalize(); // with the hips up in a bridge the belly faces the head, the feet still point away from it
    const across2=V().crossVectors(V(0,1,0),front).multiplyScalar(OUT[s]);let toes=null,sole=null;
    if(P[s+'t'])toes=d('t','a').normalize();
    else if(f==='flat'){toes=front.clone().addScaledVector(across2,o.wide?.7:.18);sole=V(0,-1,0)}
    else if(f==='out'){toes=front.clone().multiplyScalar(.55).addScaledVector(lat.clone().setY(0),OUT[s]*(Math.abs(lat.y)>.7?0:.85));if(Math.abs(lat.y)>.7)toes.set(-1*Math.sign(spine.x||1)*-1,0,.35);sole=V(0,-1,0)}
    else if(f==='point'){toes=sh.clone().multiplyScalar(.97).addScaledVector(cap,-.2);sole=cap.clone().multiplyScalar(-1);if(sh.y>-.35&&sh.y<.35&&cap.y<0){toes=sh.clone();sole=V(0,1,0)}}
    else if(f==='flex'){toes=cap.clone().addScaledVector(sh,.12);sole=sh.clone()}
    else if(f==='up'||f==='rest'){toes=V(0,1,0).addScaledVector(lat,f==='rest'?OUT[s]*.6:0).addScaledVector(sh,.15);sole=sh.clone()}
    else if(f==='tuck'){toes=V(0,-.94,0).addScaledVector(front,.34);sole=toes.clone().addScaledVector(front,-1.2)}
    else if(f==='side'){toes=fwd.clone().addScaledVector(sh,.25);sole=sh.clone()}
    toes.normalize();const dir=toes.clone();if(sole){sole.addScaledVector(toes,-sole.dot(toes)).normalize();dir.multiplyScalar(flat).addScaledVector(sole,f==='tuck'?0:slope)}
    m.aimWorld(b[S+'Foot'],b[S+'ToeBase'],dir);
    if(sole)m.contact.roll(b[S+'Foot'],dir.normalize(),m.contact.angle(m.contact.sole[s].clone().applyQuaternion(b[S+'Foot'].getWorldQuaternion(Q())),sole,dir));
    // hands that carry weight lie flat, fingers forward
    if((o.touch||[]).includes('w')||o.hands==='flat'){const hand=b[S+'Hand'];if(!(o['arm'+s]!=null&&d('w','s').normalize().y>-.4)){const fd=(Math.abs(spine.x)+Math.abs(spine.z)>.35?V(spine.x,0,spine.z):front.clone()).normalize();fd.y=-.06;
      m.aimWorld(hand,b[S+'HandMiddle1'],fd);const palm=()=>m.contact.palm[s].clone().applyQuaternion(hand.getWorldQuaternion(Q()));m.contact.roll(hand,fd.normalize(),m.contact.angle(palm(),V(0,-1,0),fd));
      const t1=b[S+'HandThumb1'],t4=b[S+'HandThumb4'],td=V().subVectors(t4.getWorldPosition(V()),t1.getWorldPosition(V()));td.y=0;m.aimWorld(t1,t4,td)}} // thumbs on the floor, not through it
  }
  if(meet>0){ // palms together, faded in from the arms as they are
    const bones=['l','r'].flatMap(s=>['Arm','ForeArm','Hand','HandThumb1'].map(n=>b[SIDE[s]+n])),was=bones.map(x=>x.quaternion.clone());
    m.contact.off=null;m.contact.arms(1);m.contact.off=null;bones.forEach((x,i)=>x.quaternion.slerpQuaternions(was[i],x.quaternion.clone(),meet))}
  root.quaternion.copy(turn);root.updateMatrixWorld(true);
}
// rest the lowest part of the body on the floor
export function ground(m,skip){let y=1e9;m.root.updateMatrixWorld(true);for(const n in SKIN)if(!skip?.test(n))y=Math.min(y,m.b[n].getWorldPosition(V()).y-SKIN[n]);m.root.position.y-=y;m.root.updateMatrixWorld(true);return y}

/* ---- keyframes ---- */
const cache=new Map();
function solve(m,p){
  if(cache.has(p.key))return cache.get(p.key);
  const ry=m.root.rotation.y;m.root.rotation.y=0;
  if(!p.free){m.root.position.set(0,0,0);m.pose(fig3(p.fig))}
  else{
    const src=Object.fromEntries(Object.entries(p.pts).map(([k,v])=>[k,V(...v)])),axis=p.view==='side'?V().subVectors(src.rh,src.lh).normalize():V(0,0,1),o={...p.o,touch:p.touch};
    if(p.side==='r')for(const k in p.o)if(/^(arm|foot|flat)[lr]$/.test(k))o[k.slice(0,-1)+(k.at(-1)==='l'?'r':'l')]=p.o[k];
    if(p.side==='r'&&p.sided)for(const k of ['arm','foot'])for(const [x,y] of [['l','r'],['r','l']])if(p.o[k+x]==null)delete o[k+y];
    o.ahead=p.view==='side'?V(p.side==='r'?1:-1,0,0):V(0,0,1);
    const set=a=>{const P={};for(const k in src)P[k]=src[k].clone().applyAxisAngle(axis,a);freePose(m,P,o);m.root.updateMatrixWorld(true)};
    let a=0;set(0);
    if(p.touch){ // tip the whole body until both supports are level (the first one `above` the other, when something thicker lies under it)
      const low=x=>Math.min(...['Left','Right'].map(S=>m.b[S+TOUCH[x]].getWorldPosition(V()).y-SKIN[S+TOUCH[x]])),gap=t=>{set(t);return low(p.touch[0])-low(p.touch[1])-(o.above||0)};
      let x0=0,g0=gap(0),x1=.08,g1=gap(x1);for(let i=0;i<9&&Math.abs(g1)>.0015&&Math.abs(g1-g0)>1e-6;i++){const x=clamp(x1-g1*(x1-x0)/(g1-g0),-.9,.9);x0=x1;g0=g1;x1=x;g1=gap(x)}a=x1;set(a)}
    if(o.plant!=null){ // bend the arms so the palms reach the floor, `plant` ahead of the shoulders
      ground(m,/Hand|Fore/);const un=v=>v.applyAxisAngle(axis,-a);
      for(const s of ['l','r']){const at=n=>m.b[SIDE[s]+n].getWorldPosition(V()),A=at('Arm'),L1=A.distanceTo(at('ForeArm')),L2=at('ForeArm').distanceTo(at('Hand')),to=o.ahead.clone().multiplyScalar(o.plant);to.y=SKIN.LeftHand-A.y;
        const d=clamp(to.length(),Math.abs(L1-L2)+.02,L1+L2-.002);to.normalize();const q=(L1*L1-L2*L2+d*d)/(2*d),h=Math.sqrt(Math.max(0,L1*L1-q*q)),pole=o.ahead.clone().multiplyScalar(-1);pole.addScaledVector(to,-pole.dot(to)).normalize();
        const e=to.clone().multiplyScalar(q).addScaledVector(pole,h),w=to.multiplyScalar(d).sub(e);src[s+'e']=src[s+'s'].clone().add(un(e));src[s+'w']=src[s+'e'].clone().add(un(w))}
      set(a)}
    ground(m);
    // centre the body over its place on the mat
    let lo=9,hi=-9;for(const n in SKIN){const x=m.b[n].getWorldPosition(V()).x;lo=Math.min(lo,x);hi=Math.max(hi,x)}m.root.position.x-=(lo+hi)/2;
  }
  const k={q:Object.fromEntries(MOVED.map(n=>[n,m.b[n].quaternion.clone()])),x:m.root.position.x,free:p.free,lift:p.o?.lift||0};
  m.root.rotation.y=ry;cache.set(p.key,k);return k;
}
function put(m,k){m.reset();for(const n of MOVED)m.b[n].quaternion.copy(k.q[n])}
// show one pose without movement (thumbnails)
export function still(m,p){const k=solve(m,p);put(m,k);m.root.position.set(k.x,0,0);ground(m);m.root.position.y+=k.lift}

const LINKS={stand:['fold','kneel'],fold:['stand','four'],four:['fold','prone','kneel'],prone:['four'],kneel:['stand','four','sit'],sit:['kneel','supine'],supine:['sit']};
const STOP={fold:['forwardFold',''],four:['table',''],prone:['cobra',''],kneel:['vajra',''],sit:['staff',''],stand:null};
export const restPose=()=>({key:'rest',fig:REST,at:'stand'});
function route(a,b){
  const seen={[a]:null},q=[a];while(q.length){const x=q.shift();if(x===b)break;for(const y of LINKS[x])if(!(y in seen)){seen[y]=x;q.push(y)}}
  const r=[];for(let x=seen[b];x&&x!==a;x=seen[x])r.unshift(x);return r.map(x=>STOP[x]?pose(...STOP[x]):restPose());
}

export class Coach{
  constructor(m){this.m=m;this.base=V();this.p=restPose();this.std=new CoachMotion(m,fig3(REST));this.std.base=this.base;this.path=null;this.breath=0;this.clock=0}
  get free(){return!!(this.path||this.p.free)}
  // seconds the change takes
  go(p){
    const from=this.p;this.p=p;
    if(!p.free&&!from.free&&!this.path){this.std.go(fig3(p.fig));return this.std.T}
    const m=this.m,now={q:Object.fromEntries(MOVED.map(n=>[n,m.b[n].quaternion.clone()])),x:m.root.position.x-this.base.x};
    const steps=[...route(from.at||'stand',p.at||'stand'),p],keep=m.root.position.clone(),off=m.contact.off;
    if((from.view==='side')!==(p.view==='side')&&(from.at||'stand')==='stand'&&(p.at||'stand')==='stand'&&from.key!=='rest'&&p.key!=='rest')steps.unshift(restPose());
    this.path=steps.map((s,i)=>({k:solve(m,s),T:i<steps.length-1?1.25:2.1}));this.i=0;this.t=0;this.from=now;m.root.position.copy(keep);m.contact.off=off;this.blend(0);
    return this.path.reduce((s,x)=>s+x.T,0);
  }
  blend(u){const {m,from:a}=this,b=this.path[this.i].k,e=ease(u),arm=ease(clamp((u-.06)/.94,0,1));m.reset();
    for(const n of MOVED)m.b[n].quaternion.slerpQuaternions(a.q[n],b.q[n],/Arm|Hand/.test(n)?arm:e);this.x=lerp(a.x,b.x,e);this.lift=lerp(a.lift||0,b.lift,e);
    // legs part a little on the way, so they do not brush through each other
    const w=Math.sin(Math.PI*Math.sqrt(e))*.17;if(w>.002){m.root.updateMatrixWorld(true);const f=V(0,0,1).applyQuaternion(m.b.Hips.getWorldQuaternion(Q()).multiply(m.contact.bind.Hips));m.contact.roll(m.b.LeftUpLeg,f,w);m.contact.roll(m.b.RightUpLeg,f,-w)}}
  update(dt,breath){
    this.clock+=dt;const m=this.m;
    if(!this.path&&!this.p.free){this.std.update(dt,breath);return}
    if(breath==null)breath=.5-.5*Math.cos(this.clock*Math.PI/4);this.breath=damp(this.breath,breath,2.5,dt);
    if(this.path){const s=this.path[this.i];this.t=Math.min(1,this.t+dt/s.T);this.blend(this.t);
      if(this.t>=1){this.from=s.k;this.t=0;if(++this.i>=this.path.length){this.path=null;if(!this.p.free){this.std=new CoachMotion(m,fig3(this.p.fig));this.std.base=this.base;this.std.breath=this.breath;this.std.update(0,breath);return}}}
    }else{put(m,this.from);this.x=this.from.x;this.lift=this.from.lift}
    // breathing: the chest opens a little
    const r=(this.breath-.5)*.045;m.b.Spine2.quaternion.multiply(Q().setFromAxisAngle(V(1,0,0),-r));
    m.root.position.set(0,0,0);ground(m);const y=m.root.position.y+this.lift;m.root.position.set(this.x,y,0).applyQuaternion(m.root.quaternion).add(this.base);
  }
}
