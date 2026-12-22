// Lines, arrows and shapes drawn by dragging. Shapes are kept as ordinary flat figures (kind 'geo') that
// also have a pen size, so their corners can be moved and points constructed on them; lines are strokes.
const tau=2*Math.PI
const ngon=(n,turn=0)=>Array.from({length:n},(_,i)=>[.5+.5*Math.sin(tau*(i+turn)/n),.5-.5*Math.cos(tau*(i+turn)/n)])
// even: always as wide as high. mirror: follows the direction of the drag
const plain={
  circle:{name:'Hình tròn',even:true},ellipse:{name:'Elip'},pill:{name:'Bo tròn hai đầu'},rect:{name:'Chữ nhật, vuông',pts:[[0,0],[1,0],[1,1],[0,1]]},
  play:{name:'Tam giác ngang',pts:[[0,0],[1,.5],[0,1]],mirror:'x'},tri:{name:'Tam giác',pts:[[.5,0],[1,1],[0,1]]},right:{name:'Tam giác vuông',pts:[[0,0],[1,1],[0,1]],mirror:'xy'},
  diamond:{name:'Hình thoi',pts:ngon(4)},pent:{name:'Ngũ giác đều',even:true,pts:ngon(5)},hex:{name:'Lục giác đều',even:true,pts:ngon(6,.5)},hept:{name:'Bảy cạnh đều',even:true,pts:ngon(7)},
  oct:{name:'Tám cạnh đều',even:true,pts:ngon(8,.5)},non:{name:'Chín cạnh đều',even:true,pts:ngon(9)},
  star:{name:'Ngôi sao',even:true,pts:ngon(10).map(([x,y],i)=>i%2?[.5+(x-.5)*.4,.5+(y-.5)*.4]:[x,y])}
}
// What a line carries at its ends
export const ends={line:'',arrow:'end',arrows:'both',ring:'ring'}
const solid=Object.keys(plain)
export const palette=Object.fromEntries([['text','Chữ'],['line','Nét liền'],['line-dash','Nét đứt'],['line-dashdot','Nét gạch chấm'],['arrow','Mũi tên'],['arrows','Mũi tên hai đầu'],['ring','Đoạn có đầu tròn'],
  ...solid.map(k=>[k,plain[k].name]),...solid.map(k=>[k+'-fill',plain[k].name+', tô đặc'])])
