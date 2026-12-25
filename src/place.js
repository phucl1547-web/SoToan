// Where a bar goes that belongs to something on the paper: right below it if there is room, else above it, else at one of
// its sides, and inside it when it fills the window. All in pixels of the screen; `bars` are what must not be covered, `ink` what should not.
const reach={below:20,above:36,right:32,left:18}// past the handles at its corners
export function besideOf(o,w,h,room,bars=[],ink=[],edge=8){
  const fit=(v,l,r)=>Math.max(l,Math.min(r,v)),lie=(x,y,q)=>Math.max(0,Math.min(x+w,q.right)-Math.max(x,q.left))*Math.max(0,Math.min(y+h,q.bottom)-Math.max(y,q.top))
  const l=room.left+edge,t=room.top+edge,r=Math.max(l,room.right-edge-w),b=Math.max(t,room.bottom-edge-h)
  // Only what can be seen of it counts
  const see={left:fit(o.left,room.left,room.right),right:fit(o.right,room.left,room.right),top:fit(o.top,room.top,room.bottom),bottom:fit(o.bottom,room.top,room.bottom)}
  const cx=fit((see.left+see.right-w)/2,l,r),cy=fit((see.top+see.bottom-h)/2,t,b),below=see.bottom+reach.below,above=see.top-reach.above-h
  // A bar in the way is passed on either side, as long as the panel still touches what it belongs to
  const xs=[cx,...bars.flatMap(q=>[q.right+edge,q.left-edge-w])].filter(x=>x>=l&&x<=r&&x<see.right+40&&x+w>see.left-40)
  const tries=[...below<=b?xs.map(x=>['below',x,below]):[],...above>=t?xs.map(x=>['above',x,above]):[]]
  if(see.right+reach.right<=r)tries.push(['right',see.right+reach.right,cy]);if(see.left-reach.left-w>=l)tries.push(['left',see.left-reach.left-w,cy])
  tries.push(...[cx,...xs].map(x=>['inside',x,fit(see.bottom-h-14,t,b)]))
  // Rather above than over what is written below, so that the next line can be read and pressed
  const clear=tries.filter(([,x,y])=>!bars.some(q=>lie(x,y,q))),free=clear.find(([side,x,y])=>(side==='below'||side==='above')&&!ink.some(q=>lie(x,y,q)))||clear[0]
  const [side,x,y]=free||tries.reduce((a,c)=>{const n=v=>bars.reduce((s,q)=>s+lie(v[1],v[2],q),0);return n(c)<n(a)?c:a})
  return {side,x,y}
}
