// Settings, history and small DOM helpers.
export const $=id=>document.getElementById(id);
export const store={get(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}};
export const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const cfg=store.get('zc_cfg',{weight:65,voice:true,lite:false});
export const hist=()=>store.get('zc_hist',[]);
export {day as today} from './progress-data.js';
export const show=id=>{for(const s of document.querySelectorAll('.scr'))s.classList.toggle('on',s.id===id);window.scrollTo(0,0)};
