// Choosing a gentle Chinese female voice from whatever the device offers. Pure; checked by tools/library-test.mjs.
// Names differ by system: Apple (Tingting, Yue, Lilian…), Microsoft (Xiaoxiao, Huihui…), Google.
const SOFT=[/lilian|莉莲|莉蓮/i,/\byue\b|（月）|^月/i,/shan-?shan|姗姗|珊珊/i,/xiaoxiao|晓晓/i,/xiaoyi|晓伊/i,/ting-?ting|婷婷/i,/google.*(普通话|mandarin)/i,/yaoyao|瑶瑶/i,/huihui|慧慧/i];
const MALE=/yunxi|yunjian|yunyang|yunxia|云希|云健|云扬|kangkang|康康|\bhan\b|\bbobo\b|\bli-?mu\b|\bbinbin\b|\bmale\b|男/i;
const ROBOT=/eddy|flo\b|grandma|grandpa|reed|rocko|sandy|shelley|espeak/i; // novelty and very mechanical voices
export const isChinese=v=>/^(zh|cmn)[-_]?(hans[-_]?)?(cn)?$/i.test(v.lang.replace('_','-'))||/^zh-(hans-)?cn/i.test(v.lang.replace('_','-'));
export function rank(v){
  if(MALE.test(v.name))return-50;if(ROBOT.test(v.name))return-30;const i=SOFT.findIndex(r=>r.test(v.name));
  return(i<0?5:30-i)+(/premium|高音质|优质|優質/i.test(v.name)?14:/enhanced|natural|neural|增强|增強/i.test(v.name)?12:0);
}
export const sorted=all=>all.filter(isChinese).map((v,i)=>[rank(v),i,v]).sort((a,b)=>b[0]-a[0]||a[1]-b[1]).map(x=>x[2]);
export const choose=(all,name)=>all.find(v=>name&&v.voiceURI===name&&isChinese(v))||sorted(all)[0]||null;
