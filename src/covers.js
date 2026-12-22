// Covers of notebooks, drawn. Everything irregular comes from the id of the book, so each one looks and ages
// in its own way and is the same every time.
import {face,slates} from './slate.js'
export const styles={cloth:'Vải',plain:'Trơn',leather:'Da',school:'Vở học sinh',marble:'Vân đá',stripes:'Kẻ sọc',dots:'Chấm bi',geo:'Hình học',page:'Trang đầu'}
export const spines={flat:'Gáy liền',tape:'Gáy vải',coil:'Lò xo'}
export const ages={auto:'Cũ dần theo thời gian',fresh:'Luôn như mới',old:'Cũ sẵn'}
export const dyes=['#1f6f64','#2b5c9e','#7a4fa3','#b63f5c','#c9582f','#d9a02b','#5d7f3a','#7b5236','#33424f','#e8dfcf']
const hex=v=>typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v)
const hash=s=>{let h=2166136261;for(const q of String(s))h=Math.imul(h^q.charCodeAt(0),16777619);return h>>>0}
const chance=s=>{let a=hash(s);return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
// A complete and safe description, whatever was stored or came with a file
export function clean(v,id='',kind=''){
  const h=hash(id),plain=['cloth','leather','school','marble','geo','plain']
  return {style:Object.hasOwn(styles,v?.style)?v.style:kind==='pdf'?'page':plain[h%plain.length],color:hex(v?.color)?v.color:dyes[(h>>>5)%9],
    spine:Object.hasOwn(spines,v?.spine)?v.spine:kind==='pdf'?'flat':['flat','tape','coil'][(h>>>11)%3],age:Object.hasOwn(ages,v?.age)?v.age:'auto',
    // An endless board has these instead of a style and a spine
    slate:Object.hasOwn(slates,v?.slate)?v.slate:Object.keys(slates)[(h>>>14)%3],...hex(v?.frame)&&{frame:v.frame}}
}
const day=864e5
// From 0 (new) towards 1. The first week leaves no trace, half a year shows clearly
export const wornBy=(made,now=Date.now())=>{const d=(now-made)/day-7;return d>0?1-Math.exp(-d/150):0}
export const wearOf=(cover,made,now)=>cover.age==='fresh'?0:cover.age==='old'?.86:wornBy(made,now)
const rgb=v=>[1,3,5].map(i=>parseInt(v.slice(i,i+2),16))
const mix=(a,b,k)=>{const x=rgb(a),y=rgb(b);return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*k).toString(16).padStart(2,'0')).join('')}
const lum=v=>{const [r,g,b]=rgb(v);return (.299*r+.587*g+.114*b)/255}
const cream='#f7efdc',tau=2*Math.PI

