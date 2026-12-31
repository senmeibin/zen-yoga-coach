// "My progress": calendar, trends, scores per pose, and backup.
import {$,esc,store,hist,show} from './util.js';
import {POSES,pose} from './poses.js';
import {THUMB,renderHome} from './home.js';
import {byDay,day,merge,monday,poseStats,streaks,weekly} from './progress-data.js';

const KEYS=Object.keys(POSES).flatMap(id=>POSES[id].sided?[[id,'l'],[id,'r']]:[[id,'']]);
const md=s=>`${+s.slice(5,7)}月${+s.slice(8)}日`;
let month=new Date(),picked=day();

/* ---- charts: one series each, so the title names it and no legend is needed ---- */
const W=640,H=190,L=34,R=14,T=22,B=26;
const svg=(label,body)=>`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${body}</svg><div class="tipBox" hidden></div>`;
function nice(max){for(const s of [5,10,15,20,30,60,90,120,180,300,600])if(max<=s*3)return s;return Math.ceil(max/3)}
const grid=(ticks,y)=>ticks.map(v=>`<line class="grid" x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}"/><text class="ax" x="${L-8}" y="${y(v)+4}" text-anchor="end">${v}</text>`).join('');
function bars(el,ws){
  const step=nice(Math.max(...ws.map(w=>w.min))),top=step*3,y=v=>T+(H-T-B)*(1-v/top),cw=(W-L-R)/ws.length,bw=Math.min(36,cw*.6);
  el.innerHTML=svg(`最近 ${ws.length} 周的练习分钟数，本周 ${Math.round(ws.at(-1).min)} 分钟`,grid([0,step,step*2,step*3],y)+ws.map((w,i)=>{const x=L+cw*i+(cw-bw)/2,h=y(0)-y(w.min),r=Math.min(4,h),last=i===ws.length-1;
    return(h>0?`<path class="mark" d="M${x},${y(0)}v${-(h-r)}q0,${-r} ${r},${-r}h${bw-2*r}q${r},0 ${r},${r}v${h-r}z"/>`:'')+(last&&h>0?`<text class="val" x="${x+bw/2}" y="${y(w.min)-6}" text-anchor="middle">${Math.round(w.min)}</text>`:'')+
      `<text class="ax" x="${x+bw/2}" y="${H-8}" text-anchor="middle">${last?'本周':+w.from.slice(5,7)+'/'+ +w.from.slice(8)}</text><rect class="hit" x="${L+cw*i}" y="0" width="${cw}" height="${H}" data-x="${x+bw/2}" data-t="${md(w.from)}–${md(w.to)}<br><b>${Math.round(w.min)} 分钟</b> · ${w.count} 次"/>`}).join(''));
  tips(el);
}
function line(el,rs){
  const lo=Math.min(50,...rs.map(r=>Math.floor(r.score/10)*10)),y=v=>T+(H-T-B)*(1-(v-lo)/(100-lo)),cw=(W-L-R-20)/Math.max(1,rs.length-1),x=i=>rs.length>1?L+10+cw*i:(L+W-R)/2,mid=Math.round((lo+100)/2);
  const at=[0,rs.length-1].filter((v,i,a)=>a.indexOf(v)===i);
  el.innerHTML=svg(`最近 ${rs.length} 次练习的平均分，最近一次 ${rs.at(-1).score} 分`,grid([lo,mid,100],y)+`<polyline class="ln" points="${rs.map((r,i)=>x(i)+','+y(r.score)).join(' ')}"/>`+
    `<circle class="dot" cx="${x(rs.length-1)}" cy="${y(rs.at(-1).score)}" r="5"/><text class="val" x="${x(rs.length-1)}" y="${y(rs.at(-1).score)-11}" text-anchor="${rs.length>1?'end':'middle'}">${rs.at(-1).score}</text>`+
    at.map(i=>`<text class="ax" x="${x(i)}" y="${H-8}" text-anchor="${rs.length<2?'middle':i?'end':'start'}">${md(rs[i].date)}</text>`).join('')+
    rs.map((r,i)=>`<rect class="hit" x="${x(i)-Math.max(cw,24)/2}" y="0" width="${Math.max(cw,24)}" height="${H}" data-x="${x(i)}" data-y="${y(r.score)}" data-t="${md(r.date)} · ${esc(esc(r.name))}<br><b>${r.score} 分</b> · ${r.min.toFixed(1)} 分钟"/>`).join('')+'<circle class="dot cur" r="5" visibility="hidden"/>');
  tips(el);
}
function tips(el){
  const box=el.querySelector('.tipBox'),cur=el.querySelector('.cur'),hide=()=>{box.hidden=true;cur?.setAttribute('visibility','hidden')};
  el.querySelectorAll('.hit').forEach(h=>{const on=()=>{box.innerHTML=h.dataset.t;box.hidden=false;const s=el.clientWidth/W,w=box.offsetWidth;box.style.left=Math.max(0,Math.min(el.clientWidth-w,h.dataset.x*s-w/2))+'px';
      if(cur){cur.setAttribute('cx',h.dataset.x);cur.setAttribute('cy',h.dataset.y);cur.setAttribute('visibility','visible')}};
    h.onpointerenter=h.onclick=on});
  el.onpointerleave=e=>{if(e.pointerType==='mouse')hide()};
}
function spark(s){const v=s.slice(-10);if(v.length<2)return'';const lo=Math.min(60,...v),x=i=>4+i*72/(v.length-1),y=n=>24-(n-lo)/(100-lo||1)*20;
  return`<svg viewBox="0 0 80 28" aria-hidden="true"><polyline class="ln" points="${v.map((n,i)=>x(i)+','+y(n)).join(' ')}"/><circle class="dot" cx="${x(v.length-1)}" cy="${y(v.at(-1))}" r="3"/></svg>`}

