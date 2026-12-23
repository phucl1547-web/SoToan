// The liquid glass. A pane is flat in the middle and rounds off towards its rim, so light passes straight through the
// middle and is bent more and more towards the rim. How far follows from the slope of that rounding and the law of
// refraction: `bent[i]` is that for a spot i/256 of the way from the edge to the flat middle, as a part of the most.
export const bent=(()=>{
  const n=256,thick=1.15,out=[]
  for(let i=0;i<n;i++){const t=(i+.5)/n,h=(1-(1-t)**4)**.25,a=Math.atan((1-t)**3/h**3*thick);out.push((h*thick+.35)*Math.tan(a-Math.asin(Math.sin(a)/1.5)))}
  return out.map(d=>d/out[0])
})()
// Chrome and Edge do that with an SVG filter, see gear.js, and nothing below runs there. WebKit accepts such a filter and
// draws nothing. But only the rim of a pane bends at all. So the middle is plain frost, which every browser keeps up to
// date by itself, and over it lies a canvas with nothing but the rim. That is cut from the paper in a few strips along
// the sides and in rings round the corners, each taken from as far inside as the light there comes from. These are
// small copies from canvas to canvas. Nothing is read back, uploaded or blurred, so it can go on while the paper moves.
export const plain=/AppleWebKit/.test(navigator.userAgent)&&!/Chrom|Edg|Android/.test(navigator.userAgent)
if(plain)document.documentElement.classList.add('nolens')
// The Mac app can do better: there Core Animation bends the backdrop itself, with the same map as in Chromium, and
// nothing is drawn here at all (mac-metal/Glass.mm). Should the layers not be found, the canvas takes over for good.
const host=plain?globalThis.webkit?.messageHandlers?.glass:null
let native=!!host,missed=0,busy=false,again=false
export function useCanvas(v){native=!v&&!!host;missed=0;for(const [id,p] of panes){flat(p);p.sent='';if(!native)host?.postMessage({id,off:true}).catch(()=>{})}stir(600)}
export const bentByHost=async()=>host?await host.postMessage({ask:true}):[]
async function hand(){
  if(busy)return void(again=true)
  busy=true
  try{
    let seen=0,on=[]
    for(const [id,p] of panes){
      const el=p.el?.isConnected?p.el:p.el=$(places[id]),css=el&&getComputedStyle(el)
      const bends=!!css&&css.getPropertyValue('--bends').trim()==='1',ok=bends&&el.offsetWidth>0&&css.visibility!=='hidden'
      // One that is only hidden keeps its lens
      const key=ok?p.shape:bends?p.sent||'':'';if(ok)seen++
      if(key===(p.sent||''))continue
      p.sent=key;const got=await host.postMessage(ok?{id,bend:p.lens.bend,frost:p.lens.frost,...p.optic()}:{id,off:true});if(got===false)throw Error('no lens')
    }
    if(seen){on=await host.postMessage({ask:true});missed=on.length?0:missed+1;if(missed>14)throw Error('no layers')}
  }catch(e){console.warn('Glass drawn on canvas:',e);if(native)useCanvas(true)}
  finally{busy=false;if(again){again=false;stir(1)}}
}
const places={lens:'#float .strip',lens2:'#dock',lid0:'#tabs .lid:nth-of-type(1)',lid1:'#tabs .lid:nth-of-type(2)','leaves-glass':'aside'}
const panes=new Map(),$=q=>document.querySelector(q),canvas=()=>document.createElement('canvas')
// Where the rim is cut, finer where it bends more
const cuts=[0,.04,.11,.21,.35,.54,.76,1]
const inside=(t,{rim,bend})=>t*rim+(t<1?bent[t*256|0]:0)*bend
let source=null,until=0,frame=0,stale=false
// What the paper is copied to first, once for each pane, with a margin so that no strip runs dry
const sheet=plain?canvas():null,margin=2
// Where the round corners are put together
const half=plain?canvas():null,rings=plain?canvas():null,tile=plain?canvas():null
const roomy=(c,w,h)=>{if(c.width<w||c.height<h){c.width=Math.max(c.width,w);c.height=Math.max(c.height,h)}}
function flat(p){p.out?.remove();p.out=null;p.key=''}
// Size and colour are asked for only now and then: the paper moves far more often than they change
function measure(id,p,now){
  const el=p.el?.isConnected?p.el:p.el=$(places[id]);if(!el)return false
  if(!(now-p.asked<400)){
    p.asked=now;const css=getComputedStyle(el),w=el.offsetWidth,h=el.offsetHeight
    // Out of sight, without the look of glass, or with contents that scroll
    p.ok=w>0&&h>0&&css.visibility!=='hidden'&&css.getPropertyValue('--bends').trim()==='1'&&el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1
    p.w=w;p.h=h;p.tint=css.backgroundColor
  }
  if(!p.ok)flat(p);return p.ok
}
// The mask for the rings of the corners, see below
function carve(p,k){
  const R=p.R=Math.max(1,Math.round(p.r*k)),m=p.cut||=canvas(),n=cuts.length-1,deep=Math.min(1,p.w/2/p.lens.rim,p.h/2/p.lens.rim)
  m.width=2*R*n;m.height=2*R;const c=m.getContext('2d')
  for(let i=0;i<n;i++){
    const x=2*R*i+R,out=R-cuts[i]*deep*p.lens.rim*k,hole=R-cuts[i+1]*deep*p.lens.rim*k
    c.save();c.beginPath();c.rect(x-R,0,2*R,2*R);c.clip();c.beginPath();if(i)c.arc(x,R,Math.max(0,out),0,7);else c.rect(x-R,0,2*R,2*R)
    if(i<n-1&&hole>0){c.moveTo(x+hole,R);c.arc(x,R,hole,0,7)}
    c.fill('evenodd');c.restore()
  }
}
// The rim fades into the frost, and its corners are round. This never changes while the pane keeps its size
function fade(p,W,H,k){
  const m=p.mask||=canvas(),c=m.getContext('2d'),{rim}=p.lens,r=p.r;m.width=W;m.height=H;c.scale(k,k)
  c.beginPath();c.roundRect(0,0,p.w,p.h,r);c.fill();c.globalCompositeOperation='destination-out'
  // From the inside outwards, so that what is left goes evenly from nothing to all
  const n=12;for(let i=0;i<n;i++){const d=rim*(1-.72*i/n);if(p.w>2*d&&p.h>2*d){c.globalAlpha=1/(i+1);c.beginPath();c.roundRect(d,d,p.w-2*d,p.h-2*d,Math.max(0,r-d));c.fill()}}
}
// The quick way, for while the paper moves: bend all of it to the sides, then the result up and down. That is a quarter of
// the copies. Only the corners differ, where light should bend towards their middle
const rough=[0,.1,.3,.6,1]
function quick(c,{w,h,lens},k,above){
  const m=margin,d=Math.min(lens.rim,w/2,h/2),deep=d/lens.rim,W=w*k,H=(h+2*m)*k
  roomy(half,Math.ceil(W),Math.ceil(H));const g=half.getContext('2d',{alpha:false})
  const each=(size,put)=>{for(let i=1;i<rough.length;i++){
    const t=rough[i-1]*deep,o=rough[i]*deep,a=t*lens.rim,b=o*lens.rim;let u=inside(t,lens),v=inside(o,lens);const over=v<u
    if(over)[u,v]=[v,u];v=Math.max(v,u+.5);put(a,b,u,v,over);put(size-b,size-a,size-v,size-u,over)
  }}
  g.drawImage(sheet,(d+m)*k,0,(w-2*d)*k,H,d*k,0,(w-2*d)*k,H)
  each(w,(a,b,u,v,over)=>{if(over)g.setTransform(-1,0,0,1,(a+b)*k,0);g.drawImage(sheet,(u+m)*k,0,(v-u)*k,H,a*k,0,(b-a)*k,H);if(over)g.setTransform(1,0,0,1,0,0)})
  for(const x of [0,w-d])c.drawImage(half,x*k,(d+m)*k,d*k,(h-2*d)*k,x,d,d,h-2*d)
  each(h,(a,b,u,v,over)=>{if(above&&b<=d&&a<h/2)return;if(over)c.setTransform(k,0,0,-k,0,(a+b)*k);c.drawImage(half,0,(u+m)*k,W,(v-u)*k,0,a,w,b-a);if(over)c.setTransform(k,0,0,k,0,0)})
}
function rim(p,moving){
  const {el,w,h,lens}=p,r=p.r=Math.min(lens.radius,w/2,h/2),k=Math.min(1.5,devicePixelRatio),W=Math.round(w*k),H=Math.round(h*k),box=el.getBoundingClientRect()
  if(!box.width)return
  // The paper behind it
  const m=margin,SW=Math.ceil((w+2*m)*k),SH=Math.ceil((h+2*m)*k);roomy(sheet,SW,SH)
  const s=sheet.getContext('2d',{alpha:false}),q=w/box.width,left=box.left-m/q,top=box.top-m/q
  s.setTransform(k*q,0,0,k*q,-left*k*q,-top*k*q)
  const area={left,top,right:box.right+m/q,bottom:box.bottom+m/q,width:box.width+2*m/q,height:box.height+2*m/q}
  if(!source(s,box,area))return flat(p)
  if(!p.out){p.out=canvas();p.out.className='behind';p.out.setAttribute('aria-hidden','true');el.append(p.out)}
  else if(p.out.parentNode!==el)el.append(p.out)
  const key=[W,H,r,lens.rim].join();if(p.key!==key){p.key=key;p.out.width=W;p.out.height=H;fade(p,W,H,k);carve(p,k)}
  const c=p.out.getContext('2d');c.setTransform(k,0,0,k,0,0);c.globalCompositeOperation='source-over';c.clearRect(0,0,w,h)
  if(moving)quick(c,p,k,box.top<-lens.rim);else{
  // Along the sides. (a, b) on the pane shows (u, v) of the paper, turned over where the light crosses
  const strip=(across,a,b,u,v)=>{
    const over=v<u;if(over)[u,v]=[v,u];v=Math.max(v,u+.5)
    if(across){if(over)c.setTransform(k,0,0,-k,0,(a+b)*k);c.drawImage(sheet,(r+m)*k,(u+m)*k,(w-2*r)*k,(v-u)*k,r,a,w-2*r,b-a)}
    else{if(over)c.setTransform(-k,0,0,k,(a+b)*k,0);c.drawImage(sheet,(u+m)*k,(r+m)*k,(v-u)*k,(h-2*r)*k,a,r,b-a,h-2*r)}
    if(over)c.setTransform(k,0,0,k,0,0)
  }
  const deep=Math.min(lens.rim,w/2,h/2)/lens.rim
  for(let i=1;i<cuts.length;i++){
    const t=cuts[i-1]*deep,o=cuts[i]*deep,a=t*lens.rim,b=o*lens.rim,u=inside(t,lens),v=inside(o,lens)
    if(w>2*r){if(box.top>-lens.rim)strip(true,a,b,u,v);strip(true,h-b,h-a,h-v,h-u)}
    if(h>2*r){strip(false,a,b,u,v);strip(false,w-b,w-a,w-v,w-u)}
  }
  // Round the corners. For each ring the four quarters of the paper lie side by side, drawn larger about the middle of
  // their corner. One mask then cuts all rings out at once, and they are laid on one another. Clipping each ring, or
  // filling arcs with a pattern, would be simpler, but takes WebKit many times as long
  const R=p.R,D=2*R,n=cuts.length-1,low=box.top<-r?2:0
  roomy(rings,D*n,D);roomy(tile,D,D)
  const g=rings.getContext('2d'),l=tile.getContext('2d')
  for(let i=0;i<n;i++){
    const t=(cuts[i]+cuts[i+1])/2*deep;let f=(r-inside(t,lens))/(r-t*lens.rim);if(!(Math.abs(f)>=.06))f=f<0?-.06:.06
    const q=r*Math.abs(f),mx=D*i+R
    g.setTransform(f<0?-1:1,0,0,f<0?-1:1,mx,R)
    for(let j=0;j<4;j++){
      // Which corner, and which quarter about its middle the light comes from
      const right=j&1,down=j>>1;if(!down&&low)continue
      const from=f>0?right:1-right,under=f>0?down:1-down
      g.drawImage(sheet,((right?w-r:r)+m-(from?0:q))*k,((down?h-r:r)+m-(under?0:q))*k,q*k,q*k,from?0:-R,under?0:-R,R,R)
    }
  }
  g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='destination-in';g.drawImage(p.cut,0,0);g.globalCompositeOperation='source-over'
  for(let i=0;i<n;i++){l.globalCompositeOperation=i?'lighter':'copy';l.drawImage(rings,D*i,0,D,D,0,0,D,D)}
  for(let j=low;j<4;j++){const right=j&1,down=j>>1;c.drawImage(tile,right?R:0,down?R:0,R,R,right?w-r:0,down?h-r:0,r,r)}
  }
  // A little of the colour of the pane, less than in the middle, then the round shape
  c.globalAlpha=.45;c.fillStyle=p.tint;c.fillRect(0,0,w,h);c.globalAlpha=1
  c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='destination-in';c.drawImage(p.mask,0,0)
}
// Draw the rims again with this picture of the paper. While much is moving a rim this narrow need not keep up with every
// picture of a fast screen, and the time is better spent on the paper: `pause` ms lie between two, and the last always comes.
// The first and the last are drawn in full, those between the quick way
const pause=33
let last=0,resting=0,turn=0
export function renew(){
  if(native||!plain||!source||!document.body.classList.contains('simple'))return
  const now=performance.now(),since=now-last,moving=since<130;let all=[...panes]
  if(moving){
    // Not all in one picture, which would then come late, but in turn: as many as it takes for each to have its `pause`
    const n=Math.floor(all.length*Math.min(since,pause)/pause+.2);if(!n){stale=true;frame||=requestAnimationFrame(next);return}
    all=Array.from({length:n},()=>all[turn++%all.length])
  }
  stale=false;last=now;clearTimeout(resting);if(moving)resting=setTimeout(()=>{last=0;renew()},150)
  for(const [id,p] of all)try{if(measure(id,p,now))rim(p,moving)}catch(e){console.error(e);flat(p)}
}
// … or with the next picture, and on for `ms` while the panes themselves move or change
export function stir(ms=0){
  if(!plain)return
  if(native){if(ms){until=Math.max(until,performance.now()+ms);frame||=requestAnimationFrame(next)}return}
  stale=true;if(ms){until=Math.max(until,performance.now()+ms);fresh()}
  frame||=requestAnimationFrame(next)
}
const fresh=()=>{for(const p of panes.values())p.asked=NaN}
function next(){
  const on=performance.now()<until;frame=0
  // Only now and then while a pane opens or takes another look
  if(native){hand();if(on)setTimeout(()=>{frame||=requestAnimationFrame(next)},90);return}
  if(on)fresh()
  if(stale||on)renew();if(on)frame||=requestAnimationFrame(next)
}
export function pane(id,lens,optic){
  const o=native?optic():null,shape=o?[o.w,o.h,lens.radius,lens.rim,lens.bend,lens.frost].join():'',p=panes.get(id)
  if(p)Object.assign(p,{lens,optic,shape,asked:NaN});else panes.set(id,{lens,optic,shape,asked:NaN,key:''});stir(600)
}
// `paint(c,rect,wide)` draws what lies behind a pane and in the margin round it, or returns false if it cannot
export function behind(paint){source=paint}
