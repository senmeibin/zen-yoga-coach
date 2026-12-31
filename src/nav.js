// Pages and the browser's back button. Every page below home is one history entry, so "back" always goes up one step.
import {$,show} from './util.js';
const pages={};let state={page:'home',arg:null,depth:0};
export const page=(name,render)=>{pages[name]=render}; // render(arg) fills the page and returns the id of its .scr element
function draw(){show(pages[state.page](state.arg))}
export function go(name,arg=null){state={page:name,arg,depth:state.depth+1};history.pushState(state,'');draw()}
export const back=()=>{if(state.depth)history.back();else draw()};
export function goHome(){if(state.depth)history.go(-state.depth);else draw()}
// where a class was started from
export const redraw=draw;
export function initNav(onBackInSession){
  history.replaceState(state,'');
  addEventListener('popstate',e=>{
    if($('session').classList.contains('on')){history.pushState(state,'');onBackInSession();return} // never lose a class to a stray swipe
    state=e.state?.page&&pages[e.state.page]?e.state:{page:'home',arg:null,depth:0};draw()});
}
