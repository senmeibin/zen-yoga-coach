// How still someone stands on one leg. The middle of the body is followed relative to the standing foot, in trunk
// lengths, so distance to the camera does not matter. Slow drifting is allowed; wobbling is not. Pure.
export class Stability{
  constructor(){this.reset()}
  reset(){this.p=null;this.mean=null;this.v=0;this.sum=0;this.n=0;this.dx=this.dy=0}
  push(g,det,counting){ // g from body(); det = seconds since the last detection
    const T=Math.hypot((g.ls.x+g.rs.x-g.lh.x-g.rh.x)/2,(g.ls.y+g.rs.y-g.lh.y-g.rh.y)/2)||1,foot=g.la.y>g.ra.y?g.la:g.ra;
    const c=[((g.ls.x+g.rs.x+g.lh.x+g.rh.x)/4-foot.x)/T,((g.ls.y+g.rs.y+g.lh.y+g.rh.y)/4-foot.y)/T];det=Math.min(.3,Math.max(.01,det));
    if(!this.p){this.p=[...c];this.mean=[...c]}
    const a=1-Math.exp(-det/.12),b=1-Math.exp(-det/1.6),e=1-Math.exp(-det/1.2);for(let i=0;i<2;i++){this.p[i]+=(c[i]-this.p[i])*a;this.mean[i]+=(this.p[i]-this.mean[i])*b}
    this.dx=-(this.p[0]-this.mean[0]);this.dy=this.p[1]-this.mean[1]; // as in a mirror
    this.v+=(this.dx**2+this.dy**2-this.v)*e;if(counting){this.sum+=this.now*det;this.n+=det}
    return this.now;
  }
  get now(){return Math.round(100*(1-Math.min(1,Math.max(0,(Math.sqrt(this.v)-.01)/.075))))}
  get score(){return this.n>2?Math.round(this.sum/this.n):null}
}
