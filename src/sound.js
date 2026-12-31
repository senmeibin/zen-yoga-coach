// Plays the practice music: only during a class, quieter while the coach speaks, softer while paused.
import {$,cfg,store} from './util.js';
import {createMusic} from './music.js';

let ctx=null,out=null,duck=null,song=null,timer=0,ending=0,wanted=false;
const on=()=>cfg.music!==false,level=()=>(cfg.vol??60)/100*2.6;
const glide=(g,v,s)=>{const t=ctx.currentTime;g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(v,t,s)};
function ready(){ // browsers only allow sound after a touch, so this first runs from one
  if(!ctx){const A=window.AudioContext||window.webkitAudioContext;if(!A)return false;ctx=new A();out=ctx.createGain();duck=ctx.createGain();out.gain.value=0;
    const lim=ctx.createDynamicsCompressor();lim.threshold.value=-10;out.connect(duck).connect(lim).connect(ctx.destination)}
  return true;
}
export const music={
  start(){wanted=true;if(!on()||!ready())return;clearTimeout(ending);ctx.resume().catch(()=>{});
    if(!song){song=createMusic(ctx,out);song.start(ctx.currentTime);song.schedule(ctx.currentTime+4);timer=setInterval(()=>song.schedule(ctx.currentTime+4),1000)}
    glide(out,level(),1.2)},
  stop(){wanted=false;this.fade(1.2)},
  fade(s){if(!song)return;glide(out,0,s);clearTimeout(ending);ending=setTimeout(()=>{clearInterval(timer);song.stop();song=null;ctx.suspend()},s*4500)},
  soften(soft){if(song)glide(out,level()*(soft?.35:1),.6)},
  duck(d){if(song)glide(duck,d?.35:1,d?.12:.6)},
  toggle(v=!on()){cfg.music=v;store.set('zc_cfg',cfg);if(v){if(wanted)this.start()}else this.fade(.3);sync()},
};
function sync(){$('music').checked=on();$('mMusic').textContent=on()?'关闭音乐':'打开音乐';$('vol').value=cfg.vol??60}
export function initSound(){
  sync();
  $('music').onchange=()=>music.toggle($('music').checked);$('mMusic').onclick=()=>{music.toggle();if(on())music.soften(true)};
  $('vol').oninput=()=>{cfg.vol=+$('vol').value;store.set('zc_cfg',cfg);if(song)glide(out,level(),.1)};
  addEventListener('pointerdown',()=>{if(on()&&!ctx&&ready())ctx.resume().then(()=>{if(!song)ctx.suspend()}).catch(()=>{})},{once:true});
  document.addEventListener('visibilitychange',()=>{if(!song)return;if(document.hidden)ctx.suspend();else ctx.resume()});
}
