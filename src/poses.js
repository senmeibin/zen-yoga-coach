import {MORE} from './poses-more.js';
// Pure data and rules: no DOM or three.js here, so tools/pose-score-test.mjs can import it in node.

/* ================= pose targets (front view; person's left at small x, like a mirror) ================= */
export const BASE={head:[.5,.08],ls:[.40,.20],rs:[.60,.20],le:[.37,.35],re:[.63,.35],lw:[.36,.48],rw:[.64,.48],lh:[.44,.52],rh:[.56,.52],lk:[.44,.72],rk:[.56,.72],la:[.44,.92],ra:[.56,.92]};
export const F=o=>({...BASE,...o});
const flipFig=f=>{const r={};for(const k in f){const nk=k[0]==='l'?'r'+k.slice(1):k[0]==='r'?'l'+k.slice(1):k;r[nk]=[1-f[k][0],f[k][1],f[k][2]||0]}return r};
const sideWord=s=>s==='l'?'左':'右', o=s=>s==='l'?'r':'l';
// Rules read a metric of body() by name (see METRICS in scoring.js), so the debug panel can label and tune them.
// A: angle within t±tol, losing all points `fall` degrees beyond that.  C: metric above/below a threshold, fading out over `ramp`.  B: any yes/no test.
const A=(m,t,tol,lo,hi,w=1,fall=30)=>({m,t,tol,lo,hi,w,fall}), C=(m,op,t,hint,w=1,ramp=.6)=>({m,op,t,hint,w,ramp}), B=(b,hint,w=1,parts)=>({b,hint,w,parts});
const BOTH=['lArm','rArm'];
export const POSES={
 mountain:{name:'上举山式',desc:()=>'双脚并拢站稳，双臂从两侧举过头顶，掌心相对，向上延展脊柱。',
   fig:()=>F({le:[.40,.07],lw:[.475,-.06],re:[.60,.07],rw:[.525,-.06]}),
   checks:()=>[A('lKnee',178,12,'左腿伸直'),A('rKnee',178,12,'右腿伸直'),
     B(g=>g.lw.y<g.nose.y&&g.rw.y<g.nose.y,'双手举过头顶',3,BOTH),A('lElb',178,28,'左臂伸直'),A('rElb',178,28,'右臂伸直'),
     C('stance','<',1.3,'双脚并拢一些'),A('tilt',0,6,'身体保持正直','身体保持正直',2)]},
 star:{name:'星式',desc:()=>'双脚大幅分开，双臂向斜上方伸展，像一颗五角星，感受身体向四周延伸。',
   fig:()=>F({le:[.27,.14],lw:[.15,.08],re:[.73,.14],rw:[.85,.08],lk:[.36,.72],la:[.28,.92],rk:[.64,.72],ra:[.72,.92]}),
   checks:()=>[C('stance','>',1.6,'双脚再分开一些',3),A('lKnee',178,14,'双腿伸直'),A('rKnee',178,14,'双腿伸直'),
     A('lArm',115,22,'手臂再抬高一点','手臂放低到斜上方'),A('rArm',115,22,'手臂再抬高一点','手臂放低到斜上方'),
     A('lElb',178,22,'手臂伸直'),A('rElb',178,22,'手臂伸直')]},
 tree:{name:'树式',sided:true,desc:s=>`重心移到${sideWord(o(s))}腿，${sideWord(s)}脚贴在支撑腿内侧，膝盖向外打开，双手合十举过头顶。`,
   fig:s=>{const f=F({lk:[.31,.66,.03],la:[.52,.62,.02],le:[.41,.06],lw:[.49,-.06,.02],re:[.59,.06],rw:[.51,-.06,.02]});return s==='l'?f:flipFig(f)},
   checks:s=>[A(o(s)+'Knee',178,12,'支撑腿伸直'),A(s+'Knee',55,55,'','抬起的腿再弯曲，膝盖向外打开',2),
     B(g=>g[s+'a'].y<g[o(s)+'k'].y+g.sh*.6,'脚再抬高，贴住大腿或小腿内侧',1,[s+'Leg']),
     B(g=>g.lw.y<g.ls.y&&g.rw.y<g.rs.y,'双手合十，举到胸前或头顶',1,BOTH),A('tilt',0,8,'身体保持正直','身体保持正直')]},
 warrior2:{name:'战士二式',sided:true,desc:s=>`双脚大幅分开，${sideWord(s)}膝弯曲到膝盖在脚踝正上方，另一条腿伸直，双臂平举，目视${sideWord(s)}手方向。`,
   fig:s=>{const f=F({head:[.5,.16],ls:[.40,.28],rs:[.60,.28],lh:[.45,.62],rh:[.55,.62],lk:[.26,.64],la:[.26,.92],rk:[.68,.77],ra:[.80,.92],le:[.27,.28],lw:[.13,.28],re:[.73,.28],rw:[.87,.28]});return s==='l'?f:flipFig(f)},
   checks:s=>[C('stance','>',2.2,'双脚再分开一些',2),A(s+'Knee',95,20,'膝盖弯过头了，稍微起来一点','前腿膝盖再弯一点',3),
     A(o(s)+'Knee',178,14,'后腿伸直'),A('lArm',90,18,'手臂抬到与肩同高','手臂放低到与肩同高'),A('rArm',90,18,'手臂抬到与肩同高','手臂放低到与肩同高'),
     A('lElb',178,25,'手臂伸直'),A('rElb',178,25,'手臂伸直'),A('tilt',0,10,'上身保持正直','上身保持正直')]},
 sidebend:{name:'站立侧弯',sided:true,desc:s=>`双脚并拢，双臂举过头顶，吸气向上延展，呼气时上身向${sideWord(s)}侧弯曲。`,
   fig:s=>{const f=F({head:[.39,.10],ls:[.33,.24],rs:[.51,.19],le:[.28,.09],lw:[.29,-.03],re:[.44,.04],rw:[.34,-.05]});return s==='l'?f:flipFig(f)},
   checks:s=>{const lean=s==='l'?'tiltL':'tiltR';return[A(lean,20,10,`向${sideWord(s)}侧再弯一点`,'弯得太多了，回来一点',2,10),
     B(g=>g.lw.y<g.nose.y&&g.rw.y<g.nose.y,'双手举过头顶',1,BOTH),A('lKnee',178,12,'双腿伸直'),A('rKnee',178,12,'双腿伸直'),C('stance','<',1.4,'双脚并拢一些')]}},
 goddess:{name:'女神式',desc:()=>'双脚大幅分开，脚尖朝外，屈膝下沉，大臂平举，小臂向上弯成直角。',
   fig:()=>F({head:[.5,.18],ls:[.40,.30],rs:[.60,.30],lh:[.44,.64],rh:[.56,.64],lk:[.26,.68],la:[.29,.92],rk:[.74,.68],ra:[.71,.92],le:[.26,.30],lw:[.26,.15],re:[.74,.30],rw:[.74,.15]}),
   checks:()=>[C('stance','>',2,'双脚再分开一些',2),A('lKnee',110,20,'稍微起来一点','膝盖再弯，臀部下沉',2),A('rKnee',110,20,'稍微起来一点','膝盖再弯，臀部下沉',2),
     A('lArm',90,20,'大臂抬到与肩同高','大臂放低到与肩同高'),A('rArm',90,20,'大臂抬到与肩同高','大臂放低到与肩同高'),
     A('lElb',90,25,'手肘打开到直角','手肘弯成直角'),A('rElb',90,25,'手肘打开到直角','手肘弯成直角'),
     B(g=>g.lw.y<g.ls.y&&g.rw.y<g.rs.y,'小臂向上竖起',1,BOTH)]},
 triangle:{name:'三角式',sided:true,desc:s=>`双脚大幅分开，双腿伸直，上身向${sideWord(s)}侧倾斜，${sideWord(s)}手向脚踝方向伸，另一只手指向天空。`,
   fig:s=>{const f=F({la:[.25,.92],lk:[.32,.72],ra:[.75,.92],rk:[.68,.72],head:[.18,.36],ls:[.24,.44],rs:[.34,.28],le:[.24,.60],lw:[.25,.76],re:[.36,.14],rw:[.38,0]});return s==='l'?f:flipFig(f)},
   checks:s=>{const lean=s==='l'?'tiltL':'tiltR';return[C('stance','>',2.2,'双脚再分开一些',2),A('lKnee',176,14,'双腿伸直'),A('rKnee',176,14,'双腿伸直'),
     A(lean,55,25,'上身再向侧面倾斜','',3,20),B(g=>g[s+'w'].y>g[s+'h'].y,'下面的手向脚踝方向伸',1,[s+'Arm']),
     B(g=>g[o(s)+'w'].y<g[o(s)+'s'].y,'上面的手向天空伸直',1,[o(s)+'Arm'])]}},
};
Object.assign(POSES,{
 stand:{name:'山式',desc:()=>'双脚并拢站直，双臂自然垂在身体两侧，肩膀放松，头顶向上延展。',
   fig:()=>F({}),
   checks:()=>[A('lKnee',178,12,'双腿伸直'),A('rKnee',178,12,'双腿伸直'),C('stance','<',1.3,'双脚并拢一些'),A('tilt',0,5,'身体保持正直','身体保持正直',2),
     A('lArm',12,18,'','手臂放松垂下',2),A('rArm',12,18,'','手臂放松垂下',2)]},
 reverseWarrior:{name:'反战士式',sided:true,desc:s=>`从战士二式开始，${sideWord(s)}膝保持弯曲，上身向后仰，${sideWord(s)}臂向上伸展，另一只手轻放在后腿上。`,
   fig:s=>{const f=F({head:[.60,.18],ls:[.46,.27],rs:[.65,.31],lh:[.45,.62],rh:[.55,.62],lk:[.26,.64],la:[.26,.92],rk:[.68,.77],ra:[.80,.92],le:[.45,.12],lw:[.49,-.03],re:[.73,.45,.03],rw:[.735,.60,.07]});return s==='l'?f:flipFig(f)},
   checks:s=>[C('stance','>',2.2,'双脚再分开一些',2),A(s+'Knee',95,20,'膝盖弯过头了，稍微起来一点','前腿膝盖再弯一点',3),A(o(s)+'Knee',178,14,'后腿伸直'),
     A(s==='l'?'tiltR':'tiltL',20,10,'上身再向后仰一点','回来一点',2,10),B(g=>g[s+'w'].y<g.nose.y,'前面的手臂向上伸展',2,[s+'Arm'])]},
 sideAngle:{name:'侧角伸展式',sided:true,desc:s=>`双脚大幅分开，${sideWord(s)}膝弯曲，上身向${sideWord(s)}侧倾斜，${sideWord(s)}前臂轻放在大腿上，另一只手臂贴着耳朵斜向上伸展。`,
   fig:s=>{const f=F({head:[.27,.32],ls:[.29,.46],rs:[.42,.33],lh:[.45,.62],rh:[.55,.62],lk:[.26,.64],la:[.26,.92],rk:[.68,.77],ra:[.80,.92],le:[.27,.60,.05],lw:[.35,.61,.09],re:[.31,.19],rw:[.20,.06]});return s==='l'?f:flipFig(f)},
   checks:s=>[C('stance','>',2.2,'双脚再分开一些',2),A(s+'Knee',95,20,'膝盖弯过头了，稍微起来一点','前腿膝盖再弯一点',3),A(o(s)+'Knee',178,14,'后腿伸直'),
     A(s==='l'?'tiltL':'tiltR',42,18,'上身再向侧面倾斜','',3,18),B(g=>g[o(s)+'w'].y<g[o(s)+'s'].y,'上面的手臂向斜上方伸展',1,[o(s)+'Arm'])]},
},MORE);
export const pose=(id,side)=>{const p=POSES[id];return{id,side,sided:p.sided,timed:p.timed,free:p.free,view:p.view,at:p.at||'stand',touch:p.touch,o:p.o,pts:p.pts?.(side),key:id+side,name:p.name+(p.sided?`（${sideWord(side)}）`:''),desc:p.desc(side),fig:p.fig(side),checks:p.checks(side)}};
export const CLASSES=[
 {id:'wake',name:'晨间唤醒',desc:'舒展全身，唤醒脊柱',cover:['sidebend','l'],items:[['mountain','',30],['sidebend','l',20],['sidebend','r',20],['star','',20],['mountain','',20]]},
 {id:'balance',name:'平衡专注',desc:'单腿平衡，训练专注力',cover:['tree','l'],items:[['mountain','',20],['tree','l',30],['tree','r',30],['star','',20],['mountain','',20]]},
 {id:'legs',name:'下肢力量',desc:'站姿力量流，腿部和核心',cover:['warrior2','l'],items:[['star','',20],['warrior2','l',30],['warrior2','r',30],['goddess','',30],['triangle','l',25],['triangle','r',25],['mountain','',20]]},
 {id:'full',name:'完整站姿流',desc:'七个体式左右都练',cover:['triangle','r'],items:[['mountain','',30],['sidebend','l',20],['sidebend','r',20],['tree','l',30],['tree','r',30],['warrior2','l',30],['warrior2','r',30],['goddess','',30],['triangle','l',25],['triangle','r',25],['mountain','',30]]},
 {id:'sun',name:'拜日式',desc:'经典串联，从站立到下犬',cover:['downDog',''],items:[['mountain','',8],['forwardFold','',8],['halfFold','',8],['plank','',10],['chaturanga','',4],['upDog','',10],['downDog','',20],['lowLunge','l',12],['lowLunge','r',12],['forwardFold','',10],['mountain','',10]]},
 {id:'power',name:'力量进阶',desc:'侧身站姿，练腿部和背部',cover:['warrior1','l'],items:[['chair','',20],['warrior1','l',20],['warrior1','r',20],['crescent','l',20],['crescent','r',20],['pyramid','l',20],['pyramid','r',20],['garland','',20]]},
 {id:'balance2',name:'平衡进阶',desc:'单腿平衡，请靠近墙或椅子',cover:['dancer','l'],items:[['kneeLift','l',15],['kneeLift','r',15],['warrior3','l',12],['warrior3','r',12],['dancer','l',12],['dancer','r',12],['halfMoon','l',12],['halfMoon','r',12],['stand','',20]]},
 {id:'core',name:'核心稳定',desc:'支撑和腹部力量',cover:['sidePlank','l'],items:[['table','',15],['birdDog','l',15],['birdDog','r',15],['plank','',20],['forearmPlank','',20],['sidePlank','l',12],['sidePlank','r',12],['boat','',15],['child','',30]]},
 {id:'floor',name:'地面舒展',desc:'打开胸口和髋部',cover:['cobra',''],items:[['table','',15],['downDog','',20],['lowLunge','l',20],['lowLunge','r',20],['cobra','',15],['child','',30],['camel','',15],['bridge','',20],['savasana','',40]]},
 {id:'sleep',name:'睡前放松',desc:'坐着和躺着完成，安静缓慢',cover:['butterfly',''],items:[['vajra','',30],['child','',40],['butterfly','',40],['staff','',20],['seatedFold','',40],['legsUp','',40],['savasana','',60]]},
];
export const REST=F({});
