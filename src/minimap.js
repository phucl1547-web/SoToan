// A small map in the corner: the board round the window, or the whole page, with a frame round what the window shows.
// The closer one looks at a board, the closer the map does, until all of it fits. The ink is drawn into pictures of their
// own only while the app rests; moving the paper just lays those down again. Where nothing is drawn yet lies the ground of
// the board, blurred.
const around=5
export function miniMap(el,{page,visible,paint,extent,calm,go,wheel}){
  const face=el.firstElementChild,pic=()=>({c:document.createElement('canvas'),box:null,k:0}),all=pic(),near=pic(),ground=pic(),most=122,tall=104
  let on=false,frame=0,timer=0,closer=0,p=null,box=null,took=0,held=null,at=null,size=[0,0]
  const dpr=()=>Math.min(2,devicePixelRatio)
  // What there is to see, with some empty room round it
  function content(){
    if(!p.board)return {x:0,y:0,w:p.w,h:p.h}
    if(!p.objs.length)return null
    const a=extent(p),m=Math.max(a.w,a.h)*.1+40;return {x:a.x-m,y:a.y-m,w:a.w+2*m,h:a.h+2*m}
  }
  function fit(){
    const [w,h]=p.board?[most,82]:p.w>p.h?[most,most*p.h/p.w]:[tall*p.w/p.h,tall],now=[Math.round(w),Math.round(h)]
    if(now+''!==size+''){size=now;el.style.width=now[0]+'px';el.style.height=now[1]+'px';face.width=now[0]*dpr();face.height=now[1]*dpr();ground.key=''}
  }
  function draw(to,q,a,k){
    const c=to.c.getContext('2d');to.c.width=Math.max(1,Math.round(a.w*k));to.c.height=Math.max(1,Math.round(a.h*k));to.box=a;to.k=k
    c.scale(k,k);c.translate(-a.x,-a.y);paint(c,q,a,k)
  }
  const forget=to=>{to.c.width=to.c.height=1;to.box=null}
  // The empty board, out of focus
  function bare(){
    const key=[p.ground,p.paper,p.rule].join();if(ground.key===key)return
    const W=face.width,H=face.height,sharp=pic();draw(sharp,{...p,objs:[]},{x:0,y:0,w:W*3,h:H*3},1/3);ground.key=key;ground.c.width=W;ground.c.height=H
    const c=ground.c.getContext('2d'),r=5*dpr();c.filter=`blur(${r}px)`;c.drawImage(sharp.c,-2*r,-2*r,W+4*r,H+4*r);c.filter='none'
  }
  // The part of the paper that the map shows, and its scale
  function part(v){
    const W=face.width,H=face.height
    if(!p.board)return {x:0,y:0,w:p.w,h:p.h,k:Math.min(W/p.w,H/p.h),whole:true}
    const x=Math.min(box.x,v.x),y=Math.min(box.y,v.y),u={x,y,w:Math.max(box.x+box.w,v.x+v.w)-x,h:Math.max(box.y+box.h,v.y+v.h)-y}
    const wide=Math.min(W/u.w,H/u.h),k=Math.max(wide,Math.min(W/v.w,H/v.h)/around),w=W/k,h=H/k
    const along=(c,n,a,m)=>n>=m?a+m/2-n/2:Math.min(a+m-n,Math.max(a,c-n/2))
    return {x:along(v.x+v.w/2,w,u.x,u.w),y:along(v.y+v.h/2,h,u.y,u.h),w,h,k,whole:k<=wide*1.01}
  }
  function redraw(){
    clearTimeout(timer);timer=0;if(!on)return
    if(!calm())return later(300)
    const q=page();if(!q||q.away)return
    const t=performance.now();p=q;fit();box=content();near.box=null
    if(box){bare();draw(all,p,box,Math.min(face.width/box.w,face.height/box.h))}else forget(all)
    took=performance.now()-t;move()
  }
  // Close by, the picture of the whole is too coarse: once the paper rests, the part in the map is drawn as well
  function sharpen(){
    closer=0;if(!on||!p||page()!==p||!box||held)return
    if(!calm())return void(closer=setTimeout(sharpen,150))
    const v=visible(p),a=v&&part(v);if(!a||a.whole||covers(a))return
    draw(near,p,{x:a.x-a.w*.4,y:a.y-a.h*.4,w:a.w*1.8,h:a.h*1.8},a.k);move()
  }
  const covers=a=>{const b=near.box;return !!b&&Math.abs(near.k/a.k-1)<.02&&a.x>=b.x&&a.y>=b.y&&a.x+a.w<=b.x+b.w&&a.y+a.h<=b.y+b.h}
  // A huge board takes longer to draw, so it is done less often
  function later(ms=350){clearTimeout(timer);timer=setTimeout(redraw,Math.max(ms,Math.min(4000,took*25)))}
  function lay(){
    frame=0;if(!on)return
    const q=page();if(!q)return
    if(!held&&q!==p){if(!timer)later(60);return}
    const v=visible(p);if(!v||!p)return
    // Nothing to find one's way in: an empty board, or a page that is seen in its whole width
    const idle=!held&&(p.board?!box:v.w>p.w*.985);if(el.classList.contains('idle')!==idle)el.classList.toggle('idle',idle);if(idle||!box)return
    // While the map itself is dragged its part stays, or it would run away under the pointer
    const a=held?.area||part(v),W=face.width,H=face.height,k=a.k,ox=-a.x*k,oy=-a.y*k,c=face.getContext('2d'),d=dpr()
    at={k:k/d,ox:ox/d,oy:oy/d,area:a}
    c.drawImage(ground.c,0,0)
    for(const m of a.whole?[all]:[all,near])if(m.box)c.drawImage(m.c,m.box.x*k+ox,m.box.y*k+oy,m.box.w*k,m.box.h*k)
    if(!a.whole&&!closer&&!covers(a))closer=setTimeout(sharpen,150)
    // Never too small to find, and never outside the map
    const least=9*d,w=Math.min(W-2*d,Math.max(least,v.w*k)),h=Math.min(H-2*d,Math.max(least,v.h*k)),inside=(u,n,all)=>Math.min(all-n-d,Math.max(d,u))
    const x=inside((v.x+v.w/2)*k+ox-w/2,w,W),y=inside((v.y+v.h/2)*k+oy-h/2,h,H)
    c.fillStyle='#12a08526';c.fillRect(x,y,w,h);c.lineWidth=1.6*d;c.strokeStyle='#12a085';c.strokeRect(x,y,w,h)
  }
  function move(){if(on)frame||=requestAnimationFrame(lay)}
  function goTo(e){const r=face.getBoundingClientRect(),{k,ox,oy}=held;go(p,(e.clientX-r.left-ox)/k,(e.clientY-r.top-oy)/k)}
  el.addEventListener('pointerdown',e=>{if(e.button||!p||page()!==p||!at)return;e.preventDefault();held={...at,id:e.pointerId};try{el.setPointerCapture(e.pointerId)}catch{}goTo(e)})
  el.addEventListener('pointermove',e=>{if(held?.id===e.pointerId)goTo(e)})
  for(const t of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(t,e=>{if(held?.id===e.pointerId){held=null;move()}})
  el.addEventListener('wheel',wheel,{passive:false})
  return {move,change(){if(on)later()},show(v){if(v===on)return;on=v;el.hidden=!v;held=null;if(v){p=null;redraw()}else{clearTimeout(timer);clearTimeout(closer);timer=closer=0;for(const m of [all,near,ground])forget(m);ground.key='';box=p=null}}}
}
