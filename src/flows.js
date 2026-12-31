// Flowing classes in the manner of tai chi and qigong: the coach never stops, and you move along. Pure data and scoring.
// A key says where the hands are at that moment, seen from their own shoulder and measured in arm lengths:
// [out to the side, up, forward] - negative "out" is across the body. stance: feet from the middle (m), sink: how far
// the hips drop (m), shift: weight to the person's right (m, negative = left), turn: waist turn in degrees (+ = to the right).
const k=(sec,breath,l,r,o={})=>({sec,breath,l,r,...o}),same=(sec,breath,h,o)=>k(sec,breath,h,h,o);
const swap=x=>({...x,l:x.r,r:x.l,shift:-(x.shift||0),turn:-(x.turn||0),lean:-(x.lean||0)}); // the other side
const f=(sec,breath,id,side='')=>({sec,breath,fig:[id,side]}); // a standing yoga pose as a passing point

export const MOVES={
 open:{name:'起势',tip:'双臂像浮在水面上一样慢慢升起，再轻轻按下',keys:[same(4,'in',[.05,0,.86],{stance:.14}),same(4,'out',[.08,-.72,.4],{stance:.14,sink:.07})]},
 breath:{name:'开合呼吸',tip:'吸气打开胸口，呼气双手合拢，像抱着一个气球',keys:[same(3.6,'in',[.72,.0,.52],{stance:.15,sink:.03}),same(3.6,'out',[-.08,-.08,.62],{stance:.15,sink:.08})]},
 heaven:{name:'双手托天',tip:'双手从身前托起，举过头顶，再从两侧画大圆落下',keys:[same(2.4,'in',[-.05,-.1,.55],{stance:.15,sink:.02}),same(2.8,'in',[.02,.95,.12],{stance:.15}),same(2.4,'out',[.94,.08,.16],{stance:.15,sink:.03}),same(2.6,'out',[-.02,-.74,.4],{stance:.15,sink:.07})]},
 cloud:{name:'云手',tip:'重心左右移动，腰带着手走，双手像拨开云彩',keys:[
   k(3.2,'in',[-.55,-.5,.55],[.55,.12,.66],{stance:.25,sink:.1,shift:.07,turn:20}),k(1.7,'in',[-.42,.08,.7],[.5,-.48,.55],{stance:.25,sink:.11,shift:.06,turn:16}),
   k(3.2,'out',[.55,.12,.66],[-.55,-.5,.55],{stance:.25,sink:.1,shift:-.07,turn:-20}),k(1.7,'out',[.5,-.48,.55],[-.42,.08,.7],{stance:.25,sink:.11,shift:-.06,turn:-16})]},
 bow:{name:'左右开弓',tip:'马步站稳，双手在胸前相会，再像拉弓一样向两侧拉开',keys:[
   same(3,'in',[-.06,-.05,.55],{stance:.4,sink:.1}),k(3.6,'out',[.96,.03,.12],[.42,.0,.2],{stance:.4,sink:.17,turn:-8}),same(3,'in',[-.06,-.05,.55],{stance:.4,sink:.1}),k(3.6,'out',[.42,.0,.2],[.96,.03,.12],{stance:.4,sink:.17,turn:8})]},
 single:{name:'单举调息',tip:'一只手向上托，另一只手向下按，上下对拉',keys:[
   k(3.8,'in',[.04,.95,.1],[.24,-.86,.2],{stance:.16}),same(3.2,'out',[-.04,-.2,.58],{stance:.16,sink:.06}),k(3.8,'in',[.24,-.86,.2],[.04,.95,.1],{stance:.16}),same(3.2,'out',[-.04,-.2,.58],{stance:.16,sink:.06})]},
 mane:{name:'斜飞',tip:'重心移向一侧，一只手向斜上方展开，另一只手向下按',keys:(()=>{const gather=k(2.8,'in',[-.2,.02,.6],[-.2,-.48,.55],{stance:.34,sink:.12,shift:.05,turn:10}),part=k(3.6,'out',[.76,.36,.36],[.5,-.66,.28],{stance:.34,sink:.13,shift:-.09,turn:-14});return[gather,part,swap(gather),swap(part)]})()},
 close:{name:'收势',tip:'双臂从两侧升起，再从身前慢慢落下，呼吸归于平静',keys:[same(3.4,'in',[.94,.12,.16],{stance:.12}),same(2.4,'in',[.16,.88,.24],{stance:.12}),same(2.6,'out',[.0,.0,.46],{stance:.11}),same(3.2,'out',[.12,-.84,.24],{stance:.1})]},
 reach:{name:'山式流动',tip:'吸气双臂向上，呼气从两侧落下',keys:[f(3.4,'in','mountain'),same(1.8,'out',[.95,.06,.1],{stance:.1}),f(2.6,'out','stand')]},
 sway:{name:'侧弯流动',tip:'吸气回到中间拉长，呼气向一侧弯',keys:[f(2.6,'in','mountain'),f(3.6,'out','sidebend','l'),f(2.8,'in','mountain'),f(3.6,'out','sidebend','r')]},
 starGod:{name:'星式与女神',tip:'吸气伸展成星式，呼气屈膝下沉',keys:[f(3.4,'in','star'),f(3.6,'out','goddess')]},
 warL:{name:'战士流动（左）',tip:'左膝保持弯曲，上身前后流动',keys:[f(3.6,'out','warrior2','l'),f(3.4,'in','reverseWarrior','l'),f(3.8,'out','sideAngle','l')]},
 warR:{name:'战士流动（右）',tip:'右膝保持弯曲，上身前后流动',keys:[f(3.6,'out','warrior2','r'),f(3.4,'in','reverseWarrior','r'),f(3.8,'out','sideAngle','r')]},
};
const m=(id,times)=>({id,times});
export const FLOWS=[
 {id:'f-water',name:'云水入门',desc:'最简单的四组动作，跟着呼吸慢慢流动',cover:'cloud',flow:true,parts:[m('open',3),m('breath',4),m('heaven',4),m('cloud',4),m('close',2)]},
 {id:'f-taichi',name:'太极流动',desc:'重心移动和转腰，动作连绵不断',cover:'bow',flow:true,parts:[m('open',2),m('cloud',4),m('bow',3),m('single',3),m('mane',3),m('heaven',3),m('close',2)]},
 {id:'f-yoga',name:'瑜伽流动',desc:'把站立体式连成一串，一呼一吸换一个动作',cover:'starGod',flow:true,parts:[m('reach',3),m('sway',2),m('starGod',4),m('warL',3),m('reach',1),m('warR',3),m('starGod',2),m('close',2)]},
];
// one move on its own
export const single=id=>({id:'f-one',name:MOVES[id].name,desc:MOVES[id].tip,cover:id,flow:true,parts:[m(id,6)]});

