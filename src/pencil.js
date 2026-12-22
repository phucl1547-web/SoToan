// A graphite pencil: an even, dense line that is easy to read, with a fine grain and a soft edge. Pressing harder
// makes it darker, and only a little wider. The grain belongs to the page, so a part of a stroke can be drawn again
// without a seam.
const side=384,unit=.34,steps=14
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
let tooth=null
// Height of the paper as ranks from 0 to 1: everything below a share s covers exactly that share
export function paper(){
  if(tooth)return tooth
  let seed=20261
  const rnd=()=>(seed=seed*48271%2147483647)/2147483647,sum=new Float32Array(side*side)
  for(const [cu,cv,much] of [[1,1,.34],[2,2,.5],[4,3,.36],[8,8,.2],[32,24,.1]]){
    const n=side/cu,m=side/cv,g=Float32Array.from({length:n*m},rnd)
    for(let y=0;y<side;y++)for(let x=0;x<side;x++){
      const u=x/cu,v=y/cv,i=u|0,j=v|0,a=u-i,b=v-j,s=a*a*(3-2*a),t=b*b*(3-2*b),I=(i+1)%n,J=(j+1)%m
      sum[y*side+x]+=much*((g[j*n+i]*(1-s)+g[j*n+I]*s)*(1-t)+(g[J*n+i]*(1-s)+g[J*n+I]*s)*t)
    }
  }
  tooth=new Float32Array(side*side)
  Uint32Array.from(sum.keys()).sort((a,b)=>sum[a]-sum[b]).forEach((at,i)=>tooth[at]=i/sum.length)
  return tooth
}
const mix=(a,b,k)=>'#'+[1,3,5].map(i=>{const v=parseInt(a.slice(i,i+2),16);return Math.round(v+(parseInt(b.slice(i,i+2),16)-v)*k).toString(16).padStart(2,'0')}).join('')
const worn=new Map()
// The body of the line covers fully and only its shade varies, so pieces that overlap leave no beads. The edge is
// half transparent and breaks up a little where the paper is low.
function grain(c,color,back,level,edge){
  const key=color+back+level+edge;let p=worn.get(key)
  if(p){worn.delete(key);worn.set(key,p);return p}
  const el=Object.assign(document.createElement('canvas'),{width:side,height:side}),x=el.getContext('2d'),im=x.createImageData(side,side),h=paper(),k=level/steps
  const ink=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)),bare=[1,3,5].map(i=>parseInt(back.slice(i,i+2),16)),rough=.5-.24*k
  for(let i=0;i<h.length;i++){
    const much=clamp(k+rough*(.5-h[i]),0,1)
    for(let j=0;j<3;j++)im.data[i*4+j]=bare[j]+(ink[j]-bare[j])*much
    im.data[i*4+3]=edge?255*clamp(1.12-h[i]*1.25,.04,.9):255
  }
  x.putImageData(im,0,0);p=c.createPattern(el,'repeat');p.setTransform(new DOMMatrix().scale(unit))
  worn.set(key,p);if(worn.size>42)worn.delete(worn.keys().next().value)
  return p
}
// A hard lead is grey however much of it there is
export const shade=(color,lead)=>mix(color,'#ffffff',.42-.3*clamp(lead,0,1))
export const names=['4H','3H','2H','H','HB','B','2B','4B','6B']
export const hardness=v=>names[Math.min(names.length-1,Math.floor(v/100*names.length))]
// Draw pieces from..end of a stroke; `to(i)` adds the curve to point i.
// A hard lead and a light hand let more of the background through
export function graphite(c,o,p,from,end,to,color=o.color,back='#ffffff'){
  const lead=clamp(o.lead,0,1)
  const wide=w=>Math.round(o.size*(.84+.24*w)*8)/8,level=w=>Math.round(steps*clamp(.53+.33*lead+(.2+.14*lead)*(w-1),.24,1))
  if(p.length===1){
    const w=wide(p[0][2]||1),l=level(p[0][2]||1)
    for(const [r,edge] of [[w/2,1],[w*.36,0]]){c.fillStyle=grain(c,color,back,l,edge);c.beginPath();c.arc(p[0][0],p[0][1],r,0,7);c.fill()}
    return
  }
  let W=0,L=0
  // The edge ends square and the body round: so the edge of the next piece never lies on the body of the last one
  const put=()=>{if(W)for(const [w,edge] of [[W,1],[W*.72,0]]){c.lineCap=edge?'butt':'round';c.lineWidth=w;c.strokeStyle=grain(c,color,back,L,edge);c.stroke()}}
  for(let i=from;i<Math.min(p.length,end);i++){
    const v=(p[i-1][2]+p[i][2])*.5||1,w=wide(v),l=level(v)
    if(w!==W||l!==L){put();W=w;L=l;c.beginPath();c.moveTo(p[i-1][0],p[i-1][1])}
    to(i)
  }
  put()
}
