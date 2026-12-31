// How poses are grouped, what a teacher would say about each, and the tutorials. Pure; checked by tools/library-test.mjs.
import {POSES,CLASSES} from './poses.js';

export const KINDS=[
 {id:'basic',name:'站立基础',desc:'站稳、伸展、下蹲',cover:'star',poses:['stand','mountain','sidebend','star','goddess','chair','garland','sideLunge']},
 {id:'warrior',name:'战士与弓步',desc:'练腿力，打开髋部',cover:'warrior2l',poses:['warrior1','warrior2','reverseWarrior','sideAngle','triangle','crescent','lowLunge','pyramid']},
 {id:'balance',name:'平衡',desc:'单腿站立，练专注',cover:'treel',poses:['tree','kneeLift','legSide','warrior3','dancer','halfMoon']},
 {id:'fold',name:'前屈与下犬',desc:'拉伸腿后侧和背部',cover:'downDog',poses:['halfFold','forwardFold','downDog','dogSplit','seatedFold','child']},
 {id:'core',name:'核心与支撑',desc:'腹部、手臂和背部力量',cover:'sidePlankl',poses:['table','birdDog','plank','forearmPlank','chaturanga','sidePlank','boat']},
 {id:'back',name:'后弯开胸',desc:'舒展胸口，活动脊柱',cover:'camel',poses:['cobra','upDog','locust','camel','bridge']},
 {id:'rest',name:'坐姿与放松',desc:'安静、舒缓、收尾',cover:'butterfly',poses:['vajra','staff','butterfly','wideSeat','gate','legRaise','legsUp','savasana']},
];

