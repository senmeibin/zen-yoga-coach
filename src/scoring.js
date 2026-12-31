// Turns MediaPipe landmarks into joint metrics and scores them. Pure: also used by the node test.
export const J={nose:0,ls:11,rs:12,le:13,re:14,lw:15,rw:16,lh:23,rh:24,lk:25,rk:26,la:27,ra:28};
const ang=(a,b,c)=>{let d=Math.abs(Math.atan2(a.y-b.y,a.x-b.x)-Math.atan2(c.y-b.y,c.x-b.x))*180/Math.PI;return d>180?360-d:d};
export const METRICS={lKnee:'左膝',rKnee:'右膝',lElb:'左肘',rElb:'右肘',lArm:'左臂抬起',rArm:'右臂抬起',tilt:'躯干侧倾',tiltL:'向左倾',tiltR:'向右倾',stance:'站距/肩宽'};
export function body(L,W,H){const g={};for(const k in J){const p=L[J[k]];g[k]={x:p.x*W,y:p.y*H}}
  g.lKnee=ang(g.lh,g.lk,g.la);g.rKnee=ang(g.rh,g.rk,g.ra);g.lElb=ang(g.ls,g.le,g.lw);g.rElb=ang(g.rs,g.re,g.rw);
  g.lArm=ang(g.lh,g.ls,g.le);g.rArm=ang(g.rh,g.rs,g.re);g.sh=Math.abs(g.ls.x-g.rs.x)||1;g.stance=Math.abs(g.la.x-g.ra.x)/g.sh;
  const smx=(g.ls.x+g.rs.x)/2,smy=(g.ls.y+g.rs.y)/2,hmx=(g.lh.x+g.rh.x)/2,hmy=(g.lh.y+g.rh.y)/2;
  g.tilt=Math.atan2(smx-hmx,hmy-smy)*180/Math.PI;g.tiltL=g.tilt;g.tiltR=-g.tilt;return g}
// parts: one {c,v,sub} per rule, in order (v is undefined for yes/no rules)
export function evaluate(g,checks){
  let tot=0,wt=0,worst=null,wv=2;const parts=[];
  for(const c of checks){let sub,hint,v;
    if(c.b){sub=c.b(g)?1:0;hint=c.hint}
    else if(c.op){v=g[c.m];sub=Math.max(0,1-Math.max(0,c.op==='>'?c.t-v:v-c.t)/c.ramp);hint=c.hint}
    else{v=g[c.m];const d=v-c.t,ex=Math.max(0,Math.abs(d)-c.tol);sub=Math.max(0,1-ex/c.fall);hint=d<0?c.lo:(c.hi||c.lo)}
    parts.push({c,v,sub});
    tot+=sub*c.w;wt+=c.w;if(sub<1&&sub<wv&&hint){wv=sub;worst=hint}}
  return{score:Math.round(tot/wt*100),hint:worst,parts};
}