const textures={
  plain(){},
  cloth(c,w,h,{r,color}){
    for(let y=0;y<h;y+=1.5){c.globalAlpha=.05+.09*r();c.fillStyle=r()<.5?'#fff':'#000';c.fillRect(0,y,w,.7)}
    for(let x=0;x<w;x+=1.5){c.globalAlpha=.04+.09*r();c.fillStyle=r()<.5?'#fff':'#000';c.fillRect(x,0,.7,h)}
  },
  leather(c,w,h,{r,color}){
    for(let i=0;i<w*h/16;i++){const x=r()*w,y=r()*h,s=.8+r()*1.7;c.globalAlpha=.05+.09*r();c.strokeStyle=r()<.55?'#000':'#fff';c.lineWidth=.6;c.beginPath();c.arc(x,y,s,r()*tau,r()*tau+3);c.stroke()}
    c.globalAlpha=.75;c.strokeStyle=mix(color,lum(color)>.6?'#000000':'#ffe9bf',.5);c.lineWidth=1.1;c.setLineDash([4,3]);c.beginPath();c.roundRect(w*.13,7,w*.87-8,h-14,5);c.stroke();c.setLineDash([])
  },
  school(c,w,h,{color}){
    c.fillStyle=mix(color,'#ffffff',.16);c.fillRect(0,h*.62,w,h*.38);c.globalAlpha=.3;c.strokeStyle='#fff';c.lineWidth=.6;c.beginPath()
    for(let x=0;x<w;x+=9){c.moveTo(x,h*.62);c.lineTo(x,h)}for(let y=h*.62;y<h;y+=9){c.moveTo(0,y);c.lineTo(w,y)}c.stroke()
    c.globalAlpha=1;c.fillStyle=mix(color,'#000000',.25);c.fillRect(0,h*.61,w,2.5)
  },
  marble(c,w,h,{r,color}){
    c.fillStyle=mix(color,'#ffffff',.82);c.globalAlpha=.95
    for(let i=0;i<w*h/115;i++){
      const x=r()*w,y=r()*h,s=1.2+r()*r()*8.5;c.beginPath()
      for(let k=0;k<7;k++){const a=k/7*tau,q=s*(.55+.7*r());c.lineTo(x+q*Math.cos(a)*1.25,y+q*Math.sin(a))}
      c.closePath();c.fill()
    }
  },
  stripes(c,w,h,{color}){for(let i=0,x=w*.1;x<w;x+=w*.09,i++){c.globalAlpha=i%2?.2:.42;c.fillStyle=i%2?'#000':'#fff';c.fillRect(x,0,i%2?w*.012:w*.035,h)}},
  dots(c,w,h){c.globalAlpha=.62;c.fillStyle='#fff';for(let j=0,y=10;y<h+8;y+=15,j++)for(let x=w*.1+(j%2?4:13);x<w+8;x+=18){c.beginPath();c.arc(x,y,3,0,tau);c.fill()}},
  geo(c,w,h,{color}){
    // A pyramid with its hidden edges, and the circle round its base
    const S=[w*.56,h*.5],A=[w*.24,h*.78],B=[w*.6,h*.9],C=[w*.92,h*.75],D=[w*.55,h*.66],line=(...p)=>{c.beginPath();p.forEach(q=>c.lineTo(...q));c.stroke()}
    c.strokeStyle=lum(color)>.62?'#2a3942':'#fff';c.globalAlpha=.13;c.lineWidth=.6
    c.beginPath();for(let x=w*.1;x<w;x+=12){c.moveTo(x,0);c.lineTo(x,h)}for(let y=0;y<h;y+=12){c.moveTo(0,y);c.lineTo(w,y)}c.stroke()
    c.globalAlpha=.85;c.lineWidth=1.4;c.lineJoin='round';line(A,S,B,A);line(S,C,B);c.setLineDash([3.5,3]);line(A,D,C);line(S,D);c.globalAlpha=.4;c.beginPath();c.ellipse(w*.58,h*.775,w*.37,h*.15,0,0,tau);c.stroke();c.setLineDash([])
  },
  page(c,w,h,{thumb}){
    c.globalAlpha=1;c.fillStyle='#fff';c.fillRect(0,0,w,h)
    if(thumb){const k=w/thumb.width;c.imageSmoothingQuality='high';c.drawImage(thumb,0,0,w,thumb.height*k)}
  }
}
function lines(c,text,width,most){
  const out=[];let row=''
  for(let word of text.split(/\s+/)){
    while(c.measureText(word).width>width&&word.length>1){let n=word.length;while(n>1&&c.measureText(word.slice(0,n)).width>width)n--;if(row){out.push(row);row=''}out.push(word.slice(0,n));word=word.slice(n)}
    if(row&&c.measureText(row+' '+word).width>width){out.push(row);row=word}else row=row?row+' '+word:word
  }
  if(row)out.push(row)
  if(out.length>most){out.length=most;while(c.measureText(out[most-1]+'…').width>width)out[most-1]=out[most-1].slice(0,-1);out[most-1]+='…'}
  return out
}
function name(c,w,h,{style,color,title,wear}){
  const left=w*.12,room=w-left,mid=left+room/2;c.globalAlpha=1;c.textAlign='center';c.textBaseline='middle'
  if(style==='page'){
    // A strip with the name, so that the first page stays in view
    c.font='600 11px "Segoe UI",system-ui,sans-serif';const rows=lines(c,title,room-14,2),H=rows.length*14+10
    c.fillStyle=color;c.fillRect(0,h-H-8,w,H);c.fillStyle=lum(color)>.62?'#22303a':'#fff';rows.forEach((q,i)=>c.fillText(q,mid,h-H-8+12+i*14));return
  }
  const boxed=['school','marble','stripes','dots'].includes(style),serif=style!=='school'
  c.font=`600 ${boxed?12.5:15}px ${serif?'Georgia,"Times New Roman",serif':'"Segoe UI",system-ui,sans-serif'}`
  const gap=boxed?15.5:19,rows=lines(c,title,room-(boxed?36:30),boxed?2:3),H=Math.max(boxed?44:0,rows.length*gap+(boxed?18:0)),top=h*(style==='geo'?.13:boxed?.2:.24)
  if(boxed){
    c.fillStyle=mix('#ffffff','#e4cfa2',.12+.6*wear);c.beginPath();c.roundRect(left+10,top,room-20,H,style==='school'?5:2);c.fill()
    c.strokeStyle=mix(color,'#000000',.2);c.lineWidth=1;c.beginPath();c.roundRect(left+12.5,top+2.5,room-25,H-5,style==='school'?3:1);c.stroke();c.fillStyle='#26343d'
  }else{
    const lightInk=lum(color)<.62;c.fillStyle=lightInk?style==='leather'?'#f0d79a':'#fff8e8':'#33291c'
    if(style!=='geo'){c.globalAlpha=.75;c.fillRect(mid-room*.2,top-13,room*.4,1);c.fillRect(mid-room*.2,top+H+8,room*.4,1);c.globalAlpha=1}
  }
  rows.forEach((q,i)=>c.fillText(q,mid,top+H/2+(i-(rows.length-1)/2)*gap))
}
// Traces of use: faded and rubbed edges, creases, foxing, and now and then the ring of a cup
function aging(c,w,h,{r,wear,color}){
  if(wear<=.01)return
  const board=mix(color,'#ead9b8',.72)
  c.globalCompositeOperation='multiply';c.globalAlpha=.42*wear;c.fillStyle='#dcbf86';c.fillRect(0,0,w,h)
  const g=c.createRadialGradient(w*.5,h*.45,w*.3,w*.5,h*.5,h*.75);g.addColorStop(0,'#fff');g.addColorStop(1,'#a07a45');c.globalAlpha=.45*wear;c.fillStyle=g;c.fillRect(0,0,w,h)
  c.fillStyle='#8a5a2c'
  for(let i=0;i<46*wear;i++){c.globalAlpha=(.1+.3*r())*wear;c.beginPath();c.arc(r()*w,r()*h,.4+r()*r()*2.6,0,tau);c.fill()}
  if(r()<.55&&wear>.35){
    const x=w*(.3+.55*r()),y=h*(.45+.45*r()),R=w*(.16+.05*r()),from=r()*tau;c.strokeStyle='#6d3f17'
    for(let k=0;k<44;k++){const a=from+k/44*tau*.93;c.globalAlpha=(.12+.3*r())*(wear-.2);c.lineWidth=1+1.9*r();c.beginPath();c.arc(x,y,R+r()*1.1,a,a+.2);c.stroke()}
    c.globalAlpha=.06*wear;c.fillStyle='#6d3f17';c.beginPath();c.arc(x,y,R,0,tau);c.fill()
  }
  c.globalCompositeOperation='source-over'
  // Rubbed bare along the edges, most of all at the corners that are not held by the spine
  c.fillStyle=board
  for(let i=0;i<230*wear;i++){
    const on=r()*(w+h*1.1+w);let x,y
    if(on<w)x=on,y=0;else if(on<w+h*1.1)x=w,y=(on-w)/1.1;else x=on-w-h*1.1,y=h
    const s=(.5+2.5*r()*r())*(.5+wear);c.globalAlpha=.25+.5*r();c.beginPath();c.ellipse(x+(r()-.5)*2,y+(r()-.5)*2,x===w?s*.7:s*1.7,x===w?s*1.7:s*.7,0,0,tau);c.fill()
  }
  for(const y of [0,h]){
    const s=(5+13*wear)*(.6+.6*r()),d=y?-1:1;c.globalAlpha=.55+.35*wear;c.beginPath();c.moveTo(w+2,y-d*2);c.lineTo(w-s*1.1,y-d*2)
    for(let k=1;k<6;k++)c.lineTo(w-s*(1-k/6)+(r()-.5)*2.6,y+d*(s*k/6*.95+(r()-.5)*2.6))
    c.lineTo(w+2,y+d*s*1.1);c.closePath();c.fill()
  }
  for(let i=0;i<Math.round(5*wear);i++){
    const low=r()<.6,s=16+r()*46,y=low?h:0,d=low?-1:1,bend=(r()-.5)*7
    for(const [ink,o,a] of [['#000',0,.26],['#fff',1,.34]]){c.globalAlpha=a*wear;c.strokeStyle=ink;c.lineWidth=.9;c.beginPath();c.moveTo(w-s+o,y);c.quadraticCurveTo(w-s*.45+bend+o,y+d*s*.5,w+o,y+d*s*(.7+.4*r()));c.stroke()}
  }
  c.strokeStyle='#fff';for(let i=0;i<11*wear;i++){const x=w*.12+r()*w*.8,y=r()*h,a=(r()-.5)*1.4,s=5+r()*26;c.globalAlpha=(.1+.22*r())*wear;c.lineWidth=.5+.4*r();c.beginPath();c.moveTo(x,y);c.lineTo(x+s*Math.cos(a),y+s*Math.sin(a));c.stroke()}
}
// Fill el with a book of w × h css pixels. `thumb` is a picture of the first page for the style that shows it
export function draw(el,w,h,{id='',title='',wear=0,thumb=null,board=false,small=false,...cover}){
  const d=Math.max(1.5,globalThis.devicePixelRatio||1),k=w/150;el.width=Math.round(w*d);el.height=Math.round(h*d);el.style.width=w+'px';el.style.height=h+'px'
  // Measures below are for a book 150 wide
  const c=el.getContext('2d'),W=150-5,H=h/k-5,o={...clean(cover,id),id,title,wear,thumb,r:chance(id+'·')},{color,spine,style}=o
  c.scale(k*d,k*d);c.lineCap='round'
  if(board)return face(c,150,h/k,{...o,small})
  const leaf=mix('#fdfdfb','#dcbd84',.8*wear)
  c.fillStyle=mix(color,'#000000',.38);c.beginPath();c.roundRect(3,4,W+1,H,[3,7,7,3]);c.fill()
  c.fillStyle=leaf;c.beginPath();c.roundRect(3,3,W-.5,H-.6,[2,5,5,2]);c.fill()
  c.strokeStyle=mix(leaf,'#6b5a3c',.35);c.lineWidth=.5;for(let i=1;i<4;i++){c.beginPath();c.moveTo(5,H+i*.75);c.lineTo(W-4,H+i*.75);c.moveTo(W+i*.75-.4,6);c.lineTo(W+i*.75-.4,H-4);c.stroke()}
  c.save();c.beginPath();c.roundRect(0,0,W,H,[3,6+3*wear,6+3*wear,3]);c.clip()
  c.fillStyle=color;c.fillRect(0,0,W,H);c.save();textures[style](c,W,H,o);c.restore();name(c,W,H,o)
  const band=W*.095;c.globalAlpha=1
  if(spine==='tape'){
    c.fillStyle=mix(color,lum(color)<.25?'#ffffff':'#000000',.45);c.fillRect(0,0,band*1.15,H);c.globalAlpha=.16;c.fillStyle='#fff';for(let y=0;y<H;y+=2)c.fillRect(0,y,band*1.15,.6)
  }else if(spine==='flat'&&style!=='page'){c.globalAlpha=.16;c.fillStyle='#000';c.fillRect(0,0,band,H)}
  if(spine!=='coil'){const g=c.createLinearGradient(0,0,band*1.7,0);g.addColorStop(0,'#0000003a');g.addColorStop(.25,'#ffffff30');g.addColorStop(.58,'#00000000');g.addColorStop(.66,'#00000038');g.addColorStop(.74,'#ffffff20');g.addColorStop(1,'#ffffff00');c.globalAlpha=1;c.fillStyle=g;c.fillRect(0,0,band*1.7,H)}
  aging(c,W,H,o);c.globalCompositeOperation='source-over';c.globalAlpha=1
  const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,'#ffffff26');g.addColorStop(.4,'#ffffff00');g.addColorStop(1,'#00000020');c.fillStyle=g;c.fillRect(0,0,W,H);c.restore()
  if(spine==='coil')for(let y=10;y<H-5;y+=9.6){
    c.fillStyle='#0009';c.beginPath();c.arc(9,y,2.1,0,tau);c.fill()
    for(const [ink,s] of [['#4d565c',2.5],[mix('#e6ebee','#a4642f',wear*.55),1.4]]){c.strokeStyle=ink;c.lineWidth=s;c.beginPath();c.moveTo(9,y);c.bezierCurveTo(6,y-5,.5,y-4,1.6,y+1.5);c.stroke()}
  }
}
