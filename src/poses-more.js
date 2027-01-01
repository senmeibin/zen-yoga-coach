// Poses beyond "standing, facing the camera": side-on standing, kneeling, prone, seated, supine.
// Each is written as limb directions, in degrees seen from the side: 0 = down, 90 = forward, 180 = up, negative = back.
// trunk: 0 = upright, 90 = folded level, 180 = upside down, negative = leaning back. A vector [x,y,z] may replace an
// angle: x = towards the person's right, y = up, z = forward. Limbs marked l/r; `side` 'r' is the mirror image.
import {J,body} from './scoring.js';

const RAD=Math.PI/180,unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)};
const limb=a=>Array.isArray(a)?unit(a):[0,-Math.cos(a*RAD),Math.sin(a*RAD)],up=a=>Array.isArray(a)?unit(a):[0,Math.cos(a*RAD),Math.sin(a*RAD)];
const add=(p,d,l)=>p.map((x,i)=>x+d[i]*l),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const SIZE={spine:.5,thigh:.42,shin:.43,arm:.28,fore:.26,hip:.09,sh:.16,neck:.2};

// spec → joint points in body space
function build(o){
  const lat=unit(o.lat||[1,0,0]),t=up(o.trunk),t2=o.chest!=null?up(o.chest):t,P={lh:lat.map(x=>-x*SIZE.hip),rh:lat.map(x=>x*SIZE.hip)};
  const ch=t.map(x=>x*SIZE.spine*.5),neck=add(ch,t2,SIZE.spine*.5);P.ch=ch;P.ls=add(neck,lat,-SIZE.sh);P.rs=add(neck,lat,SIZE.sh);P.head=add(neck,o.head!=null?up(o.head):t2,SIZE.neck);
  for(const s of ['l','r']){const v=(k,d)=>o[k+s]??o[k]??d,out=s==='l'?-1:1;
    const bow=(d,w)=>unit(add(d,lat,out*w));
    P[s+'k']=add(P[s+'h'],bow(limb(v('thigh',0)),o.wide??.05),SIZE.thigh);P[s+'a']=add(P[s+'k'],bow(limb(v('shin',v('thigh',0))),-(o.wide??.05)*.6),SIZE.shin);
    P[s+'e']=add(P[s+'s'],bow(limb(v('arm',0)),o.armOut||0),SIZE.arm);P[s+'w']=add(P[s+'e'],bow(limb(v('fore',v('arm',0))),-(o.armOut||0)*(o.join||0)),SIZE.fore)}
  return P;
}
const mirror=P=>{const r={};for(const k in P){const n=k==='lh'||k==='ls'||k==='lk'||k==='la'||k==='le'||k==='lw'?'r'+k[1]:/^r[hskaew]$/.test(k)?'l'+k[1]:k;r[n]=[-P[k][0],P[k][1],P[k][2]]}return r};
// Side-on poses face the left of the screen, their mirror images the right, so the limb that does the work is
// always the one nearer to the camera.
const turn=([x,y,z],side)=>side==='r'?[z,y,-x]:[-z,y,x];
export function points(d,side){let P=build(d);if(side==='r')P=mirror(P);if(d.view==='side')for(const k in P)P[k]=turn(P[k],side);return P}
// flat picture of the points, in the same units as the front-view figures (y down, 0..1)
export const flat=P=>Object.fromEntries(Object.entries(P).map(([k,[x,y,z]])=>[k,[.5+x/2.2,.5-y/2.2,z/2.2]]));
export const landmarks=fig=>{const L=Array.from({length:33},()=>({x:.5,y:.5,visibility:1}));for(const k in J){const p=fig[k==='nose'?'head':k];L[J[k]]={x:1-p[0],y:p[1],visibility:1}}return L};

const HINT={tiltAbs:['','身体保持正直'],sKnee:['膝盖再伸直一些','膝盖再弯一点'],kMin:['膝盖别弯过头','弯曲的膝盖再弯一点'],kMax:['另一条腿伸直',''],sHip:['髋部再打开一些','上身和腿再靠近一些'],hMin:['髋部再打开一些','上身和大腿再靠近一些'],hMax:['后腿再往后伸展',''],
  trunk:['上身再往下一些','上身再抬起来一些'],sElb:['手臂伸直','手肘再弯一点'],sArm:['手臂再抬高一点','手臂再放低一点'],armMax:['手臂再抬高一点','手臂再放低一点'],hipUp:['臀部再抬高一点','臀部再放低一点'],ankUp:['脚再抬高一点','脚再放低一点'],split:['双脚再分开一些','双脚距离缩小一些']};
