import {$,cfg,store} from './util.js';
import {music} from './sound.js';
import {choose,sorted} from './voices.js';

const synth=window.speechSynthesis,all=()=>synth?.getVoices?.()||[];
export const RATE=.88,PITCH=1.06; // slow and a little lighter: calm rather than brisk
let lastU=null,lastSay=0,lastText='';
export function say(t,force){if(!cfg.voice||!t||!synth)return;const n=performance.now();if(!force&&(n-lastSay<4500||(t===lastText&&n-lastSay<8000)))return;
  lastSay=n;lastText=t;speak(t)}
function speak(t){try{synth.cancel();const u=new SpeechSynthesisUtterance(t),v=choose(all(),cfg.voiceName);u.lang='zh-CN';if(v)u.voice=v;u.rate=RATE;u.pitch=PITCH;u.volume=.92;
  const quiet=()=>{if(lastU===u)music.duck(false)};lastU=u;u.onstart=()=>music.duck(true);u.onend=u.onerror=quiet;setTimeout(quiet,20000);synth.speak(u)}catch(e){}}

function list(){
  const vs=sorted(all()),sel=$('voiceName'),now=choose(all(),cfg.voiceName);
  sel.innerHTML='';for(const v of vs){const o=document.createElement('option');o.value=v.voiceURI;o.textContent=v.name;o.selected=v===now;sel.append(o)}
  sel.disabled=vs.length<2;$('voiceTip').textContent=!vs.length?'这台设备没有报告可选的中文语音，会使用系统默认的声音，可以在系统的“文字转语音”设置里更换。':vs.length<2?'这台设备只有一种中文语音。':'';
}
export function initSpeech(){
  list();synth?.addEventListener?.('voiceschanged',list);
  $('voiceName').onchange=()=>{cfg.voiceName=$('voiceName').value;store.set('zc_cfg',cfg);$('voiceTry').click()};
  $('voiceTry').onclick=()=>speak('吸气，双臂向上延展。呼气，肩膀慢慢放松。');
}
