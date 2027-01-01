// Gives the skeleton a body: after a pose is set, hands, arms and feet are moved out of whatever they sank into,
// palms are turned to face each other when they meet, and feet lie flat on the floor or against the other leg.
import * as THREE from 'three';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),{clamp,lerp,smoothstep}=THREE.MathUtils;
const Q=()=>new THREE.Quaternion(),UP=V(0,1,0);
const SIDE={l:'Right',r:'Left'},OUT={l:-1,r:1}; // the person's left drives the model's right (mirror)

const PALMS=.06; // distance between the wrists when the palms touch

// closest points of segments ab and cd → parameters s,t
function closest(a,b,c,d){
  const u=b.clone().sub(a),v=d.clone().sub(c),w=a.clone().sub(c),A=u.dot(u),B=u.dot(v),C=v.dot(v),D=u.dot(w),E=v.dot(w),den=A*C-B*B;
  let s=den>1e-9?clamp((B*E-C*D)/den,0,1):0,t=C>1e-9?clamp((B*s+E)/C,0,1):0;s=A>1e-9?clamp((B*t-D)/A,0,1):0;return[s,t];
}
const mix=(a,b,t)=>a.clone().lerp(b,t);

export class Contact{
  constructor(m){ // m is in its bind pose here
    this.m=m;const b=m.b;m.root.updateMatrixWorld(true);const at=n=>b[n].getWorldPosition(V());
    this.rest={};for(const [n,q] of m.rest)this.rest[n.uuid]=q;
    const inv=b.Head.matrixWorld.clone().invert(),hd=at('Head'),tp=at('HeadTop_End');
    this.buns=[tp.clone().add(V(0,.05,-.035)).applyMatrix4(inv)]; // the top knot, carried by the head
    // turns a bone's own axes back to the bind pose's world axes
    this.bind={Hips:b.Hips.getWorldQuaternion(Q()).invert()};for(const S of ['Left','Right'])this.bind[S+'UpLeg']=b[S+'UpLeg'].getWorldQuaternion(Q()).invert();
    this.len={};this.palm={};this.sole={};this.toe={};
    for(const s of ['l','r']){const S=SIDE[s],wq=n=>b[n].getWorldQuaternion(Q()).invert();
      this.len[s]={u:at(S+'Arm').distanceTo(at(S+'ForeArm')),f:at(S+'ForeArm').distanceTo(at(S+'Hand')),h:at(S+'Hand').distanceTo(at(S+'HandMiddle4')),t:at(S+'UpLeg').distanceTo(at(S+'Leg')),c:at(S+'Leg').distanceTo(at(S+'Foot'))};
      this.palm[s]=V(0,-1,0).applyQuaternion(wq(S+'Hand'));this.sole[s]=V(0,-1,0).applyQuaternion(wq(S+'Foot'));
      const t=at(S+'ToeBase').sub(at(S+'Foot')).normalize();this.toe[s]=V(OUT[s]*.22,t.y,Math.hypot(t.x,t.z)).normalize()}
  }
  reset(...names){for(const n of names){const x=this.m.b[n];x.quaternion.copy(this.rest[x.uuid])}this.m.b[names[0]].updateMatrixWorld(true)}
  // turn a bone about an axis (world)
  roll(bone,axis,angle){if(Math.abs(angle)<1e-4)return;const w=bone.getWorldQuaternion(Q()).premultiply(Q().setFromAxisAngle(axis,angle));bone.quaternion.copy(bone.parent.getWorldQuaternion(Q()).invert().multiply(w));bone.updateMatrixWorld(true)}
  // signed angle that turns `from` to `to` about `axis`
  angle(from,to,axis){const f=from.clone().addScaledVector(axis,-from.dot(axis)).normalize(),t=to.clone().addScaledVector(axis,-to.dot(axis)).normalize();return Math.atan2(V().crossVectors(f,t).dot(axis),f.dot(t))}
  aim(bone,child,dir){this.m.aimWorld(this.m.b[bone],this.m.b[child],dir)}

