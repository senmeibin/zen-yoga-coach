// Movement: arc-based coach transitions with real foot steps, and smoothing for the tracked avatar.
import * as THREE from 'three';
import {V,palmsMeet} from './mannequin.js';

const {clamp,lerp}=THREE.MathUtils;
const DEG=180/Math.PI,SIDES=['l','r'],OUT={l:-1,r:1}; // outward x of each side
const ease=u=>{u=clamp(u,0,1);return u*u*u*(u*(u*6-15)+10)};
const span=(u,a,b)=>clamp((u-a)/(b-a),0,1);
const bump=u=>Math.sin(Math.PI*clamp(u,0,1));
const wrap=a=>((a+180)%360+360)%360-180;

/* Arm directions as angles in the front plane: 0 = down, 90 = out to the side, 180 = up.
   Interpolating the angle makes arms sweep around the body instead of cutting through it. */
export function toAngle(d,s){let a=Math.atan2(d.x*OUT[s],-d.y)*DEG;if(a<-90)a+=360;return{a,z:Math.asin(clamp(d.z/(d.length()||1),-1,1))*DEG}}
function toDir(a,z,s,out){const r=a/DEG,c=Math.cos(z/DEG);return out.set(Math.sin(r)*OUT[s]*c,-Math.cos(r)*c,Math.sin(z/DEG))}

/* A solved pose: angles for the upper body, exact positions for hips and feet. */
export function solve(m,P){
  m.root.position.set(0,0,0);const ry=m.root.rotation.y;m.root.rotation.y=0;m.pose(P);
  const at=n=>m.b[n].getWorldPosition(V()),k={y:m.root.position.y,x:0,foot:{},pole:{},arm:{},meet:palmsMeet(P)};
  const sp=V().addVectors(P.ls,P.rs).sub(P.lh).sub(P.rh);
  k.spine={a:Math.atan2(sp.x,sp.y)*DEG,z:Math.asin(clamp(sp.z/sp.length(),-1,1))*DEG};
  for(const s of SIDES){const S=s==='l'?'Right':'Left';
    const h=at(S+'UpLeg'),n=at(S+'Leg'),a=at(S+'Foot'),line=V().subVectors(a,h).normalize();
    k.foot[s]=a;const off=n.sub(h);k.pole[s]=off.addScaledVector(line,-off.dot(line)).add(V().set(OUT[s]*.004,0,.012)).normalize();
    const u=toAngle(V().subVectors(P[s+'e'],P[s+'s']),s),f=toAngle(V().subVectors(P[s+'w'],P[s+'e']),s);
    k.arm[s]={a:u.a,z:u.z,bend:wrap(f.a-u.a),fz:f.z};
  }
  m.root.rotation.y=ry;return k;
}
const copy=k=>({meet:k.meet,y:k.y,x:k.x,spine:{...k.spine},foot:{l:k.foot.l.clone(),r:k.foot.r.clone()},pole:{l:k.pole.l.clone(),r:k.pole.r.clone()},arm:{l:{...k.arm.l},r:{...k.arm.r}}});

