// Gesture geometry, on the joints from body(). Pure: also used by tools/gesture-test.mjs.
// Raw camera coordinates: the person's left side is at larger x.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const torso=g=>Math.hypot((g.ls.x+g.rs.x-g.lh.x-g.rh.x)/2,(g.ls.y+g.rs.y-g.lh.y-g.rh.y)/2)||1;

// Forearms crossed in front of the chest: each wrist clearly on the other side of its partner.
export function crossed(g){
  const T=torso(g),sh=g.ls.x-g.rs.x,top=(g.ls.y+g.rs.y)/2;if(sh<T*.35)return false; // turned away
  const chest=p=>p.y>top-T*.3&&p.y<top+T*.7;
  return g.rw.x-g.lw.x>sh*.3&&chest(g.lw)&&chest(g.rw)&&g.le.y>top&&g.re.y>top;
}

// A raised hand → point on the screen (0..1, mirrored), or null when both hands are down.
// The box it moves in hangs off the shoulder, so it works at any distance and with either hand.
export function handPoint(g,prev=null){
  const T=torso(g),up=s=>g[s+'w'].y<g[s+'s'].y+T*(prev===s?.8:.6)&&g[s+'w'].y<g[s+'h'].y;
  const l=up('l'),r=up('r');if(!l&&!r)return null;
  const s=prev&&(prev==='l'?l:r)?prev:l&&r?(g.lw.y<g.rw.y?'l':'r'):l?'l':'r',out=s==='l'?-1:1;
  const x=-(g[s+'w'].x-g[s+'s'].x)/T,y=(g[s+'w'].y-g[s+'s'].y)/T; // x: towards the right of the screen
  return{side:s,x:clamp((x-out*.3)/1.3+.5,0,1),y:clamp((y+.15)/1.1+.5,0,1)};
}
