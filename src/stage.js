// The studio: a wooden deck in a raked-sand garden on a misty morning. Everything is drawn in code.
import * as THREE from 'three';
import {cfg} from './util.js';
import {V} from './mannequin.js';

const MIST='#eef3ec';
function paint(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}

// 360° sky: soft sun and layered ink-wash hills. Horizon sits at 50% height; the middle of the image faces the camera.
const sky=()=>paint(2048,1024,(g,w,h)=>{
  const s=g.createLinearGradient(0,0,0,h/2);s.addColorStop(0,'#c9e0e2');s.addColorStop(.6,'#e3eee7');s.addColorStop(1,'#fbf6e9');
  g.fillStyle=s;g.fillRect(0,0,w,h/2);g.fillStyle=MIST;g.fillRect(0,h/2,w,h/2);
  const sx=w*.545,sy=h*.355,halo=g.createRadialGradient(sx,sy,20,sx,sy,230);
  halo.addColorStop(0,'#fff6e0');halo.addColorStop(.35,'#fff3d8aa');halo.addColorStop(1,'#fff3d800');g.fillStyle=halo;g.fillRect(0,0,w,h/2);
  g.fillStyle='#fffaf0';g.beginPath();g.arc(sx,sy,52,0,7);g.fill();
  [['#bcd3cf',95,3,.4],['#a3c2b9',66,5,1.9],['#86ad9f',40,7,3.6]].forEach(([col,amp,f,ph],i)=>{
    const y=x=>{const a=x/w*Math.PI*2;return h/2-amp*(.62+.3*Math.sin(a*f+ph)+.16*Math.sin(a*(f*2+1)+ph*2)+.07*Math.sin(a*(f*5+2)+ph))};
    const m=g.createLinearGradient(0,h/2-amp*1.1,0,h/2+4);m.addColorStop(0,col);m.addColorStop(1,'#eef3ec');
    g.fillStyle=m;g.beginPath();g.moveTo(0,h/2+4);for(let x=0;x<=w;x+=4)g.lineTo(x,y(x));g.lineTo(w,h/2+4);g.fill()});
});
// raked rings around the deck, dissolving into mist
const sand=()=>paint(1024,1024,(g,w)=>{
  const c=w/2;g.fillStyle='#f1ecdd';g.fillRect(0,0,w,w);
  for(let r=140;r<c;r+=9){g.lineWidth=3;g.strokeStyle='#d9d1ba';g.beginPath();g.arc(c,c,r,0,7);g.stroke();g.lineWidth=2;g.strokeStyle='#fffdf5';g.beginPath();g.arc(c,c,r+3,0,7);g.stroke()}
  const m=g.createRadialGradient(c,c,c*.42,c,c,c);m.addColorStop(0,'#eef3ec00');m.addColorStop(1,MIST);g.fillStyle=m;g.fillRect(0,0,w,w);
});
const wood=()=>paint(1024,1024,(g,w)=>{
  const n=14,b=w/n;for(let i=0;i<n;i++){const v=(i*37%11)/11;g.fillStyle=`hsl(${34+v*4} ${40-v*6}% ${76+v*6}%)`;g.fillRect(0,i*b,w,b);
    g.strokeStyle='#a9805222';g.lineWidth=1.5;for(let k=1;k<6;k++){g.beginPath();for(let x=0;x<=w;x+=16)g.lineTo(x,i*b+k*b/6+Math.sin(x/90+i*2+k)*2.5);g.stroke()}
    g.fillStyle='#8d6a4166';g.fillRect(0,i*b,w,2)}
});

