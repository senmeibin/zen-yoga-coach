// Restyles the stock character for the garden: no sunglasses or headphones, plain linen clothes.
// Works on the loaded model, so Michelle.glb stays the original file. Other characters are left alone.
import * as THREE from 'three';

export const OUTFIT={top:'#f0e9dc',trim:'#7d9786',pants:'#8fab99',shoes:'#efe8da',hairTie:'#c9a08c'};

// Triangle counts of the loose parts in Michelle.glb
const REMOVE=new Set([5722,512,36,20]); // headphones; lenses, bridge and temples of the sunglasses
const BODY=12400,HAIR=3636,SHOES=new Set([868,700]);

// triangle → size of the connected part it belongs to (vertices at the same position count as joined)
function partSizes(geo){
  const I=geo.index.array,P=geo.attributes.position,ids=new Map(),par=[],w=new Uint32Array(P.count);
  for(let i=0;i<P.count;i++){const k=((Math.round(P.getX(i)*1e4)+2e4)*4e4+Math.round(P.getY(i)*1e4)+2e4)*4e4+Math.round(P.getZ(i)*1e4)+2e4;let v=ids.get(k);if(v===undefined){v=par.length;ids.set(k,v);par.push(v)}w[i]=v}
  const find=x=>{while(par[x]!==x)x=par[x]=par[par[x]];return x};
  for(let i=0;i<I.length;i+=3){const a=find(w[I[i]]);par[find(w[I[i+1]])]=a;par[find(w[I[i+2]])]=a}
  const n=new Map(),root=[];for(let i=0;i<I.length;i+=3){const r=find(w[I[i]]);root.push(r);n.set(r,(n.get(r)||0)+1)}
  return root.map(r=>n.get(r));
}

// Texture spots to repaint, as x0,y0,x1,y1 fractions: knee stripes and pocket slits on the trousers
const PLAIN=[[.04,.78,.145,.86],[.525,.78,.63,.86],[.37,.3,.43,.36],[.37,.44,.43,.49]];
// Shadow the sunglasses left around the eyes: centre x,y and radii
const EYES=[[.8655,.1525],[.8655,.1927]],ERX=.0205,ERY=.0195,SKIN=[101,66,42];

function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d',{willReadFrequently:true})}
// which texture pixels a set of parts uses
function mask(geo,sizes,pick,w,h){
  const g=canvas(w,h),I=geo.index.array,U=geo.attributes.uv;g.lineWidth=2;
  sizes.forEach((n,t)=>{if(!pick(n))return;g.beginPath();for(let k=0;k<3;k++){const v=I[t*3+k];g[k?'lineTo':'moveTo'](U.getX(v)*w,U.getY(v)*h)}g.closePath();g.fill();g.stroke()});
  return g.getImageData(0,0,w,h).data;
}

// The buns sit exactly where raised arms pass, and the flared trouser legs overlap when the feet are together:
// gather the buns into a top knot (it stays clear of the floor when lying down) and slim the calves. Bind pose, metres.
const step=THREE.MathUtils.smoothstep;
function reshape(mesh,geo,sizes){
  const I=geo.index.array,P=geo.attributes.position,N=geo.attributes.normal,part=new Uint16Array(P.count);sizes.forEach((n,t)=>{for(let k=0;k<3;k++)part[I[t*3+k]]=n});
  const J=geo.attributes.skinIndex,W=geo.attributes.skinWeight,B=mesh.skeleton.bones,v=new THREE.Vector3(),n=new THREE.Vector3();
  const at=x=>{const i=B.findIndex(b=>b.name.endsWith(x));return new THREE.Vector3().setFromMatrixPosition(mesh.skeleton.boneInverses[i].clone().invert())};
  const hips=at('Hips').y;
  const legs=['Left','Right'].map(S=>[at(S+'Leg'),at(S+'Foot')]);
  for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);
    if(part[i]===HAIR){const k=step(Math.abs(v.x),.085,.125);if(!k)continue;
      // roll each side bun up over the head, and draw both together into one small top knot
      const sg=Math.sign(v.x),a=sg*k*KNOT_UP;n.fromBufferAttribute(N,i);v.sub(HEAD).applyAxisAngle(Z,a);n.applyAxisAngle(Z,a);
      const c=KNOT.clone().sub(HEAD);v.lerp(c.addScaledVector(v.clone().sub(c),.52),k);v.add(HEAD);P.setXYZ(i,v.x,v.y,v.z);N.setXYZ(i,n.x,n.y,n.z)}
    else if(part[i]===BODY&&v.y<legs[0][0].y+.1){const [k,f]=legs[v.x>0===legs[0][0].x>0?0:1],ax=f.clone().sub(k),t=v.clone().sub(k).dot(ax)/ax.lengthSq(),c=k.clone().addScaledVector(ax,t),d=v.clone().sub(c),r=d.length(),s=step(t,-.15,.35);
      if(r>.045&&s){const q=.045+(r-.045)*(1-.42*s);c.addScaledVector(d,q/r);P.setXYZ(i,c.x,c.y,c.z);v.copy(c)}
      }
    if(part[i]===BODY&&v.y<hips&&v.y>legs[0][0].y-.12&&Math.abs(v.x)<.3){const x=Math.abs(v.x),k=step(hips-v.y,.1,.2);if(x<.03)P.setX(i,v.x+Math.sign(v.x)*(.03-x)*.6*k)}} // ease the inseam
  P.needsUpdate=N.needsUpdate=true;
}
const HEAD=new THREE.Vector3(0,1.5,-.04),KNOT=new THREE.Vector3(0,1.685,-.075),Z=new THREE.Vector3(0,0,1),KNOT_UP=1.25; // bind pose, metres and radians

