// Moves the coach through a flow without ever stopping: every value follows one smooth curve through all the keys.
import * as THREE from 'three';
import {fig3} from './mannequin.js';
import {CoachMotion,solve,toAngle} from './motion.js';
import {REST,pose} from './poses.js';
import {timeline} from './flows.js';

const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),{clamp,lerp,smoothstep}=THREE.MathUtils,OUT={l:-1,r:1},SIDES=['l','r'];
const ease=u=>{u=clamp(u,0,1);return u*u*u*(u*(u*6-15)+10)},bump=u=>Math.sin(Math.PI*clamp(u,0,1));

export class FlowMotion extends CoachMotion{
  constructor(m,cls){
    super(m,fig3(REST));this.line=timeline(cls);this.time=0;const L=m.contact.len.l;this.L=[L.u,L.f];const rest=this.rest0=solve(m,fig3(REST)),R=L.u+L.f;
    const down={l:[.14,-.95,.06],r:[.14,-.95,.06]};
    const make=x=>{
      if(x.fig){const p=pose(...x.fig),P=fig3(p.fig),s=solve(m,P),h={};
        for(const q of SIDES){const u=P[q+'e'].clone().sub(P[q+'s']).normalize(),f=P[q+'w'].clone().sub(P[q+'e']).normalize(),v=u.clone().multiplyScalar(L.u).addScaledVector(f,L.f).divideScalar(R);h[q]=[v.x*OUT[q],v.y,v.z];
          const d=v.clone().normalize(),e=u.addScaledVector(d,-u.dot(d));h[q+'p']=e.length()>.12?e.normalize():null}
        return{y:s.y,x:s.x,a:s.spine.a,z:s.spine.z,turn:0,meet:s.meet,foot:s.foot,pole:s.pole,h}}
      const st=x.stance??.12,sink=x.sink||0,foot={},pole={};
      for(const q of SIDES){foot[q]=rest.foot[q].clone();foot[q].x=OUT[q]*st;pole[q]=V(OUT[q]*(.25+st*1.5),0,1).normalize()}
      // a wide stance lowers the hips by itself: start from straight legs and sink from there
      const leg=(this.L1+this.L2)*.995,drop=leg-Math.sqrt(Math.max(.01,leg*leg-Math.max(0,st-.09)**2));
      return{y:rest.y-drop-sink,x:x.shift||0,a:x.lean||0,z:0,turn:x.turn||0,meet:0,foot,pole,h:{l:x.l,r:x.r}}};
    const start={...make({l:down.l,r:down.r,stance:.1}),at:this.line.keys[0].from,from:0,breath:'out'};
    this.K=[start,...this.line.keys.map(k=>({...make(k),at:k.at,from:k.from,breath:k.breath,move:k.move}))];
    this.cur={...this.cur,y:start.y};this.blendFrom=null;this.blendT=1;
  }
  get end(){return this.line.end+1.5}
  moveAt(t=this.time){return clamp(this.line.moves.findIndex(m=>t<m.to),-1,99)===-1?this.line.moves.length-1:this.line.moves.findIndex(m=>t<m.to)}
  // which breath, and how far through it (0..1)
  breathAt(t=this.time){const i=this.K.findIndex(k=>t<k.at);if(i<1)return{kind:i===0?'out':this.K.at(-1).breath,left:0};let j=i;while(this.K[j+1]&&this.K[j+1].breath===this.K[i].breath&&this.K[j+1].move===this.K[i].move)j++;return{kind:this.K[i].breath,left:this.K[j].at-t}}
  seek(t){this.blendFrom=this.last;this.blendT=0;this.time=t}
  sample(t){
    const K=this.K;let i=K.findIndex(k=>t<k.at);if(i<0)i=K.length-1;const b=K[i],a=K[Math.max(0,i-1)];if(i===0||t>=b.at)return{...b,h:{l:[...b.h.l],r:[...b.h.r],lp:b.h.lp,rp:b.h.rp},shift:0,step:0};
    const T=b.at-a.at,u=clamp((t-a.at)/T,0,1),p=K[Math.max(0,i-2)],n=K[Math.min(K.length-1,i+1)];
    // Hermite curve; speed at each key comes from its neighbours, zero where the direction reverses
    const H=[2*u**3-3*u*u+1,u**3-2*u*u+u,-2*u**3+3*u*u,u**3-u*u],dt0=Math.max(.5,b.at-p.at),dt1=Math.max(.5,n.at-a.at);
    const slope=(x,y,z,d)=>(y-x)*(z-y)<=0?0:(z-x)/d*.9,cv=g=>{const x=g(p),y=g(a),z=g(b),w=g(n);return H[0]*y+H[1]*T*(i<2?0:slope(x,y,z,dt0))+H[2]*z+H[3]*T*(n===b?0:slope(y,z,w,dt1))};
    const c={y:cv(k=>k.y),x:cv(k=>k.x),a:cv(k=>k.a),z:cv(k=>k.z),turn:cv(k=>k.turn),meet:b.meet>a.meet?lerp(a.meet,b.meet,smoothstep(u,.55,1)):lerp(a.meet,b.meet,smoothstep(u,0,.35)),h:{},foot:{},pole:{},shift:0,step:0};
    for(const s of SIDES){c.h[s]=[0,1,2].map(j=>cv(k=>k.h[s][j]));const pa=a.h[s+'p'],pb=b.h[s+'p'];c.h[s+'p']=pa||pb?[pa,pb,ease(u)]:null}
    // hands travelling between far apart places swing forward, around the body
    for(const s of SIDES){const d=Math.hypot(...[0,1].map(j=>b.h[s][j]-a.h[s][j]));if(d>.9)c.h[s][2]+=.22*(d-.7)*bump(u);
      // a straight way that would cut past the shoulder is bent out to the front instead
      const A=a.h[s],B=b.h[s],ab=[0,1,2].map(j=>B[j]-A[j]),L=ab.reduce((x,v)=>x+v*v,0)||1,q=clamp(-A.reduce((x,v,j)=>x+v*ab[j],0)/L,0,1),gap=Math.hypot(...A.map((v,j)=>v+ab[j]*q));if(gap<.75)c.h[s][2]+=(.78-gap)*1.05*Math.pow(bump(u),.8)}
    // feet: one after the other, only when the stance changes
    const dl=a.foot.l.distanceTo(b.foot.l),dr=a.foot.r.distanceTo(b.foot.r),two=dl>.03&&dr>.03;
    for(const s of SIDES){const d=s==='l'?dl:dr,w=two?(s==='l'?[.06,.48]:[.46,.9]):[.12,.8],q=clamp((u-w[0])/(w[1]-w[0]),0,1),e=ease(q);
      c.foot[s]=a.foot[s].clone().lerp(b.foot[s],e);c.pole[s]=a.pole[s].clone().lerp(b.pole[s],e).normalize();if(d>.03){c.foot[s].y+=Math.min(.07,d*.3)*bump(e);c.shift-=OUT[s]*.05*bump(q);c.step=Math.max(c.step,bump(q))}}
    return c;
  }
  update(dt,breath=null){
    this.clock+=dt;this.time+=dt;const c=this.sample(this.time);
    if(this.blendT<1&&this.blendFrom){this.blendT=Math.min(1,this.blendT+dt/1.6);const e=ease(this.blendT),f=this.blendFrom;for(const k of ['y','x','a','z','turn','meet'])c[k]=lerp(f[k],c[k],e);for(const s of SIDES){c.h[s]=c.h[s].map((v,i)=>lerp(f.h[s][i],v,e));c.foot[s]=f.foot[s].clone().lerp(c.foot[s],e);c.pole[s]=f.pole[s].clone().lerp(c.pole[s],e).normalize()}}
    this.last=c;
    const kind=this.breathAt().kind;this.breath=THREE.MathUtils.damp(this.breath,kind==='in'?1:0,1.1,dt);
    const [L1,L2]=this.L,R=L1+L2,yaw=c.turn*Math.PI/180,arm={};
    for(const s of SIDES){
      const v=V(c.h[s][0]*OUT[s],c.h[s][1],c.h[s][2]).multiplyScalar(R),d=clamp(v.length(),Math.abs(L1-L2)+.06,R*.985),dir=v.clone().normalize();
      const hi=smoothstep(c.h[s][1],.25,.8),pole=V(OUT[s]*lerp(.75,1,hi),lerp(-.75,-.1,hi),lerp(-.3,.25,hi)); // elbows hang, and open sideways overhead
      const g=c.h[s+'p'];if(g){const a=(g[0]||pole).clone().normalize(),b=(g[1]||pole).clone().normalize();pole.copy(a.lerp(b,g[2]))}
      pole.addScaledVector(dir,-pole.dot(dir)).normalize();const q=(L1*L1-L2*L2+d*d)/(2*d),h=Math.sqrt(Math.max(0,L1*L1-q*q)),e=dir.clone().multiplyScalar(q).addScaledVector(pole,h),f=dir.multiplyScalar(d).sub(e),up=V(0,1,0);
      // the arms turn with the waist
      e.applyAxisAngle(up,yaw);f.applyAxisAngle(up,yaw);const A=toAngle(e,s),B=toAngle(f,s);arm[s]={a:A.a,z:A.z,bend:B.a-A.a,fz:B.z};
    }
    this.apply({y:c.y,x:c.x,spine:{a:c.a,z:c.z},foot:c.foot,pole:c.pole,arm,meet:c.meet,turn:yaw},c.shift,c.step*.5,dt);
  }
}