const flat=m=>{m.rotation.x=-Math.PI/2;return m};
const std=(color,o)=>new THREE.MeshStandardMaterial({color,roughness:.9,...o});
function stone(x,y,z,sx,sy,sz,color){const m=new THREE.Mesh(new THREE.SphereGeometry(1,28,18),std(color));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.y=x*2;m.castShadow=m.receiveShadow=true;return m}
function bamboo(x,z,h,lean){
  const g=new THREE.Group(),stalk=std('#8fb27a'),leaf=std('#7fa86c',{side:THREE.DoubleSide});
  const seg=.42;for(let y=0,i=0;y<h;y+=seg,i++){const c=new THREE.Mesh(new THREE.CylinderGeometry(.03,.033,seg-.012,10),stalk);c.position.y=y+seg/2;g.add(c);
    if(y>1&&i%2){for(let k=0;k<4;k++){const l=new THREE.Mesh(new THREE.ConeGeometry(.035,.42,4),leaf);const a=i*1.7+k*1.4;l.scale.z=.15;l.position.set(Math.cos(a)*.2,y+seg-.05*k,Math.sin(a)*.2);l.rotation.set(Math.sin(a)*1.9,0,-Math.cos(a)*1.9);g.add(l)}}}
  g.position.set(x,-.14,z);g.rotation.z=lean;return g;
}

