// Which part of the body a scoring rule is about, so the avatar can show it. Pure.
export const LIMBS=['lArm','rArm','lLeg','rLeg','trunk'];
const ARMS=['lArm','rArm'],LEGS=['lLeg','rLeg'];
const BY={lKnee:['lLeg'],rKnee:['rLeg'],lElb:['lArm'],rElb:['rArm'],lArm:['lArm'],rArm:['rArm'],tilt:['trunk'],tiltL:['trunk'],tiltR:['trunk'],tiltAbs:['trunk'],bigTilt:['trunk'],trunk:['trunk'],
  stance:LEGS,split:LEGS,ankWide:LEGS,kneeWide:LEGS,sKnee:LEGS,sHip:LEGS,hipUp:['trunk',...LEGS],arch:['trunk'],sElb:ARMS,sArm:ARMS};
const side=(l,r,low)=>(low?l<=r:l>=r)?'l':'r';
export function limbsOf(c,g){
  if(c.parts)return c.parts;
  switch(c.m){ // rules about "the bent knee" and the like: find out which side that is right now
    case'kMin':return[side(g.lKnee,g.rKnee,true)+'Leg'];case'kMax':return[side(g.lKnee,g.rKnee)+'Leg'];
    case'hMin':return[side(g.lHip,g.rHip,true)+'Leg'];case'hMax':return[side(g.lHip,g.rHip)+'Leg'];
    case'armMax':return[side(g.lArm,g.rArm)+'Arm'];case'ankUp':return[side(g.la.y,g.ra.y,true)+'Leg'];
  }
  return BY[c.m]||[];
}
// worst result per limb, 0..1; limbs no rule looks at are left out
export function limbScores(parts,g){const r={};for(const {c,sub} of parts)for(const k of limbsOf(c,g))r[k]=Math.min(r[k]??1,sub);return r}
