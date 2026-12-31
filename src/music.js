// Background music for practice, synthesised live: slow pads, a soft drone, singing bowls, sparse plucked
// notes and a distant stream. Original, no audio files. Also rendered offline by the music check.
const hz=n=>440*2**((n-69)/12); // MIDI note → frequency
const CHORDS=[[50,57,62,66,69],[47,54,62,66,69],[43,55,59,62,69],[45,57,61,64,71]]; // Dmaj, Bm7, Gmaj9, Aadd9
const SCALE=[62,64,66,69,71,74,76,78,81]; // D major pentatonic
const BAR=16; // seconds per chord: two full breaths

export function createMusic(ctx,out,rand=Math.random){
  const bus=ctx.createGain(),wet=ctx.createGain(),verb=ctx.createConvolver();wet.gain.value=.55;
  const len=Math.floor(ctx.sampleRate*3),ir=ctx.createBuffer(2,len,ctx.sampleRate);
  for(let c=0;c<2;c++){const d=ir.getChannelData(c);let lp=0;for(let i=0;i<len;i++){const x=i/len;lp+=(rand()*2-1-lp)*(.5-.42*x);d[i]=lp*(1-x)**2.6}}
  verb.buffer=ir;bus.connect(out);bus.connect(verb).connect(wet).connect(out);

  const tone=(type,f,t,dur,peak,attack,to,detune=0)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=f;o.detune.value=detune;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+attack);return{o,g,go(){o.connect(g).connect(to);o.start(t);o.stop(t+dur+.1)}}};
  function pad(notes,t){const f=ctx.createBiquadFilter();f.type='lowpass';f.Q.value=.3;f.frequency.setValueAtTime(500,t);f.frequency.linearRampToValueAtTime(1300,t+BAR/2);f.frequency.linearRampToValueAtTime(500,t+BAR+5);f.connect(bus);
    notes.forEach((n,i)=>{for(const d of [-5,5]){const v=tone('triangle',hz(n),t,BAR+5,i?.026:.034,4.5,f,d);v.g.gain.setValueAtTime(i?.026:.034,t+BAR-1);v.g.gain.linearRampToValueAtTime(0,t+BAR+5);v.go()}})}
  function bowl(t,n,v){[[1,1,9],[2.71,.45,5.5],[5.15,.16,3]].forEach(([r,a,d])=>{for(const b of [0,1.1]){const x=tone('sine',hz(n)*r+b,t,d,v*a/2,.02,bus);x.g.gain.exponentialRampToValueAtTime(.0001,t+d);x.go()}})}
  function pluck(t,n,v){[['triangle',1,1,2.6],['sine',2,.35,1.3],['sine',3,.12,.7]].forEach(([w,r,a,d])=>{const x=tone(w,hz(n)*r,t,d,v*a,.006,bus);x.g.gain.exponentialRampToValueAtTime(.0001,t+d);x.go()})}
  function stream(t){const n=ctx.sampleRate*6,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);let a=0;for(let i=0;i<n;i++){a=a*.97+(rand()*2-1)*.03;d[i]=a*4}
    const m=Math.floor(ctx.sampleRate*.5);for(let i=0;i<m;i++){const x=i/m;d[i]=d[i]*x+d[n-m+i]*(1-x)} // crossfade so the loop has no seam
    const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),l=ctx.createOscillator(),lg=ctx.createGain();
    s.buffer=b;s.loop=true;s.loopEnd=(n-m)/ctx.sampleRate;f.type='bandpass';f.frequency.value=900;f.Q.value=.6;g.gain.value=.05;l.frequency.value=.09;lg.gain.value=.02;
    l.connect(lg).connect(g.gain);s.connect(f).connect(g).connect(bus);s.start(t);l.start(t);return()=>{s.stop();l.stop()}}

  let bar=0,next=0,stopStream=null,note=4;
  return{
    start(t){bar=0;next=t+.1;stopStream=stream(t)},
    // schedule everything that begins before `until`
    schedule(until){while(next<until){const t=next;pad(CHORDS[bar%4],t);if(bar%2===0)bowl(t+.5,bar%4?57:62,.1);
      // two short phrases per chord, wandering by step
      for(const at of [3.5,10.5]){let u=t+at+rand()*1.5;const k=2+Math.floor(rand()*3);for(let i=0;i<k;i++){note=Math.max(0,Math.min(SCALE.length-1,note+Math.floor(rand()*5)-2));pluck(u,SCALE[note],.075+rand()*.03);u+=[.75,1,1.5][Math.floor(rand()*3)]}}
      bar++;next+=BAR}},
    stop(){stopStream?.();stopStream=null;bus.disconnect();wet.disconnect()},
  };
}