export function restyle(root){
  let mesh;root.traverse(n=>{if(n.isMesh&&n.material.name==='Ch03_Body')mesh=n});if(!mesh)return;
  const geo=mesh.geometry,sizes=partSizes(geo);if(!sizes.includes(BODY))return;
  const map=mesh.material.map,w=map.image.width,h=map.image.height,g=canvas(w,h);
  g.drawImage(map.image,0,0);
  const px=g.getImageData(0,0,w,h),d=px.data,body=mask(geo,sizes,n=>n===BODY,w,h),hair=mask(geo,sizes,n=>n===HAIR,w,h),shoes=mask(geo,sizes,n=>SHOES.has(n),w,h);
  const rgb=Object.fromEntries(Object.entries(OUTFIT).map(([k,v])=>[k,[1,3,5].map(i=>parseInt(v.slice(i,i+2),16))]));
  for(let i=0;i<d.length;i+=4){
    const r=d[i],G=d[i+1],b=d[i+2],hi=Math.max(r,G,b),lo=Math.min(r,G,b),sat=hi?(hi-lo)/hi:0,cyan=sat>.3&&b>r*1.3&&G>r*1.2;
    const set=(k,s)=>{for(let j=0;j<3;j++)d[i+j]=rgb[k][j]*Math.min(1.04,s)}; // s keeps the painted folds and shading
    const u=i/4%w/w,v=(i/4/w|0)/h;
    // yellow is only used by the trousers (and parts we remove), so seams outside the mask are covered too
    if(!shoes[i+3]&&sat>.5&&G>r*.72&&r>70&&!cyan)set('pants',Math.pow(hi/250,.45));
    else if(body[i+3]>127){
      if(PLAIN.some(p=>u>p[0]&&u<p[2]&&v>p[1]&&v<p[3]))set('pants',1);
      else if(cyan)set('trim',1);
      else if(sat<.2&&hi>75)set('top',Math.pow(hi/118,.45));           // grey
      else if(hi<95&&b>=r*.92)set('trim',.8+hi/400);                   // dark hems
      else for(const e of EYES){const q=((u-e[0])/ERX)**2+((v-e[1])/ERY)**2;if(q<1.3&&hi<SKIN[0]){const a=.75*Math.min(1,(1.3-q)*1.6);for(let j=0;j<3;j++)d[i+j]+=(SKIN[j]-d[i+j])*a}}
    }else if(shoes[i+3]>127)set('shoes',.72+.28*(r*.3+G*.6+b*.1)/255);
    else if(hair[i+3]>127&&cyan)set('hairTie',.6+hi/500);
  }
  g.putImageData(px,0,0);
  const tex=new THREE.CanvasTexture(g.canvas);for(const k of ['flipY','colorSpace','wrapS','wrapT','anisotropy','channel'])tex[k]=map[k];
  mesh.material.map=tex;map.dispose();mesh.material.specularIntensity=.45; // linen, not satin
  reshape(mesh,geo,sizes);
  const I=geo.index.array,keep=[];sizes.forEach((n,t)=>{if(!REMOVE.has(n))keep.push(I[t*3],I[t*3+1],I[t*3+2])});
  geo.setIndex(keep);
}
