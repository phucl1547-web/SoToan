// An endless board on the shelf: not a book but a chalkboard or a whiteboard, hung in its frame
import {paper} from './pencil.js'
export const slates={
  green:{name:'Bảng xanh',base:'#2f5145',frame:'#8b5e38',chalk:true},
  black:{name:'Bảng đen',base:'#2c3032',frame:'#6d4a30',chalk:true},
  white:{name:'Bảng trắng',base:'#fbfcfc',frame:'#b3bdc3'}
}
export const woods=['#8b5e38','#5b3a26','#c99a5b','#b3bdc3','#3a444b','#1f6f64','#b63f5c']
const rgb=v=>[1,3,5].map(i=>parseInt(v.slice(i,i+2),16)),mix=(a,b,k)=>{const x=rgb(a),y=rgb(b);return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*k).toString(16).padStart(2,'0')).join('')}
// Strokes with the grain of chalk
const sticks=new Map()
function chalk(c,color){
  let p=sticks.get(color);if(p)return p
  const h=paper(),n=Math.sqrt(h.length),el=Object.assign(document.createElement('canvas'),{width:n,height:n}),x=el.getContext('2d'),im=x.createImageData(n,n),q=rgb(color)
  for(let i=0;i<h.length;i++){im.data.set(q,i*4);im.data[i*4+3]=255*(.35+.65*Math.min(1,Math.max(0,(.82-h[i])/.16+.5)))}
  x.putImageData(im,0,0);p=c.createPattern(el,'repeat');p.setTransform(new DOMMatrix().scale(.6));sticks.set(color,p);return p
}
// What the wiper left behind: long soft streaks, from the chance of the board
function smears(c,W,H,r,light){
  c.save()
  for(let i=0;i<26;i++){
    const y=r()*H,h=3+r()*13,w=W*(.4+r()*.9),x=r()*W-w/2;c.save();c.translate(x+w/2,y);c.rotate(-.09+r()*.05);c.scale(w/2,h/2)
    const g=c.createRadialGradient(0,0,0,0,0,1),v=light?'255,255,255':'92,116,140';g.addColorStop(0,`rgba(${v},${(light?.1:.05)*(.4+r())})`);g.addColorStop(1,`rgba(${v},0)`);c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
  }
  c.restore()
}
export function face(c,w,h,{slate='green',frame,title='',wear=0,small=false,r}){
  const {base,chalk:night,frame:own}=slates[slate],wood=frame||own,m=small?w*.07:9,ink=night?'#f5f2e8':'#33424d'
  c.save();c.fillStyle='#0003';c.beginPath();c.roundRect(3,5,w-3,h-4,5);c.fill()
  c.beginPath();c.roundRect(0,0,w-2,h-3,4);c.clip();c.fillStyle=wood;c.fillRect(0,0,w,h)
  // Grain along the wood
  for(let i=0;i<46;i++){const k=(i*37%46)/46;c.globalAlpha=.11;c.fillStyle=i%2?'#000':'#fff';if(i%4<2)c.fillRect(0,k*h,w,.7);else c.fillRect(k*w,0,.7,h)}
  c.globalAlpha=1;for(const [a,b,d,e,v] of [[0,0,w,1.5,'#ffffff50'],[0,0,1.5,h,'#ffffff40'],[0,h-6,w,3,'#0000004a'],[w-4,0,2,h,'#00000038']]){c.fillStyle=v;c.fillRect(a,b,d,e)}
  c.save();const W=w-2-2*m,H=h-3-2*m;c.translate(m,m);c.fillStyle=mix(base,'#000000',.4);c.fillRect(-1.2,-1.2,W+2.4,H+2.4);c.beginPath();c.rect(0,0,W,H);c.clip();c.fillStyle=base;c.fillRect(0,0,W,H);smears(c,W,H,r,night)
  if(!small){
    c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';c.font='600 16px "Chalkboard SE","Bradley Hand","Segoe Print","Comic Sans MS",cursive'
    const rows=[];let row='';for(const q of title.split(/\s+/)){if(row&&c.measureText(row+' '+q).width>W-16){rows.push(row);row=q}else row=row?row+' '+q:q}rows.push(row);if(rows.length>3){rows.length=3;rows[2]+='…'}
    rows.forEach((q,i)=>c.fillText(q,W/2,H*.27+(i-(rows.length-1)/2)*20,W-12))
    // Axes and a curve
    const X=W*.5,Y=H*.68;c.lineWidth=1.9;c.lineCap=c.lineJoin='round';c.strokeStyle=night?chalk(c,ink):ink
    c.beginPath();c.moveTo(X-W*.36,Y+H*.13);c.lineTo(X+W*.36,Y+H*.13);c.moveTo(X-W*.27,Y+H*.17);c.lineTo(X-W*.27,Y-H*.15);c.stroke()
    c.strokeStyle=night?chalk(c,'#ffd98a'):'#d2452f';c.beginPath();for(let i=0;i<=30;i++){const t=i/30;c.lineTo(X-W*.32+t*W*.64,Y+H*.09-H*.2*Math.sin(t*5.2)*(1-t*.45))}c.stroke()
  }
  // Years of dust, and yellowed corners on white
  if(wear>.02){
    smears(c,W,H,r,night);if(wear>.4)smears(c,W,H,r,night)
    const g=c.createRadialGradient(W/2,H/2,W*.3,W/2,H/2,H*.75);g.addColorStop(0,'#0000');g.addColorStop(1,night?`rgba(236,226,200,${.2*wear})`:`rgba(190,160,90,${.38*wear})`);c.fillStyle=g;c.fillRect(0,0,W,H)
  }
  const s=c.createLinearGradient(0,0,0,H*.12);s.addColorStop(0,'#00000045');s.addColorStop(1,'#0000');c.fillStyle=s;c.fillRect(0,0,W,H*.12);c.restore()
  // The frame is knocked and scratched
  c.fillStyle=mix(wood,'#f0dfc0',.6);for(let i=0;i<150*wear;i++){const k=r()*4|0,u=r(),v=r()*m;c.globalAlpha=.25+.5*r();c.beginPath();c.ellipse(k<2?u*w:k===2?v:w-2-v,k<2?k?h-3-v:v:u*h,.4+r()*1.7,.3+r(),r()*3,0,7);c.fill()}
  c.restore()
  if(small)return
  // The ledge with what one writes with, and the wiper
  const Y=h-11;c.fillStyle='#0004';c.fillRect(w*.16,Y+5,w*.66,2.5);c.fillStyle=mix(wood,'#ffffff',.18);c.fillRect(w*.15,Y+1,w*.68,4.5)
  ;(night?['#f5f2e8','#ffd98a','#f3a5a0','#9fd0f0']:['#2b5c9e','#d2452f','#1f6f64']).forEach((v,i)=>{const x=w*.2+i*(night?13:17);c.fillStyle=night?v:'#f2f5f6';c.beginPath();c.roundRect(x,Y-2.4,night?10:14,3.4,1.2);c.fill();if(!night){c.fillStyle=v;c.beginPath();c.roundRect(x+9,Y-2.4,5,3.4,1.2);c.fill()}})
  c.fillStyle=night?'#4d4a45':'#39464e';c.beginPath();c.roundRect(w*.64,Y-4.4,19,5.4,1.2);c.fill();c.fillStyle='#d9cdb4';c.fillRect(w*.64,Y-.8,19,1.8)
}