  legs(bothFree){
    const {m,len}=this,b=m.b,at=n=>b[n].getWorldPosition(V()),yaw=m.root.getWorldQuaternion(Q()),lat=V(1,0,0).applyQuaternion(yaw),fwd=V(0,0,1).applyQuaternion(yaw);
    const J={};for(const s of ['l','r'])J[s]={h:at(SIDE[s]+'UpLeg'),k:at(SIDE[s]+'Leg'),a:at(SIDE[s]+'Foot')};
    const dy=J.l.a.y-J.r.a.y,up={l:smoothstep(dy,.1,.3),r:smoothstep(-dy,.1,.3)};
    for(let round=0;round<(bothFree?4:2);round++)for(const s of ['l','r']){const o=s==='l'?'r':'l',me=J[s],ot=J[o],out=OUT[s],free=up[s]>0?1:up[o]>0||!bothFree?0:.5;if(!free)continue;
      // the ankle stays on its own side of the other leg: clear of the trousers when raised, a shoe's width when standing
      const onThigh=me.a.y>ot.k.y,[p,q]=onThigh?[ot.k,ot.h]:[ot.a,ot.k],t=clamp((me.a.y-p.y)/((q.y-p.y)||1),0,1),axis=mix(p,q,t);
      const gap=lerp(.19,.205,up[s]),d=me.a.clone().sub(axis),side=d.dot(lat)*out,front=d.dot(fwd);
      const near=1-smoothstep(Math.abs(front),.16,.26),need=Math.max(0,gap-side)*near*(up[s]?1:free*(Math.abs(dy)<.1?1:0));
      if(need<=1e-4&&(up[s]<=0||round))continue;
      me.a.addScaledVector(lat,out*need);
      if(up[s]>0)me.a.addScaledVector(fwd,-front*.8*near*up[s]); // rest the foot on the side of the leg, not in front
      // knee: same bend direction, new reach
      const to=me.a.clone().sub(me.h),D=clamp(to.length(),Math.abs(len[s].t-len[s].c)+.02,len[s].t+len[s].c-1e-4);to.normalize();
      const pole=me.k.clone().sub(me.h);pole.addScaledVector(to,-pole.dot(to));if(pole.lengthSq()<1e-6)pole.copy(fwd);pole.normalize();
      if(up[s]>0){pole.addScaledVector(lat,out*.8*up[s]);pole.addScaledVector(to,-pole.dot(to)).normalize()}
      const c=(len[s].t**2-len[s].c**2+D*D)/(2*D),e=Math.sqrt(Math.max(0,len[s].t**2-c*c));
      // keep the knees apart as well, by turning the bend outwards
      const kx=me.h.clone().addScaledVector(to,c).addScaledVector(pole,e).sub(ot.k).dot(lat)*out,tight=Math.max(0,.19-kx);if(tight>0&&e>.01){pole.addScaledVector(lat,out*Math.min(1.5,tight/e));pole.addScaledVector(to,-pole.dot(to)).normalize()}
      me.k=me.h.clone().addScaledVector(to,c).addScaledVector(pole,e);me.a=me.h.clone().addScaledVector(to,D);me.moved=true;
    }
    for(const s of ['l','r']){const S=SIDE[s],me=J[s];
      if(me.moved){this.reset(S+'UpLeg',S+'Leg',S+'Foot');this.aim(S+'UpLeg',S+'Leg',me.k.clone().sub(me.h));this.aim(S+'Leg',S+'Foot',me.a.clone().sub(me.k))}
      // foot: flat and slightly turned out; when raised, toes down with the sole against the other leg
      const flat=this.toe[s].clone().applyQuaternion(yaw),slope=-this.toe[s].y, // the foot bone runs down towards the toes, the sole does not
        hang=V(0,-.93,.36).applyQuaternion(yaw).multiplyScalar(Math.sqrt(1-slope*slope)).addScaledVector(lat,-OUT[s]*slope),u=up[s],dir=flat.lerp(hang,u).normalize();
      this.aim(S+'Foot',S+'ToeBase',dir);
      const want=V(0,-1,0).lerp(lat.clone().multiplyScalar(-OUT[s]),u);
      this.roll(b[S+'Foot'],dir,this.angle(this.sole[s].clone().applyQuaternion(b[S+'Foot'].getWorldQuaternion(Q())),want,dir));
    }
  }

