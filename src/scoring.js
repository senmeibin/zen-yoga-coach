// Turns MediaPipe landmarks into joint metrics and scores them. Pure: also used by the node test.
export const J={nose:0,ls:11,rs:12,le:13,re:14,lw:15,rw:16,lh:23,rh:24,lk:25,rk:26,la:27,ra:28};
const ang=(a,b,c)=>{let d=Math.abs(Math.atan2(a.y-b.y,a.x-b.x)-Math.atan2(c.y-b.y,c.x-b.x))*180/Math.PI;return d>180?360-d:d};
export const METRICS={lKnee:'左膝',rKnee:'右膝',lElb:'左肘',rElb:'右肘',lArm:'左臂抬起',rArm:'右臂抬起',tilt:'躯干侧倾',tiltL:'向左倾',tiltR:'向右倾',tiltAbs:'左右歪斜',bigTilt:'身体倾斜',trunk:'躯干角度',sKnee:'膝',sHip:'髋',sElb:'肘',sArm:'手臂抬起',kMin:'弯曲的膝',kMax:'伸直的膝',hMin:'抬起侧的髋',hMax:'伸展侧的髋',armMax:'抬高的手臂',hipUp:'臀部高度%',arch:'臀部抬离地面',ankUp:'抬脚高度%',split:'双脚距离%',kneeWide:'双膝距离%',ankWide:'双脚距离%',stance:'站距/肩宽'};
export function body(L,W,H){const g={};for(const k in J){const p=L[J[k]];g[k]={x:p.x*W,y:p.y*H,v:p.visibility??1}}
  g.lKnee=ang(g.lh,g.lk,g.la);g.rKnee=ang(g.rh,g.rk,g.ra);g.lElb=ang(g.ls,g.le,g.lw);g.rElb=ang(g.rs,g.re,g.rw);
  g.lArm=ang(g.lh,g.ls,g.le);g.rArm=ang(g.rh,g.rs,g.re);g.sh=Math.abs(g.ls.x-g.rs.x)||1;g.stance=Math.abs(g.la.x-g.ra.x)/g.sh;
  const smx=(g.ls.x+g.rs.x)/2,smy=(g.ls.y+g.rs.y)/2,hmx=(g.lh.x+g.rh.x)/2,hmy=(g.lh.y+g.rh.y)/2;
  g.tilt=Math.atan2(smx-hmx,hmy-smy)*180/Math.PI;g.tiltL=g.tilt;g.tiltR=-g.tilt;
  // for poses seen from the side or on the floor: the limb nearer to the camera, heights in % of the trunk
  const near=['s','h','k','a','e','w'].reduce((n,j)=>n+g['l'+j].v-g['r'+j].v,0)>=0?'l':'r',T=Math.hypot(smx-hmx,smy-hmy)||1,floor=Math.max(...Object.keys(J).map(k=>g[k].y));
  const lHip=ang(g.ls,g.lh,g.lk),rHip=ang(g.rs,g.rh,g.rk),pick=(l,r)=>near==='l'?l:r;
  g.trunk=g.tiltAbs=g.bigTilt=Math.abs(g.tilt);g.sKnee=pick(g.lKnee,g.rKnee);g.sHip=pick(lHip,rHip);g.sElb=pick(g.lElb,g.rElb);g.sArm=pick(g.lArm,g.rArm);
  g.lHip=lHip;g.rHip=rHip;g.kMin=Math.min(g.lKnee,g.rKnee);g.kMax=Math.max(g.lKnee,g.rKnee);g.hMin=Math.min(lHip,rHip);g.hMax=Math.max(lHip,rHip);g.armMax=Math.max(g.lArm,g.rArm);
  g.hipUp=(floor-hmy)/T*100;g.ankUp=(floor-Math.min(g.la.y,g.ra.y))/T*100;g.split=g.ankWide=Math.abs(g.la.x-g.ra.x)/T*100;g.kneeWide=Math.abs(g.lk.x-g.rk.x)/T*100;
  // lying on the back: how far the hips are above the line from shoulders to feet, in trunk lengths. Does not mind a camera that is not level
  const ax=(g.la.x+g.ra.x)/2-smx,ay=(g.la.y+g.ra.y)/2-smy;g.arch=(ay*(hmx-smx)-ax*(hmy-smy))*(Math.sign(ax)||1)/(Math.hypot(ax,ay)||1)/T;return g}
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
