// What the floating bar can be made of: drawn pens for the pencil case, and the lens of the liquid glass
const dark='#22323c'
const stroke=`stroke="${dark}" stroke-width="1.1" stroke-linejoin="round"`
// Each stands with its tip up in a box of 26 × 58
const things={
  pen:c=>`<g ${stroke}><path fill="${c}" d="M6 19h14v36a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z"/><path fill="#f6e7cf" d="M6 19 11.6 5h2.8L20 19z"/><path fill="${c}" d="M11 6.6 13 1l2 5.6z"/><path fill="#fff" fill-opacity=".38" stroke="none" d="M8.2 20h2.6v36H8.2z"/><path d="M6 25h14" fill="none"/></g>`,
  fountain:c=>`<g ${stroke}><path fill="${c}" d="M6 29h14v26a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z"/><path fill="${dark}" d="M7.6 20h10.8l.9 9H6.7z"/><path fill="#f3c14b" d="M13 1c.8 5.500 5 9.500 5 14.500L16.600 20H9.400L8 15.500C8 10.500 12.200 6.500 13 1z"/><path d="M13 3v8.500" fill="none"/><circle cx="13" cy="13" r="1.300" fill="${dark}" stroke="none"/><path fill="#f3c14b" d="M6 29h14v3H6z"/><path fill="#fff" fill-opacity=".34" stroke="none" d="M8.200 33h2.600v23H8.200z"/></g>`,
  pencil:c=>`<g ${stroke}><path fill="#f4b93a" d="M6 20h14v38H6z"/><path fill="#dd9a1f" stroke="none" d="M15.600 20H19.500v37.500h-3.900z"/><path fill="#fbd779" stroke="none" d="M6.500 20h3.600v37.500H6.500z"/><path fill="#f5dcb4" d="M6 20 13 1l7 19c-1.200-1.300-3.300-1.300-4.600 0-1.300-1.300-3.500-1.300-4.800 0-1.300-1.300-3.400-1.300-4.600 0z"/><path fill="${c}" d="M10.800 7 13 1l2.200 6z"/></g>`,
  marker:c=>`<g ${stroke}><path fill="#fbfcfd" d="M4.500 24h17v31a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3z"/><path fill="#d7dee2" d="M7 14h12l2.500 10h-17z"/><path fill="${c}" d="M9 14V6.500L17 2.500V14z"/><path fill="${c}" d="M4.500 30h17v11h-17z"/><path fill="#fff" fill-opacity=".5" stroke="none" d="M6.600 24.600h2.800v33H6.600z"/></g>`,
  erase:()=>`<g ${stroke}><path fill="#ff9aa6" d="M4 9a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5v13H4z"/><path fill="#4b86d6" d="M4 21h18v34a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z"/><path fill="#fff" stroke="none" d="M4.600 28h16.800v5H4.600z"/><path fill="#fff" fill-opacity=".35" stroke="none" d="M6.500 6.500h2.600V57H6.500z"/></g>`,
  // For a board: a block of wood, with grey felt that is white with chalk where it wipes
  felt:()=>`<g ${stroke}><path fill="#6b7479" d="M2 6.500A2.500 2.500 0 0 1 4.500 4h17A2.500 2.500 0 0 1 24 6.500V22H2z"/><path fill="none" stroke="#eef0ea" stroke-width="2.200" stroke-linecap="round" d="M5 6h16"/><path fill="none" stroke="#fff" stroke-opacity=".22" d="M2.600 12h20.800M2.600 17h20.800"/><path fill="#c98d4f" d="M2 21h22v34a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3z"/><path fill="none" stroke="#a56c34" stroke-width=".9" d="M17 24c1.500 9-1 20 .5 31M20.500 24v31"/><path fill="#fff" fill-opacity=".32" stroke="none" d="M4.600 23.600h2.800V57H4.600z"/></g>`,
  line:()=>`<g ${stroke}><path fill="#ffe08a" d="M5 3h16v55H5z"/><path d="M5 8h7M5 13h4.500M5 18h7M5 23h4.500M5 28h7M5 33h4.500M5 38h7M5 43h4.500M5 48h7M5 53h4.500" fill="none" stroke-width="1"/><circle cx="16.500" cy="9" r="1.900" fill="#fff"/></g>`,
  laser:()=>`<g ${stroke}><path fill="#55626b" d="M7 17h12v38a3 3 0 0 1-3 3h-6a3 3 0 0 1-3-3z"/><path fill="#c7d0d5" d="M8.500 9h9L19 17H7z"/><circle cx="13" cy="6" r="5.500" fill="#ff3b52" fill-opacity=".28" stroke="none"/><circle cx="13" cy="6" r="2.600" fill="#ff3b52" stroke="none"/><rect x="10.500" y="26" width="5" height="8" rx="2.500" fill="#ff5a6d"/><path fill="#fff" fill-opacity=".28" stroke="none" d="M8.800 18h2v39h-2z"/></g>`
}
export const drawn=k=>Object.hasOwn(things,k)
export const thing=(k,color)=>`<span class="thing"><svg viewBox="0 0 26 58" fill="none">${things[k](color)}</svg></span>`
// ---- Liquid glass. A pane is flat in the middle and rounds off towards its rim, so light passes straight through the middle
// and is bent more and more towards the rim. How far follows from the slope of that rounding and the law of refraction:
// `bent[i]` is that for a spot i/256 of the way from the edge to the flat middle, as a part of the most.
const bent=(()=>{
  const n=256,thick=1.15,out=[]
  for(let i=0;i<n;i++){const t=(i+.5)/n,h=(1-(1-t)**4)**.25,a=Math.atan((1-t)**3/h**3*thick);out.push((h*thick+.35)*Math.tan(a-Math.asin(Math.sin(a)/1.5)))}
  // The very edge bends the most, so that the picture turns over there instead of running on
  const top=Math.max(...out),peak=out.indexOf(top);return out.map((d,i)=>i<peak?1:d/top)
})()
// Safari accepts the filter below and draws nothing. There a pane is plain frost, see .nolens in style.css
const plain=/AppleWebKit/.test(navigator.userAgent)&&!/Chrom|Edg|Android/.test(navigator.userAgent)
if(plain)document.documentElement.classList.add('nolens')
// The map says for every pixel where it looks: red to the side, green up or down, and blue how much
// it belongs to the rim, which stays sharp while the middle is a little frosted. It has two spots for each pixel of the
// page, or the bend looks soft on a fine screen.
// Chromium hands the pictures of a filter over again with every frame, half a megabyte for a long bar. But along its straight
// sides a map is the same all the way: so it is made of both ends and a thin slice between them, which is stretched.
const maps=new Map()
function lens(w,h,r,rim,X0,Y0,pw,ph){
  const key=[w,h,r,rim,X0,Y0,pw,ph].join();if(maps.has(key))return maps.get(key)
  const n=2,W=pw*n,H=ph*n,el=Object.assign(document.createElement('canvas'),{width:W,height:H}),c=el.getContext('2d'),im=c.createImageData(W,H)
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const X=(x+.5)/n+X0-w/2,Y=(y+.5)/n+Y0-h/2,a=Math.abs(X)-w/2+r,b=Math.abs(Y)-h/2+r,far=Math.hypot(Math.max(a,0),Math.max(b,0)),d=r-far-Math.min(Math.max(a,b),0)
    let u=0,v=0;if(a>0&&b>0){u=a/far;v=b/far}else if(a>b)u=1;else v=1
    const t=Math.min(1,Math.max(0,d)/rim),k=t<1?bent[t*256|0]:0,i=(y*W+x)*4,s=Math.min(1,(1-t)*1.8)
    im.data[i]=128-127*k*u*Math.sign(X);im.data[i+1]=128-127*k*v*Math.sign(Y);im.data[i+2]=255*s*s*(3-2*s);im.data[i+3]=255
  }
  c.putImageData(im,0,0);const url=el.toDataURL();maps.set(key,url);if(maps.size>72)maps.delete(maps.keys().next().value)
  return url
}
// The filter that looks through the map
export function grind(id,w,h,{radius,rim,bend,frost}){
  if(plain)return
  let f=document.getElementById(id)
  if(!f){
    // One look through the map, one blur, and the two joined
    document.querySelector('#optics').insertAdjacentHTML('beforeend',`<filter id="${id}" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB" x="0" y="0">${'<feImage preserveAspectRatio="none"/>'.repeat(3)}<feMerge result="map"><feMergeNode/><feMergeNode/><feMergeNode/></feMerge>
      <feDisplacementMap in="SourceGraphic" in2="map" xChannelSelector="R" yChannelSelector="G" result="sharp"/>
      <feGaussianBlur in="SourceGraphic" result="soft"/><feColorMatrix in="map" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 1 0 0" result="edge"/><feComposite in="sharp" in2="edge" operator="in" result="ring"/><feMerge><feMergeNode in="soft"/><feMergeNode in="ring"/></feMerge></filter>`)
    f=document.getElementById(id)
  }
  const key=[w,h,radius,rim,bend,frost].join()
  if(f.dataset.lens===key)return
  const put=(el,o)=>{for(const k in o)el.setAttribute(k,o[k])},lying=w>=h,long=lying?w:h,end=Math.min(Math.ceil(Math.max(radius,rim))+2,long>>1)
  put(f,{width:w,height:h})
  // The ends look the same however long the pane is, so a bar that only gets longer needs no new map
  const short=long>2*end?2*end+1:long,nodes=f.querySelectorAll('feMerge:first-of-type feMergeNode')
  f.querySelectorAll('feImage').forEach((m,i)=>{
    const at=[0,end,long-end][i],much=i===1?Math.max(1,long-2*end):end,cut=i===1?1:end,from=[0,end,short-end][i]
    put(m,{result:'m'+i,...lying?{x:at,y:0,width:much,height:h}:{x:0,y:at,width:w,height:much},href:lying?lens(short,h,radius,rim,from,0,cut,h):lens(w,short,radius,rim,0,from,w,cut)});nodes[i].setAttribute('in','m'+i)
  })
  f.querySelector('feDisplacementMap').setAttribute('scale',bend*2)
  f.querySelector('feGaussianBlur').setAttribute('stdDeviation',frost)
  f.dataset.lens=key
}
