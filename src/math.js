import {dark,tone,paint} from './ground.js'
const operations={
  sin:Math.sin,cos:Math.cos,tan:Math.tan,cot:x=>1/Math.tan(x),
  sinh:Math.sinh,cosh:Math.cosh,tanh:Math.tanh,
  abs:Math.abs,sqrt:Math.sqrt,cbrt:Math.cbrt,exp:Math.exp,
  log:Math.log10,log2:Math.log2,ln:Math.log,
  asin:Math.asin,acos:Math.acos,atan:Math.atan,
  floor:Math.floor,ceil:Math.ceil,round:Math.round,sign:Math.sign
}
const tokens=/\d+(?:\.\d*)?|\.\d+|asin|acos|atan|sinh|cosh|tanh|sin|cos|tan|cot|abs|sqrt|cbrt|exp|log2|log|ln|floor|ceil|round|sign|pi|[xe()+\-*/^]/g
export function parse(raw){
  const s=raw.toLowerCase().replace(/\s+/g,'').replace(/^y=/,'')
    .replaceAll('π','pi').replaceAll('²','^2').replaceAll('³','^3').replaceAll('⁴','^4')
    .replaceAll('√','sqrt').replaceAll('∛','cbrt')
    .replace(/[×·]/g,'*').replaceAll('÷','/').replace(/[−–]/g,'-')
  const tok=s.match(tokens)||[]
  if(!s||tok.length>160||tok.join('')!==s)throw Error('Biểu thức không hợp lệ')
  let i=0
  const err=()=>{throw Error('Kiểm tra dấu ngoặc hoặc toán tử')}
  function expr(min){
    let t=tok[i++],left
    if(t==='('){left=expr(0);if(tok[i++]!==')')err()}
    else if(t==='-'||t==='+'){const a=expr(3);left=x=>t==='-'?-a(x):a(x)}
    else if(t==='x')left=x=>x
    else if(t==='pi'||t==='e')left=()=>t==='pi'?Math.PI:Math.E
    else if(operations[t]){if(tok[i]!=='(')throw Error('Hãy dùng dấu ngoặc, ví dụ sin(x)');const a=expr(4);left=x=>operations[t](a(x))}
    else if(Number.isFinite(+t))left=()=>+t
    else err()
    while(i<tok.length&&tok[i]!==')'){
      let op=tok[i],p={'+':1,'-':1,'*':2,'/':2,'^':3}[op]
      if((p||2)<min)break
      if(p)i++
      else{op='*';p=2}
      const a=left,b=expr(op==='^'?p:p+1)
      left=x=>op==='+'?a(x)+b(x):op==='-'?a(x)-b(x):op==='*'?a(x)*b(x):op==='/'?a(x)/b(x):a(x)**b(x)
    }
    return left
  }
  let f=expr(0)
  if(i!==tok.length)err()
  return f
}
export function curves(s){
  const f=s.split(/[;\n]/).map(x=>x.trim()).filter(Boolean)
  if(!f.length||f.length>4)throw Error('Nhập từ 1 đến 4 hàm số')
  return f.map(t=>[t,parse(t)])
}
export function viewBox(o){
  const r=o.range||6
  const xmin=Number.isFinite(o.xmin)&&Number.isFinite(o.xmax)&&o.xmin<o.xmax?o.xmin:-r
  const xmax=Number.isFinite(o.xmin)&&Number.isFinite(o.xmax)&&o.xmin<o.xmax?o.xmax:r
  if(Number.isFinite(o.ymin)&&Number.isFinite(o.ymax)&&o.ymin<o.ymax)return {xmin,xmax,ymin:o.ymin,ymax:o.ymax}
  const half=(xmax-xmin)*(o.h/o.w)/2
  return {xmin,xmax,ymin:-half,ymax:half}
}
function splitJump(f,x1,y1,x2,y2,span){
  if(!Number.isFinite(y1)||!Number.isFinite(y2))return true
  const dy=Math.abs(y2-y1)
  if(dy<=span*.18)return false
  const xm=(x1+x2)/2,ym=f(xm)
  if(!Number.isFinite(ym))return true
  const lo=Math.min(y1,y2),hi=Math.max(y1,y2)
  if(ym<lo-dy*.25||ym>hi+dy*.25)return true
  if(dy>span*.65){
    const q1=f(x1+(x2-x1)*.25),q3=f(x1+(x2-x1)*.75)
    if(!Number.isFinite(q1)||!Number.isFinite(q3))return true
    if(Math.abs(q1-y1)<dy*.15&&Math.abs(q3-y2)<dy*.15)return true
  }
  return dy>span*6
}
const cleanNum=v=>{
  if(!Number.isFinite(v))return 0
  if(Math.abs(v)<1e-4)return 0
  const near=Math.round(v*100)/100
  return Math.abs(v-near)<5e-4?near:+v.toFixed(2)
}
const fmt=v=>{
  const n=cleanNum(v)
  return (n<0?'−':'')+String(Math.abs(n))
}
function bisect(fn,a,b,span){
  let fa=fn(a),fb=fn(b)
  if(!Number.isFinite(fa)||!Number.isFinite(fb))return null
  if(Math.abs(fa)<1e-12)return a
  if(Math.abs(fb)<1e-12)return b
  if(fa*fb>0)return null
  for(let i=0;i<24;i++){
    const m=(a+b)/2,fm=fn(m)
    if(!Number.isFinite(fm))return null
    if(fa*fm<=0){b=m;fb=fm}else{a=m;fa=fm}
  }
  const m=(a+b)/2,fm=fn(m)
  if(!Number.isFinite(fm)||Math.abs(fm)>span*.02)return null
  const eps=(b-a)*2+1e-7,fl=fn(m-eps),fr=fn(m+eps)
  if(!Number.isFinite(fl)||!Number.isFinite(fr)||Math.abs(fr-fl)>span*.4)return null
  return m
}
function extremum(f,a,b,findMax){
  const phi=(Math.sqrt(5)-1)/2
  let l=a,r=b,c=r-phi*(r-l),d=l+phi*(r-l),fc=f(c),fd=f(d)
  for(let i=0;i<26;i++){
    if(!Number.isFinite(fc)||!Number.isFinite(fd))return null
    if(findMax?fc>fd:fc<fd){r=d;d=c;fd=fc;c=r-phi*(r-l);fc=f(c)}
    else{l=c;c=d;fc=fd;d=l+phi*(r-l);fd=f(d)}
  }
  const x=(l+r)/2,y=f(x)
  return Number.isFinite(y)?[x,y]:null
}
// Does f grow without end on its way to p from the side s? Going ten times closer each time, it then moves on by at
// least about as much as the time before; next to a value it settles on, the steps die away. `w` is the scale.
function escapes(f,p,s,w){
  let last=0,first=0
  for(let k=2;k<=7;k++){
    const y=f(p+s*w*10**-k)
    if(Number.isNaN(y))return false
    // Too large for a number: a wall like that of e^(1/x), unless f was already immense further off
    if(!Number.isFinite(y))return Math.abs(f(p+s*w*10))<1e9
    const d=y-last;last=y
    if(k===3)first=d
    else if(k>3&&(d*first<=0||Math.abs(d)<Math.abs(first)*.6))return false
  }
  return Math.abs(first)>1e-4
}
// The place between a and b where f leaves the sheet: the edge of where it is defined, a change of sign, or the top
function findPole(f,a,b){
  const fa=f(a),fb=f(b),w=b-a,wall=(p,...sides)=>sides.some(s=>escapes(f,p,s,w))?p:null
  if(Number.isNaN(fa)&&Number.isNaN(fb))return null
  if(Number.isNaN(fa)||Number.isNaN(fb)){
    let out=Number.isNaN(fa)?a:b,inn=out===a?b:a;const side=Math.sign(inn-out)
    for(let i=0;i<60;i++){const m=(out+inn)/2;if(Number.isNaN(f(m)))out=m;else inn=m}
    return wall(inn,side)
  }
  if(!Number.isFinite(fa))return wall(a,-1,1)
  if(!Number.isFinite(fb))return wall(b,-1,1)
  let l=a,r=b
  if(fa*fb<0){
    for(let i=0;i<60;i++){const m=(l+r)/2,y=f(m);if(!Number.isFinite(y)||y===0){l=r=m;break}if(y*fa>0)l=m;else r=m}
    return wall((l+r)/2,-1,1)
  }
  const g=(Math.sqrt(5)-1)/2;let c=r-g*(r-l),d=l+g*(r-l),fc=Math.abs(f(c)),fd=Math.abs(f(d))
  for(let i=0;i<64&&Number.isFinite(fc)&&Number.isFinite(fd);i++){
    if(fc>fd){r=d;d=c;fd=fc;c=r-g*(r-l);fc=Math.abs(f(c))}else{l=c;c=d;fc=fd;d=l+g*(r-l);fd=Math.abs(f(d))}
  }
  return wall(!Number.isFinite(fc)?c:!Number.isFinite(fd)?d:(l+r)/2,-1,1)
}
function horizontalAsym(f,ymin,ymax){
  const out=[]
  for(const dir of [1,-1]){
    const a=f(dir*1e4),b=f(dir*2e4),c=f(dir*4e4)
    if(![a,b,c].every(Number.isFinite))continue
    const d1=Math.abs(b-a),d2=Math.abs(c-b)
    if(d2<1e-3&&d1<8e-3&&d2<=d1*.75+1e-6&&c>=ymin&&c<=ymax){
      const v=cleanNum(c)
      if(!out.some(u=>Math.abs(u-v)<1e-2))out.push(v)
    }
  }
  return out
}
export function analyze(list,box){
  const {xmin,xmax,ymin,ymax}=box,xSpan=xmax-xmin,ySpan=ymax-ymin,N=500,dx=xSpan/N
  const pts=[],vAsym=[],hAsym=[]
  const inBox=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&x>=xmin&&x<=xmax&&y>=ymin&&y<=ymax
  const addPt=p=>{
    if(!inBox(p.x,p.y))return
    const dup=pts.find(q=>Math.hypot((q.x-p.x)/xSpan,(q.y-p.y)/ySpan)<.018)
    if(!dup)pts.push(p)
    else if(p.prio>dup.prio)Object.assign(dup,p)
  }
  const samples=list.map(([,f])=>{
    const ys=new Float64Array(N+1)
    for(let i=0;i<=N;i++)ys[i]=f(xmin+i*dx)
    return ys
  })
  list.forEach(([,f],k)=>{
    const ys=samples[k]
    let vCount=0
    if(xmin<=0&&xmax>=0){
      const y0=f(0)
      if(inBox(0,y0))addPt({kind:'yint',x:0,y:y0,curve:k,prio:1})
    }
    // A constant is not the asymptote of itself
    if(!ys.every(y=>y===ys[0]))for(const y of horizontalAsym(f,ymin,ymax)){
      if(!hAsym.some(a=>Math.abs(a.v-y)<ySpan*.015))hAsym.push({v:y,curve:k})
    }
    for(let i=0;i<N;i++){
      const x0=xmin+i*dx,x1=x0+dx,y0=ys[i],y1=ys[i+1]
      const top=Math.max(Math.abs(y0),Math.abs(y1)),jump=splitJump(f,x0,y0,x1,y1,ySpan)
      // Two samples just as far from a pole such as that of 1/x² are level, so look between them too
      if(jump||top>ySpan&&Math.abs(f(x0+dx/2))>top*2){
        if(vCount<16&&!(top<=ySpan*.25)){
          const pole=findPole(f,x0,x1)
          if(pole!==null&&pole>=xmin&&pole<=xmax&&!vAsym.some(a=>Math.abs(a.v-pole)<xSpan*.02)){
            vAsym.push({v:cleanNum(pole),curve:k});vCount++
          }
        }
        continue
      }
      if(y0===0||y0*y1<0){
        const r=bisect(f,x0,x1,ySpan)
        if(r!==null)addPt({kind:'root',x:r,y:0,curve:k,prio:2})
      }
      if(i>0){
        const xm1=x0-dx,ym1=ys[i-1]
        if(!splitJump(f,xm1,ym1,x0,y0,ySpan)){
          const d1=y0-ym1,d2=y1-y0
          if(d1*d2<=0&&d1!==d2&&Math.abs(d1)+Math.abs(d2)>ySpan*1e-6){
            const findMax=d1>0||d2<0
            const ex=extremum(f,xm1,x1,findMax)
            if(ex){
              const [xe,ye]=ex
              // Higher (or lower) than on both sides, however flat the top: one between two samples barely differs
              const off=y=>(findMax?ye-y:y-ye)>1e-13*Math.max(1,Math.abs(ye))
              if(xe>xm1+dx*.05&&xe<x1-dx*.05&&off(f(xe-dx/2))&&off(f(xe+dx/2))&&off(ym1)&&off(y1)){
                const dL=Math.abs(ye-f(xe-dx*.02)),dR=Math.abs(ye-f(xe+dx*.02))
                if(dL<ySpan*.05&&dR<ySpan*.05){
                  if(Math.abs(ye)<ySpan*5e-4)addPt({kind:'root',x:xe,y:0,curve:k,prio:3})
                  addPt({kind:findMax?'max':'min',x:xe,y:ye,curve:k,prio:3})
                }
              }
            }
          }
        }
      }
    }
  })
  for(let a=0;a<list.length;a++)for(let b=a+1;b<list.length;b++){
    const fa=list[a][1],fb=list[b][1],ya=samples[a],yb=samples[b],g=x=>fa(x)-fb(x)
    for(let i=0;i<N;i++){
      const x0=xmin+i*dx,x1=x0+dx
      if(splitJump(fa,x0,ya[i],x1,ya[i+1],ySpan)||splitJump(fb,x0,yb[i],x1,yb[i+1],ySpan))continue
      const g0=ya[i]-yb[i],g1=ya[i+1]-yb[i+1]
      if(g0===0||g0*g1<0){
        const r=bisect(g,x0,x1,ySpan)
        if(r!==null){const y=fa(r);if(inBox(r,y))addPt({kind:'meet',x:r,y,curve:-1,prio:4})}
      }else if(i>0){
        const gm1=ya[i-1]-yb[i-1]
        if(Math.abs(g0)<ySpan*.02&&Math.abs(g0)<=Math.abs(gm1)&&Math.abs(g0)<=Math.abs(g1)){
          const ex=extremum(x=>Math.abs(g(x)),x0-dx,x1,false)
          if(ex&&ex[1]<ySpan*5e-4){const y=fa(ex[0]);if(inBox(ex[0],y))addPt({kind:'meet',x:ex[0],y,curve:-1,prio:4})}
        }
      }
    }
  }
  pts.sort((a,b)=>b.prio-a.prio||a.x-b.x)
  return {points:pts.slice(0,14),vAsym,hAsym}
}
export function graph(c,o){
  const {w,h}=o,box=viewBox(o),{xmin,xmax,ymin,ymax}=box
  const ux=w/(xmax-xmin),uy=h/(ymax-ymin),X=x=>(x-xmin)*ux,Y=y=>(ymax-y)*uy
  const ox=X(0),oy=Y(0),clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
  const pickStep=u=>[.05,.1,.2,.5,1,2,5,10,20,50,100,200,500].find(s=>s*u>=32)||500
  const stepX=pickStep(ux),stepY=pickStep(uy)
  c.save();c.beginPath();c.rect(0,0,w,h);c.clip()
  const night=dark(),rule=night?'rgba(255,255,255,.17)':'#dce5eb',axis=tone('#334155')
  c.fillStyle=night?'rgba(0,0,0,.14)':'rgba(255,255,255,.85)';c.fillRect(0,0,w,h)
  function line(a,b,d,e,color,width=1){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.stroke()}
  c.font='13px "Segoe UI",system-ui,sans-serif';c.fillStyle=night?'#cfd8d2':'#53637b'
  const axY=clamp(oy,18,h-22),axX=clamp(ox,24,w-14)
  c.textAlign='center'
  for(let i=Math.ceil(xmin/stepX);i<=Math.floor(xmax/stepX);i++){
    const v=+(i*stepX).toFixed(4),x=X(v)
    line(x,0,x,h,i?rule:axis,i?1:1.3)
    if(i&&x>16&&x<w-16)c.fillText(fmt(v),x,axY+16)
  }
  c.textAlign='right'
  for(let i=Math.ceil(ymin/stepY);i<=Math.floor(ymax/stepY);i++){
    const v=+(i*stepY).toFixed(4),y=Y(v)
    line(0,y,w,y,i?rule:axis,i?1:1.3)
    if(i&&y>28&&y<h-10)c.fillText(fmt(v),axX-6,y+4)
  }
  c.textAlign='center'
  if(oy>=0&&oy<=h)c.fillText('x',w-9,axY-8)
  if(ox>=0&&ox<=w)c.fillText('y',axX+12,14)
  if(ox>14&&ox<w-14&&oy>14&&oy<h-14)c.fillText('O',ox-10,oy+15)
  const list=curves(o.expr),palette=[o.color,'#e05250','#079c7b','#9054c5'].map(col=>paint(c,col))
  const info=o.details?analyze(list,box):null
  if(info){
    c.save();c.setLineDash([6,5]);c.lineWidth=1.4;c.font='12px "Segoe UI",system-ui,sans-serif'
    for(const a of info.vAsym){
      const x=X(a.v),col=palette[a.curve]
      c.strokeStyle=col;c.globalAlpha=.55;c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke()
      c.globalAlpha=.85;c.fillStyle=col;c.textAlign=x>w-56?'right':'left';c.fillText('x = '+fmt(a.v),x+(x>w-56?-5:5),h-8)
    }
    for(const a of info.hAsym){
      const y=Y(a.v),col=palette[a.curve]
      c.strokeStyle=col;c.globalAlpha=.55;c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke()
      c.globalAlpha=.85;c.fillStyle=col;c.textAlign='right';c.fillText('y = '+fmt(a.v),w-8,y<40?y+14:y-5)
    }
    c.restore()
  }
  const N=1200,ySpan=ymax-ymin
  let off=10
  list.forEach(([name,f],k)=>{
    const color=palette[k]
    c.strokeStyle=c.fillStyle=color;c.lineWidth=2.6;c.beginPath()
    let px=NaN,py=NaN,open=false
    for(let i=0;i<=N;i++){
      const xv=xmin+(xmax-xmin)*i/N,yv=f(xv),x=X(xv),y=Y(yv)
      if(Number.isFinite(yv)&&Math.abs(y-h/2)<h*4){
        if(open&&!splitJump(f,px,py,xv,yv,ySpan))c.lineTo(x,y)
        else c.moveTo(x,y)
        open=true
      }else open=false
      px=xv;py=yv
    }
    c.stroke();c.textAlign='left';c.font='600 15px "Segoe UI",system-ui,sans-serif'
    const label=name.startsWith('y')?name:'y = '+name
    c.fillText(label,off,22);off+=c.measureText(label).width+20
  })
  if(info&&info.points.length){
    const placed=[],pillBg=night?'rgba(18,32,27,.86)':'rgba(255,255,255,.9)',ring=night?'#182d26':'#ffffff'
    c.font='600 12px "Segoe UI",system-ui,sans-serif';c.textBaseline='middle'
    for(const p of info.points){
      const px=X(p.x),py=Y(p.y),col=p.curve<0?paint(c,'#d95334'):palette[p.curve]
      c.beginPath();c.arc(px,py,4.4,0,Math.PI*2);c.fillStyle=col;c.fill()
      c.lineWidth=1.8;c.strokeStyle=ring;c.stroke()
      const text=`(${fmt(p.x)}; ${fmt(p.y)})`,tw=c.measureText(text).width+10,th=18
      const tries=[[px+8,py-16],[px+8,py+16],[px-tw-8,py-16],[px-tw-8,py+16]]
      const spot=tries.find(([lx,ly])=>lx>4&&lx+tw<w-4&&ly-th/2>26&&ly+th/2<h-4&&!placed.some(b=>lx<b[2]&&lx+tw>b[0]&&ly-th/2<b[3]&&ly+th/2>b[1]))
      if(spot){
        const [lx,ly]=spot;placed.push([lx-2,ly-th/2-2,lx+tw+2,ly+th/2+2])
        c.fillStyle=pillBg;c.beginPath();c.roundRect(lx,ly-th/2,tw,th,5);c.fill()
        c.fillStyle=col;c.textAlign='left';c.fillText(text,lx+5,ly+.5)
      }
    }
  }
  c.restore()
}