  // meet 0..1: how much the two hands belong together (palms joined)
  // dt: seconds since the last frame, to ease corrections in and out; leave out for a still
  // cross 0..1: the arms are meant to be crossed, so part them front to back instead of uncrossing them
  arms(meet=0,dt=0,cross=0){
    const {m,len}=this,b=m.b,at=n=>b[n].getWorldPosition(V());
    const P={};for(const s of ['l','r']){const S=SIDE[s],p=P[s]={s:at(S+'Arm'),e:at(S+'ForeArm'),w:at(S+'Hand')};p.t=p.w.clone().addScaledVector(p.w.clone().sub(p.e).normalize(),len[s].h)}
    const lat=P.r.s.clone().sub(P.l.s).normalize(),neck=at('Neck'),hips=at('Hips'),spine=neck.clone().sub(hips).normalize(),fwd=V().crossVectors(lat,spine).normalize();
    const head=at('Head'),top=at('HeadTop_End'),solid=[ // capsules: a, b, radius, which arm points they stop
      {a:mix(head,top,.3),b:mix(head,top,.76),r:.118,arm:true},{a:hips.clone().addScaledVector(spine,.02),b:mix(hips,neck,.8),r:.132,round:true},
      {a:mix(at('LeftUpLeg'),at('RightUpLeg'),.12),b:mix(at('LeftUpLeg'),at('RightUpLeg'),.88),r:.118,round:true}];
    for(const x of this.buns){const c=x.clone().applyMatrix4(b.Head.matrixWorld);solid.push({a:c,b:c.clone().addScaledVector(spine,.01),r:.055,arm:true})}
    for(const S of ['Left','Right']){const h=at(S+'UpLeg'),k=at(S+'Leg'),a=at(S+'Foot');const side=Math.sign(h.clone().sub(hips).dot(lat));solid.push({a:h,b:k,r:.095,round:true,side},{a:k,b:a,r:.085,round:true,side,shin:true})}
    const fix=(p,i)=>{for(const [x,y,l] of [['s','e',i.u],['e','w',i.f],['w','t',i.h]]){const d=p[y].clone().sub(p[x]);if(d.lengthSq()<1e-9)d.copy(fwd);p[y].copy(p[x]).addScaledVector(d.normalize(),l)}};
    if(meet>0){ // joined hands: bring both wrists to one place, bending the elbows as needed
      const mid=mix(P.l.w,P.r.w,.5),pull=V(),dir=P.l.w.clone().sub(P.l.e).add(P.r.w).sub(P.r.e);dir.addScaledVector(lat,-dir.dot(lat)).normalize();
      // the head and the top knot move the pair out together, they must not wedge the hands apart
      const clear=()=>{for(const o of solid)if(o.arm)for(const k of [-.03,.06,.15]){const c=mid.clone().addScaledVector(dir,k),[s]=closest(o.a,o.b,c,c.clone().addScaledVector(dir,.001)),d=c.sub(mix(o.a,o.b,s));d.addScaledVector(lat,-d.dot(lat));const l=d.length(),R=o.r+.062;if(l<R)mid.addScaledVector(d.dot(fwd)<.02?d.addScaledVector(fwd,.03-d.dot(fwd)).normalize():d.normalize(),R-l)}};
      for(let i=0;i<4;i++)clear();
      for(let i=0;i<8;i++)for(const s of ['l','r']){const w=mid.clone().addScaledVector(lat,OUT[s]*PALMS/2),far=pull.subVectors(P[s].s,w).length()-(len[s].u+len[s].f-.004);if(far>0)mid.addScaledVector(pull.normalize(),far)}
      for(const s of ['l','r']){const p=P[s],{u,f,h}=len[s],to=mid.clone().addScaledVector(lat,OUT[s]*PALMS/2).sub(p.s),D=clamp(to.length(),Math.abs(u-f)+.02,u+f-.002);to.normalize();
        const pole=p.e.clone().sub(p.s);pole.addScaledVector(to,-pole.dot(to));if(pole.lengthSq()<1e-4)pole.copy(lat).multiplyScalar(OUT[s]).addScaledVector(to,-to.dot(lat)*OUT[s]);pole.normalize();
        const q=(u*u-f*f+D*D)/(2*D),bend=Math.sqrt(Math.max(0,u*u-q*q)),elbow=v=>p.s.clone().addScaledVector(to,q).addScaledVector(v,bend);let e=elbow(pole);
        // an upper arm that would press into the head swings its elbow outwards
        const {a:h0,b:h1,r}=solid[0],[i,j]=closest(h0,h1,p.s,e),press=r+.05-mix(h0,h1,i).distanceTo(mix(p.s,e,j));
        if(press>0){const side=lat.clone().multiplyScalar(OUT[s]);side.addScaledVector(to,-side.dot(to)).normalize();pole.lerp(side,smoothstep(press,0,.03)).normalize();e=elbow(pole)}
        p.e.lerp(e,meet);p.w.lerp(p.s.clone().addScaledVector(to,D),meet);p.t=p.w.clone().addScaledVector(p.w.clone().sub(p.e).normalize(),h)}
      fix(P.l,len.l);fix(P.r,len.r)}
    const raw={l:{...P.l},r:{...P.r}};for(const s of ['l','r'])for(const j in raw[s])raw[s][j]=P[s][j].clone();
    // only keep the obstacles each arm could reach, and stop as soon as nothing overlaps
    const reach={};for(const s of ['l','r'])reach[s]=solid.filter(o=>{const ax=o.b.clone().sub(o.a),L=ax.lengthSq()||1;return[P[s].e,mix(P[s].e,P[s].w,.5),P[s].w,P[s].t].some(p=>{const d=p.clone().sub(o.a);d.addScaledVector(ax,-clamp(d.dot(ax)/L,0,1));return d.length()<o.r+.19})});
    const x0=V(),d=V(),d0=V(),g=V(),ax=V();let near=0;
    for(let it=0;it<16;it++){let moved=0;
      // the two arms: keep left on the left and right on the right, unless they are truly crossed
      for(const [j,gap] of [['w',PALMS+.16*meet*(1-meet)],['t',PALMS-.004+.2*meet*(1-meet)]]){const d=P.r[j].clone().sub(P.l[j]),x=d.dot(lat),rest=Math.sqrt(Math.max(0,d.lengthSq()-x*x)),n=1-smoothstep(rest,.1,.22),keep=1-cross,c=Math.max(0,gap-x)*n*keep*.5;
        P.l[j].addScaledVector(lat,-c);P.r[j].addScaledVector(lat,c);
        if(meet>0){const e=P.r[j].clone().sub(P.l[j]).addScaledVector(lat,-gap).multiplyScalar(meet*.5);P.l[j].add(e);P.r[j].sub(e)}}
      const over=cross;
      if(over>0)for(const [p,q] of [['e','w'],['w','t']])for(const [u,v] of [['e','w'],['w','t']]){const [s,t]=closest(P.l[p],P.l[q],P.r[u],P.r[v]),d=mix(P.r[u],P.r[v],t).sub(mix(P.l[p],P.l[q],s)),z=d.dot(fwd);
        if(d.length()<.085){const c=(.085-Math.abs(z))*(z<-.02?-1:1)*over*.5;for(const [pt,k] of [[P.l[p],-(1-s)],[P.l[q],-s],[P.r[u],1-t],[P.r[v],t]])pt.addScaledVector(fwd,c*k)}}
      // head, trunk and legs
      for(const s of ['l','r'])for(const o of reach[s])for(const [p,q_,r] of [['s','e',.045],['e','w',o.arm?.055:.036],['w','t',o.round?.055:.04]]){if(p==='s'&&!o.arm)continue;
        // fixed points along the arm: the single closest point would jump from end to end when arm and leg are parallel
        const a=P[s][p],c=P[s][q_],L=ax.subVectors(o.b,o.a).lengthSq()||1;
        for(const u of [.3,.65,1]){x0.lerpVectors(a,c,u);d.subVectors(x0,o.a);d.addScaledVector(ax,-clamp(d.dot(ax)/L,0,1));
          const l=d.length(),R=o.r+r;let need=R-l;if(need<=0)continue;moved=Math.max(moved,need);
          if(o.round){ // slide round the front, or the outside when already there. The way out is chosen from the pose as given:
            // choosing it from the corrected position feeds back on itself and jumps
            d0.lerpVectors(raw[s][p],raw[s][q_],u).sub(o.a);d0.addScaledVector(ax,-clamp(d0.dot(ax)/L,0,1));
            const x=d0.dot(lat),z=d0.dot(fwd),q=smoothstep(Math.abs(x)/R,.45,.9)*(o.side&&x*o.side<0?0:1),k=o.shin?0:smoothstep(-z/R,o.side?.6:.35,o.side?.95:.8),dg=d.dot(g.copy(fwd).multiplyScalar((1-q)*(1-k)-k).addScaledVector(lat,Math.sign(x)*q).normalize());
            need=-dg+Math.sqrt(Math.max(0,dg*dg-l*l+R*R));d.copy(g)}
          else{if(meet>0&&p!=='s')d.addScaledVector(lat,-d.dot(lat)*meet);if(d.lengthSq()<1e-8)d.copy(fwd);d.normalize()}
          need*=.6;if(p!=='s')a.addScaledVector(d,need*(1-u));c.addScaledVector(d,need*(p==='s'?Math.max(u,.5):u))}
      }
      fix(P.l,len.l);fix(P.r,len.r);if(moved<.0015&&it>2&&(meet===0||it>7))break;
    }
    if(dt&&this.off){const a=1-Math.exp(-dt/.09);for(const s of ['l','r']){for(const j of ['e','w','t']){const o=P[s][j].clone().sub(raw[s][j]);o.lerpVectors(this.off[s][j],o,a);P[s][j].copy(raw[s][j]).add(o)}fix(P[s],len[s])}}
    this.off={};for(const s of ['l','r']){this.off[s]={};for(const j of ['e','w','t'])this.off[s][j]=P[s][j].clone().sub(raw[s][j])}
    {const d=P.r.w.distanceTo(P.l.w),x=P.r.w.clone().sub(P.l.w).dot(lat);near=Math.max(meet,(1-smoothstep(d,.08,.2))*smoothstep(x,-.02,.03))}
    // palms together: both hands point the same way
    const f=s=>P[s].w.clone().sub(P[s].e).normalize(),both=f('l').add(f('r'));both.addScaledVector(lat,-both.dot(lat));if(both.lengthSq()<.05)both.copy(spine);both.normalize();
    for(const s of ['l','r']){const S=SIDE[s],p=P[s],fd=f(s),hd=p.t.clone().sub(p.w).normalize().lerp(both,near).normalize();
      this.reset(S+'Arm',S+'ForeArm',S+'Hand',S+'HandThumb1');
      const place=(tw)=>{this.aim(S+'Arm',S+'ForeArm',p.e.clone().sub(p.s));this.roll(b[S+'Arm'],p.e.clone().sub(p.s).normalize(),tw*.3);
        this.aim(S+'ForeArm',S+'Hand',p.w.clone().sub(p.e));this.roll(b[S+'ForeArm'],fd,tw*.4);
        this.aim(S+'Hand',S+'HandMiddle1',hd)};
      place(0);
      // raised palms turn forward, and inward when the hands meet; the twist is spread along the arm
      const now=this.palm[s].clone().applyQuaternion(b[S+'Hand'].getWorldQuaternion(Q())),lift=smoothstep(hd.dot(UP),.25,.9);
      const inward=this.angle(now,lat.clone().multiplyScalar(-OUT[s]),hd),front=this.angle(now,fwd,hd);
      const goal=lerp(front*lift,front+((inward-front+3*Math.PI)%(2*Math.PI)-Math.PI),near);
      this.reset(S+'Arm',S+'ForeArm',S+'Hand');place(goal);
      const n2=this.palm[s].clone().applyQuaternion(b[S+'Hand'].getWorldQuaternion(Q())),want=now.clone().applyAxisAngle(hd,goal);this.roll(b[S+'Hand'],hd,this.angle(n2,want,hd));
      if(near>0){ // thumbs lie along the hand instead of poking into the other palm
        const t=b[S+'HandThumb1'],q=b[S+'HandThumb4'],n=this.palm[s].clone().applyQuaternion(b[S+'Hand'].getWorldQuaternion(Q())),d=at(S+'HandThumb4').sub(at(S+'HandThumb1')).normalize(),to=d.clone().addScaledVector(n,-d.dot(n)-.35).addScaledVector(hd,.5).normalize();m.aimWorld(t,q,d.lerp(to,near))}
    }
  }
}