const PCT=new Set(['hipUp','ankUp','split']);
// rules take their targets from the coach's own figure, so the two can never disagree: [metric, tolerance, weight, hints?]
// (so the figure has to be one a person can reach). A ready-made rule {m,op,t,...} is used as it is.
function rules(list,fig){const g=body(landmarks(fig),1000,1000);
  return list.map(x=>{if(x.m)return{...x};const [m,tol,w=1,hint=HINT[m]]=x;return{m,t:Math.round(g[m]),tol,lo:hint[0],hi:hint[1],w,fall:PCT.has(m)?35:25}})}

const SIDEWAYS=s=>`身体转向${s==='r'?'右':'左'}侧，侧面对着镜头。`;
const S=(name,at,o,c,text,x={})=>({name,at,view:'side',o:{view:'side',...o},c,text:s=>SIDEWAYS(s)+(typeof text==='function'?text(s):text),...x});
const N=(name,at,o,c,text,x={})=>({name,at,view:'front',o,c,text:typeof text==='function'?text:()=>text,...x});
const W=s=>s==='l'?'左':'右',O=s=>s==='l'?'右':'左';
/* at: how the body meets the floor, used to find a natural way from one pose to the next.
   foot: flat | point | tuck | flex. touch: the two places that rest on the floor and must be level. */