export class CoachMotion{
  constructor(m,P){this.m=m;this.base=V();this.to=solve(m,P);this.from=copy(this.to);this.cur=copy(this.to);this.t=1;this.T=1;this.breath=0;this.clock=0;this.windows={};
    const len=(a,b)=>m.b[a].getWorldPosition(V()).distanceTo(m.b[b].getWorldPosition(V()));
    this.L1=len('LeftUpLeg','LeftLeg');this.L2=len('LeftLeg','LeftFoot')}
  go(P){
    const off=this.m.contact.off;this.from=copy(this.cur);this.to=solve(this.m,P);this.m.contact.off=off; // solving must not disturb the easing
    this.t=0;const a=this.from,b=this.to;
    let turn=Math.abs(b.spine.a-a.spine.a)*1.5;for(const s of SIDES)turn=Math.max(turn,Math.abs(b.arm[s].a-a.arm[s].a),Math.abs(b.arm[s].bend-a.arm[s].bend));
    const d={l:a.foot.l.distanceTo(b.foot.l),r:a.foot.r.distanceTo(b.foot.r)};
    const high=(k,f)=>k.foot[f].y-Math.min(k.foot.l.y,k.foot.r.y)>.2;
    this.raise={l:high(a,'l')||high(b,'l'),r:high(a,'r')||high(b,'r')};
    // feet move one after the other so one is always planted: a raised foot comes down first and goes up last
    const early=f=>(high(a,f)?4:0)-(high(b,f)?2:0)+(d[f]>=d[f==='l'?'r':'l']?1:0);
    const both=d.l>.03&&d.r>.03,first=early('l')>=early('r')?'l':'r',second=first==='l'?'r':'l';
    this.windows={[first]:both?[.04,.5]:[.1,.8],[second]:both?[.44,.9]:[.1,.8]};this.d=d;
    this.T=clamp(1.5+turn/180*1.1+(both?.6:0),1.6,3.2);
  }
  // breath: 0 = exhaled, 1 = inhaled
  update(dt,breath){
    this.clock+=dt;this.t=Math.min(1,this.t+dt/this.T);
    if(breath==null)breath=.5-.5*Math.cos(this.clock*Math.PI/4);
    this.breath=THREE.MathUtils.damp(this.breath,breath,2.5,dt);
    const {from:a,to:b,cur:c,t:u,m}=this,mid=bump(ease(u));
    const e=ease(span(u,0,.85));
    c.spine.a=lerp(a.spine.a,b.spine.a,e);c.spine.z=lerp(a.spine.z,b.spine.z,e);
    c.meet=b.meet>a.meet?lerp(a.meet,b.meet,ease(span(u,.55,1))):lerp(a.meet,b.meet,ease(span(u,0,.35))); // join last, part first
    c.y=lerp(a.y,b.y,ease(span(u,.03,.92)));
    let shift=0;
    for(const s of SIDES){
      const w=this.windows[s],k=w?span(u,w[0],w[1]):1,ke=ease(k),far=this.d?.[s]||0;
      c.foot[s].lerpVectors(a.foot[s],b.foot[s],ke);
      if(this.raise?.[s])c.foot[s].y+=c.y-lerp(a.y,b.y,ke); // a raised foot travels with the hips
      c.pole[s].lerpVectors(a.pole[s],b.pole[s],ke);c.pole[s].x+=OUT[s]*.5*mid;c.pole[s].normalize();
      if(far>.03){c.foot[s].y+=Math.min(.09,far*.35)*bump(ke);shift+=-OUT[s]*.055*bump(k)} // lift, and lean over the planted leg
      const A=a.arm[s],B=b.arm[s],up=x=>lerp(A.a,B.a,ease(span(x,.04,.94)));
      c.arm[s].a=up(u);c.arm[s].z=lerp(A.z,B.z,ease(u));
      c.arm[s].bend=lerp(A.bend,B.bend,ease(span(u,.08,1)));c.arm[s].fz=lerp(A.fz,B.fz,ease(u));
      c.arm[s].lag=u<1?up(Math.max(0,u-.07))-c.arm[s].a:0; // forearm trails the upper arm
      c.arm[s].front=Math.min(1,Math.abs(B.a-A.a)/90)*14*mid;
      if(far>.15&&Math.min(A.a,B.a)<60&&Math.max(A.a,B.a)<100)c.arm[s].front+=30*bump(span(u,0,1)); // a low hand passes in front of the leg stepping past it
    }
    this.apply(c,shift,mid,dt);
  }
  apply(c,shift,mid,dt=0){
    const {m,L1,L2,base}=this,b=m.b,root=m.root,br=this.breath,sway=Math.sin(this.clock*.7)*.006;
    const D=V(),inv=new THREE.Quaternion(),yaw=new THREE.Quaternion().setFromEuler(root.rotation);inv.copy(yaw).invert();
    m.reset();root.position.set(0,0,0);root.updateMatrixWorld(true);
    const local=(n,o)=>b[n].getWorldPosition(o).applyQuaternion(inv);
    const hip={l:local('RightUpLeg',V()),r:local('LeftUpLeg',V())},rx=c.x+shift+sway;
    // sink a little on the exhale and while stepping; never stretch a leg past its length
    // (knees stay soft while moving: a leg snapping in and out of dead straight looks mechanical)
    let y=c.y-.001-.003*(1-br)-.025*mid;const max=(L1+L2)*(.9995-.02*ease(Math.min(1,mid*2.5)));
    for(const s of SIDES){const dx=c.foot[s].x-hip[s].x-rx,dz=c.foot[s].z-hip[s].z;y=Math.min(y,c.foot[s].y+Math.sqrt(Math.max(.01,max*max-dx*dx-dz*dz))-hip[s].y)}
    root.position.set(rx,y,0).applyQuaternion(yaw).add(base);root.updateMatrixWorld(true);m.begin();
    m.aim(b.Spine,b.Neck,toDir(180-(c.spine.a+Math.sin(this.clock*.7)*.4),c.spine.z-1.2*br,'r',D).clone());
    if(c.turn)m.contact.roll(b.Spine,V().set(0,1,0),c.turn); // waist
    for(const s of SIDES){const S=s==='l'?'Right':'Left',A=c.arm[s],lift=1.8*(br-.5);
      m.aim(b[S+'Arm'],b[S+'ForeArm'],toDir(A.a+lift,A.z+(A.front||0),s,D));
      m.aim(b[S+'ForeArm'],b[S+'Hand'],toDir(A.a+lift*1.4+A.bend+(A.lag||0),A.fz+(A.front||0)*1.3,s,D));
      const h=hip[s].clone();h.x+=rx;h.y+=y;
      const to=V().subVectors(c.foot[s],h),d=clamp(to.length(),Math.abs(L1-L2)+.01,L1+L2-1e-5);to.normalize();
      const q=(L1*L1-L2*L2+d*d)/(2*d),o=Math.sqrt(Math.max(0,L1*L1-q*q));
      const pole=c.pole[s].clone().addScaledVector(to,-c.pole[s].dot(to)).normalize();
      const knee=to.clone().multiplyScalar(q).addScaledVector(pole,o);
      m.aim(b[S+'UpLeg'],b[S+'Leg'],knee);m.aim(b[S+'Leg'],b[S+'Foot'],to.multiplyScalar(d).sub(knee));
    }
    m.contact.legs(false);m.contact.arms(c.meet,dt);
  }
}