function calendar(h){
  const days=byDay(h),y=month.getFullYear(),m=month.getMonth(),now=day(),first=monday(new Date(y,m,1)),cells=[];
  $('calT').textContent=`${y}年${m+1}月`;$('calNext').disabled=y*12+m>=new Date().getFullYear()*12+new Date().getMonth();
  for(let i=0;i<42;i++){const d=new Date(first);d.setDate(d.getDate()+i);if(i>=35&&d.getMonth()!==m)break;const k=day(d),rs=days[k],min=rs?rs.reduce((a,r)=>a+r.min,0):0,lv=!rs?0:min<5?1:min<15?2:3;
    cells.push(d.getMonth()!==m?'<i></i>':`<button class="d${lv}${k===now?' now':''}${k===picked?' sel':''}" data-d="${k}" ${k>now?'disabled':''} aria-label="${md(k)}，${rs?Math.max(1,Math.round(min))+' 分钟':'没有练习'}">${d.getDate()}${rs?`<small>${Math.max(1,Math.round(min))}分</small>`:''}</button>`)}
  $('cal').innerHTML='一二三四五六日'.split('').map(x=>`<span>${x}</span>`).join('')+cells.join('');
  $('cal').querySelectorAll('button').forEach(b=>b.onclick=()=>{picked=b.dataset.d;calendar(hist())});
  const rs=days[picked]||[];
  $('dayList').innerHTML=`<p>${md(picked)}</p>`+(rs.length?rs.map(r=>`<div><b>${esc(r.name)}</b><span>${r.min.toFixed(1)} 分钟${r.score==null?'':` · ${r.score} 分`} · 约 ${r.kcal||0} 千卡</span></div>`).join(''):'<div><span>这天没有练习</span></div>');
}
export function renderProgress(){
  const h=hist(),st=streaks(h),ps=poseStats(h);
  $('pgCount').textContent=h.length;$('pgMin').textContent=Math.round(h.reduce((a,r)=>a+r.min,0));$('pgBest').textContent=st.best;
  calendar(h);bars($('chWeek'),weekly(h));
  const empty='<p class="tip">完成一次练习后，这里会显示分数变化</p>';const sc=h.filter(r=>r.score!=null);if(sc.length)line($('chScore'),sc.slice(-20));else $('chScore').innerHTML=empty;
  const done=KEYS.filter(([id,s])=>ps[id+s]),todo=KEYS.length-done.length;
  $('poseTodo').textContent=todo?`还有 ${todo} 个体式没练过，去首页挑一个试试`:'所有体式都练过了，真棒';
  $('poseList').innerHTML=done.map(([id,s])=>{const p=pose(id,s),x=ps[p.key];return`<div class="${x?'':'none'}"><img alt="" src="${THUMB[p.key]||''}"><b>${esc(p.name)}<small>${x?`练过 ${x.count} 次`:'还没有得分记录'}</small></b>${x?spark(x.scores)||'<i></i>':'<i></i>'}<span>${x?`<b>${x.last}</b> 分<small>最好 ${x.best}</small>`:'–'}</span></div>`}).join('');
}
export function openProgress(){month=new Date();picked=day();show('progress');renderProgress();history.pushState({page:'progress'},'')}
export function initProgress(){
  $('goProgress').onclick=openProgress;$('pgBack').onclick=()=>history.back();
  addEventListener('popstate',()=>{if($('progress').classList.contains('on')){renderHome();show('home')}});
  const step=n=>{month=new Date(month.getFullYear(),month.getMonth()+n,1);calendar(hist())};
  $('calPrev').onclick=()=>step(-1);$('calNext').onclick=()=>step(1);
  $('bkSave').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({app:'zen-yoga-coach',version:1,saved:new Date().toISOString(),hist:hist()})],{type:'application/json'}));
    a.download=`静练备份-${day()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);$('bkMsg').textContent=`已导出 ${hist().length} 条记录，请在“下载”里找到文件并妥善保存`};
  $('bkLoad').onclick=()=>$('bkFile').click();
  $('bkFile').onchange=async()=>{const f=$('bkFile').files[0];$('bkFile').value='';if(!f)return;
    try{if(f.size>5e6)throw Error('文件太大');let d;try{d=JSON.parse(await f.text())}catch{throw Error('不是有效的备份文件')}
      const r=merge(hist(),d?.hist,KEYS.map(k=>k.join('')));if(!store.set('zc_hist',r.all))throw Error('手机存储空间不足');renderProgress();$('bkMsg').textContent=`已导入 ${r.added} 条新记录${r.skipped?`，跳过 ${r.skipped} 条重复或无效的记录`:''}`}
    catch(e){$('bkMsg').textContent='导入失败：'+e.message}};
}
