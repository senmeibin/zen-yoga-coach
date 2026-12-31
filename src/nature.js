// Sounds of nature, synthesised: each returns {schedule?(until), stop()}. Connect them to any gain node.
export const NATURE={stream:'溪流',birds:'鸟鸣',rain:'雨声',waves:'海浪',wind:'微风',night:'虫鸣'};
// a seamless loop: the end is faded into the beginning
// (dull sounds are made at a low sample rate: it is inaudible and keeps the page from stalling)
function loop(ctx,sec,fill,sr=ctx.sampleRate){const n=Math.floor(sr*sec),f=Math.floor(sr*.6),b=ctx.createBuffer(2,n,sr);
  for(let c=0;c<2;c++){const x=new Float32Array(n+f);fill(x,sr,c);const d=b.getChannelData(c);for(let i=0;i<n;i++)d[i]=x[i];for(let i=0;i<f;i++){const k=i/f;d[i]=x[i]*Math.sqrt(k)+x[n+i]*Math.sqrt(1-k)}}return b}
const play=(ctx,b,t)=>{const s=ctx.createBufferSource();s.buffer=b;s.loop=true;s.start(t);return s};
const filter=(ctx,type,f,q=.5)=>{const x=ctx.createBiquadFilter();x.type=type;x.frequency.value=f;x.Q.value=q;return x},gain=(ctx,v)=>{const g=ctx.createGain();g.gain.value=v;return g};
const lfo=(ctx,f,depth,to,t)=>{const o=ctx.createOscillator(),g=gain(ctx,depth);o.frequency.value=f;o.connect(g).connect(to);o.start(t);return o};
const brown=(x,k=.02,g=3.5)=>{let a=0;for(let i=0;i<x.length;i++){a=(a+(Math.random()*2-1)*k)/(1+k);x[i]=a*g}};
const stopAll=(...n)=>({stop(){for(const x of n)try{x.stop?.()}catch(e){}n.at(-1).disconnect()}});

export function createNature(kind,ctx,out,t=ctx.currentTime){
  const R=Math.random,pan=v=>{const p=ctx.createStereoPanner?.();if(!p)return gain(ctx,1);p.pan.value=v;return p};
  if(kind==='stream'){ // rushing water with little bubbling tones
    const b=loop(ctx,7,(x,sr)=>{brown(x,.09,1.1);for(let k=0;k<150;k++){const at=Math.floor(R()*x.length),f=380+R()*900,d=.03+R()*.07,a=.05+R()*.09;for(let i=0;i<sr*d*3&&at+i<x.length;i++){const s=i/sr;x[at+i]+=Math.sin(2*Math.PI*(f+f*1.4*s)*s)*a*Math.exp(-s/d)*Math.min(1,i/60)}}},22050),s=play(ctx,b,t),g=gain(ctx,.32);s.connect(filter(ctx,'highpass',260)).connect(filter(ctx,'lowpass',3200)).connect(g).connect(out);return stopAll(s,lfo(ctx,.11,.05,g.gain,t),g)}
  if(kind==='rain'){ // a soft wash and many small drops
    const b=loop(ctx,6,(x,sr)=>{let l=0;for(let i=0;i<x.length;i++){const w=R()*2-1;l+=(w-l)*.35;x[i]=l*.16}for(let k=0;k<900;k++){const at=Math.floor(R()*x.length),a=.05+R()**3*.35,d=.0015+R()*.006;for(let i=0;i<sr*d*4&&at+i<x.length;i++)x[at+i]+=(R()*2-1)*a*Math.exp(-i/sr/d)}}),s=play(ctx,b,t),g=gain(ctx,.62);s.connect(filter(ctx,'highpass',500)).connect(filter(ctx,'lowpass',7500)).connect(g).connect(out);return stopAll(s,g)}
  if(kind==='waves'){ // long swells, about six a minute, never quite regular
    const b=loop(ctx,31,(x,sr,c)=>{brown(x,.05,1.6);const at=[0,9.6,20.4,31];let k=0;for(let i=0;i<x.length;i++){const s=(i/sr)%31,_=k=s>=20.4?2:s>=9.6?1:0,u=(s-at[k])/((at[k+1]??41)-at[k]),e=u<.38?Math.pow(u/.38,1.8):Math.pow(1-(u-.38)/.62,1.5);x[i]=x[i]*(.1+.9*e)+(R()*2-1)*.05*e*e*(c?.9:1)}},16000),s=play(ctx,b,t),g=gain(ctx,.6);s.connect(filter(ctx,'lowpass',2600)).connect(g).connect(out);return stopAll(s,g)}
  if(kind==='wind'){
    const b=loop(ctx,11,x=>brown(x,.03,3),12000),s=play(ctx,b,t),f=filter(ctx,'bandpass',420,.9),g=gain(ctx,.5);s.connect(f).connect(g).connect(out);return stopAll(s,lfo(ctx,.07,170,f.frequency,t),lfo(ctx,.043,.2,g.gain,t),g)}
  const bus=gain(ctx,1);bus.connect(out);let next=t+.8;
  const tone=(at,f0,f1,d,a,to)=>{const o=ctx.createOscillator(),g=gain(ctx,0);o.frequency.setValueAtTime(f0,at);o.frequency.exponentialRampToValueAtTime(f1,at+d);g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(a,at+d*.25);g.gain.linearRampToValueAtTime(0,at+d);o.connect(g).connect(to);o.start(at);o.stop(at+d+.02)};
  if(kind==='birds'){ // a few birds, each with its own place and phrase, and plenty of silence
    const echo=ctx.createDelay(1),fb=gain(ctx,.28),wet=gain(ctx,.35);echo.delayTime.value=.23;bus.connect(echo).connect(fb).connect(echo);echo.connect(wet).connect(out);
    const flock=[[-.7,3100,.15],[.55,4300,.105],[.1,2400,.14]].map(([p,f,a])=>{const n=pan(p);n.connect(bus);return{n,f,a}});
    return{schedule(until){while(next<until){const b=flock[Math.floor(R()*3)],style=R();let u=next;
      if(style<.4){const n=3+Math.floor(R()*4);for(let i=0;i<n;i++){tone(u,b.f*(1.15-.03*i),b.f*(.82-.02*i),.09,b.a,b.n);u+=.14}}
      else if(style<.75){tone(u,b.f*.8,b.f*1.12,.22,b.a,b.n);tone(u+.3,b.f*1.12,b.f*.86,.32,b.a*.9,b.n);u+=.7}
      else{const n=8+Math.floor(R()*8);for(let i=0;i<n;i++){tone(u,b.f*(1+.12*(i%2)),b.f*(1.05+.1*(i%2)),.05,b.a*.7,b.n);u+=.062}}
      next=u+1.2+R()*4.5}},stop(){bus.disconnect();wet.disconnect();fb.disconnect()}}}
  // night: crickets in slow, soft triplets
  const L=pan(-.5),Rr=pan(.6);L.connect(bus);Rr.connect(bus);let i=0;
  return{schedule(until){while(next<until){const to=i%2?Rr:L,f=i%2?4350:3900;for(let k=0;k<3;k++)tone(next+k*.055,f,f*1.01,.042,.085,to);i++;next+=.42+R()*.25+(i%14===0?1.6:0)}},stop(){bus.disconnect()}};
}