/* Are the tracked person's palms together? The measured wrists of joined hands stay a hand's width apart and jitter,
   above all in depth, so this looks at wrists and knuckles, trusts depth less, and does not let go at the first wobble.
   expected: the pose asks for it, so less proof is needed. */
export class Palms{
  constructor(){this.v=0;this.on=false}
  update(P,dt,expected=false){
    const w=P.ls.distanceTo(P.rs)||1,gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,(a.z-b.z)*.4)/w,d=Math.min(gap(P.lw,P.rw),P.lf?gap(P.lf,P.rf)+.05:9),x=(P.rw.x-P.lw.x)/w;
    const near=expected?.62:.42,far=expected?.9:.65;if(x<-.35)this.on=false;else if(d<near)this.on=true;else if(d>far)this.on=false;
    return this.v=clamp(this.v+(this.on?dt:-dt)/.35,0,1);
  }
}

/* One Euro filter: steady when you hold still, quick when you move. */
const alpha=(fc,dt)=>1/(1+1/(2*Math.PI*fc*dt));
export class AvatarSmoother{
  constructor(){this.goal=null;this.P=null}
  push(P,dt){ // once per detection
    if(!this.goal){this.goal=P;this.vel={};for(const k in P)this.vel[k]=V();this.P=Object.fromEntries(Object.entries(P).map(([k,v])=>[k,v.clone()]));return}
    dt=clamp(dt,.01,.3);const v=V();
    for(const k in P){v.subVectors(P[k],this.goal[k]).divideScalar(dt);this.vel[k].lerp(v,alpha(2,dt));
      this.goal[k].lerp(P[k],alpha(1.8+6*this.vel[k].length(),dt))}
  }
  update(dt){ // once per drawn frame: glide between detections
    if(!this.goal)return null;const a=1-Math.exp(-dt/.04);for(const k in this.P)this.P[k].lerp(this.goal[k],a);return this.P;
  }
}