const D={
 /* ---- standing, side-on ---- */
 chair:S('椅子式','stand',{trunk:35,thigh:62,shin:-22,arm:148,armOut:.16},[['sKnee',20,2],['trunk',18],['sArm',30],['hipUp',30]],'双脚并拢，屈膝向后坐，像坐在椅子上，双臂向斜上方伸展。'),
 halfFold:S('半前屈式','fold',{trunk:88,thigh:-4,arm:-8},[['trunk',18,3],['sKnee',20],['sHip',20,2]],'双腿伸直，从髋部折叠，上身与地面平行，背部拉长，双手轻放在小腿上。'),
 forwardFold:S('站立前屈','fold',{trunk:158,thigh:-7,shin:-2,arm:10,armOut:.2,head:172},[['trunk',28,3],['sKnee',25],['sHip',30,2]],'从髋部向前向下折叠，头颈放松，双手靠近地面，膝盖可以微微弯曲。',{timed:true}),
 warrior1:S('战士一式','stand',{trunk:3,thighl:64,shinl:-6,thighr:-38,shinr:-40,arm:176,armOut:.16,flatr:true},[['kMin',22,2],['kMax',18],['split',35,2],['trunk',14],['armMax',30]],s=>`${W(s)}脚向前跨一大步并屈膝，${O(s)}腿在后方伸直，双臂举过头顶。`,{sided:true}),
 crescent:S('新月式','stand',{trunk:-4,thighl:80,shinl:-4,thighr:-46,shinr:-52,arm:182,armOut:.16,footr:'tuck'},[['kMin',22,2],['kMax',20],['split',40,2],['trunk',14],['armMax',30]],s=>`${W(s)}腿在前深屈膝，${O(s)}腿向后伸直，脚跟抬起，髋部下沉，双臂向上延展。`,{sided:true}),
 warrior3:S('战士三式','stand',{trunk:84,thighl:0,thighr:-86,shinr:-86,arm:92,armOut:.16,footr:'flex'},[['ankUp',35,3],['trunk',22,2],['kMin',22],['sArm',45]],s=>`${W(s)}腿站稳，上身前倾，${O(s)}腿向后抬起，从指尖到脚跟成一条直线。站不稳可以扶墙。`,{sided:true}),
 pyramid:S('加强侧伸展','fold',{trunk:112,thighl:26,shinl:26,thighr:-28,shinr:-28,arm:6,armOut:.3},[['trunk',25,3],['split',35,2],['kMin',20]],s=>`${W(s)}脚在前，${O(s)}脚在后，双腿伸直，上身向前腿折叠，双手放在小腿或地面。`,{sided:true}),
 dancer:S('舞王式','stand',{trunk:28,thighl:0,thighr:-72,shinr:-160,arml:118,forel:118,armr:[.24,-.42,-.87],forer:[.16,-.36,-.92],footr:'point'},[['ankUp',40,3],['kMin',30],['kMax',18],['trunk',20]],s=>`${W(s)}腿站稳，${O(s)}手抓住${O(s)}脚背向后上方抬起，${W(s)}臂向前伸展。站不稳可以扶墙。`,{sided:true}),
 kneeLift:S('提膝平衡','stand',{trunk:0,thighl:94,shinl:4,thighr:0,arm:178,armOut:.16,footl:'flex'},[['hMin',22,3],['kMax',16],['trunk',12],['armMax',30]],s=>`${O(s)}腿站稳，${W(s)}膝抬到与髋部同高，双臂向上延展。`,{sided:true}),
 garland:S('花环式','stand',{trunk:22,thigh:112,shin:-32,arm:42,fore:125,wide:.55,armOut:.1,join:1.6,palms:true},[['hipUp',28,3],['sKnee',28,2],['trunk',25]],'双脚分开略宽于肩，脚尖朝外，屈膝深蹲，双手在胸前合十。脚跟踩不到地可以垫高。'),
 /* ---- kneeling ---- */
 lowLunge:S('低弓步','kneel',{trunk:-3,thighl:104,shinl:-24,thighr:-32,shinr:-92,arm:180,armOut:.16,footr:'point'},[['hipUp',28,2],['trunk',16],['split',45,2],['armMax',30]],s=>`${W(s)}腿在前屈膝，${O(s)}膝和${O(s)}脚背落地，髋部下沉，双臂向上延展。`,{sided:true}),
 vajra:S('金刚坐','kneel',{trunk:0,thigh:84,shin:-92,arm:22,fore:78,armOut:.12,foot:'point'},[['trunk',12,2],['sKnee',28,2],['hipUp',25,2]],'双膝并拢跪坐在脚跟上，脊柱向上延展，双手放在大腿上，自然呼吸。'),
 camel:S('骆驼式','kneel',{trunk:-14,chest:-52,head:-70,thigh:-2,shin:-90,arm:-20,fore:-12,armOut:.12,foot:'point'},[['trunk',16,3],['sKnee',22],['hipUp',30,2]],'跪立，双膝与髋同宽，髋部向前推，胸口上提向后弯，双手扶脚跟或后腰。颈部不舒服就不要仰头。'),
 child:S('婴儿式','kneel',{trunk:104,thigh:72,shin:-90,arm:80,armOut:.2,head:86,foot:'point',wide:.18},[['trunk',22,2],['hipUp',25,3],['sKnee',28]],'跪坐在脚跟上，上身向前趴下，额头靠近地面，双臂向前伸展，完全放松。',{timed:true,touch:['k','w']}),
 gate:N('门闩式','kneel',{trunk:[-.42,1,0],thighr:0,shinr:-90,thighl:[-1,-.5,.06],shinl:[-1,-.5,.06],arml:[-.72,-.8,.12],armr:[.12,1,.05],forer:[-.75,.8,.05],footr:'point'},[['hipUp',30,2],['bigTilt',12,3,['上身再向侧面弯一点','回来一点']],['armMax',35]],s=>`${O(s)}膝跪地，${W(s)}腿向侧面伸直，上身向${W(s)}侧弯曲，${O(s)}臂举过头顶。`,{sided:true}),
 /* ---- hands on the floor ---- */
 downDog:S('下犬式','four',{trunk:134,thigh:-30,arm:46,armOut:.16,head:140,foot:'flat'},[['sHip',25,3],['trunk',18,2],['sKnee',25],['sElb',25]],'双手双脚撑地，臀部向上向后推，身体成倒 V 形，手臂和背部成一条直线，膝盖可以微弯。',{touch:['w','a']}),
 dogSplit:S('单腿下犬式','four',{trunk:134,thighl:-28,thighr:-132,arm:46,armOut:.16,head:140,footr:'point'},[['ankUp',100,3],['trunk',20,2],['kMin',25]],s=>`从下犬式开始，${O(s)}腿向后上方抬起伸直，髋部保持稳定。`,{sided:true,touch:['w','a']}),
 plank:S('平板式','four',{trunk:70,thigh:-72,arm:0,foot:'tuck'},[['sHip',16,3],['trunk',16,2],['sKnee',18],['sElb',22]],'双手在肩膀正下方撑地，身体从头到脚跟成一条直线，收紧腹部。',{touch:['w','t']}),
 forearmPlank:S('前臂平板式','four',{trunk:80,thigh:-82,arm:0,fore:90,foot:'tuck'},[['sHip',16,3],['trunk',14,2],['sElb',28],['sKnee',18]],'前臂撑地，手肘在肩膀正下方，身体成一条直线，不要塌腰。',{touch:['e','t']}),
 chaturanga:S('四柱支撑','four',{trunk:86,thigh:-86,arm:-76,fore:4,foot:'tuck',plant:-.2},[['sHip',16,3],['trunk',13,2],['sElb',28,2]],'从平板式屈肘下降，上臂贴近身体并与地面平行，身体保持一条直线。吃力时双膝落地。',{touch:['w','t']}),
 table:S('四点跪姿','four',{trunk:88,thigh:0,shin:-90,arm:0,foot:'point'},[['trunk',14,2],['sHip',20,2],['sKnee',22,2],['sElb',22]],'双手双膝撑地，手在肩下，膝在髋下，背部放平。',{touch:['w','k']}),
 birdDog:S('鸟狗式','four',{trunk:88,thighl:0,shinl:-90,thighr:-90,shinr:-90,arml:92,armr:0,armOut:.12,footl:'point',footr:'flex'},[['ankUp',45,3],['hMax',22,2],['trunk',14],['armMax',45]],s=>`从四点跪姿开始，${O(s)}腿向后伸直，${W(s)}臂向前伸直，保持髋部水平。`,{sided:true,touch:['w','k']}),
 sidePlank:N('侧板式','four',{lat:[.34,.94,0],trunk:[-.94,.34,0],thigh:[.94,-.34,0],arml:[0,-1,0],armr:[0,1,0],foot:'side',lift:.03},[['bigTilt',16,3,['身体再斜下去一些','臀部抬起来，身体成一条直线']],['hMax',18,2],['kMax',18],['armMax',40]],s=>`身体正面朝向镜头，${W(s)}手撑地，双脚叠放，身体成一条斜线，${O(s)}臂指向天空。`,{sided:true,touch:['w','a']}),
 /* ---- prone ---- */
 cobra:S('眼镜蛇式','prone',{trunk:68,chest:34,head:12,thigh:-90,arm:-64,fore:20,foot:'point',plant:-.03},[['trunk',16,3],['sKnee',18],['hipUp',20,2],['sHip',25]],'俯卧，双手放在肩膀下方，手肘微弯，用背部力量抬起胸口，髋部贴地。',{touch:['h','a']}),
 upDog:S('上犬式','prone',{trunk:48,chest:12,head:0,thigh:-80,shin:-84,arm:0,foot:'point'},[['trunk',14,3],['sElb',20],['sKnee',18],['sHip',25,2]],'双手撑地，手臂伸直，胸口上提，大腿离开地面，只有手和脚背着地。',{touch:['w','a']}),
 locust:S('蝗虫式','prone',{trunk:72,chest:62,head:62,thigh:-100,shin:-102,arm:-100,armOut:.34,foot:'point'},[['trunk',12,2],['ankUp',22,3],['sKnee',20]],'俯卧，吸气时胸口、手臂和双腿同时抬离地面，手臂向后伸展。'),
 /* ---- seated ---- */
 staff:S('手杖式','sit',{trunk:0,thigh:88,shin:87,arm:-6,foot:'flex',plant:-.06},[['trunk',12,2],['sHip',18,3],['sKnee',20]],'坐直，双腿向前伸直并拢，双手放在臀部两侧，脊柱向上延展。'),
 seatedFold:S('坐立前屈','sit',{trunk:62,chest:74,head:80,thigh:90,shin:90,arm:78,armOut:.2,foot:'flex'},[['trunk',22,3],['sKnee',25],['hipUp',25,2]],'坐姿双腿伸直，从髋部向前折叠，双手伸向脚的方向，不要勉强拉扯。',{timed:true}),
 boat:S('船式','sit',{trunk:-36,thigh:132,shin:132,arm:104,fore:100,armOut:.5,foot:'point'},[['ankUp',30,3],['trunk',16,2],['sHip',22,2],['sKnee',28]],'坐姿，上身后倾，双腿抬起，身体成 V 字形，双臂向前平伸。吃力时可以屈膝。'),
 butterfly:N('束角式','sit',{trunk:4,thighl:[-.86,-.16,.5],shinl:[.44,-.05,.6],thighr:[.86,-.16,.5],shinr:[-.44,-.05,.6],arml:[-.16,-.95,.3],armr:[.16,-.95,.3],forel:[.35,-.65,.65],forer:[-.35,-.65,.65],foot:'side'},[['hipUp',22,3],['kneeWide',45,2,['膝盖再向两侧打开','']],['tiltAbs',10]],'坐直，双脚脚底相对，膝盖向两侧打开，双手扶住脚踝，脊柱向上延展。'),
 wideSeat:N('坐角式','sit',{trunk:0,thighl:[-.92,-.06,.38],shinl:[-.92,-.06,.38],thighr:[.92,-.06,.38],shinr:[.92,-.06,.38],arm:178,armOut:.16,foot:'up',lift:.035},[['hipUp',22,2],['ankWide',120,3,['双腿再打开一些','']],['armMax',35],['tiltAbs',10]],'坐姿，双腿向两侧大幅打开伸直，脚尖朝上，双臂向上延展。'),
 /* ---- supine ---- */
 bridge:S('桥式','supine',{trunk:-119,thigh:107,shin:3,arm:64,armOut:.3,wide:.1,head:-64,foot:'flat',supine:true,above:.045},[{m:'arch',op:'>',t:.28,ramp:.18,w:3,hint:'臀部再抬高一点'},['sKnee',35,1,['双脚离臀部远一点','双脚再靠近臀部一些']],['sHip',32,1,['臀部再抬高一点','']]],'仰卧屈膝，双脚踩地，臀部向上抬起，肩膀和双脚支撑，手臂放在身体两侧。',{touch:['s','t']}),
 legsUp:S('仰卧举腿','supine',{trunk:-90,thigh:178,arm:90,armOut:.3,head:-76,foot:'flex'},[['sHip',20,3],['trunk',18,2],['sKnee',22]],'仰卧，双腿并拢向上伸直，与地面垂直，手臂放松放在身体两侧。',{timed:true,touch:['s','h']}),
 legRaise:S('仰卧单抬腿','supine',{trunk:-90,thighl:172,thighr:87,arm:88,armOut:.4,head:-76,foot:'flex'},[['hMin',22,3],['hMax',20],['trunk',18,2],['kMin',22]],s=>`仰卧，${W(s)}腿向上伸直抬起，${O(s)}腿贴地伸直，腰背放松。`,{sided:true,touch:['s','h']}),
 savasana:S('摊尸式','supine',{trunk:-90,thigh:87,arm:84,armOut:.52,wide:.12,head:-76,foot:'rest'},[['trunk',18,2],['sHip',20,2],['hipUp',20,2]],'仰卧，双腿自然分开，手臂放在身体两侧，掌心向上，闭上眼睛，放松全身。',{timed:true,touch:['s','h']}),
 /* ---- standing, facing the camera, but tipping the whole body ---- */
 halfMoon:N('半月式','stand',{lat:[.2,.98,0],trunk:[-.98,.2,0],thighl:[.02,-1,0],thighr:[1,.02,0],arml:[-.03,-1,.05],armr:[0,1,0],footr:'side',footl:'out'},[['ankUp',40,3],['bigTilt',22,3,['上身再向侧面倾斜','上身再抬起来一些']],['kMin',20],['armMax',45]],s=>`${W(s)}腿站稳，上身向${W(s)}侧倾倒，${W(s)}手靠近地面，${O(s)}腿抬到与地面平行，${O(s)}臂指向天空。可以扶椅子。`,{sided:true}),
 legSide:N('侧抬腿平衡','stand',{trunk:0,thighl:[-1,-.22,.06],shinl:[-1,-.22,.06],thighr:[-.05,-1,0],arml:[-1,.05,0],armr:[1,.05,0],footl:'up'},[['ankUp',40,3],['kMin',18],['tiltAbs',12,2],['armMax',30]],s=>`${O(s)}腿站稳，${W(s)}腿伸直向侧面抬起，双臂平举保持平衡，上身不要歪。`,{sided:true}),
 sideLunge:N('侧弓步','stand',{trunk:14,thighl:[-.8,-.42,.42],shinl:[.02,-1,-.2],thighr:[.86,-.62,.04],shinr:[.86,-.62,.04],arm:62,fore:128,armOut:.12,join:1.5,palms:true,footr:'out',footl:'out'},[['hipUp',28,3],['kMin',30,2],['kMax',18,2]],s=>`双脚大幅分开，${W(s)}膝弯曲下蹲，${O(s)}腿伸直，双手在胸前合十。`,{sided:true}),
};
export const MORE=Object.fromEntries(Object.entries(D).map(([id,d])=>[id,{name:d.name,sided:d.sided,timed:d.timed,free:true,view:d.view,at:d.at,touch:d.touch,o:d.o,desc:d.text,
  pts:s=>points(d.o,s),fig:s=>flat(points(d.o,s)),checks:s=>rules(d.c,flat(points(d.o,s)))}]));
