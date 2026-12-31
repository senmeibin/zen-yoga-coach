import {$} from './util.js';
import {loadCharacter} from './mannequin.js';
import {initHome} from './home.js';
import {startClass} from './session.js';
import {initDebug} from './debug.js';
import {initGestures} from './gesture.js';
import {initSound} from './sound.js';
import {initProgress} from './progress.js';
import {initSpeech} from './speech.js';

initDebug();initGestures();initSound();initProgress();initSpeech();
try{
  await loadCharacter(x=>{if(x.total)$('bootFill').style.width=Math.min(100,Math.round(x.loaded/x.total*100))+'%';$('bootP').textContent=`正在载入 3D 教练… ${(x.loaded/1048576).toFixed(1)} MB`});
  initHome(startClass);$('boot').style.display='none';
}catch(e){console.error(e);$('bootP').textContent='3D 模型载入失败，请检查网络后刷新页面。'}
