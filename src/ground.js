// The chalk backgrounds of an endless board. Objects keep the colour they were given; the board decides how it
// looks. Dark ink becomes white chalk, and is dark again on white paper or when printed.
import {paper as tooth} from './pencil.js'
export const grounds={green:'#2f5346',black:'#2b2f31'}
let now=null
export const dark=()=>!!now
export const base=()=>grounds[now]
export const setGround=g=>{now=Object.hasOwn(grounds,g)?g:null}
export function onGround(g,draw){const was=now;setGround(g);try{return draw()}finally{now=was}}
const colour=/^#[a-f0-9]{6}$/i,rgb=v=>[1,3,5].map(i=>parseInt(v.slice(i,i+2),16)),hex=c=>'#'+c.map(v=>Math.round(Math.min(255,Math.max(0,v))).toString(16).padStart(2,'0')).join('')
const lum=v=>{const [r,g,b]=rgb(v).map(c=>(c/=255)<=.04045?c/12.92:((c+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b}
const toned=new Map()
// The colour of the chalk that stands for an ink: the same hue, as light as a stick of chalk
export function tone(color){
  if(!now||!colour.test(color))return color
  let v=toned.get(color);if(v)return v
  const c=rgb(color),top=Math.max(...c),low=Math.min(...c),l=(top+low)/510
  if(lum(color)<.06)v='#f5f2e8'
  else if(l>=.74)v=color
  else{const s=top===low?0:Math.min(.82,(top-low)/255/(1-Math.abs(2*l-1))),L=.75,C=(1-Math.abs(2*L-1))*s;v=hex(c.map(q=>255*(L+C*((q-low)/(top-low||1)-.5))))}
  toned.set(color,v);return v
}
// What highlighting in a colour makes of the empty board or paper
export const stain=color=>{const a=rgb(tone(color)),b=rgb(now?grounds[now]:'#ffffff');return hex(a.map((v,i)=>v*.38+b[i]*.62))}
const image=(n,fill)=>{const el=Object.assign(document.createElement('canvas'),{width:n,height:n}),x=el.getContext('2d'),im=x.createImageData(n,n);fill(im.data);x.putImageData(im,0,0);return el}
// The tone with a little grain. It leaves no real gaps, so that writing stays easy to read
const sticks=new Map()
export function paint(c,color){
  if(!now||!colour.test(color))return color
  let p=sticks.get(color)
  if(!p){
    const h=tooth(),q=rgb(tone(color)),n=Math.sqrt(h.length)
    p=c.createPattern(image(n,d=>{for(let i=0;i<h.length;i++){d[i*4]=q[0];d[i*4+1]=q[1];d[i*4+2]=q[2];d[i*4+3]=255*(.42+.58*Math.min(1,Math.max(0,(.86-h[i])/.16+.5)))}}),'repeat');p.setTransform(new DOMMatrix().scale(.62))
    sticks.set(color,p);if(sticks.size>40)sticks.delete(sticks.keys().next().value)
  }
  return p
}
let layers=null
// Tiny irregularities: fine grain, scattered specks of dust and short faint scratches, over a hardly visible mottle
function texture(c){
  if(layers)return layers
  let seed=48611;const rnd=()=>(seed=seed*48271%2147483647)/2147483647
  const n=1024,fine=image(n,d=>{for(let i=0;i<n*n;i++){const v=rnd(),k=v<.5?0:255;d[i*4]=d[i*4+1]=d[i*4+2]=k;d[i*4+3]=(v<.5?20:13)*rnd()}}),x=fine.getContext('2d')
  // What crosses the edge comes in again on the other side
  const wrapped=draw=>{for(const u of [0,-n])for(const v of [0,-n]){x.save();x.translate(u,v);draw();x.restore()}}
  for(let i=0;i<2600;i++){const u=rnd()*n,v=rnd()*n,r=.4+rnd()**4*2.2,a=.05+rnd()*.17,s=1+rnd();wrapped(()=>{x.fillStyle=`rgba(236,244,234,${a})`;x.beginPath();x.ellipse(u,v,r*s,r,rnd()*3,0,7);x.fill()})}
  for(let i=0;i<170;i++){const u=rnd()*n,v=rnd()*n,l=6+rnd()*34,t=rnd()*3.1,b=(rnd()-.5)*5,a=.03+rnd()*.06,w=.5+rnd()*.8;wrapped(()=>{x.strokeStyle=`rgba(236,244,234,${a})`;x.lineWidth=w;x.beginPath();x.moveTo(u,v);x.quadraticCurveTo(u+l/2*Math.cos(t)+b,v+l/2*Math.sin(t)-b,u+l*Math.cos(t),v+l*Math.sin(t));x.stroke()})}
  const m=256,cells=[[64,.6],[32,.4]].map(([size,much])=>({size,much,k:m/size,g:Float32Array.from({length:(m/size)**2},rnd)}))
  const mottle=image(m,d=>{for(let y=0;y<m;y++)for(let q=0;q<m;q++){
    let v=0;for(const {size,much,k,g} of cells){const a=q/size,b=y/size,i=a|0,j=b|0,s=(a-i)**2*(3-2*(a-i)),t=(b-j)**2*(3-2*(b-j)),I=(i+1)%k,J=(j+1)%k;v+=much*((g[j*k+i]*(1-s)+g[j*k+I]*s)*(1-t)+(g[J*k+i]*(1-s)+g[J*k+I]*s)*t)}
    const i=(y*m+q)*4;d[i]=226;d[i+1]=240;d[i+2]=228;d[i+3]=Math.max(0,v-.3)*44}})
  return layers=[[mottle,5.3],[fine,.5]].map(([el,unit])=>[c.createPattern(el,'repeat'),unit])
}
// Fill an area of the board. The texture lies still while the board is moved, and changes size in steps as one
// zooms, so that it stays tiny on the screen.
export function surface(c,{x,y,w,h,scale,flat}){
  c.fillStyle=base();c.fillRect(x,y,w,h);if(flat)return
  const step=2**Math.round(Math.log2(1/scale))
  for(const [p,unit] of texture(c)){p.setTransform(new DOMMatrix().scale(unit*step));c.fillStyle=p;c.fillRect(x,y,w,h)}
}
