// A fountain pen. The nib is a short edge held at a slant: strokes along it come out thin and strokes
// across it thick. Going down, going slowly and pressing harder all let more ink out.
// The width goes into each point as a share of the pen's size, so everything else treats it as any stroke.
const slant=35*Math.PI/180,X=Math.cos(slant),Y=-Math.sin(slant)
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
// Screen pixels per millisecond over the last few samples; single samples may arrive in bursts
function pace(p,times,i,scale){
  let j=i,d=0
  while(j>0&&times[i]-times[j]<32){d+=far(p[j],p[j-1]);j--}
  return d*scale/Math.max(8,times[i]-times[j])
}
// Fill in the widths from point `from` on. Each uses only earlier points, so ink that has dried stays as it is.
// Before this, the third number of a point is the pressure. `flair` over 100 is for titles: hairlines and broad downstrokes.
export function widths(p,times,from,{scale,size,flair}){
  const full=flair/100,more=Math.max(0,full-1),thin=.16-.05*more,broad=1.9+.8*more,reach=Math.max(size*.55,1.6/scale)*(1+more),look=Math.max(size*.4,2.5/scale)
  for(let i=from;i<p.length;i++){
    // A real pen already swells where the hand presses, so the nib adds less
    const press=p[i][2],k=press===1?full:full*.7
    if(!i){p[0][2]=clamp(press*(1-.45*Math.min(1,k)),thin,broad);continue}
    let j=i-1;while(j>0&&far(p[i],p[j])<look)j--
    const d=far(p[i],p[j])||1,u=(p[i][0]-p[j][0])/d,v=(p[i][1]-p[j][1])/d
    const across=Math.abs(u*Y-v*X),fast=Math.min(1,pace(p,times,i,scale)/2.6)
    const want=press*(1+k*(1.25*across*across-.6+.18*v))*(1+k*(.08-.25*fast)),was=p[i-1][2]
    p[i][2]=clamp(was+(want-was)*(1-Math.exp(-far(p[i],p[i-1])/reach)),thin,broad)
  }
}
// Leaving the paper while still moving draws the end out thin; stopping first leaves it round
export function lift(p,times,now,{scale,size,flair}){
  const n=p.length-1;if(n<1||now-times[n]>90)return
  const k=flair/100*clamp(pace(p,times,n,scale)/.9,0,1);let all=0
  for(let i=1;i<=n;i++)all+=far(p[i],p[i-1])
  const reach=Math.min(size*(1+3*k),all*.4);if(!(reach>0))return
  for(let i=n,d=0;i>0&&d<reach;d+=far(p[i],p[i-1]),i--)p[i][2]=Math.max(Math.min(.14,p[i][2]),p[i][2]*(1-.75*Math.min(1.25,k)*(1-d/reach)))
}
