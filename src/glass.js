// The liquid glass for WebKit. It accepts an SVG lens as a backdrop-filter and then draws nothing at all, neither the
// bend nor the frost. So there the paper behind a pane is copied into a canvas in it and bent by the graphics card,
// with the same optics as the lens in gear.js. All other browsers use that one, and nothing here runs.
export const plain=/AppleWebKit/.test(navigator.userAgent)&&!/Chrom|Edg|Android/.test(navigator.userAgent)
if(plain)document.documentElement.classList.add('nolens')
const places={lens:'#float .strip',lens2:'#dock',lid0:'#tabs .lid:nth-of-type(1)',lid1:'#tabs .lid:nth-of-type(2)','leaves-glass':'aside'}
const panes=new Map(),$=q=>document.querySelector(q)
const vertex=`#version 300 es
void main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0,1);}`
const fragment=`#version 300 es
precision highp float;
uniform sampler2D scene;uniform vec2 size,place,sheet;uniform float dpr,radius,rim,bend,frost,sat;uniform vec4 tint;out vec4 o;
// How far light is moved where the pane rounds off, t running from the edge (0) to the flat middle (1)
float shift(float t){float e=1.-t,h=pow(1.-e*e*e*e,.25),a=atan(e*e*e/(h*h*h)*1.15);return (h*1.15+.35)*tan(a-asin(sin(a)/1.5));}
// Every pane has its place on one sheet, with a margin of 12 px of what lies around it
vec3 at(vec2 p,float lod){return textureLod(scene,(place+clamp(p,vec2(-11),size+11.)*dpr)/sheet,lod).rgb;}
void main(){
  vec2 p=(vec2(gl_FragCoord.x,sheet.y-gl_FragCoord.y)-place)/dpr,q=p-size/2.,c=abs(q)-size/2.+radius,m=max(c,0.),n;
  float far=length(m),d=radius-far-min(max(c.x,c.y),0.);
  n=c.x>0.&&c.y>0.?c/far:c.x>c.y?vec2(1,0):vec2(0,1);n*=sign(q);
  float t=clamp(d/rim,0.,1.),k=t<1.?shift(max(t,.002))/shift(.002):0.,s=1.-t,edge=s*s*(3.-2.*s);
  vec2 v=-n*k*bend;
  vec3 sharp=vec3(at(p+v*.955,0.).r,at(p+v,0.).g,at(p+v*1.045,0.).b),soft=vec3(0);float sum=0.,lod=max(0.,log2(frost*dpr*.55));
  for(int i=0;i<40;i++){float f=(float(i)+.5)/40.,r=sqrt(f)*2.3,w=exp(-r*r/2.),a=float(i)*2.39996;soft+=w*at(p+r*frost*vec2(cos(a),sin(a)),lod);sum+=w;}
  vec3 x=mix(soft/sum,sharp,edge);
  x=clamp(mix(vec3(dot(x,vec3(.213,.715,.072))),x,sat)*1.03,0.,1.);
  o=vec4(mix(x,tint.rgb,tint.a),1);
}`
let gl=null,at={},scene=null,source=null,until=0,frame=0,stale=false,drawn=-1e9,sharpen=0,coarse=false,moved=-1e9,moving=false,settling=0
function start(){
  if(gl||!source)return !!gl
  const el=document.createElement('canvas'),g=el.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});if(!g)return false
  const program=g.createProgram()
  for(const [type,text] of [[g.VERTEX_SHADER,vertex],[g.FRAGMENT_SHADER,fragment]]){const s=g.createShader(type);g.shaderSource(s,text);g.compileShader(s);g.attachShader(program,s)}
  g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS)){console.error(g.getProgramInfoLog(program));source=null;return false}
  g.useProgram(program);g.bindTexture(g.TEXTURE_2D,g.createTexture())
  for(const [k,v] of [[g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,k,v)
  for(const k of ['size','place','sheet','dpr','radius','rim','bend','frost','sat','tint'])at[k]=g.getUniformLocation(program,k)
  // After a loss everything is made anew
  el.addEventListener('webglcontextlost',()=>{gl=null;stir()});scene=document.createElement('canvas');gl=g;return true
}
// `rgb(…)`, `rgba(…)` and `color(srgb …)` as four numbers from 0 to 1
function shade(text){
  const v=(text.replace('srgb','').match(/[\d.]+(e-?\d+)?/g)||[]).map(Number),k=text.startsWith('color')?1:255
  return v.length<3?[1,1,1,0]:[v[0]/k,v[1]/k,v[2]/k,v[3]??1]
}
function flat(el){el.classList.remove('bent');el.querySelector(':scope>.behind')?.remove()}
// What there is to draw of a pane, or null when it is out of sight or has to be plain frost
function measure(id,lens){
  const el=$(places[id]);if(!el)return null
  const r=el.getBoundingClientRect(),w=el.offsetWidth,h=el.offsetHeight
  if(!w||!h||!r.width)return null
  // Without the look of glass, or with contents that scroll
  const css=getComputedStyle(el)
  if(css.getPropertyValue('--bends').trim()!=='1'||el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1||!start())return flat(el),null
  const dpr=coarse?.75:Math.min(2,devicePixelRatio);return {el,r,lens,dpr,W:Math.round(w*dpr),H:Math.round(h*dpr),tint:shade(css.backgroundColor)}
}
// Handing a picture to the graphics card and back makes everything wait, so all panes go there together on one sheet
function drawAll(){
  let all=[...panes].map(([id,lens])=>measure(id,lens)).filter(Boolean);if(!all.length)return
  // Upright panes stand side by side, the others lie below them
  const pad=12*all[0].dpr;let x=0,y=0,W=0,H=0
  for(const p of all)if(p.H>p.W){p.x=x+pad;p.y=pad;x+=p.W+2*pad;W=Math.max(W,x);H=Math.max(H,p.H+2*pad)}
  y=H;for(const p of all)if(p.H<=p.W){p.x=pad;p.y=y+pad;y+=p.H+2*pad;W=Math.max(W,p.W+2*pad)}
  H=y||H
  if(scene.width!==W||scene.height!==H){scene.width=W;scene.height=H}
  const c=scene.getContext('2d')
  all=all.filter(p=>{
    const {r,x,y,W:w,H:h}=p,k=w/r.width,q=h/r.height
    c.save();c.setTransform(1,0,0,1,0,0);c.beginPath();c.rect(x-pad,y-pad,w+2*pad,h+2*pad);c.clip();c.setTransform(k,0,0,q,x-r.left*k,y-r.top*q)
    const ok=source(c,r,{left:r.left-pad/k,top:r.top-pad/q,right:r.right+pad/k,bottom:r.bottom+pad/q,width:r.width+2*pad/k,height:r.height+2*pad/q});c.restore()
    if(!ok)flat(p.el);return ok
  });if(!all.length)return
  const g=gl,sheet=g.canvas;if(sheet.width!==W||sheet.height!==H){sheet.width=W;sheet.height=H;g.viewport(0,0,W,H)}
  g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,scene);g.generateMipmap(g.TEXTURE_2D);g.enable(g.SCISSOR_TEST);g.uniform2f(at.sheet,W,H)
  for(const {lens:{radius,rim,bend,frost},dpr,x,y,W:w,H:h,tint} of all){
    g.scissor(x,H-y-h,w,h);g.uniform2f(at.size,w/dpr,h/dpr);g.uniform2f(at.place,x,y);g.uniform4fv(at.tint,tint)
    for(const [k,v] of Object.entries({dpr,radius,rim,bend,frost,sat:1.45}))g.uniform1f(at[k],v)
    g.drawArrays(g.TRIANGLES,0,3)
  }
  for(const {el,x,y,W:w,H:h} of all){
    let out=el.querySelector(':scope>.behind')
    if(!out){out=document.createElement('canvas');out.className='behind';out.setAttribute('aria-hidden','true');el.append(out)}
    if(out.width!==w||out.height!==h){out.width=w;out.height=h}
    out.getContext('2d',{alpha:false}).drawImage(sheet,x,y,w,h,0,0,w,h);el.classList.add('bent')
  }
}
// Draw what is behind the panes again, now or with the next frame, and go on for `ms` while things are moving
export function renew(){
  if(moving||!plain||!source||!document.body.classList.contains('simple'))return
  // What the copy costs grows with its size. While it is made again and again, as when the paper moves, a coarse one
  // does, and a sharp one follows as soon as that is over
  const now=performance.now();coarse=now-drawn<70;drawn=now;stale=false;clearTimeout(sharpen);if(coarse)sharpen=setTimeout(stir,110)
  drawAll()
}
export function stir(ms=0){
  if(!plain)return
  stale=true;until=Math.max(until,performance.now()+ms);if(!moving)wake()
}
function wake(){
  frame||=requestAnimationFrame(function next(){const on=performance.now()<until;frame=0;if(stale||on)renew();if(on)frame=requestAnimationFrame(next)})
}
// The paper moved under the panes. Handing the copy to the graphics card is nearly all that a step of the hand costs, so
// from the second step in a row on the panes are plain frost, which the browser keeps up to date by itself. The canvases
// stay in place, only hidden, and the lens is back once the paper has rested. Returns whether the panes are frosted
export function sway(){
  if(!plain)return false
  const now=performance.now(),again=now-moved<70;moved=now
  if(!moving){
    if(!again)return false
    moving=true;clearTimeout(sharpen);cancelAnimationFrame(frame);frame=0;document.documentElement.classList.add('swaying')
  }
  // Later than the redraw after zooming, which is due 90 ms after the last step on a board and 140 ms on a page
  clearTimeout(settling);settling=setTimeout(settle,150);return true
}
// The lens is drawn first and shown in the same frame, so nothing flashes
function settle(){
  moving=false;drawn=-1e9
  try{renew()}catch(e){console.error(e);for(const id of panes.keys()){const el=$(places[id]);if(el)flat(el)}}
  document.documentElement.classList.remove('swaying');if(performance.now()<until)wake()
}
export function pane(id,lens){panes.set(id,lens);stir(600)}
// `paint(c,rect,wide)` draws what lies behind a pane and in the margin round it, or returns false if it cannot
export function behind(paint){source=paint}
