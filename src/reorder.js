// A vertical list whose items are dragged to another place, or out of `bar` to remove them.
// A mouse or pen drags at once. A finger scrolls the list, so it first rests on an item, or swipes sideways.
export function reorder(list,bar,{ready,label,lifted,move,remove}){
  const calm=matchMedia('(prefers-reduced-motion:reduce)'),items=()=>[...list.children]
  let d=null,last=-1e9
  const fly=(g,frames,ms,done)=>{g.animate(frames,{duration:calm.matches?0:ms,easing:'ease-out',fill:'forwards'}).onfinish=()=>{g.remove();done?.()}}
  function lift(){
    clearTimeout(d.timer)
    const r=d.el.getBoundingClientRect(),v=list.getBoundingClientRect(),all=items()
    d.on=true;d.from=d.to=all.indexOf(d.el);d.dx=r.left-d.x0;d.dy=r.top-d.y0;d.h=r.height
    d.slot=r.height+parseFloat(getComputedStyle(d.el).marginBottom)
    d.mids=all.map(b=>{const q=b.getBoundingClientRect();return q.top+q.height/2-v.top+list.scrollTop});d.shift=all.map(()=>0)
    const c=d.el.querySelector('canvas'),k=document.createElement('canvas'),g=d.ghost=document.createElement('div')
    k.width=c.width;k.height=c.height;k.getContext('2d').drawImage(c,0,0)
    g.id='ghost';g.style.width=r.width+'px';g.append(k,Object.assign(document.createElement('b'),{textContent:label}))
    document.body.append(g);d.el.classList.add('lifted');list.classList.add('sorting');document.body.classList.add('lifting')
    lifted?.();place();d.raf=requestAnimationFrame(roll)
  }
  // Follow the pointer and open a gap where the item would land
  function place(){
    const {x,y,from,slot,mids}=d,b=bar.getBoundingClientRect(),mid=y+d.dy+d.h/2-list.getBoundingClientRect().top+list.scrollTop
    d.out=x>b.right+20||x<b.left+8;d.to=from
    if(!d.out)for(let j=0;j<mids.length;j++){
      if(j<from&&mid<mids[j]+slot/2){d.to=j;break}
      if(j>from&&mid>mids[j]-slot/2)d.to=j
    }
    items().forEach((el,j)=>{
      const s=j===from?0:d.out?(j>from?-slot:0):j>from&&j<=d.to?-slot:j<from&&j>=d.to?slot:0
      if(s!==d.shift[j]){d.shift[j]=s;el.style.transform=s?`translateY(${s}px)`:''}
    })
    d.ghost.classList.toggle('out',d.out);d.at=`translate(${x+d.dx}px,${y+d.dy}px)`;d.ghost.style.transform=d.at
  }
  // Near the upper or lower end the list scrolls along
  function roll(){
    if(!d?.on)return
    const v=list.getBoundingClientRect(),up=v.top+46-d.y,down=d.y-v.bottom+46,s=d.out?0:up>0&&d.y<d.y0?-Math.ceil(Math.min(up,46)/4):down>0&&d.y>d.y0?Math.ceil(Math.min(down,46)/4):0
    if(s){const was=list.scrollTop;list.scrollTop+=s;if(list.scrollTop!==was)place()}
    d.raf=requestAnimationFrame(roll)
  }
  // A quick sideways swipe counts even if the finger does not get all the way out, unless it stops first
  function flicked(g){
    if(!g.touch)return false
    const [t,x,y]=g.path.find(q=>g.path.at(-1)[0]-q[0]<110),dt=Math.max(1,g.path.at(-1)[0]-t),u=(g.x-x)/dt,v=(g.y-y)/dt
    return Math.abs(g.x-g.x0)>45&&Math.abs(u)>.4&&Math.abs(u)>1.5*Math.abs(v)&&u*(g.x-g.x0)>0
  }
  function end(keep){
    const g=d;d=null;if(!g)return
    clearTimeout(g.timer);if(!g.on)return
    last=performance.now();cancelAnimationFrame(g.raf);document.body.classList.remove('lifting');list.classList.remove('sorting')
    for(const el of items())el.style.transform=''
    g.el.classList.remove('lifted')
    if(keep&&(g.out||flicked(g))){remove(g.from);return fly(g.ghost,[{transform:g.at,opacity:1},{transform:g.at+` translateX(${g.x<g.x0?-60:60}px) scale(.8)`,opacity:0}],170)}
    if(keep&&g.to!==g.from)move(g.from,g.to)
    const el=items()[keep?g.to:g.from];if(!el)return g.ghost.remove()
    const r=el.getBoundingClientRect();el.classList.add('lifted')
    fly(g.ghost,[{transform:g.at},{transform:`translate(${r.left}px,${r.top}px)`}],150,()=>{if(d?.el!==el)el.classList.remove('lifted')})
  }
  list.addEventListener('pointerdown',e=>{
    const el=items().find(b=>b.contains(e.target))
    if(d||!el||e.button||!e.isPrimary||!ready())return
    const touch=e.pointerType==='touch';d={id:e.pointerId,el,touch,x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY,path:[[e.timeStamp,e.clientX,e.clientY]]}
    el.setPointerCapture(e.pointerId)
    if(touch)d.timer=setTimeout(lift,320)
  })
  list.addEventListener('pointermove',e=>{
    if(d?.id!==e.pointerId)return
    d.x=e.clientX;d.y=e.clientY;d.path.push([e.timeStamp,d.x,d.y]);if(d.path.length>40)d.path.shift()
    if(d.on)return place()
    const u=Math.abs(d.x-d.x0),v=Math.abs(d.y-d.y0)
    if(d.touch?u>10&&u>1.5*v:Math.hypot(u,v)>5)lift()
    else if(d.touch&&Math.hypot(u,v)>8)clearTimeout(d.timer)
  })
  for(const [type,keep] of [['pointerup',true],['pointercancel',false],['lostpointercapture',false]])list.addEventListener(type,e=>{if(d?.id!==e.pointerId)return;if(keep)d.path.push([e.timeStamp,d.x,d.y]);end(keep)})
  // An item in the hand must not scroll the list, open a menu or count as a click
  list.addEventListener('touchmove',e=>{if(d?.on&&e.cancelable)e.preventDefault()},{passive:false})
  list.addEventListener('contextmenu',e=>{if(d||performance.now()-last<700)e.preventDefault()})
  list.addEventListener('click',e=>{if(performance.now()-last<80){e.stopPropagation();e.preventDefault()}},true)
  // A pen drags like a mouse where the browser would otherwise scroll
  list.addEventListener('pointerover',e=>{list.classList.toggle('pen',e.pointerType==='pen')})
  addEventListener('blur',()=>end(false))
  return {cancel:()=>end(false),busy:()=>!!d?.on}
}
