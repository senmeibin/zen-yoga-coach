// Plays the practice music and the sounds of nature: only during a class (or a short preview from the settings),
// quieter while the coach speaks, softer while paused.
import {$,cfg,store} from './util.js';
import {createMusic} from './music.js';
import {createNature,NATURE} from './nature.js';

let ctx=null,out=null,duck=null,musicBus=null,natureBus=null,timer=0,ending=0,wanted=false,preview=0;
let song=null;const nature={}; // kind → {gain, inst}
const musicOn=()=>cfg.music!==false,musicLevel=()=>(cfg.vol??60)/100*2.6,natureLevel=()=>(cfg.natureVol??55)/100*1.7;
const chosen=()=>(cfg.nature??['stream']).filter(k=>k in NATURE),save=()=>store.set('zc_cfg',cfg);
const glide=(g,v,s)=>{const t=ctx.currentTime;g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(v,t,s)};
const node=(v,to)=>{const g=ctx.createGain();g.gain.value=v;g.connect(to);return g};
function ready(){ // browsers only allow sound after a touch, so this first runs from one
  if(!ctx){const A=window.AudioContext||window.webkitAudioContext;if(!A)return false;ctx=new A();
    const lim=ctx.createDynamicsCompressor();lim.threshold.value=-10;lim.connect(ctx.destination);duck=node(1,lim);out=node(0,duck);musicBus=node(musicLevel(),out);natureBus=node(natureLevel(),out)}
  return true;
}
const ahead=()=>{song?.schedule(ctx.currentTime+4);for(const k in nature)nature[k].inst.schedule?.(ctx.currentTime+3)};
function fill(){ // start or stop layers until they match the settings
  if(musicOn()&&!song&&wanted){song=createMusic(ctx,musicBus);song.start(ctx.currentTime)}
  for(const k of chosen())if(!nature[k]){const g=node(0,natureBus);nature[k]={g,inst:createNature(k,ctx,g)};glide(g,1,.8)}
  for(const k in nature)if(!chosen().includes(k)){const n=nature[k];delete nature[k];glide(n.g,0,.4);setTimeout(()=>{n.inst.stop();n.g.disconnect()},2000)}
  ahead();
}
function open(){if(!ready())return false;clearTimeout(ending);ending=0;ctx.resume().catch(()=>{});fill();clearInterval(timer);timer=setInterval(ahead,1000);glide(out,1,1.1);return true}
function shut(s){if(!ctx||!timer)return;glide(out,0,s);clearTimeout(ending);ending=setTimeout(()=>{clearInterval(timer);timer=0;song?.stop();song=null;for(const k in nature){nature[k].inst.stop();nature[k].g.disconnect();delete nature[k]}ctx.suspend()},s*4500)}
const busy=()=>musicOn()||chosen().length>0;
export const music={
  start(){wanted=true;clearTimeout(preview);if(busy())open()},
  stop(){wanted=false;shut(1.2)},
  soften(soft){if(timer)glide(out,soft?.35:1,.6)},
  duck(d){if(timer)glide(duck,d?.4:1,d?.12:.6)},
  toggle(v=!musicOn()){cfg.music=v;save();if(wanted&&v)open();else if(song&&!v){const s=song;song=null;glide(musicBus,0,.3);setTimeout(()=>{s.stop();if(ctx)glide(musicBus,musicLevel(),.05)},1500)}sync()},
};
// let someone hear a change made in the settings, outside a class
function listen(){if(wanted)return;if(!chosen().length){shut(.4);return}if(open()){clearTimeout(preview);preview=setTimeout(()=>{if(!wanted)shut(.8)},9000)}}
function sync(){$('music').checked=musicOn();$('mMusic').textContent=musicOn()?'关闭音乐':'打开音乐';$('vol').value=cfg.vol??60;$('natureVol').value=cfg.natureVol??55;
  for(const b of $('nature').children)b.setAttribute('aria-pressed',chosen().includes(b.dataset.k))}
export function initSound(){
  $('nature').innerHTML=Object.entries(NATURE).map(([k,n])=>`<button class="chip" data-k="${k}">${n}</button>`).join('');sync();
  for(const b of $('nature').children)b.onclick=()=>{const k=b.dataset.k,c=chosen();cfg.nature=c.includes(k)?c.filter(x=>x!==k):[...c,k];save();sync();if(wanted||timer){if(ready())open()}listen()};
  $('music').onchange=()=>music.toggle($('music').checked);$('mMusic').onclick=()=>{music.toggle();music.soften(true)};
  $('vol').oninput=()=>{cfg.vol=+$('vol').value;save();if(ctx)glide(musicBus,musicLevel(),.1)};
  $('natureVol').oninput=()=>{cfg.natureVol=+$('natureVol').value;save();if(ctx)glide(natureBus,natureLevel(),.1);if(!wanted&&!timer)listen()};
  addEventListener('pointerdown',()=>{if(!ctx&&ready())ctx.resume().then(()=>{if(!timer)ctx.suspend()}).catch(()=>{})},{once:true});
  document.addEventListener('visibilitychange',()=>{if(!timer)return;if(document.hidden)ctx.suspend();else ctx.resume()});
}
