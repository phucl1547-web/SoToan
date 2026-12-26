// Light and energy levels, shared by the simulations of atoms
;(()=>{
const {C,num,clamp}=kit,HC=1239.84
const nm=e=>HC/e
// About the colour the eye sees; grey for infrared, pale violet for ultraviolet
const tint=w=>{if(w<380)return '#a57fd6';if(w>750)return '#8b7b78';const s=[[380,110,0,170],[440,60,40,255],[490,0,170,235],[510,0,185,90],[560,120,195,0],[585,235,185,0],[610,245,130,0],[645,232,30,20],[750,150,0,0]];for(let i=1;i<s.length;i++)if(w<=s[i][0]){const a=s[i-1],b=s[i],u=(w-a[0])/(b[0]-a[0]);return `rgb(${[1,2,3].map(j=>Math.round(a[j]+(b[j]-a[j])*u)).join(',')})`}}
const kind=w=>w<380?'tử ngoại':w>750?'hồng ngoại':w<450?'tím':w<495?'lam':w<570?'lục':w<590?'vàng':w<620?'cam':'đỏ'
// A short wave with its head at x,y, running along dx,dy (length 1)
const wave=(g,x,y,dx,dy,color,{long=26,high=4,width=2}={})=>{const p=[];for(let i=0;i<=22;i++){const s=-long*i/22,a=high*Math.sin(i*1.15)*Math.sin(Math.PI*i/22);p.push([x+dx*s-dy*a,y+dy*s+dx*a])}g.path(p,{color,width})}
// Levels of a box: [[energy,name]…]; gives back the height of an energy
const levels=(g,[x,y,w,h],list,{top,bottom=0,title,counts,digits=1,unit='eV',color=C.ink,gap=17}={})=>{
  if(title)g.text(title,x,y+9,{bold:true});const t=y+(title?30:12),b=y+h-12,Y=e=>b-(e-bottom)/(top-bottom)*(b-t),side=74;let last=1e9
  list.forEach(([e,name,c],i)=>{g.line(x+side,Y(e),x+w,Y(e),{color:c??color,width:2.5});const s=name??`${num(e,digits)} ${unit}`;if(last-Y(e)>=gap){g.text(s,x+side-6,Y(e),{align:'right',color:C.soft,size:14});last=Y(e)}
    if(counts){const n=counts[i]||0,room=w-side-8,r=clamp(room/Math.max(1,n)/2-.6,2.2,5.5);for(let k=0;k<Math.min(n,Math.floor(room/(2*r+1)));k++)g.circle(x+side+6+r+k*(2*r+1),Y(e)-r-1.5,r,{fill:c??C.blue})}})
  return {Y,L:x+side,R:x+w}}
// Counts of light by wavelength on a strip of colours
const spectrum=(g,[x,y,w,h],lines,{from=300,to=800,title='Quang phổ',names=true}={})=>{
  const X=l=>x+clamp((l-from)/(to-from),0,1)*w,b=y+h-38;g.text(title,x,y+9,{bold:true});for(let i=0;i<w;i+=2){const l=from+i/w*(to-from);if(l>=380&&l<=750)g.rect(x+i,b,2.4,9,{fill:tint(l)})}g.rect(x,b,w,9,{color:C.line,width:1})
  const most=Math.max(1,...lines.map(q=>q[1])),t=y+38;let end=-1e9;for(const [l,n] of [...lines].sort((a,c)=>a[0]-c[0])){if(l<from||l>to)continue;const H=(b-t)*Math.max(.05,n/most);g.line(X(l),b,X(l),b-H,{color:tint(l),width:4});if(names&&X(l)-end>30&&n/most>.03){g.text(num(l,0),X(l),b-H-10,{align:'center'});end=X(l)}}
  for(let l=Math.ceil(from/100)*100;l<=to;l+=w<380?100:50)g.text(num(l,0),X(l),b+21,{align:l===from?'left':l===to?'right':'center',color:C.soft});g.text('λ (nm)',x+w,y+9,{align:'right',color:C.soft});return {X,b}}
kit.light={HC,nm,tint,kind,wave,levels,spectrum}
})()
