// Puts together a new class from the time, level and focus you choose. Pure; checked by tools/planner-test.mjs.
import {POSES} from './poses.js';
import {minutes} from './library.js';

export const LEVELS=['轻松','适中','挑战'];
export const FOCUS={all:'全身',neck:'肩颈',spine:'腰背',legs:'腿和髋',core:'核心',balance:'平衡',calm:'放松'};
// pose: [level 1-3, what it is good for]
const INFO={
 stand:[1,'neck calm'],mountain:[1,'neck spine'],sidebend:[1,'spine neck'],star:[1,'legs neck'],goddess:[2,'legs'],chair:[2,'legs core'],garland:[2,'legs'],sideLunge:[2,'legs'],
 warrior1:[2,'legs neck'],warrior2:[1,'legs neck'],reverseWarrior:[2,'legs spine'],sideAngle:[2,'legs spine'],triangle:[2,'legs spine'],crescent:[2,'legs core'],lowLunge:[1,'legs spine'],pyramid:[2,'legs spine'],
 tree:[1,'balance'],kneeLift:[1,'balance core'],legSide:[2,'balance legs'],warrior3:[3,'balance core'],dancer:[3,'balance spine'],halfMoon:[3,'balance legs'],
 halfFold:[1,'spine legs'],forwardFold:[1,'spine calm'],downDog:[2,'spine neck legs'],dogSplit:[3,'legs core'],seatedFold:[1,'spine calm'],child:[1,'spine calm neck'],
 table:[1,'core spine'],birdDog:[1,'core spine balance'],plank:[2,'core'],forearmPlank:[2,'core'],chaturanga:[3,'core'],sidePlank:[3,'core balance'],boat:[2,'core'],
 cobra:[1,'spine neck'],upDog:[2,'spine neck'],locust:[2,'spine core'],camel:[2,'spine neck'],bridge:[1,'spine legs'],
 vajra:[1,'calm legs'],staff:[1,'spine calm'],butterfly:[1,'legs calm'],wideSeat:[2,'legs calm'],gate:[2,'spine'],legRaise:[1,'core legs'],legsUp:[1,'calm legs'],savasana:[1,'calm'],
};
export const level=id=>INFO[id][0];
const STAGE=['stand','fold','four','prone','kneel','sit','supine']; // a class travels down to the floor once and stays there
const place=id=>STAGE.indexOf(POSES[id].at||'stand')*2+(POSES[id].view==='side'?1:0);
const mix=seed=>()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

// recent: pose ids practised lately (they are less likely to come again); skip: poses the person does not want
export function plan({min=10,lv=1,focus='all',seed=1,skip=[],recent=[]}={}){
  const rnd=mix(seed),ok=id=>!skip.includes(id)&&level(id)<=lv+1&&id!=='savasana'&&!(focus==='calm'&&place(id)<4),tags=id=>INFO[id][1].split(' ');
  const pool=Object.keys(INFO).filter(ok).map(id=>{let w=focus==='all'?1:tags(id).includes(focus)?4:.35;if(level(id)===lv+1)w*=1.5;if(recent.includes(id))w*=.45;return[id,w*(.35+rnd())]}).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
  const base=[22,25,28][lv],hold=id=>{const p=POSES[id];if(p.timed)return(min>=15?45:30)+(focus==='calm'?min:0);let h=base+(min>=20?8:0)+(focus==='calm'?min*.6:0);if(level(id)===3||tags(id)[0]==='balance')h*=.7;if(p.sided)h*=.85;return id==='chaturanga'?6:Math.round(h)};
  const items=id=>(POSES[id].sided?['l','r']:['']).map(s=>[id,s,hold(id)]);
  const rest=skip.includes('savasana')?[]:[['savasana','',min<=5?30:min<=10?45:min<=20?75:120]],warm=(focus==='calm'?['vajra','staff']:['mountain','sidebend','stand']).filter(id=>!skip.includes(id)).slice(0,min<=5?1:2);
  const length=l=>minutes({items:l},true),build=(chosen,rounds)=>{ // standing work may come round twice before going down to the floor
    const s=chosen.filter(id=>!warm.includes(id)).sort((a,b)=>place(a)-place(b)),up=s.filter(id=>place(id)<4),down=s.filter(id=>place(id)>=4),out=warm.flatMap(items);
    for(let i=0;i<rounds;i++)out.push(...up.flatMap(items));const hard=down.filter(id=>['four','prone'].includes(POSES[id].at)),soft=down.filter(id=>!hard.includes(id));for(let i=0;i<Math.max(1,rounds-(focus==='calm'||focus==='core'?0:1));i++)out.push(...hard.flatMap(items));out.push(...soft.flatMap(items),...rest);return out};
  let best=build([],1);
  for(let rounds=1;rounds<=4;rounds++){const chosen=[];for(const id of pool){const next=build([...chosen,id],rounds);if(length(next)<=min+.35){chosen.push(id);best=next}}
    if(length(best)>=min*.9)break}
  return{id:'plan',name:`智能排课 · ${FOCUS[focus]} ${min} 分钟`,items:best};
}