export function makeStage(canvas,{shadows=true,mats=[0]}={}){
  const r=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:false});
  r.setPixelRatio(Math.min(devicePixelRatio,cfg.lite?1:1.75));r.outputColorSpace=THREE.SRGBColorSpace;r.toneMapping=THREE.NoToneMapping;
  r.shadowMap.enabled=shadows&&!cfg.lite;r.shadowMap.type=THREE.PCFSoftShadowMap;
  const sc=new THREE.Scene();sc.background=new THREE.Color(MIST);
  sc.add(new THREE.HemisphereLight('#f4fbff','#e6dcc4',2));
  const k=new THREE.DirectionalLight('#fff1d6',1.7);k.position.set(2.6,4.6,3.2);k.castShadow=true;k.shadow.mapSize.set(1024,1024);k.shadow.radius=5;k.shadow.normalBias=.02;
  Object.assign(k.shadow.camera,{left:-3,right:3,top:3,bottom:-2,near:.5,far:12});sc.add(k);
  const dome=new THREE.Mesh(new THREE.CylinderGeometry(20,20,20,64,1,true),new THREE.MeshBasicMaterial({map:sky(),side:THREE.BackSide}));
  dome.rotation.y=Math.PI/2;dome.position.y=-.14;dome.material.map.wrapS=THREE.RepeatWrapping;dome.material.map.repeat.x=-1;sc.add(dome);
  const ground=flat(new THREE.Mesh(new THREE.CircleGeometry(12,96),new THREE.MeshBasicMaterial({map:sand()})));ground.position.y=-.14;sc.add(ground);
  const deck=new THREE.Mesh(new THREE.CylinderGeometry(2.3,2.3,.14,96),[std('#c9a679'),std('#ffffff',{map:wood(),roughness:.8}),std('#c9a679')]);deck.position.y=-.07;deck.receiveShadow=true;sc.add(deck);
  const pads=mats.map((x,i)=>{const m=flat(new THREE.Mesh(new THREE.PlaneGeometry(.78,1.8),std(i?'#e9c9a8':'#a9cdb8')));m.position.set(x,.004,.05);m.receiveShadow=true;sc.add(m);return m});
  sc.add(stone(-2.75,.02,-1.5,.42,.24,.34,'#a7afa9'),stone(-2.78,.31,-1.5,.27,.13,.23,'#bcc3bb'),stone(-2.74,.49,-1.5,.16,.09,.14,'#d3d6cd'),
    stone(3,.02,-1.7,.55,.3,.42,'#9fb39a'),stone(2.35,-.05,-2.2,.26,.17,.22,'#b6bdb5'),
    bamboo(-3.5,-2.7,3.6,.05),bamboo(-3.15,-3,4.2,-.03),bamboo(-3.9,-2.5,3,.09),bamboo(3.7,-3,3.9,-.05),bamboo(4.05,-2.7,3.2,-.09));
  // a few petals drifting by
  let petals=null;const N=cfg.lite||matchMedia('(prefers-reduced-motion:reduce)').matches?0:16,o=new THREE.Object3D();
  if(N){petals=new THREE.InstancedMesh(new THREE.CircleGeometry(.028,6),new THREE.MeshBasicMaterial({color:'#f3b9b4',side:THREE.DoubleSide,transparent:true,opacity:.85}),N);petals.frustumCulled=false;sc.add(petals)}
  // petals that come off the hands
  const M=cfg.lite||matchMedia('(prefers-reduced-motion:reduce)').matches?0:90,seeds=[];let trail=null,slot=0;
  if(M){trail=new THREE.InstancedMesh(new THREE.CircleGeometry(.024,7),new THREE.MeshBasicMaterial({color:'#ffffff',side:THREE.DoubleSide,transparent:true,opacity:.95,depthWrite:false}),M);trail.frustumCulled=false;const hue=['#f3a9ad','#f8c9c4','#f6d9a0','#ee9aa6'];for(let i=0;i<M;i++){seeds.push({life:0,p:V(),v:V(),s:0});trail.setColorAt(i,new THREE.Color(hue[i%4]));o.scale.setScalar(0);o.updateMatrix();trail.setMatrixAt(i,o.matrix)}sc.add(trail)}
  const cam=new THREE.PerspectiveCamera(32,1,.1,60);
  const st={r,sc,cam,pads,
    // let one petal go at `at`, drifting on in the direction the hand was moving
    petal(at,vel){if(!M)return;const q=seeds[slot=(slot+1)%M];q.life=q.full=2.2+Math.random()*1.4;q.p.copy(at);q.v.copy(vel).multiplyScalar(.35);q.v.x+=(Math.random()-.5)*.12;q.v.y+=Math.random()*.1;q.v.z+=(Math.random()-.5)*.12;q.s=Math.random()*9},
    drift(dt){if(!M)return;let any=false;seeds.forEach((q,i)=>{if(q.life<=0&&!q.shown)return;any=true;q.life-=dt;q.shown=q.life>0;const a=q.full-q.life;q.v.multiplyScalar(Math.exp(-dt*1.1));q.v.y-=dt*.1;q.p.addScaledVector(q.v,dt);q.p.x+=Math.sin(a*2.3+q.s)*dt*.07;
      o.position.copy(q.p);o.rotation.set(a*1.9+q.s,a*1.3+q.s*2,q.s);const k=q.shown?Math.min(1,a*5)*Math.min(1,q.life/.7):0;o.scale.set(k,k*.62,k);o.updateMatrix();trail.setMatrixAt(i,o.matrix)});if(any)trail.instanceMatrix.needsUpdate=true},
    tick(t){if(!petals)return;for(let i=0;i<N;i++){const s=i*7.31,y=3-((t*.16+s)%3.2);o.position.set(((s*1.7+t*.12)%6)-3+Math.sin(t*.6+s)*.25,y,-.7-(s%1.9));o.rotation.set(t*.7+s,t*.5+s*2,s);o.scale.set(1,.6,1);o.updateMatrix();petals.setMatrixAt(i,o.matrix)}petals.instanceMatrix.needsUpdate=true},
    resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;if(canvas.width!==Math.floor(w*r.getPixelRatio())||canvas.height!==Math.floor(h*r.getPixelRatio()))r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}};
  st.tick(0);return st;
}
// put camera so a box (width w, height h centred at cx,cy) fills the view
export function frame(cam,w,h,cx,cy,az=0,out=V()){
  const vf=THREE.MathUtils.degToRad(cam.fov),hf=2*Math.atan(Math.tan(vf/2)*cam.aspect);
  const d=Math.max((h/2)/Math.tan(vf/2),(w/2)/Math.tan(hf/2))+.6;
  out.set(cx+Math.sin(az)*d,cy+d*.12,Math.cos(az)*d);return out;
}
