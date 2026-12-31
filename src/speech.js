import {cfg} from './util.js';
import {music} from './sound.js';

let lastU=null,lastSay=0,lastText='';
export function say(t,force){if(!cfg.voice||!t)return;const n=performance.now();if(!force&&(n-lastSay<4500||(t===lastText&&n-lastSay<8000)))return;
  lastSay=n;lastText=t;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='zh-CN';u.rate=1;const quiet=()=>{if(lastU===u)music.duck(false)};lastU=u;u.onstart=()=>music.duck(true);u.onend=u.onerror=quiet;setTimeout(quiet,15000);speechSynthesis.speak(u)}catch(e){}}