// two things to do, one mistake to avoid
export const TIPS={
 stand:['双脚均匀踩地，重心落在脚掌中间','肩膀向后向下放松，下巴微收','不要挺腰撅臀，肋骨轻轻收住'],
 mountain:['手臂贴近耳朵向上延展，手心相对','吸气时脊柱拉长，呼气时双脚踩实','不要耸肩，肩膀远离耳朵'],
 sidebend:['先向上拉长，再向侧面弯','双脚踩实，两侧髋部保持在一个平面','不要让身体前倾，胸口朝正前方'],
 star:['双脚间距比肩宽一倍以上，脚尖略朝外','从肚脐向四肢延伸，手臂伸直','不要塌腰，腹部轻轻收紧'],
 goddess:['膝盖对准脚尖的方向','臀部下沉，上身保持直立','不要让膝盖向内扣'],
 chair:['重心放在脚跟，臀部向后坐','胸口上提，手臂和躯干成一条线','不要让膝盖超过脚尖太多'],
 garland:['脚尖朝外，膝盖顺着脚尖打开','手肘轻推膝盖内侧，胸口上提','脚跟离地时不要硬撑，垫一条毛巾'],
 sideLunge:['臀部向后坐，弯曲的膝盖对准脚尖','另一条腿伸直，脚掌踩实','不要让上身整个趴下去'],
 warrior1:['前膝在脚踝正上方，后脚跟踩实','髋部尽量转正，朝向前方','腰部不要过度后弯，腹部收住'],
 warrior2:['前膝弯到接近直角，对准第二个脚趾','双臂平举，像被两侧拉开','上身不要向前腿倾斜，保持在中间'],
 reverseWarrior:['下半身保持战士二式不动','手臂向上向后延展，体侧拉长','后手只是轻放，不要压在后腿上'],
 sideAngle:['前臂轻放大腿，重量留在双腿','从后脚到指尖拉成一条斜线','胸口不要转向地面，保持朝前'],
 triangle:['双腿伸直，从髋部向侧面推出去','下面的手放在小腿上就可以','不要为了摸地而弯腰，胸口保持打开'],
 crescent:['后脚跟抬起，后腿用力伸直','髋部向下沉，手臂向上拉','不要塌腰，尾骨指向地面'],
 lowLunge:['后膝下可以垫毛巾','髋部向前向下沉，胸口上提','前膝不要向内倒'],
 pyramid:['前后脚距离短一点更容易站稳','背部拉长，从髋部折叠','不要弓背去够地面，手放小腿即可'],
 tree:['脚掌贴在大腿或小腿内侧','眼睛看着前方一个固定的点','不要把脚踩在膝盖侧面'],
 kneeLift:['支撑腿站直，但膝盖不要锁死','膝盖抬到和髋一样高，脚尖勾起','不要向后仰，腹部收紧'],
 legSide:['先站稳再抬腿，抬得低也可以','脚尖勾起，腿从髋部发力','上身不要向另一侧歪'],
 warrior3:['先前倾，再慢慢抬起后腿','从指尖到脚跟拉成一条线','两侧髋部保持水平，不要向外翻'],
 dancer:['抓住脚背，脚向后上方蹬','胸口向前打开，另一只手向前延伸','抬起的膝盖不要向外撇'],
 halfMoon:['手下可以放椅子或瑜伽砖','抬起的腿用力伸直，脚尖勾起','不要急着转头看天花板'],
 halfFold:['膝盖可以微弯，背部放平','胸口向前延伸，脖子和脊柱一条线','不要弓背，也不要抬头太高'],
 forwardFold:['从髋部折叠，肚子靠近大腿','膝盖微弯，让头和颈完全放松','不要用力下压，也不要弹震'],
 downDog:['手掌推地，臀部向后上方推','膝盖先弯，把背部拉直再伸腿','不要塌肩，耳朵和手臂在一条线'],
 dogSplit:['先做稳下犬式，再抬一条腿','抬起的腿伸直，脚尖向后延伸','髋部不要向侧面翻开'],
 seatedFold:['坐骨坐实，可以在臀下垫毛毯','从髋部向前，手放在能到的位置','不要低头弓背去够脚'],
 child:['膝盖可以分开，让肚子有空间','臀部向后坐向脚跟，额头放松落下','臀部坐不下去时，不要硬压'],
 table:['手在肩膀正下方，膝在髋正下方','背部放平，像一张桌面','不要塌腰，也不要耸肩'],
 birdDog:['先伸腿，再抬对侧手臂','手和脚向两端拉长','抬腿不要高过髋部，避免塌腰'],
 plank:['手推地，肩胛骨微微分开','腹部和臀部收紧，身体成一条线','臀部不要翘高，也不要下塌'],
 forearmPlank:['手肘在肩膀正下方','脚跟向后蹬，头顶向前延伸','憋气会更累，保持均匀呼吸'],
 chaturanga:['从平板式开始，重心略向前','手肘贴近身体，向后弯','肩膀不要低于手肘，吃力就膝盖落地'],
 sidePlank:['手在肩膀正下方，手指张开','髋部向上推，双腿并拢','吃力时下面的膝盖可以落地'],
 boat:['坐在坐骨上，胸口上提','可以先屈膝，小腿与地面平行','不要弓背，腰部不适就放低腿'],
 cobra:['手放在胸口两侧，手肘贴近身体','用背部力量抬起，手只是辅助','不要用力推起，肚脐留在地面附近'],
 upDog:['手臂伸直，肩膀在手腕正上方','脚背压地，大腿离开地面','不要耸肩，也不要把头向后仰'],
 locust:['先拉长身体，再同时抬起','双腿并拢伸直，脚尖向后','不要抬头，脖子和脊柱一条线'],
 camel:['双膝与髋同宽，大腿垂直地面','先扶后腰，胸口向上提再后弯','髋部不要后坐，颈部不舒服就看前方'],
 bridge:['双脚与髋同宽，靠近臀部','脚跟踩地，臀部向上抬','膝盖不要向外打开，也不要转头'],
 vajra:['臀部坐在脚跟上，背部直立','肩膀放松，双手放在大腿上','脚背或膝盖疼时，在臀下垫高'],
 staff:['坐骨坐实，双腿并拢伸直','脚尖勾起，头顶向上延展','背部弯时坐高一点，不要硬撑'],
 butterfly:['脚跟靠近身体，距离以舒服为准','背部立直，膝盖自然下沉','不要用手使劲压膝盖'],
 wideSeat:['双腿打开到有拉伸感就停','膝盖和脚尖朝上','不要为了开得更大而弓背'],
 gate:['跪地的膝盖下垫毛巾','先向上延展，再向侧面弯','胸口不要转向地面'],
 legRaise:['腰背贴住地面，再抬腿','膝盖可以微弯，脚尖勾起','另一条腿不要跟着抬起来'],
 legsUp:['臀部放平，双腿向上伸直','吃力时可以把腿靠在墙上','不要抬头，肩颈放松'],
 savasana:['双脚分开，手心向上','从脚到头，依次放松','觉得冷就盖上毯子，不要急着起身'],
};

