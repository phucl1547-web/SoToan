// A small map in the corner: all that is on the board, or the whole page, with a frame round what the window shows.
// The ink is drawn into a picture of its own only while the app rests; moving the paper just lays that picture down again.
export function miniMap(el,{page,visible,paint,extent,calm,go,wheel}){
  const face=el.firstElementChild,ink=document.createElement('canvas'),most=172
  let on=false,frame=0,timer=0,p=null,box=null,took=0,held=null,at=null,size=[0,0]
  const dpr=()=>Math.min(2,devicePixelRatio)
  // What the picture has to hold, with some empty room round it
  function content(){
    if(!p.board)return {x:0,y:0,w:p.w,h:p.h}
    if(!p.objs.length)return null
    const a=extent(p),m=Math.max(a.w,a.h)*.1+40;return {x:a.x-m,y:a.y-m,w:a.w+2*m,h:a.h+2*m}
  }
  function fit(){
    const [w,h]=p.board?[most,116]:p.w>p.h?[most,most*p.h/p.w]:[150*p.w/p.h,150],now=[Math.round(w),Math.round(h)]
    if(now+''!==size+''){size=now;el.style.width=now[0]+'px';el.style.height=now[1]+'px';face.width=now[0]*dpr();face.height=now[1]*dpr()}
  }
  function redraw(){
    clearTimeout(timer);timer=0;if(!on)return
    if(!calm())return later(300)
    const q=page();if(!q||q.away)return
    const t=performance.now();p=q;fit();box=content()
    if(box){
      const k=Math.min(face.width/box.w,face.height/box.h),c=ink.getContext('2d')
      ink.width=Math.max(1,Math.round(box.w*k));ink.height=Math.max(1,Math.round(box.h*k));c.scale(k,k);c.translate(-box.x,-box.y);paint(c,p,box,k)
    }
    took=performance.now()-t;move()
  }
  // A huge board takes longer to draw, so it is done less often
  function later(ms=350){clearTimeout(timer);timer=setTimeout(redraw,Math.max(ms,Math.min(4000,took*25)))}
  function lay(){
    frame=0;if(!on)return
    const q=page();if(!q)return
    if(!held&&q!==p){if(!timer)later(60);return}
    const v=visible(p);if(!v||!p)return
    // Nothing to find one's way in: an empty board, or a page that is seen in its whole width
    const idle=!held&&(p.board?!box:v.w>p.w*.985);if(el.classList.contains('idle')!==idle)el.classList.toggle('idle',idle);if(idle)return
    // While the map itself is dragged its scale stays, or it would run away under the pointer
    let a=held?.area
    if(!a){
      a=box||{x:v.x-v.w,y:v.y-v.h,w:v.w*3,h:v.h*3}
      if(p.board){const x=Math.min(a.x,v.x),y=Math.min(a.y,v.y);a={x,y,w:Math.max(a.x+a.w,v.x+v.w)-x,h:Math.max(a.y+a.h,v.y+v.h)-y}}
    }
    const W=face.width,H=face.height,k=Math.min(W/a.w,H/a.h),ox=(W-a.w*k)/2-a.x*k,oy=(H-a.h*k)/2-a.y*k,c=face.getContext('2d'),d=dpr()
    at={k:k/d,ox:ox/d,oy:oy/d,area:a}
    c.clearRect(0,0,W,H);if(box)c.drawImage(ink,box.x*k+ox,box.y*k+oy,box.w*k,box.h*k)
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
  return {move,change(){if(on)later()},show(v){if(v===on)return;on=v;el.hidden=!v;held=null;if(v){p=null;redraw()}else{clearTimeout(timer);timer=0;ink.width=ink.height=1;box=p=null}}}
}
