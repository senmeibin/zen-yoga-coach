import * as THREE from 'three';
import {cfg} from './util.js';
import {V} from './mannequin.js';

export function makeStage(canvas,{shadows=true}={}){
  const r=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:false});
  r.setPixelRatio(Math.min(devicePixelRatio,cfg.lite?1:1.75));r.outputColorSpace=THREE.SRGBColorSpace;r.toneMapping=THREE.ACESFilmicToneMapping;
  r.shadowMap.enabled=shadows&&!cfg.lite;r.shadowMap.type=THREE.PCFSoftShadowMap;
  const sc=new THREE.Scene();sc.background=new THREE.Color('#0e231e');sc.fog=new THREE.Fog('#0e231e',6,14);
  sc.add(new THREE.HemisphereLight('#dff7ec','#1a3a31',1.4));
  const k=new THREE.DirectionalLight('#fff6e8',2.2);k.position.set(2.5,4.5,3.5);k.castShadow=true;k.shadow.mapSize.set(1024,1024);
  Object.assign(k.shadow.camera,{left:-3,right:3,top:3,bottom:-1,near:.5,far:12});sc.add(k);
  const rim=new THREE.DirectionalLight('#6fe3a8',1.3);rim.position.set(-3,2.5,-3);sc.add(rim);
  const floor=new THREE.Mesh(new THREE.CircleGeometry(2.6,64),new THREE.MeshStandardMaterial({color:'#1c4a3d',roughness:.9}));
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;sc.add(floor);
  const ring=new THREE.Mesh(new THREE.RingGeometry(2.55,2.62,96),new THREE.MeshBasicMaterial({color:'#6fe3a8',transparent:true,opacity:.55}));
  ring.rotation.x=-Math.PI/2;ring.position.y=.003;sc.add(ring);
  for(const x of [-.6,.6]){const mat=new THREE.Mesh(new THREE.PlaneGeometry(.75,1.9),new THREE.MeshStandardMaterial({color:'#2e7a62',roughness:.85}));mat.rotation.x=-Math.PI/2;mat.position.set(x,.004,.05);mat.receiveShadow=true;sc.add(mat)}
  const backdrop=new THREE.Mesh(new THREE.CylinderGeometry(7,7,8,48,1,true,Math.PI*.75,Math.PI*1.5),new THREE.MeshBasicMaterial({color:'#14342b',side:THREE.BackSide}));
  backdrop.position.y=3.5;sc.add(backdrop);
  const cam=new THREE.PerspectiveCamera(32,1,.1,50);
  return{r,sc,cam,resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;if(canvas.width!==Math.round(w*r.getPixelRatio())||canvas.height!==Math.round(h*r.getPixelRatio()))r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}};
}
// put camera so a box (width w, height h centred at cx,cy) fills the view
export function frame(cam,w,h,cx,cy,az=0,out=V()){
  const vf=THREE.MathUtils.degToRad(cam.fov),hf=2*Math.atan(Math.tan(vf/2)*cam.aspect);
  const d=Math.max((h/2)/Math.tan(vf/2),(w/2)/Math.tan(hf/2))+.6;
  out.set(cx+Math.sin(az)*d,cy+d*.12,Math.cos(az)*d);return out;
}