const both=(id,h)=>[[id,'l',h],[id,'r',h]];
// Tutorials explain each pose before it is practised; the second side is practised without repeating the lesson.
export const TUTORIALS=[
 {id:'t-start',name:'新手第一课',desc:'从站好开始，学会最常用的站立动作',cover:['mountain',''],items:[['stand','',15],['mountain','',15],...both('sidebend',12),['chair','',12],['halfFold','',12],...both('warrior2',15)]},
 {id:'t-sun',name:'拜日式分解',desc:'把拜日式拆成七个动作，逐个学会',cover:['upDog',''],items:[['mountain','',12],['forwardFold','',15],['halfFold','',12],['plank','',12],['chaturanga','',5],['upDog','',12],['downDog','',20]]},
 {id:'t-warrior',name:'战士系列',desc:'五个战士类动作的要领和区别',cover:['reverseWarrior','l'],items:[...both('warrior1',12),...both('warrior2',15),...both('reverseWarrior',12),...both('sideAngle',12),...both('warrior3',8)]},
 {id:'t-balance',name:'站稳单腿',desc:'由易到难，学会单腿平衡',cover:['tree','r'],items:[...both('kneeLift',10),...both('tree',15),...both('legSide',10),...both('dancer',10)]},
 {id:'t-core',name:'核心打底',desc:'从四点跪姿到平板，学会正确发力',cover:['plank',''],items:[['table','',15],...both('birdDog',12),['plank','',15],['forearmPlank','',15],['boat','',12],['child','',25]]},
 {id:'t-back',name:'安全后弯',desc:'保护腰和脖子，慢慢打开胸口',cover:['cobra',''],items:[['cobra','',12],['locust','',10],['upDog','',10],['camel','',10],['bridge','',15],['child','',30]]},
 {id:'t-hip',name:'打开髋部',desc:'适合久坐的人，舒展髋和大腿',cover:['wideSeat',''],items:[...both('lowLunge',15),...both('sideLunge',12),['garland','',15],['butterfly','',25],['wideSeat','',20]]},
 {id:'t-calm',name:'坐卧放松',desc:'坐着和躺着的动作，适合晚上学',cover:['staff',''],items:[['vajra','',20],['staff','',15],['seatedFold','',30],...both('legRaise',15),['savasana','',60]]},
].map(t=>({...t,teach:true}));

export const kindOf=id=>KINDS.find(k=>k.poses.includes(id));
export const lessons=c=>[...new Set(c.items.map(i=>i[0]))]; // the different poses in a class
const readTime=s=>s.length*.27+1.3;
export const steps=(p)=>[p.desc,...TIPS[p.id].map((t,i)=>(i<2?'要点：':'注意：')+t)];
export {readTime};
export function minutes(c,exact=false){
  const seen=new Set();let s=10;for(const [id,side,hold] of c.items){const first=!seen.has(id);seen.add(id);s+=hold*1.15+(c.teach&&first?steps({id,desc:POSES[id].desc(side)}).reduce((a,x)=>a+readTime(x),0)+5:11)}
  return exact?s/60:Math.max(1,Math.round(s/60));
}
export const COURSES=CLASSES;
