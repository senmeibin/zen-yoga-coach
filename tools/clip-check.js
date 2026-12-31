// Finds body parts that sink into each other, on the real skinned mesh. Runs in the browser (needs the model):
// const {ClipCheck}=await import('/tools/clip-check.js'); new ClipCheck(mannequin).run() → [{pair, depth in cm, verts}]
import * as THREE from 'three';
const PART=n=>{n=n.replace(/^mixamorig:?/,'');const s=n.startsWith('Left')?'L':n.startsWith('Right')?'R':'';
  if(/Hand/.test(n))return s+'hand';if(/ForeArm/.test(n))return s+'fore';if(/Arm/.test(n))return s+'upper';if(/Shoulder/.test(n))return'torso';
  if(/UpLeg/.test(n))return s+'thigh';if(/Leg/.test(n))return s+'shin';if(/Foot|Toe/.test(n))return s+'foot';if(/Head/.test(n))return'head';if(/Neck|Spine|Hips/.test(n))return'torso';return''};
const PAIRS=[['Lhand','Rhand'],['Lhand','Rfore'],['Lfore','Rhand'],['Lfore','Rfore'],...['L','R'].flatMap(s=>[[s+'hand','head'],[s+'fore','head'],[s+'upper','head'],[s+'hand','torso'],[s+'fore','torso'],[s+'hand',s+'thigh'],[s+'hand',s+'shin'],[s+'hand',s+'foot']]),
  ['Lfoot','Rfoot'],['Lfoot','Rshin'],['Lshin','Rfoot'],['Lfoot','Rthigh'],['Lthigh','Rfoot'],['Lshin','Rshin'],['Lshin','Rthigh'],['Lthigh','Rshin'],['Lthigh','Rthigh']];
export class ClipCheck{
  constructor(m){this.m=m;m.root.traverse(n=>{if(n.isSkinnedMesh)this.mesh=n});const g=this.mesh.geometry,J=g.attributes.skinIndex,W=g.attributes.skinWeight,B=this.mesh.skeleton.bones,I=g.index.array;
    const part=[];for(let i=0;i<J.count;i++){let b=0;for(let k=1;k<4;k++)if(W.getComponent(i,k)>W.getComponent(i,b))b=k;(this.bone??=[])[i]=B[J.getComponent(i,b)].name.replace('mixamorig','');part[i]=PART(B[J.getComponent(i,b)].name)}
    this.tris={};this.verts={};for(let t=0;t<I.length;t+=3){const p=part[I[t]];(this.tris[p]??=[]).push(I[t],I[t+1],I[t+2])}
    for(const p in this.tris)this.verts[p]=[...new Set(this.tris[p])];this.n=J.count}
  skin(){const v=new THREE.Vector3(),P=this.P=new Float32Array(this.n*3);this.m.root.updateMatrixWorld(true);this.mesh.skeleton.update();
    for(const p in this.verts)for(const i of this.verts[p]){this.mesh.getVertexPosition(i,v);v.applyMatrix4(this.mesh.matrixWorld);v.toArray(P,i*3)}
    this.box={};for(const p in this.verts){const b=[9,9,9,-9,-9,-9];for(const i of this.verts[p])for(let k=0;k<3;k++){b[k]=Math.min(b[k],P[i*3+k]);b[k+3]=Math.max(b[k+3],P[i*3+k])}this.box[p]=b}}
  winding(x,y,z,T){const P=this.P;let w=0;for(let t=0;t<T.length;t+=3){const a=T[t]*3,b=T[t+1]*3,c=T[t+2]*3,ax=P[a]-x,ay=P[a+1]-y,az=P[a+2]-z,bx=P[b]-x,by=P[b+1]-y,bz=P[b+2]-z,cx=P[c]-x,cy=P[c+1]-y,cz=P[c+2]-z,
      la=Math.hypot(ax,ay,az),lb=Math.hypot(bx,by,bz),lc=Math.hypot(cx,cy,cz),det=ax*(by*cz-bz*cy)-ay*(bx*cz-bz*cx)+az*(bx*cy-by*cx);
      w+=Math.atan2(det,la*lb*lc+(ax*bx+ay*by+az*bz)*lc+(bx*cx+by*cy+bz*cz)*la+(cx*ax+cy*ay+cz*az)*lb)}return Math.abs(w)/(2*Math.PI)}
  depth(a,b,step){const P=this.P,q=this.box[b],V=this.verts[a],T=this.tris[b],U=this.verts[b];let d=0,n=0,at='';
    for(let j=0;j<V.length;j+=step){const i=V[j]*3,x=P[i],y=P[i+1],z=P[i+2];if(x<q[0]||y<q[1]||z<q[2]||x>q[3]||y>q[4]||z>q[5])continue;
      let near=9;for(const u of U){const e=(P[u*3]-x)**2+(P[u*3+1]-y)**2+(P[u*3+2]-z)**2;if(e<near)near=e}near=Math.sqrt(near);if(near<=d&&n>3)continue;
      if(this.winding(x,y,z,T)>.5){n++;if(near>d){d=near;at=this.bone[V[j]]}}}
    return[d,n,at]}
  run(min=.6,step=3){this.skin();const out=[];for(const [a,b] of PAIRS){if(!this.tris[a]||!this.tris[b])continue;const p=this.box[a],q=this.box[b];if([0,1,2].some(k=>p[k]>q[k+3]||q[k]>p[k+3]))continue;
      const [d1,n1,w1]=this.depth(a,b,step),[d2,n2,w2]=this.depth(b,a,step),d=Math.max(d1,d2)*100;if(d>=min)out.push({pair:a+'-'+b,depth:+d.toFixed(1),verts:n1+n2,at:d1>d2?w1:w2})}return out}
}