export function pattern({dash,size:s}){
  return dash==='dash'?[s*2.6+4,s*2.2+5]:dash==='dot'?[.2,s*2.1+3]:dash==='dashdot'?[s*3.6+6,s*2.1+4,.2,s*2.1+4]:null
}
export function makeFigure(key,x0,y0,x1,y1,{color,size,dash},even=false){
  const [name,fill]=key.split('-'),{pts,mirror='',...f}=plain[name],dx=x1-x0,dy=y1-y0
  let w=Math.max(1,Math.abs(dx)),h=Math.max(1,Math.abs(dy))
  // Nearly square means square
  if(f.even||even||Math.abs(w-h)<.05*Math.max(w,h))w=h=Math.max(w,h)
  const flip=[mirror.includes('x')&&dx<0,mirror.includes('y')&&dy<0]
  const o={kind:'geo',type:pts?'poly':name,x:dx<0?x0-w:x0,y:dy<0?y0-h:y0,w,h,color,size,solid:false,yaw:0,pitch:0,labels:false,marks:true,aux:[],faces:[],
    pts:pts?pts.map(p=>p.map((v,k)=>flip[k]?1-v:v)):[[.5,.5]],names:pts?[...'ABCDEFGHIJ'.slice(0,pts.length)]:['O']}
  if(fill)o.fill=true
  if(dash&&dash!=='solid')o.dash=dash
  return o
}
export function trace(c,o){
  const {type,w,h}=o
  c.beginPath()
  if(type==='poly'){for(const [x,y] of o.pts)c.lineTo(x*w,y*h);c.closePath()}
  else if(type==='pill')c.roundRect(0,0,w,h,Math.min(w,h)/2)
  else c.ellipse(w/2,h/2,w/2,h/2,0,0,tau)
}
// The outline as points on the page
export function rim(o){
  const {type,x,y,w,h}=o
  if(type==='poly')return o.pts.map(([a,b])=>[x+a*w,y+b*h])
  const r=Math.min(w,h)/2
  return Array.from({length:48},(_,i)=>{
    const a=tau*(i+.5)/48,u=Math.cos(a),v=Math.sin(a)
    return type==='pill'?[x+w/2+Math.sign(u)*(w/2-r)+r*u,y+h/2+Math.sign(v)*(h/2-r)+r*v]:[x+w/2+w/2*u,y+h/2+h/2*v]
  })
}
// Winding number, so a loop that overlaps its own start still counts as inside
export function inside(loop,x,y){
  let turns=0
  for(let i=0,j=loop.length-1;i<loop.length;j=i++){
    const [a,b]=loop[j],[u,v]=loop[i]
    if((b<=y)===(v<=y))continue
    const side=(u-a)*(y-b)-(x-a)*(v-b)
    if(v>b&&side>0)turns++
    if(v<b&&side<0)turns--
  }
  return turns!==0
}
// An empty shape is only its outline, so what it surrounds can still be tapped
export function touches(o,x,y,pad){
  const p=rim(o)
  return o.fill&&inside(p,x,y)||p.some(([a,b],i)=>{
    const [u,v]=p[(i+1)%p.length],dx=u-a,dy=v-b,t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)))
    return Math.hypot(x-a-t*dx,y-b-t*dy)<=pad+o.size/2
  })
}
export const shortest=o=>{const p=rim(o);return Math.min(...p.map(([a,b],i)=>{const [u,v]=p[(i+1)%p.length];return Math.hypot(u-a,v-b)}))}
// Draw the arrowheads or ring of a line from p to q; returns the shaft that is left between them
export const tipSize=o=>o.tip==='ring'?3+1.7*o.size:9+3.2*o.size
export function tips(c,o,p,q){
  const [a,b]=p,[u,v]=q,l=Math.hypot(u-a,v-b)
  if(!l)return [p,q]
  const ex=(u-a)/l,ey=(v-b)/l,both=o.tip==='both',t=Math.min(tipSize(o),l*(both?.45:.8)),cut=o.tip==='ring'?t:t*.8
  c.save();c.setLineDash([]);c.lineWidth=o.size;c.beginPath()
  if(o.tip==='ring'){c.arc(u,v,t,0,tau);c.stroke()}
  else{
    for(const [x,y,s] of both?[[u,v,1],[a,b,-1]]:[[u,v,1]]){
      const X=x-ex*t*s,Y=y-ey*t*s,k=t*.42
      c.moveTo(x,y);c.lineTo(X-ey*k,Y+ex*k);c.lineTo(X+ey*k,Y-ex*k);c.closePath()
    }
    c.fill()
  }
  c.restore()
  return [both?[a+ex*cut,b+ey*cut]:p,[u-ex*cut,v-ey*cut]]
}
export function icon(key){
  const [name,x]=key.split('-'),dashes={dash:'3.6 4.6',dot:'.1 4.6',dashdot:'5 3.6 .1 3.6'},wide=['ellipse','pill'].includes(name)
  let s
  if(name==='text')s='<text x="12" y="18.5" text-anchor="middle" font-family="Georgia,serif" font-size="20" fill="currentColor" stroke="none">T</text>'
  else if(name==='line')s=`<path d="M4.5 19.5 19.5 4.5" stroke-width="2.3" stroke-dasharray="${dashes[x]||''}"/>`
  else if(name==='arrow')s='<path d="M20 4 9 15" stroke-width="2.3"/><path d="M4 20V10.5L13.5 20Z" fill="currentColor" stroke="none"/>'
  else if(name==='arrows')s='<path d="M17 7 7 17" stroke-width="2.3"/><path d="M3 21v-9l9 9ZM21 3v9l-9-9Z" fill="currentColor" stroke="none"/>'
  else if(name==='ring')s='<path d="M20 4 12.2 11.8" stroke-width="2.3"/><circle cx="8.6" cy="15.4" r="5"/>'
  else{
    const o=makeFigure(name,2.5,wide?7:2.5,21.5,wide?17:21.5,{size:2}),r=o.h/2
    s=name==='pill'?`<rect x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}" rx="${r}"/>`:o.type==='poly'?`<polygon points="${rim(o).map(p=>p.map(v=>v.toFixed(1))).join(' ')}"/>`:`<ellipse cx="12" cy="12" rx="${o.w/2}" ry="${r}"/>`
  }
  return `<svg viewBox="0 0 24 24" fill="${x==='fill'?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${s}</svg>`
}