export const LEAD=4; // seconds of standing still before the first movement
export function timeline(c){
  const keys=[],moves=[];let t=LEAD;
  for(const [i,p] of c.parts.entries()){const from=t;
    for(let n=0;n<p.times;n++)MOVES[p.id].keys.forEach((x,j)=>{const sec=x.sec*(n===0&&j===0?1.15:1);keys.push({...x,move:i,from:t,at:t+sec});t+=sec});
    moves.push({id:p.id,name:MOVES[p.id].name,tip:MOVES[p.id].tip,from,to:t})}
  return{keys,moves,end:t};
}
export const flowMinutes=c=>Math.max(1,Math.round((timeline(c).end+8)/60));

/* ---- following along ----
   Joints are compared as places relative to the trunk, in trunk lengths, as a mirror would show them. */
export const JOINTS=['le','lw','re','rw','lk','la','rk','ra','neck'];
export function places(j){ // j: ls rs le re lw rw lh rh lk rk la ra as {x,y}, x to the right of the mirror, y up
  const sx=(j.ls.x+j.rs.x)/2,sy=(j.ls.y+j.rs.y)/2,hx=(j.lh.x+j.rh.x)/2,hy=(j.lh.y+j.rh.y)/2,T=Math.hypot(sx-hx,sy-hy)||1,r={};
  for(const k of ['le','lw','re','rw'])r[k]=[(j[k].x-sx)/T,(j[k].y-sy)/T];for(const k of ['lk','la','rk','ra'])r[k]=[(j[k].x-hx)/T,(j[k].y-hy)/T];
  r.neck=[(sx-hx)/T,(sy-hy)/T];return r;
}
const near=(a,b,full,zero)=>{const d=Math.hypot(a[0]-b[0],a[1]-b[1]);return Math.max(0,Math.min(1,1-(d-full)/(zero-full)))};
export function compare(you,coach){
  const arm=s=>near(you[s+'w'],coach[s+'w'],.36,1.05)*.65+near(you[s+'e'],coach[s+'e'],.26,.75)*.35;
  // legs: how wide the stance is and how bent the knees are matter, not the exact spot
  const leg=s=>near(you[s+'k'],coach[s+'k'],.26,.8)*.5+near(you[s+'a'],coach[s+'a'],.38,1.1)*.5;
  const r={lArm:arm('l'),rArm:arm('r'),lLeg:leg('l'),rLeg:leg('r'),trunk:near(you.neck,coach.neck,.14,.5)};
  return{limbs:r,score:Math.round(100*(r.lArm*.34+r.rArm*.34+r.lLeg*.1+r.rLeg*.1+r.trunk*.12))};
}
// People follow a moment behind the coach. Remember where the coach was and compare with the best moment of the last seconds.
export class Follower{
  constructor(maxLag=1.5){this.maxLag=maxLag;this.log=[];this.lag=.5}
  coach(t,p){this.log.push([t,p]);while(this.log.length&&this.log[0][0]<t-this.maxLag-.2)this.log.shift()}
  score(t,you){
    let best=null;for(const [ct,p] of this.log){const lag=t-ct;if(lag>this.maxLag)continue;const c=compare(you,p),v=c.score-Math.abs(lag-this.lag)*4;if(!best||v>best.v)best={...c,v,lag}}
    if(!best)return null;this.lag+=(best.lag-this.lag)*.05;return best;
  }
}
