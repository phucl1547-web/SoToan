// What of the ink may be tidied by itself: it is sorted into words, formulas, drawings and what is not sure, and only words
// are given to beautify.js. Nothing here knows letters, only sizes, places and shapes, so in doubt all of it stays as it is.
// A stroke marked `fixed` is there already: it counts when the others are judged, but is never changed.
import {lean,level as shared,lines,manner,moves,place,plainly,smooth} from './straighten.js'

// How far each level goes: 1 is all the way to the line, the height and the gaps of the word. `slant` is a part of that, and the way the words beside it lean
export const levels={
  light:  {amount:.8,smooth:true, baseline:false,size:false,slant:0,  spacing:false},
  natural:{amount:.7,smooth:true, baseline:true, size:true, slant:1, spacing:false},
  strong: {amount:1, smooth:true, baseline:true, size:true, slant:1, spacing:true}}

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),only={baseline:false,size:false,slant:0,spacing:false}

function quantile(values,f=.5){
  if(!values.length)return 0
  const s=values.slice().sort((a,b)=>a-b)
  const n=(s.length-1)*f,i=Math.floor(n)
  return s[i]+(s[Math.ceil(n)]-s[i])*(n-i)
}

function makeDSU(n){
  const parent=Array.from({length:n},(_,i)=>i)
  const find=x=>{while(parent[x]!==x)x=parent[x]=parent[parent[x]];return x}
  const unite=(a,b)=>{a=find(a);b=find(b);if(a!==b)parent[b]=a}
  return {find,unite}
}

// Estimate typical letter height from boxes, ignoring tiny dots, flat bars and giant frames.
function estimateH(boxes){
  const hs=[]
  for(const b of boxes){
    const h=b.b-b.t,w=b.r-b.l
    if(h>0&&w<=h*5.5)hs.push(h)
  }
  if(!hs.length){
    const spans=boxes.map(b=>Math.max(b.r-b.l,b.b-b.t)).filter(v=>v>0)
    return spans.length?quantile(spans,.5):0
  }
  const ref=quantile(hs,.75)
  const mid=hs.filter(v=>v>=.35*ref&&v<=2.5*ref)
  return quantile(mid.length?mid:hs,.5)
}

function validStroke(s){
  if(!s||typeof s!=='object'||s.inkSource&&!s.fixed)return false
  if(('kind' in s&&s.kind!=='stroke')||s.line||s.marker||s.tip||s.dash)return false
  if(!Array.isArray(s.pts)||!s.pts.length)return false
  for(const p of s.pts){
    if(!Array.isArray(p)||p.length!==3)return false
    if(!Number.isFinite(p[0])||!Number.isFinite(p[1])||!Number.isFinite(p[2]))return false
  }
  return true
}

function boxOf(pts){
  let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity
  for(const [x,y] of pts){
    if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y
  }
  return {l,t,r,b,w:r-l,h:b-t,cx:(l+r)/2,cy:(t+b)/2}
}

function unionBox(list){
  let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity
  for(const s of list){
    if(s.l<l)l=s.l;if(s.r>r)r=s.r;if(s.t<t)t=s.t;if(s.b>b)b=s.b
  }
  return {l,t,r,b,w:r-l,h:b-t,cx:(l+r)/2,cy:(t+b)/2}
}

// Signed perpendicular offset of point (px,py) from directed line a->b.
function signedDev(px,py,ax,ay,bx,by,len){
  return ((px-ax)*(by-ay)-(py-ay)*(bx-ax))/len
}

function pointSegDist(px,py,ax,ay,bx,by){
  const dx=bx-ax,dy=by-ay,d2=dx*dx+dy*dy
  if(!d2)return Math.hypot(px-ax,py-ay)
  const u=clamp(((px-ax)*dx+(py-ay)*dy)/d2,0,1)
  return Math.hypot(px-(ax+u*dx),py-(ay+u*dy))
}

function segsNear(a0,a1,b0,b1,pad){
  const d1=pointSegDist(a0[0],a0[1],b0[0],b0[1],b1[0],b1[1])
  const d2=pointSegDist(a1[0],a1[1],b0[0],b0[1],b1[0],b1[1])
  const d3=pointSegDist(b0[0],b0[1],a0[0],a0[1],a1[0],a1[1])
  const d4=pointSegDist(b1[0],b1[1],a0[0],a0[1],a1[0],a1[1])
  if(Math.min(d1,d2,d3,d4)<=pad)return true
  const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])
  const c1=cross(a0,a1,b0),c2=cross(a0,a1,b1),c3=cross(b0,b1,a0),c4=cross(b0,b1,a1)
  return ((c1>0&&c2<0)||(c1<0&&c2>0))&&((c3>0&&c4<0)||(c3<0&&c4>0))
}

// Extract scale-invariant geometry in one linear pass over each stroke's points.
function extractFeatures(strokes){
  return strokes.map((s,id)=>{
    if(!validStroke(s))return {id,valid:false}
    const pts=s.pts,n=pts.length
    const box=boxOf(pts)
    const span=Math.max(box.w,box.h)
    const p0=pts[0],p1=pts[n-1]
    const chord=Math.hypot(p1[0]-p0[0],p1[1]-p0[1])
    let rawLen=0
    for(let i=1;i<n;i++)rawLen+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1])
    // Coarse polyline smooths out pen jitter and repeated points in O(n).
    const step=span>0?Math.max(span*.11,rawLen/48):0
    const coarse=[p0]
    let last=p0
    if(step>0){
      for(let i=1;i<n-1;i++){
        if(Math.hypot(pts[i][0]-last[0],pts[i][1]-last[1])>=step){
          coarse.push(pts[i]);last=pts[i]
        }
      }
    }
    if(n>1&&Math.hypot(p1[0]-last[0],p1[1]-last[1])>0)coarse.push(p1)
    let coarseLen=0,totalTurn=0,reversals=0
    const corners=[]
    for(let i=1;i<coarse.length;i++){
      coarseLen+=Math.hypot(coarse[i][0]-coarse[i-1][0],coarse[i][1]-coarse[i-1][1])
    }
    for(let i=1;i<coarse.length-1;i++){
      const ux=coarse[i][0]-coarse[i-1][0],uy=coarse[i][1]-coarse[i-1][1]
      const vx=coarse[i+1][0]-coarse[i][0],vy=coarse[i+1][1]-coarse[i][1]
      const lu=Math.hypot(ux,uy),lv=Math.hypot(vx,vy)
      if(!lu||!lv)continue
      const c=clamp((ux*vx+uy*vy)/(lu*lv),-1,1)
      const ang=Math.acos(c)
      totalTurn+=ang
      if(c<-.35)reversals++
      if(ang>.95)corners.push(i)
    }
    let devMin=0,devMax=0,maxDev=0,peakIdx=0
    if(chord>0){
      for(let i=0;i<coarse.length;i++){
        const d=signedDev(coarse[i][0],coarse[i][1],p0[0],p0[1],p1[0],p1[1],chord)
        if(d<devMin)devMin=d
        if(d>devMax)devMax=d
        if(Math.abs(d)>maxDev){maxDev=Math.abs(d);peakIdx=i}
      }
    }
    const isStraight=span>0&&chord>=.84*span&&maxDev<=.11*chord&&coarseLen<=1.18*chord
    const dx=Math.abs(p1[0]-p0[0]),dy=Math.abs(p1[1]-p0[1])
    const isHoriz=isStraight&&dy<=.28*dx
    const isVert=isStraight&&dx<=.32*dy
    const isDiag=isStraight&&!isHoriz&&!isVert
    const isClosed=span>0&&coarseLen>=2.2*span&&chord<=.28*coarseLen
    const isScribble=span>0&&((coarseLen/span>6&&totalTurn>14)||(reversals>=6&&coarseLen/span>3.6))
    return {
      id,valid:true,fixed:!!s.fixed,pts,n,...box,span,p0,p1,chord,rawLen,coarse,coarseLen,
      totalTurn,reversals,corners,devMin,devMax,maxDev,peakIdx,
      isStraight,isHoriz,isVert,isDiag,isClosed,isScribble,
      from:Number.isFinite(s.from)?s.from:NaN,
      to:Number.isFinite(s.to)?s.to:NaN
    }
  })
}

function armMaxDev(coarse,a,b){
  const p=coarse[a],q=coarse[b],len=Math.hypot(q[0]-p[0],q[1]-p[1])
  if(!len)return Infinity
  let m=0
  for(let i=a+1;i<b;i++){
    const d=Math.abs(signedDev(coarse[i][0],coarse[i][1],p[0],p[1],q[0],q[1],len))
    if(d>m)m=d
  }
  return m/len
}

// The arms of a k look like <, but they hang on its stem
const onStem=(f,all,H)=>all.some(s=>s!==f&&s.h>=1.25*f.h&&s.h>=1.2*H&&s.w<=.3*s.h&&Math.abs(f.l-s.cx)<=.17*H&&f.t>=s.t+.12*H&&f.t<=s.b-.3*H&&Math.abs(f.b-s.b)<=.35*H)

function isAngleSign(f,H){
  if(f.isStraight||f.h<.38*H||f.w<.28*H)return false
  const ratio=f.w/f.h
  if(ratio<.35||ratio>1.8)return false
  if(Math.abs(f.p0[0]-f.p1[0])>.35*f.h||Math.abs(f.p0[1]-f.p1[1])<.65*f.h)return false
  const m=f.peakIdx,c=f.coarse
  if(m<=0||m>=c.length-1)return false
  const vm=c[m]
  const vy=(vm[1]-f.t)/f.h
  if(vy<.25||vy>.75)return false
  if(vm[0]>f.l+.18*f.w&&vm[0]<f.r-.18*f.w)return false
  if(armMaxDev(c,0,m)>.16||armMaxDev(c,m,c.length-1)>.16)return false
  const ux=f.p0[0]-vm[0],uy=f.p0[1]-vm[1],vx=f.p1[0]-vm[0],vy2=f.p1[1]-vm[1]
  const lu=Math.hypot(ux,uy),lv=Math.hypot(vx,vy2)
  if(!lu||!lv)return false
  const cos=clamp((ux*vx+uy*vy2)/(lu*lv),-1,1)
  return cos>-.42&&cos<.94
}

// Returns '(', ')' or '' for tall narrow bowed brackets (including [ ] { }).
function bracketSide(f,H){
  if(f.isStraight||f.h<1.05*H)return ''
  const ratio=f.w/f.h
  // One bow and nothing else: a y or the right half of a B is far longer than it is high
  if(ratio<.10||ratio>.46||f.coarseLen>1.14*f.h*(1+2.7*ratio*ratio))return ''
  if(Math.abs(f.p0[1]-f.p1[1])<.78*f.h)return ''
  if(Math.abs(f.p0[0]-f.p1[0])>.38*f.h||Math.abs(f.p0[0]-f.p1[0])>.85*f.w)return ''
  const c=f.coarse,vm=c[f.peakIdx]
  if(!vm)return ''
  const vy=(vm[1]-f.t)/f.h
  if(vy<.20||vy>.80)return ''
  const oneSide=(f.devMax>=.10*f.h&&-f.devMin<=.09*f.h)||(-f.devMin>=.10*f.h&&f.devMax<=.09*f.h)
  if(!oneSide)return ''
  const midX=(f.p0[0]+f.p1[0])/2
  return vm[0]<midX?'(':')'
}

function isTick(f,H){
  if(f.isStraight||f.h<.70*H||f.w<.60*H)return false
  const c=f.coarse
  let bIdx=0
  for(let i=1;i<c.length;i++)if(c[i][1]>c[bIdx][1])bIdx=i
  if(bIdx<=0||bIdx>=c.length-1)return false
  const vb=c[bIdx]
  if(!(f.p0[0]<vb[0]&&vb[0]<f.p1[0]))return false
  if(vb[1]-f.p0[1]<.20*f.h||f.p0[1]-f.p1[1]<.35*f.h)return false
  if(f.p1[1]>f.t+.14*f.h)return false
  return armMaxDev(c,0,bIdx)<=.18&&armMaxDev(c,bIdx,c.length-1)<=.18
}

function isRoot(f,H){
  if(f.isStraight||f.h<.90*H||f.w<.85*H)return false
  const c=f.coarse
  let bIdx=-1,bY=-Infinity
  for(let i=0;i<c.length;i++){
    if(c[i][0]<=f.l+.60*f.w&&c[i][1]>bY){bY=c[i][1];bIdx=i}
  }
  if(bIdx<0||bY<f.b-.16*f.h)return false
  let tIdx=-1,tY=Infinity
  for(let i=bIdx+1;i<c.length;i++){
    if(c[i][1]<tY){tY=c[i][1];tIdx=i}
  }
  if(tIdx<0||tY>f.t+.18*f.h)return false
  const vb=c[bIdx],vt=c[tIdx]
  if(vt[0]-vb[0]<.08*f.h)return false
  if(f.p1[0]-vt[0]<.35*f.h)return false
  for(let i=tIdx;i<c.length;i++){
    if(c[i][1]>f.t+.38*f.h)return false
  }
  return true
}

function isIntegral(f,H){
  if(f.isStraight||f.h<1.75*H||f.w>.55*f.h||f.w<.12*f.h)return false
  if(Math.abs(f.p0[1]-f.p1[1])<.78*f.h||f.coarseLen>1.5*f.h)return false
  return f.devMax>=.06*f.h&&-f.devMin>=.06*f.h
}

function isSigma(f,H){
  if(f.isStraight||f.h<1.10*H||f.w<.50*H||f.corners.length<3)return false
  const topR=f.p0[1]<=f.t+.25*f.h&&f.p0[0]>=f.cx
  const botR=f.p1[1]>=f.b-.25*f.h&&f.p1[0]>=f.cx
  if(!(topR&&botR))return false
  let hasLeftTop=false,hasMidR=false,hasLeftBot=false
  for(const idx of f.corners){
    const pt=f.coarse[idx],ry=(pt[1]-f.t)/f.h
    if(ry<.30&&pt[0]<=f.l+.25*f.w)hasLeftTop=true
    else if(ry>=.30&&ry<=.70&&pt[0]>=f.cx-.10*f.w)hasMidR=true
    else if(ry>.70&&pt[0]<=f.l+.25*f.w)hasLeftBot=true
  }
  return hasLeftTop&&hasMidR&&hasLeftBot
}

function isClosedPoly(f,H){
  if(!f.isClosed||f.span<1.25*H||Math.min(f.w,f.h)<1.05*H||f.corners.length<3||f.corners.length>6)return false
  const c=f.coarse,pts=[0,...f.corners,c.length-1]
  let straightSides=0
  for(let i=0;i<pts.length-1;i++){
    if(pts[i+1]-pts[i]<=1||armMaxDev(c,pts[i],pts[i+1])<=.16)straightSides++
  }
  return straightSides>=3
}

// Check if a horizontal bar is the top bar of a capital T.
function isCapitalTBar(bar,all,H){
  if(bar.w>1.5*H)return false
  for(const s of all){
    if(s.id===bar.id||!s.isVert)continue
    if(s.h<.85*bar.w||s.h>2.2*H)continue
    const cxOk=Math.abs(s.cx-bar.cx)<=.35*bar.w
    const topOk=Math.abs(s.t-bar.cy)<=.25*H
    if(cxOk&&topOk)return true
  }
  return false
}

// Check if a horizontal bar crosses the interior of a vertical or curved stem (t, f, đ, Đ, H, A, E, F).
function crossesStem(bar,all,H){
  if(bar.w>1.45*H)return false
  for(const s of all){
    if(s.id===bar.id||s.h<.55*H||s.isHoriz)continue
    if(bar.l<=s.r+.08*H&&bar.r>=s.l-.08*H&&bar.cy>=s.t+.10*s.h&&bar.cy<=s.b-.10*s.h)return true
  }
  return false
}

// Detect structures that bind or enclose strokes before word grouping:
// boxes/polygons, tables/axes/arrows, fractions, underlines/long bars, and roots.
function detectStructures(valid,H0){
  const locked=new Map() // id -> {group, kind, why}
  let nextGroup=1
  const lockSet=(ids,kind,why)=>{
    const g=nextGroup++
    for(const id of ids)if(!locked.has(id))locked.set(id,{group:g,kind,why})
  }
  const byId=new Map(valid.map(f=>[f.id,f]))

  // 1. Single-stroke closed polygons / enclosing frames (boxes around words).
  for(const f of valid){
    if(locked.has(f.id))continue
    const enclosed=valid.filter(o=>o.id!==f.id&&!locked.has(o.id)&&
      o.cx>=f.l&&o.cx<=f.r&&o.cy>=f.t&&o.cy<=f.b)
    if(isClosedPoly(f,H0)||(f.isClosed&&enclosed.length>0&&f.w>=1.25*H0&&f.h>=1.1*H0)){
      const ids=[f.id,...enclosed.map(o=>o.id)]
      lockSet(ids,'drawing',enclosed.length?'box':'polygon')
    }
  }

  // 2. Multi-stroke closed polygons (e.g. 4-stroke rectangle or 3-stroke triangle).
  const straights=valid.filter(f=>!locked.has(f.id)&&f.isStraight&&f.span>=.6*H0)
  const adj=new Map(straights.map(f=>[f.id,[]]))
  for(let i=0;i<straights.length;i++){
    const a=straights[i]
    for(let j=i+1;j<straights.length;j++){
      const b=straights[j]
      const tol=.26*Math.max(a.span,b.span)
      const endDist=Math.min(
        Math.hypot(a.p0[0]-b.p0[0],a.p0[1]-b.p0[1]),
        Math.hypot(a.p0[0]-b.p1[0],a.p0[1]-b.p1[1]),
        Math.hypot(a.p1[0]-b.p0[0],a.p1[1]-b.p0[1]),
        Math.hypot(a.p1[0]-b.p1[0],a.p1[1]-b.p1[1])
      )
      // Require distinct directions so collinear bars don't form a fake cycle.
      if(endDist<=tol&&(a.isHoriz!==b.isHoriz||a.isVert!==b.isVert||a.isDiag||b.isDiag)){
        adj.get(a.id).push(b.id);adj.get(b.id).push(a.id)
      }
    }
  }
  const findCycle=(start)=>{
    // Track visited per path (not globally) so 4-cycles are never blocked by depth-1 branches.
    const stack=[[start,[start]]]
    let steps=0
    while(stack.length&&steps++<200){
      const [u,path]=stack.pop()
      for(const v of adj.get(u)||[]){
        if(v===start&&path.length>=3&&path.length<=4)return path
        if(path.length<4&&!path.includes(v))stack.push([v,[...path,v]])
      }
    }
    return null
  }
  for(const f of straights){
    if(locked.has(f.id))continue
    const cyc=findCycle(f.id)
    if(!cyc||cyc.some(id=>locked.has(id)))continue
    const members=cyc.map(id=>byId.get(id))
    const box=unionBox(members)
    if(box.w<.8*H0||box.h<.8*H0)continue
    // Exclude capital letters like A, H, E, F (a closed cycle needs endpoints at all corners).
    const hasHoriz=members.some(m=>m.isHoriz),hasVert=members.some(m=>m.isVert)
    const isRect=cyc.length===4&&members.filter(m=>m.isHoriz).length===2&&members.filter(m=>m.isVert).length===2
    const isTri=cyc.length===3&&box.w>=1.1*H0&&box.h>=1.1*H0
    if(isRect||isTri||(hasHoriz&&hasVert&&box.w>=1.5*H0&&box.h>=1.2*H0)){
      const pad=.10*H0
      const enclosed=valid.filter(o=>!locked.has(o.id)&&!cyc.includes(o.id)&&
        o.cx>=box.l-pad&&o.cx<=box.r+pad&&o.cy>=box.t-pad&&o.cy<=box.b+pad)
      lockSet([...cyc,...enclosed.map(o=>o.id)],'drawing',enclosed.length?'box':'polygon')
    }
  }

  // 3. Tables & axes: intersecting long straight lines.
  const longs=valid.filter(f=>!locked.has(f.id)&&f.isStraight&&(
    (f.isHoriz&&f.w>=1.9*H0)||(f.isVert&&f.h>=2.1*H0)||(f.isDiag&&f.span>=2.4*H0)))
  if(longs.length){
    const dsu=makeDSU(longs.length)
    for(let i=0;i<longs.length;i++){
      for(let j=i+1;j<longs.length;j++){
        if(segsNear(longs[i].p0,longs[i].p1,longs[j].p0,longs[j].p1,.28*H0)){
          dsu.unite(i,j)
        }
      }
    }
    const groups=new Map()
    for(let i=0;i<longs.length;i++){
      const r=dsu.find(i)
      if(!groups.has(r))groups.set(r,[])
      groups.get(r).push(longs[i])
    }
    for(const lines of groups.values()){
      const hasH=lines.some(l=>l.isHoriz),hasV=lines.some(l=>l.isVert)
      if(!hasH||!hasV)continue
      const ids=new Set(lines.map(l=>l.id))
      const box=unionBox(lines)
      const isTable=lines.length>=3
      for(const o of valid){
        if(locked.has(o.id)||ids.has(o.id))continue
        if(isTable&&o.cx>=box.l-.2*H0&&o.cx<=box.r+.2*H0&&o.cy>=box.t-.2*H0&&o.cy<=box.b+.2*H0){
          ids.add(o.id);continue
        }
        // Ticks, arrowheads and axis labels touching or near the axes.
        for(const ln of lines){
          const vm=o.coarse[o.peakIdx]
          if(segsNear(o.p0,o.p1,ln.p0,ln.p1,.35*H0)||
            (vm&&pointSegDist(vm[0],vm[1],ln.p0[0],ln.p0[1],ln.p1[0],ln.p1[1])<=.35*H0)||
            (o.span<=1.5*H0&&pointSegDist(o.cx,o.cy,ln.p0[0],ln.p0[1],ln.p1[0],ln.p1[1])<=.55*H0)){
            ids.add(o.id);break
          }
        }
      }
      lockSet([...ids],'drawing',isTable?'table':'axes')
    }
  }

  // 4. Arrows & single-axis lines with arrowheads or ticks.
  const arrowShafts=valid.filter(f=>!locked.has(f.id)&&f.isStraight&&f.span>=1.1*H0)
  for(const shaft of arrowShafts){
    if(locked.has(shaft.id))continue
    const tipTol=Math.max(.32*H0,.12*shaft.span)
    const tipNear=(pt,end)=>Math.hypot(pt[0]-end[0],pt[1]-end[1])<=tipTol
    const maxHead=Math.min(.48*shaft.span,1.65*H0)
    const maxTick=Math.min(.35*shaft.span,1.25*H0)
    const sdx=shaft.p1[0]-shaft.p0[0],sdy=shaft.p1[1]-shaft.p0[1],sl=Math.hypot(sdx,sdy)||1
    const ux=sdx/sl,uy=sdy/sl
    const headIds=[]
    for(const end of [shaft.p0,shaft.p1]){
      // Single V-shaped arrowhead touching shaft endpoint.
      for(const o of valid){
        if(o.id===shaft.id||locked.has(o.id))continue
        if(o.span<.14*H0||o.span>maxHead||o.isStraight)continue
        const vm=o.coarse[o.peakIdx]
        if(vm&&tipNear(vm,end)&&o.corners.length>=1&&o.corners.length<=2){
          headIds.push(o.id)
        }
      }
      // Two short angled barbs meeting at the shaft endpoint.
      const barbs=[]
      for(const o of valid){
        if(o.id===shaft.id||locked.has(o.id)||!o.isStraight)continue
        if(o.span<.12*H0||o.span>maxHead)continue
        if(!tipNear(o.p0,end)&&!tipNear(o.p1,end))continue
        const bdx=o.p1[0]-o.p0[0],bdy=o.p1[1]-o.p0[1],bl=Math.hypot(bdx,bdy)||1
        const c=Math.abs((bdx*ux+bdy*uy)/bl)
        if(c>=.22&&c<=.96)barbs.push(o.id)
      }
      if(barbs.length>=2)headIds.push(...barbs)
    }
    // Perpendicular ticks crossing a long shaft.
    const ticks=[]
    if(shaft.span>=1.8*H0){
      for(const o of valid){
        if(o.id===shaft.id||locked.has(o.id)||!o.isStraight)continue
        if(o.span>maxTick)continue
        const bdx=o.p1[0]-o.p0[0],bdy=o.p1[1]-o.p0[1],bl=Math.hypot(bdx,bdy)||1
        const c=Math.abs((bdx*ux+bdy*uy)/bl)
        if(c<=.35&&segsNear(o.p0,o.p1,shaft.p0,shaft.p1,.12*H0))ticks.push(o.id)
      }
    }
    if(headIds.length||ticks.length>=2){
      lockSet([shaft.id,...headIds,...ticks],'drawing',ticks.length?'axis':'arrow')
    }
  }

  // 5. Fractions: horizontal bar with strokes both above and below it.
  const horizBars=valid.filter(f=>!locked.has(f.id)&&f.isHoriz&&f.w>=.70*H0)
    .sort((a,b)=>b.w-a.w)
  for(const bar of horizBars){
    if(locked.has(bar.id)||crossesStem(bar,valid,H0))continue
    const padX=.25*H0,maxV=1.05*H0
    const above=[],below=[]
    for(const o of valid){
      if(o.id===bar.id||locked.has(o.id))continue
      if(o.r<bar.l-padX||o.l>bar.r+padX)continue
      if(o.cy<bar.t&&o.b<=bar.t+.15*H0&&bar.t-o.b<=maxV)above.push(o)
      else if(o.cy>bar.b&&o.t>=bar.b-.15*H0&&o.t-bar.b<=maxV)below.push(o)
    }
    if(above.length&&below.length){
      // Pull marks and tightly attached strokes of numerator & denominator into the fraction.
      const fracSet=new Set([bar.id,...above.map(o=>o.id),...below.map(o=>o.id)])
      let changed=true
      while(changed){
        changed=false
        for(const o of valid){
          if(locked.has(o.id)||fracSet.has(o.id))continue
          if(o.r<bar.l-.5*H0||o.l>bar.r+.5*H0)continue
          for(const id of fracSet){
            if(id===bar.id)continue
            const m=byId.get(id)
            const hGap=Math.max(0,o.l-m.r,m.l-o.r)
            const vGap=Math.max(0,o.t-m.b,m.t-o.b)
            if(hGap<=.42*H0&&vGap<=.65*H0){fracSet.add(o.id);changed=true;break}
          }
        }
      }
      lockSet([...fracSet],'formula','fraction')
    }
  }

  // 6. Underlines and standalone long horizontal bars.
  for(const bar of horizBars){
    if(locked.has(bar.id)||bar.w<1.35*H0)continue
    if(isCapitalTBar(bar,valid,H0))continue
    if(crossesStem(bar,valid,H0)&&bar.w<1.9*H0)continue
    const above=valid.filter(o=>o.id!==bar.id&&!locked.has(o.id)&&
      o.r>=bar.l-.20*H0&&o.l<=bar.r+.20*H0&&
      o.cy<bar.t&&o.b<=bar.t+.55*H0&&bar.t-o.b<=.85*H0)
    if(above.length){
      const ulSet=new Set([bar.id,...above.map(o=>o.id)])
      // Include marks above the underlined letters.
      for(const o of valid){
        if(locked.has(o.id)||ulSet.has(o.id))continue
        if(o.r<bar.l-.3*H0||o.l>bar.r+.3*H0)continue
        for(const m of above){
          if(o.cy<m.t&&m.t-o.b<=.85*H0&&o.cx>=m.l-.2*H0&&o.cx<=m.r+.2*H0){
            ulSet.add(o.id);break
          }
        }
      }
      lockSet([...ulSet],'drawing','underline')
    }else{
      lockSet([bar.id],'drawing','long bar')
    }
  }

  // 7. Square roots (√) and their radicand underneath the overbar.
  for(const f of valid){
    if(locked.has(f.id)||!isRoot(f,H0))continue
    const ids=[f.id]
    for(const o of valid){
      if(o.id===f.id||locked.has(o.id))continue
      if(o.cx>=f.l&&o.cx<=f.r+.35*H0&&o.cy>=f.t&&o.cy<=f.b+.30*H0)ids.push(o.id)
    }
    lockSet(ids,'formula','root')
  }

  return locked
}

// Group body strokes on a line into letter-body units by horizontal overlap.
function groupLetters(bodyStrokes,H){
  const sorted=bodyStrokes.slice().sort((a,b)=>a.l-b.l)
  const letters=[]
  for(const s of sorted){
    const a=letters.at(-1)
    const minW=a?Math.min(a.w,s.w):0
    const overlap=a?a.r-s.l:-Infinity
    if(a&&overlap>=.18*Math.max(.12*H,minW)){
      a.body.push(s)
      a.r=Math.max(a.r,s.r);a.b=Math.max(a.b,s.b);a.t=Math.min(a.t,s.t)
      a.w=a.r-a.l;a.h=a.b-a.t;a.cx=(a.l+a.r)/2;a.cy=(a.t+a.b)/2
    }else{
      letters.push({
        l:s.l,t:s.t,r:s.r,b:s.b,w:s.w,h:s.h,cx:s.cx,cy:s.cy,
        body:[s],marks:[]
      })
    }
  }
  return letters
}

// Determine whether a small stroke m belongs to one letter of a word with certainty.
// Returns {letter, role: 'bar'|'above'|'below'|'horn', certain} or null if unrelated.
function matchMarkToWord(mark,letters,H,slope=0){
  const scores=[]
  for(const a of letters){
    // In slanted writing what stands above a letter also stands further to the right
    const d=-slope*(mark.cy-a.cy),m={...mark,l:mark.l+d,r:mark.r+d,cx:mark.cx+d}
    // Role A: crossbar (t, f, đ, Đ, A, E, F, H, T, I).
    const horizLike=m.isHoriz||(m.w>0&&m.h<=.45*m.w+.12*H)
    if(horizLike&&m.w<=1.28*H&&m.h<=.45*H&&
      m.l<=a.r+.16*H&&m.r>=a.l-.16*H&&
      m.cy>=a.t-.12*H&&m.cy<=a.b+.08*H){
      const dx=Math.max(0,a.l-m.cx,m.cx-a.r)
      if(dx<=.18*H)scores.push({a,role:'bar',dx,dcx:Math.abs(m.cx-a.cx),score:dx*3+.15*Math.abs(m.cx-a.cx)})
      continue
    }
    // Role C: below dot (dấu nặng).
    if(m.w<=.28*H&&m.h<=.28*H&&
      m.t>=a.b-.12*H&&m.t<=a.b+.52*H&&
      m.cx>=a.l-.14*H&&m.cx<=a.r+.14*H){
      const dx=Math.max(0,a.l-m.cx,m.cx-a.r)
      const dy=Math.max(0,m.t-a.b)
      scores.push({a,role:'below',dx,dcx:Math.abs(m.cx-a.cx),score:dx*3+dy+.16*Math.abs(m.cx-a.cx)})
      continue
    }
    // Role B: above mark (tone marks, ^, ˘, dots of i/j, stacked marks).
    if(m.w<=.98*H&&m.h<=.52*H&&
      m.cy<a.t+.04*H&&m.b<=a.t+.06*H&&a.t-m.b<=.88*H&&
      m.cx>=a.l-.19*H&&m.cx<=a.r+.19*H){
      const dx=Math.max(0,a.l-m.cx,m.cx-a.r)
      const dy=Math.max(0,a.t-m.b)
      scores.push({a,role:'above',dx,dcx:Math.abs(m.cx-a.cx),score:dx*3+dy+.16*Math.abs(m.cx-a.cx)})
      continue
    }
    // Role D: horn (râu/móc of ơ, ư) tucked at top-right shoulder of a.
    if(m.w<=.38*H&&m.h<=.52*H&&!(m.isHoriz&&m.w>=.32*H)&&
      m.l>=a.cx-.05*H&&m.l<=a.r+.16*H&&m.cx<=a.r+.24*H&&
      m.t>=a.t-.45*H&&m.b>=a.t-.10*H&&m.b<=a.t+.32*H){
      const dx=Math.max(0,a.l-m.cx,m.cx-a.r)
      scores.push({a,role:'horn',dx,dcx:Math.abs(m.cx-a.cx),score:dx*3+.2*Math.abs(m.t-a.t)})
    }
  }
  if(!scores.length)return null
  scores.sort((x,y)=>x.score-y.score)
  const best=scores[0],second=scores[1]
  let certain=true
  if(best.dx>0){
    // Center is outside best's box: require clear margin over any runner-up.
    if(best.dx>.17*H)certain=false
    else if(second&&best.role!=='horn'&&second.dx<best.dx+.07*H&&second.dcx<best.dcx+.15*H)certain=false
    else if(second&&best.role!=='horn'&&second.score<best.score+.16*H)certain=false
  }else if(second&&second.dx===0&&best.dcx>.68*second.dcx){
    certain=false
  }
  // Written straight after a letter, or after another mark of it, it belongs to that one if it is near enough
  if(!certain){
    const own=scores.find(q=>q.a.body.some(s=>s.id===mark.id-1)||q.a.marks.some(k=>k.s.id===mark.id-1))
    if(own&&own.dx<=.17*H&&own.score<=best.score+.25*H)return {letter:own.a,role:own.role,certain:true,score:own.score}
  }
  return {letter:best.a,role:best.role,certain,score:best.score}
}

// Detect + (crossing straight horiz + vert) inside a stroke list.
function hasPlus(strokes,H){
  for(const sv of strokes){
    if(!sv.isVert||sv.h<.35*H)continue
    for(const sh of strokes){
      if(sh.id===sv.id||!sh.isHoriz||sh.w<.35*H)continue
      if(!(sh.l<sv.cx&&sv.cx<sh.r&&sv.t<sh.cy&&sh.cy<sv.b))continue
      const fy=(sh.cy-sv.t)/sv.h,fx=(sv.cx-sh.l)/sh.w,ar=sh.w/sv.h
      if(fy<.30||fy>.70||fx<.22||fx>.78||ar<.58||ar>1.70)continue
      // Distinguish a plain stick 't' (tall stem, high narrow crossbar) from '+'.
      if(sv.h>1.22*H&&fy<.42&&ar<.72)continue
      // Exclude 'đ'/'Đ' or multi-stroke letters with a curved body sharing the stem.
      const hasLoop=strokes.some(o=>o.id!==sv.id&&o.id!==sh.id&&!o.isStraight&&
        o.h>=.55*H&&o.r>=sv.l-.15*H&&o.l<=sv.r+.15*H&&o.b>=sv.t&&o.t<=sv.b)
      if(!hasLoop)return true
    }
  }
  return false
}

// Detect = (two stacked parallel horizontal bars without a connecting left stem).
function hasEquals(strokes,H){
  const hs=strokes.filter(s=>s.isHoriz&&s.w>=.28*H)
  for(let i=0;i<hs.length;i++){
    for(let j=i+1;j<hs.length;j++){
      const a=hs[i],b=hs[j]
      const minW=Math.min(a.w,b.w),maxW=Math.max(a.w,b.w)
      if(minW<.48*maxW)continue
      const ov=Math.min(a.r,b.r)-Math.max(a.l,b.l)
      if(ov<.48*minW)continue
      const dy=Math.abs(a.cy-b.cy)
      if(dy<.05*H||dy>.68*H)continue
      // Exclude E, F, I which have a vertical stem touching the bars' left ends or middle.
      const topY=Math.min(a.t,b.t),botY=Math.max(a.b,b.b)
      const leftX=Math.min(a.l,b.l),rightX=Math.max(a.r,b.r)
      const hasStem=strokes.some(o=>o.id!==a.id&&o.id!==b.id&&o.h>=.65*H&&!o.isHoriz&&
        o.l<=rightX+.12*H&&o.r>=leftX-.12*H&&o.t<=topY+.20*H&&o.b>=botY-.20*H)
      if(!hasStem)return true
    }
  }
  return false
}

// Detect a standalone cross × (two straight diagonals crossing near their centers).
function isStandaloneCross(strokes,H){
  if(strokes.length!==2)return false
  const [a,b]=strokes
  if(!a.isDiag||!b.isDiag||a.span<.35*H||b.span<.35*H)return false
  const sa=(a.p1[1]-a.p0[1])/(a.p1[0]-a.p0[0]||1)
  const sb=(b.p1[1]-b.p0[1])/(b.p1[0]-b.p0[0]||1)
  if(sa*sb>=0)return false
  return segsNear(a.p0,a.p1,b.p0,b.p1,.10*H)
}

// Detect a floating minus sign (horizontal bar not attached as a crossbar or above-mark).
function hasFloatingMinus(strokes,letters,H){
  for(const s of strokes){
    if(!s.isHoriz||s.w<.28*H)continue
    const onLetter=letters.some(a=>
      a.marks.some(m=>m.s.id===s.id&&(m.role==='bar'||m.role==='above'))||
      a.body.some(b=>b.id===s.id&&a.body.length>1))
    if(!onLetter)return true
  }
  return false
}

// Detect superscripts, subscripts, stacked limits, or multi-level layout within a cluster.
function checkLevels(letters,allStrokes,H){
  if(!letters.length)return null
  // A word with a tone or a hat, which sin with its dot is not, written untidily: a letter off the line is no index if the next ones are back on it, or
  // if it is as large as the others
  const marked=letters.length>=3&&letters.some(a=>a.marks.some(m=>m.role==='below'||m.role==='above'&&Math.max(m.s.w,m.s.h)>.2*H)),lows=marked?letters.map(a=>a.h).sort((a,b)=>a-b):[]
  const astray=i=>{
    if(!marked||!i)return false
    const line=quantile(letters.slice(0,i).map(a=>a.h<1.45*H?a.b:Math.min(a.b,a.t+1.8*H))),h=letters[i].h
    if(i===letters.length-1)return h>=.94*lows[Math.floor((lows.length-1)/3)]&&letters[i].b-line<.26*H&&line-letters[i].b<.36*H
    // sin²x: the 2 is small and well above the line
    if(h<.8*H||Math.abs(letters[i].b-line)>.42*H)return false
    return letters.slice(i+1).some(a=>Math.abs(a.b-line)<=.2*H||a.h>=1.45*H&&Math.abs(a.t-line+H)<=.25*H)
  }
  const bottoms=letters.map(a=>a.b)
  const baseB=quantile(bottoms,.5)

  // A small word that hangs below the letters before it: v đầu, P ngoài as they are written in physics
  const standing=a=>a.h>=1.45*H&&a.t>baseB-1.35*H?null:a.b
  for(let i=1;i<=Math.min(2,letters.length-2);i++){
    const first=letters.slice(0,i),rest=letters.slice(i),fa=first.map(standing).filter(v=>v!==null),fb=rest.map(standing).filter(v=>v!==null)
    if(!fa.length||fb.length<2)continue
    const small=quantile(rest.map(a=>a.h),.34),large=Math.min(...first.map(a=>a.h))
    if(large<1.28*small)continue
    if(Math.min(...fb)-Math.max(...fa)>=.16*small&&quantile(fb)-Math.max(...fa)>=.26*small)return 'subscript'
  }

  // Check every letter body against baseline and x-height (for 3+ letter words where median is reliable).
  if(letters.length>=3){
    for(let i=0;i<letters.length;i++){
      const a=letters[i],prev=letters[i-1]
      if(astray(i))continue
      if(baseB-a.b>=.36*H&&a.h<=1.18*H){
        if(prev&&a.cx>prev.r+.02*H)return 'superscript'
        return 'superscript'
      }
      if(a.t>baseB-.68*H&&a.b>baseB+.16*H&&(a.h<.95*H||a.t>baseB-.35*H)){
        return 'subscript'
      }
      if(a.t>baseB-.08*H)return 'stacked limits'
    }
  }

  // Pairwise adjacent checks work even for 2-letter clusters like x², X², a₁, A₁.
  for(let i=1;i<letters.length;i++){
    const prev=letters[i-1],cur=letters[i]
    if(astray(i))continue
    // Superscript: cur sits elevated to the right of prev, and is not a normal ascender after a descender.
    const descPlusLower=prev.h>1.25*cur.h&&Math.abs(cur.t-prev.t)<=.22*H&&cur.h>=.58*prev.h
    const descPlusAsc=prev.h>1.28*H&&cur.h>1.28*H
    const curOnBaseline=letters.length>=3&&Math.abs(cur.b-baseB)<=.22*H
    if(!descPlusLower&&!descPlusAsc&&!curOnBaseline&&
      prev.b-cur.b>=.40*H&&cur.h<=1.18*H&&
      (cur.b<=prev.cy+.16*prev.h||cur.t<prev.t-.22*H)){
      return 'superscript'
    }
    // Subscript: cur's top drops well below prev's top and its bottom drops below prev's bottom.
    // Descenders (g, p, q, y) share x-height top (t ~ prev.t) and are taller (> 1.25*H).
    if(cur.t-prev.t>=.34*H&&cur.b-prev.b>=.22*H&&cur.h<=1.05*prev.h&&cur.h<=1.12*H){
      return 'subscript'
    }
  }

  // Written so close that it overlaps the letter before it: 10ⁿ
  for(const a of letters)if(a.body.length>1)for(const s of a.body){
    if(s.h<.8*H&&a.b-s.b>.3*H&&s.l>=a.cx-.05*H&&a.body.some(o=>o!==s&&o.r<=s.cx&&o.b-s.b>.3*H))return 'superscript'
  }

  // Check small strokes attached or inside the cluster for small superscripts/subscripts/limits.
  let belowDots=0
  const refB=letters.length>=3?baseB:Math.max(...bottoms)
  for(const s of allStrokes){
    if(s.t>refB-.05*H&&s.span>.28*H)return 'stacked limits'
    if(s.t>refB-.05*H)belowDots++
  }
  if(belowDots>=2&&belowDots>letters.length)return 'stacked limits'

  // Two elevated small strokes side by side to the right of the base (e.g. 10^-3).
  const elevated=allStrokes.filter(s=>s.b<refB-.38*H&&!letters.some(a=>a.body.some(b=>b.id===s.id)))
  if(elevated.length>=2){
    const lastBody=letters.at(-1)
    const rightElev=elevated.filter(s=>s.l>=lastBody.r-.08*H)
    if(rightElev.length>=2)return 'superscript'
  }
  return null
}

// Check if a word cluster looks like a standalone multi-digit number (e.g. 12, 2026).
function isStandaloneNumber(letters,H){
  if(letters.length<2)return false
  for(const a of letters){
    if(a.marks.some(m=>m.role==='above'||m.role==='bar'||m.role==='horn'))return false
    if(a.marks.length>1)return false
  }
  const hs=letters.map(a=>a.h),bs=letters.map(a=>a.b)
  const minH=Math.min(...hs),maxH=Math.max(...hs)
  if(minH<=0||maxH/minH>1.38)return false
  if(Math.max(...bs)-Math.min(...bs)>.28*H)return false
  const ars=letters.map(a=>a.w>0?a.h/a.w:4)
  if(Math.min(...ars)<1.75||quantile(ars,.5)<1.95)return false
  if(Math.max(...letters.map(a=>a.w))>.58*H)return false
  return true
}

// Check shading: many overlapping strokes piled into the same small region.
function isShading(strokes,H){
  if(strokes.length<4)return false
  const box=unionBox(strokes)
  if(box.w<=1.4*H&&strokes.length>=5)return true
  let totalW=0
  for(const s of strokes)totalW+=s.w
  return box.w>0&&totalW/box.w>=4.2&&strokes.length>=5
}

// ab, 2x, x₁, sin: in a mathematics notebook a few letters without a mark are more often a formula than a word
const doubtful=c=>c.letters.length<=3&&!c.letters.some(a=>a.marks.some(m=>m.role!=='bar'&&m.role!=='horn'))
// Such letters at least have to stand on one line, a tail like that of a g hanging from the same height
function level(letters,H){
  for(const a of letters)for(const b of letters){
    if(a===b||a.b-b.b<=.22*H)continue
    if(Math.abs(a.t-b.t)>.3*H||a.h<1.3*H*.9)return false
  }
  const h=letters.map(a=>a.h);return Math.min(...h)>=.42*Math.max(...h)
}

// Full clustering + classification pipeline returning internal rich cluster objects.
function analyze(strokes){
  if(!Array.isArray(strokes)||!strokes.length)return {feats:[],clusters:[],H0:0}
  const feats=extractFeatures(strokes)
  const valid=feats.filter(f=>f.valid)
  const invalid=feats.filter(f=>!f.valid)
  const result=[]
  for(const f of invalid){
    result.push({strokes:[f.id],kind:'unsure',why:'invalid stroke',letters:[],H:0,lineId:-1})
  }
  if(!valid.length)return {feats,clusters:result,H0:0}

  const H0=estimateH(valid)
  if(!H0){
    for(const f of valid){
      result.push({strokes:[f.id],kind:'unsure',why:'dot',letters:[],H:0,lineId:-1})
    }
    result.sort((a,b)=>a.strokes[0]-b.strokes[0])
    return {feats,clusters:result,H0:0}
  }

  // Step 1: Lock structural primitives (boxes, polygons, tables, axes, arrows, fractions, underlines, roots).
  const locked=detectStructures(valid,H0)
  const lockedGroups=new Map()
  for(const [id,info] of locked){
    if(!lockedGroups.has(info.group))lockedGroups.set(info.group,{ids:[],kind:info.kind,why:info.why})
    lockedGroups.get(info.group).ids.push(id)
  }
  for(const g of lockedGroups.values()){
    g.ids.sort((a,b)=>a-b)
    const members=g.ids.map(id=>feats[id])
    result.push({
      strokes:g.ids,kind:g.kind,why:g.why,letters:[],H:H0,lineId:-1,
      box:unionBox(members)
    })
  }

  const free=valid.filter(f=>!locked.has(f.id))
  if(!free.length){
    result.sort((a,b)=>a.strokes[0]-b.strokes[0])
    return {feats,clusters:result,H0}
  }

  // Typical inter-stroke pause (positive gaps only) for time-aware word splitting.
  const pauses=[]
  for(let i=1;i<valid.length;i++){
    const dt=valid[i].from-valid[i-1].to
    if(Number.isFinite(dt)&&dt>0&&dt<5000)pauses.push(dt)
  }
  const medPause=pauses.length?quantile(pauses,.5):150

  // Step 2: Separate body-sized strokes from small mark/operator candidates.
  const bodies=[],smalls=[],outliers=[]
  for(const f of free){
    if(f.isScribble){
      result.push({strokes:[f.id],kind:'drawing',why:'scribble',letters:[],H:H0,lineId:-1,box:unionBox([f])})
    }else if(f.h>2.35*H0||f.w>5.0*H0){
      outliers.push(f)
    }else if(f.h>=.46*H0||(f.w>=.85*H0&&!f.isHoriz)){
      bodies.push(f)
    }else{
      smalls.push(f)
    }
  }
  for(const f of outliers){
    const why=isIntegral(f,H0)?'integral':'oversized stroke'
    const kind=why==='integral'?'formula':'unsure'
    result.push({strokes:[f.id],kind,why,letters:[],H:H0,lineId:-1,box:unionBox([f])})
  }

  // Step 3: Group body strokes into lines using sweep-line Union-Find.
  const lineClusters=[]
  const usedSmallInit=new Set()
  if(bodies.length){
    const sortedB=bodies.slice().sort((a,b)=>a.l-b.l)
    const dsu=makeDSU(sortedB.length)
    for(let i=0;i<sortedB.length;i++){
      const u=sortedB[i]
      for(let j=i+1;j<sortedB.length;j++){
        const v=sortedB[j]
        if(v.l-u.r>4.5*H0)break
        const vOv=Math.min(u.b,v.b)-Math.max(u.t,v.t)
        const minH=Math.min(u.h,v.h)
        const cyDist=Math.abs(u.cy-v.cy)
        const edgeDist=Math.min(Math.abs(u.b-v.b),Math.abs(u.t-v.t))
        if(vOv>=.30*minH&&cyDist<=.78*H0&&edgeDist<=.68*H0){
          dsu.unite(i,j)
        }else if(v.l-u.r<=.45*H0&&vOv>=0&&cyDist<=.95*H0){
          // Keep superscript/subscript attached to its immediate base on the same line.
          dsu.unite(i,j)
        }
      }
    }
    const linesMap=new Map()
    for(let i=0;i<sortedB.length;i++){
      const r=dsu.find(i)
      if(!linesMap.has(r))linesMap.set(r,[])
      linesMap.get(r).push(sortedB[i])
    }
    let lineId=0
    const preUsedBar=new Set()
    for(const lineBodies of linesMap.values()){
      const lId=lineId++
      const lineH=estimateH(lineBodies)||H0
      const letters=groupLetters(lineBodies,lineH)

      // Merge 3-stroke capital H (two vertical stems bridged by a middle horizontal crossbar)
      // and widen narrow-stemmed letters (T, t, f, đ) with their attached crossbar before word splitting.
      for(let i=0;i<letters.length;i++){
        const a=letters[i],next=letters[i+1]
        if(next&&a.body.length===1&&next.body.length===1&&
          a.body[0].isVert&&next.body[0].isVert&&
          Math.abs(a.h-next.h)<=.30*lineH&&next.l-a.r<=1.0*lineH){
          const bridge=smalls.find(m=>!preUsedBar.has(m.id)&&m.isHoriz&&
            m.l<=a.r+.18*lineH&&m.r>=next.l-.18*lineH&&
            m.cy>=Math.max(a.t,next.t)+.20*lineH&&m.cy<=Math.min(a.b,next.b)-.20*lineH)
          if(bridge){
            a.body.push(...next.body)
            a.marks.push({s:bridge,role:'bar'})
            a.r=Math.max(a.r,next.r,bridge.r);a.l=Math.min(a.l,next.l,bridge.l)
            a.t=Math.min(a.t,next.t);a.b=Math.max(a.b,next.b)
            a.w=a.r-a.l;a.h=a.b-a.t;a.cx=(a.l+a.r)/2;a.cy=(a.t+a.b)/2
            preUsedBar.add(bridge.id)
            letters.splice(i+1,1)
          }
        }
      }
      // Compute visual horizontal span including crossbars (like T's top bar) for gap measurement.
      const visSpan=letters.map(a=>{
        let l=a.l,r=a.r
        for(const m of smalls){
          if(preUsedBar.has(m.id)||!m.isHoriz||m.w>1.28*lineH)continue
          if(m.l<=a.r+.15*lineH&&m.r>=a.l-.15*lineH&&m.cy>=a.t-.12*lineH&&m.cy<=a.b+.08*lineH){
            if(Math.max(0,a.l-m.cx,m.cx-a.r)<=.18*lineH){l=Math.min(l,m.l);r=Math.max(r,m.r)}
          }
        }
        // The horn of ơ and ư stands out to the right, and the next letter keeps clear of it
        for(const m of smalls)if(!m.isHoriz&&m.w<=.38*lineH&&m.h<=.52*lineH&&m.l>=a.cx&&m.l<=a.r+.12*lineH&&Math.abs(m.cy-a.t)<=.34*lineH)r=Math.max(r,Math.min(m.r,a.r+.3*lineH))
        return {l,r}
      })

      // Split line into word clusters using spatial gap + relative time nudge.
      const gaps=[]
      for(let i=1;i<letters.length;i++)gaps.push(visSpan[i].l-visSpan[i-1].r)
      const smallGaps=gaps.filter(g=>g>0&&g<.55*lineH)
      const typicalGap=smallGaps.length?quantile(smallGaps,.5):.18*lineH
      let start=0
      for(let i=1;i<=letters.length;i++){
        let split=i===letters.length
        if(!split){
          const prev=letters[i-1],cur=letters[i]
          const gap=visSpan[i].l-visSpan[i-1].r
          if(gap>.62*lineH){
            split=true
          }else if(gap>=.46*lineH){
            const prevEnd=Math.max(...prev.body.map(s=>s.to))
            const curStart=Math.min(...cur.body.map(s=>s.from))
            const dt=curStart-prevEnd
            const longPause=Number.isFinite(dt)&&dt>Math.max(300,2.5*medPause)
            if(longPause||gap>Math.max(.50*lineH,2.6*typicalGap))split=true
          }
        }
        if(split){
          const wordLetters=letters.slice(start,i)
          start=i
          const wordStrokes=[
            ...wordLetters.flatMap(a=>a.body),
            ...wordLetters.flatMap(a=>a.marks.map(m=>m.s))
          ]
          const wordH=estimateH(wordLetters.flatMap(a=>a.body))||lineH
          lineClusters.push({
            lineId:lId,lineH,H:wordH,slope:lean(wordLetters,wordH),letters:wordLetters,
            strokes:wordStrokes,unattached:[],box:unionBox(wordStrokes)
          })
        }
      }
    }
    for(const id of preUsedBar)usedSmallInit.add(id)
  }

  // A word without a stem, like có, leans as the words around it do
  const leans=lineClusters.map(c=>c.slope).filter(v=>v!==null),common=leans.length?quantile(leans):0
  for(const c of lineClusters)c.slope??=common

  // Step 4: Group standalone small-stroke operators (=, isolated bars, stray marks)
  // and attach Vietnamese marks to word clusters.
  const usedSmall=new Set(usedSmallInit)

  // First detect standalone '=' pairs among small strokes so '=' bars never attach as word marks.
  const hSmalls=smalls.filter(s=>s.isHoriz&&s.w>=.28*H0)
  for(let i=0;i<hSmalls.length;i++){
    const a=hSmalls[i]
    if(usedSmall.has(a.id))continue
    for(let j=i+1;j<hSmalls.length;j++){
      const b=hSmalls[j]
      if(usedSmall.has(b.id))continue
      const minW=Math.min(a.w,b.w),maxW=Math.max(a.w,b.w)
      const ov=Math.min(a.r,b.r)-Math.max(a.l,b.l)
      const dy=Math.abs(a.cy-b.cy)
      if(minW>=.48*maxW&&ov>=.48*minW&&dy>=.05*H0&&dy<=.68*H0){
        const topY=Math.min(a.t,b.t),botY=Math.max(a.b,b.b)
        const leftX=Math.min(a.l,b.l),rightX=Math.max(a.r,b.r)
        const hasStem=bodies.some(o=>o.h>=.65*H0&&!o.isHoriz&&
          o.l<=rightX+.12*H0&&o.r>=leftX-.12*H0&&o.t<=topY+.20*H0&&o.b>=botY-.20*H0)
        if(!hasStem){
          usedSmall.add(a.id);usedSmall.add(b.id)
          const members=[a,b]
          // Check if a '<' or '>' is right above '='? No, <= is one bar under <.
          result.push({
            strokes:[a.id,b.id].sort((x,y)=>x-y),kind:'formula',why:'equals',
            letters:[],H:H0,lineId:-1,isOp:true,box:unionBox(members)
          })
          break
        }
      }
    }
  }

  // Attach remaining small strokes to the best nearby word cluster.
  const straySmalls=[]
  for(const m of smalls){
    if(usedSmall.has(m.id))continue
    let bestC=null,bestDist=Infinity,match=null
    for(const c of lineClusters){
      const hGap=Math.max(0,c.box.l-m.r,m.l-c.box.r)
      const vGap=Math.max(0,c.box.t-m.b,m.t-c.box.b)
      if(hGap<=.45*c.H&&vGap<=.95*c.H){
        const fit=matchMarkToWord(m,c.letters,c.H,c.slope),d=fit?fit.score-100*c.H*(fit.certain?2:1):hGap*2+vGap
        if(d<bestDist){bestDist=d;bestC=c;match=fit}
      }
    }
    if(!bestC){straySmalls.push(m);continue}
    if(match&&match.certain){
      match.letter.marks.push({s:m,role:match.role})
      bestC.strokes.push(m)
      bestC.box=unionBox(bestC.strokes)
      usedSmall.add(m.id)
    }else if(m.isHoriz&&m.w>=.28*bestC.H&&m.l>bestC.box.r-.05*bestC.H&&m.t>=bestC.box.t-.1*bestC.H&&m.b<=bestC.box.b+.1*bestC.H){
      // Floating minus sign next to a word rather than a mark on it.
      straySmalls.push(m)
    }else{
      // Mark near a word that cannot be assigned with certainty poisons the whole word.
      bestC.unattached.push(m)
      bestC.strokes.push(m)
      bestC.box=unionBox(bestC.strokes)
      usedSmall.add(m.id)
    }
  }

  // Group remaining stray small strokes into small clusters (standalone minus, dots, etc.).
  if(straySmalls.length){
    const dsu=makeDSU(straySmalls.length)
    for(let i=0;i<straySmalls.length;i++){
      for(let j=i+1;j<straySmalls.length;j++){
        const a=straySmalls[i],b=straySmalls[j]
        if(Math.max(0,a.l-b.r,b.l-a.r)<=.45*H0&&Math.max(0,a.t-b.b,b.t-a.b)<=.55*H0){
          dsu.unite(i,j)
        }
      }
    }
    const smMap=new Map()
    for(let i=0;i<straySmalls.length;i++){
      const r=dsu.find(i)
      if(!smMap.has(r))smMap.set(r,[])
      smMap.get(r).push(straySmalls[i])
    }
    for(const grp of smMap.values()){
      const ids=grp.map(s=>s.id).sort((a,b)=>a-b)
      const isOp=grp.length===1&&grp[0].isHoriz&&grp[0].w>=.28*H0
      const hasEq=hasEquals(grp,H0)
      const kind=(isOp||hasEq)?'formula':'unsure'
      const why=hasEq?'equals':(isOp?'minus':'isolated mark')
      result.push({
        strokes:ids,kind,why,letters:[],H:H0,lineId:-1,
        isOp:isOp||hasEq,box:unionBox(grp)
      })
    }
  }

  // Step 5: Classify each line cluster.
  const classifiedLine=[]
  for(const c of lineClusters){
    const ids=c.strokes.map(s=>s.id).sort((a,b)=>a-b)
    const H=c.H
    let kind='word',why='word',numberOnly=false,isOp=false,hasOpen=false,hasClose=false
    for(const s of c.strokes){
      const side=bracketSide(s,H)
      if(side==='(')hasOpen=true
      if(side===')')hasClose=true
    }

    if(isShading(c.strokes.filter(s=>!c.letters.some(a=>a.marks.some(m=>m.s===s))),H)){
      kind='drawing';why='shading'
    }else if(c.strokes.some(s=>isIntegral(s,H))){
      kind='formula';why='integral'
    }else if(c.strokes.some(s=>isSigma(s,H))){
      kind='formula';why='sum'
    }else if(c.strokes.some(s=>isRoot(s,H))){
      kind='formula';why='root'
    }else if(c.strokes.some(s=>isTick(s,H))){
      kind='drawing';why='tick mark'
    }else if(hasOpen||hasClose){
      kind='formula';why='bracket'
    }else if(hasEquals(c.strokes,H)){
      kind='formula';why='equals';isOp=c.letters.length<=1
    }else if(hasPlus(c.strokes,H)){
      kind='formula';why='plus';isOp=c.letters.length<=1
    }else if(c.strokes.some(s=>isAngleSign(s,H)&&!onStem(s,c.strokes,H))){
      kind='formula';why='inequality';isOp=c.letters.length<=1
    }else if(isStandaloneCross(c.strokes,H)){
      kind='formula';why='cross';isOp=true
    }else if(c.strokes.length===1){
      kind='unsure';why='single stroke'
    }else if(c.letters.length===0){
      kind='unsure';why='isolated marks'
    }else if(c.letters.length===1){
      const levelIssue=checkLevels(c.letters,c.strokes,H)
      if(levelIssue){kind='formula';why=levelIssue}
      else{kind='unsure';why='single letter'}
    }else if(c.unattached.length>0){
      // Check whether the unattached stroke is actually a superscript/subscript/minus.
      const levelIssue=checkLevels(c.letters,c.strokes,H)
      if(levelIssue){kind='formula';why=levelIssue}
      else if(hasFloatingMinus(c.strokes,c.letters,H)){kind='formula';why='minus'}
      else{kind='unsure';why='ambiguous mark'}
    }else if(hasFloatingMinus(c.strokes,c.letters,H)){
      kind='formula';why='minus'
    }else{
      const levelIssue=checkLevels(c.letters,c.strokes,H)
      if(levelIssue){
        kind='formula';why=levelIssue
      }else if(c.letters.some(a=>
        a.marks.filter(m=>m.role==='above'||m.role==='horn').length>2||
        a.marks.filter(m=>m.role==='below').length>1||
        a.marks.filter(m=>m.role==='bar').length>1)){
        kind='unsure';why='too many marks'
      }else if(c.letters.some(a=>a.h>2.35*H||a.h<.48*H)){
        kind='unsure';why='size outlier'
      }else if(c.H>1.9*c.lineH||c.H<.55*c.lineH){
        kind='unsure';why='size outlier'
      }else if(isStandaloneNumber(c.letters,H)){
        kind='word';why='number';numberOnly=true
      }
    }

    const entry={
      strokes:ids,kind,why,letters:c.letters,H,lineId:c.lineId,
      box:c.box,numberOnly,isOp,hasOpen,hasClose
    }
    classifiedLine.push(entry)
    result.push(entry)
  }

  // Step 6: Line-level context rules (brackets with content, words too close to formulas,
  // and short/numeric operands next to binary operators).
  const allNonInvalid=result.filter(c=>c.box)
  // Assign line clusters and operators/formulas on the same horizontal band.
  for(const c of classifiedLine){
    if(c.kind!=='word')continue
    const H=c.H
    // Check if c sits inside a pair of brackets '(' ... ')' on the same line.
    const leftOpen=allNonInvalid.some(o=>o!==c&&o.hasOpen&&
      o.box.r<=c.box.l+.3*H&&Math.abs(o.box.cy-c.box.cy)<=1.1*H)
    const rightClose=allNonInvalid.some(o=>o!==c&&o.hasClose&&
      o.box.l>=c.box.r-.3*H&&Math.abs(o.box.cy-c.box.cy)<=1.1*H)
    if(leftOpen&&rightClose){
      c.kind='formula';c.why='inside brackets';c.numberOnly=false
      continue
    }

    // Check for stacked limits directly beneath or above this cluster (e.g. lim_{x->0}, ∑_{i=1}^n).
    const hasUnderLimit=allNonInvalid.some(o=>o!==c&&
      o.box.t>=c.box.b-.15*H&&o.box.t-c.box.b<=.58*H&&
      Math.min(c.box.r,o.box.r)-Math.max(c.box.l,o.box.l)>0&&
      (o.H<=.78*H||o.kind==='formula'))
    const hasOverLimit=allNonInvalid.some(o=>o!==c&&o.kind==='formula'&&
      c.box.b<=o.box.t+.15*H&&o.box.t-c.box.b<=.58*H&&
      Math.min(c.box.r,o.box.r)-Math.max(c.box.l,o.box.l)>0)
    if(hasUnderLimit||hasOverLimit){
      c.kind='formula';c.why='stacked limits';c.numberOnly=false
      continue
    }

    for(const o of allNonInvalid){
      if(o===c||(o.kind!=='formula'&&o.kind!=='drawing'))continue
      const vOv=Math.min(c.box.b,o.box.b)-Math.max(c.box.t,o.box.t)
      const vGap=Math.max(0,c.box.t-o.box.b,o.box.t-c.box.b)
      if(vOv<=0&&vGap>.35*H)continue
      const hGap=Math.max(0,c.box.l-o.box.r,o.box.l-c.box.r)
      // Touching or dangerously close to a formula or drawing.
      if(hGap<.50*H){
        c.kind='unsure';c.why='close to formula';c.numberOnly=false
        break
      }
      // Numbers or short unmarked 2-letter terms immediately beside a binary operator (e.g. 2x + 1, 12 + 34).
      if(o.isOp&&hGap<=1.35*H){
        const hasMark=c.letters.some(a=>a.marks.length>0)
        if(c.numberOnly||(c.letters.length<=2&&!hasMark)){
          c.kind='formula';c.why='adjacent to operator';c.numberOnly=false
          break
        }
      }
    }
  }

  // A few letters without a mark are only a word among words: right beside one that surely is, and no formula near on the line
  const sure=classifiedLine.filter(c=>c.kind==='word'&&!doubtful(c)),beside=(a,b,far)=>Math.min(a.box.b,b.box.b)-Math.max(a.box.t,b.box.t)>.2*a.H&&Math.max(0,a.box.l-b.box.r,b.box.l-a.box.r)<far*a.H
  const short=classifiedLine.filter(c=>c.kind==='word'&&doubtful(c)&&level(c.letters,c.H)&&!result.some(o=>o!==c&&o.box&&(o.kind==='formula'||o.kind==='drawing')&&beside(c,o,3.4)))
  for(let round=0;round<2;round++){const found=short.filter(c=>!sure.includes(c)&&sure.some(o=>beside(c,o,2.6)));sure.push(...found)}
  for(const c of classifiedLine)if(c.kind==='word'&&doubtful(c)&&!sure.includes(c)){c.kind='unsure';c.why='too short to tell'}

  result.sort((a,b)=>a.strokes[0]-b.strokes[0])
  return {feats,clusters:result,H0}
}

export function clusters(strokes){
  return analyze(strokes).clusters.map(({strokes:s,kind,why})=>({strokes:s,kind,why}))
}

// Decide whether strong spacing is safe: letters must be clearly apart and not cursive.
function lettersClearlyApart(letters,H){
  if(letters.length<2)return false
  for(const a of letters){
    if(a.w>1.85*H)return false
    // Multi-stroke letter bodies must overlap strongly enough that beautify keeps them together.
    if(a.body.length>1){
      const sb=a.body.slice().sort((x,y)=>x.l-y.l)
      let r=sb[0].r,w=sb[0].w
      for(let i=1;i<sb.length;i++){
        if(r-sb[i].l<.24*Math.max(.12*H,Math.min(w,sb[i].w)))return false
        r=Math.max(r,sb[i].r);w=Math.max(w,sb[i].w)
      }
    }
  }
  for(let i=1;i<letters.length;i++){
    if(letters[i].l-letters[i-1].r<.02*H)return false
  }
  return true
}

// A letter is moved as a whole, so it cannot come apart. What can go wrong is between letters: a mark that comes to stand
// over another letter, letters that run into each other, and something that travels too far
function checkWordResult(before,after,c){
  const at=new Map(c.strokes.map((id,k)=>[id,k]))
  for(let k=0;k<before.length;k++)for(let j=0;j<before[k].length;j++){
    const p=before[k][j],q=after[k][j]
    if(!Number.isFinite(q[0])||!Number.isFinite(q[1])||Math.hypot(q[0]-p[0],q[1]-p[1])>.95*c.H)return false
  }
  const body=(a,pts)=>unionBox(a.body.map(s=>boxOf(pts[at.get(s.id)]))),old=c.letters.map(a=>body(a,before)),now=c.letters.map(a=>body(a,after))
  for(let i=1;i<now.length;i++)if(old[i].l-old[i-1].r>=.02*c.H&&now[i].l-now[i-1].r<.01*c.H)return false
  for(const [i,a] of c.letters.entries())for(const {s} of a.marks){
    const k=at.get(s.id),m0=boxOf(before[k]),m1=boxOf(after[k]),own=Math.max(0,now[i].l-m1.cx,m1.cx-now[i].r)
    for(let o=0;o<now.length;o++){
      if(o===i||m1.cx<now[o].l||m1.cx>now[o].r)continue
      if(own>0||m0.cx<old[o].l||m0.cx>old[o].r)return false
    }
  }
  return true
}

export function tidy(strokes,level='natural'){
  if(!Array.isArray(strokes)||!strokes.length)return []
  const baseOpts=levels[level]
  if(!baseOpts)return strokes.map(()=>null)

  const {clusters:list}=analyze(strokes)
  const out=strokes.map(()=>null)
  const tentative=new Map() // cluster -> {outPts, newBox}

  const stands=new Map() // the line and height of each word, once for all
  const wordy=list.filter(c=>c.kind==='word'&&c.letters.length&&!c.numberOnly)
  for(const c of wordy){const own=lines(c.letters,c.H);if(own)stands.set(c,own)}
  // Once more, now that the height of the writing around is known
  const height=c=>{const l=wordy.filter(o=>stands.has(o)&&(o.lineId===c.lineId||Math.abs(o.box.cy-c.box.cy)<6*c.H)&&Math.abs(Math.log(o.H/c.H))<.5).map(o=>stands.get(o).x);return l.length>2?quantile(l):0}
  for(const [c,x] of wordy.filter(c=>stands.has(c)).map(c=>[c,height(c)])){const own=x&&lines(c.letters,c.H,x)||stands.get(c);stands.set(c,{...own,lean:lean(c.letters,c.H)})}
  const usual=manner([...stands].map(([c,own])=>({letters:c.letters,own})))
  for(const c of list){
    if(c.kind!=='word'||!c.letters.length)continue
    if(c.strokes.every(id=>strokes[id].fixed))continue
    const own=stands.get(c),gentle=doubtful(c),some=c.strokes.some(id=>strokes[id].fixed)
    // The line goes on from the words beside it, up to two on each side
    const near=[...stands].filter(([o])=>o!==c&&o.lineId===c.lineId).map(([o,k])=>({...k,gap:Math.max(o.box.l-c.box.r,c.box.l-o.box.r),left:o.box.cx<c.box.cx,fixed:o.strokes.every(id=>strokes[id].fixed)})).filter(o=>o.gap<4*c.H).sort((a,b)=>a.gap-b.gap)
    const to=own&&shared(own,[...near.filter(o=>o.left).slice(0,2),...near.filter(o=>!o.left).slice(0,2)])
    // A number, and a few letters that may be a formula, are smoothed and otherwise left alone
    const opts=c.numberOnly||!own||gentle&&!plainly(c.letters,to)?{...baseOpts,...only}:{...baseOpts,spacing:baseOpts.spacing&&!gentle&&!some&&lettersClearlyApart(c.letters,c.H)}
    const wordPts=c.strokes.map(id=>strokes[id].pts)
    let outPts=null
    // A letter of which a part is there already stays as it is, with all its marks
    const stay=new Set()
    for(const a of c.letters){
      const ids=[...a.body,...a.marks.map(m=>m.s)].map(s=>s.id)
      if(ids.some(id=>strokes[id].fixed))for(const id of ids)stay.add(c.strokes.indexOf(id))
    }
    const index=new Map(c.strokes.map((id,k)=>[id,k])),soft=wordPts.slice()
    for(const a of c.letters)for(const s of a.body){const k=index.get(s.id);soft[k]=smooth(wordPts[k],own?own.x:c.H,opts.amount)}
    const make=o=>{
      const out=soft.slice()
      if(own&&(o.baseline||o.size||o.slant||o.spacing))for(const [i,m] of moves(c.letters,own,to,o,{lean:own.lean===null?0:clamp(own.lean-to.lean,-.3,.3)*o.slant,gentle,usual}).entries())for(const s of [...c.letters[i].body,...c.letters[i].marks.map(m=>m.s)]){const k=index.get(s.id);out[k]=place(m,soft[k])}
      return out.map((pts,k)=>stay.has(k)?wordPts[k]:pts)
    }
    // Would something go wrong, then without evening the gaps, without setting it upright, at the size it has, and if need be only smoothed
    for(const o of [opts,{...opts,spacing:false},{...opts,spacing:false,slant:0},{...opts,spacing:false,slant:0,size:false},{...opts,...only}]){
      const now=make(o)
      if(o.baseline||o.size||o.slant||o.spacing?checkWordResult(wordPts,now,c):now.every(l=>l.every(([x,y])=>Number.isFinite(x)&&Number.isFinite(y)))){outPts=now;break}
    }
    if(!outPts)continue
    tentative.set(c,{outPts,newBox:unionBox(outPts.map(boxOf))})
  }

  // Drop words that now touch a neighbour they previously did not touch.
  let dropped=true
  while(dropped){
    dropped=false
    for(const [c,info] of tentative){
      for(const other of list){
        if(other===c||!other.box)continue
        const oNew=tentative.has(other)?tentative.get(other).newBox:other.box
        const H=Math.min(c.H||other.H,other.H||c.H)
        const vOvOld=Math.min(c.box.b,other.box.b)-Math.max(c.box.t,other.box.t)
        const hGapOld=Math.max(0,c.box.l-other.box.r,other.box.l-c.box.r)
        const vOvNew=Math.min(info.newBox.b,oNew.b)-Math.max(info.newBox.t,oNew.t)
        const hGapNew=Math.max(0,info.newBox.l-oNew.r,oNew.l-info.newBox.r)
        const separatedBefore=vOvOld<=0||hGapOld>.04*H
        const touchingNow=vOvNew>0&&hGapNew<=.02*H
        if(separatedBefore&&touchingNow){
          tentative.delete(c)
          if(tentative.has(other))tentative.delete(other)
          dropped=true
          break
        }
      }
      if(dropped)break
    }
  }

  // Apply tiny-change threshold atomically per letter (body + all its marks together).
  for(const [c,{outPts}] of tentative){
    const eps=.004*c.H
    const idxMap=new Map(c.strokes.map((origId,k)=>[origId,k]))
    for(const a of c.letters){
      const groupIds=[...a.body.map(s=>s.id),...a.marks.map(m=>m.s.id)]
      let maxMove=0
      for(const id of groupIds){
        const k=idxMap.get(id),orig=strokes[id].pts,next=outPts[k]
        for(let j=0;j<orig.length;j++){
          const d=Math.hypot(next[j][0]-orig[j][0],next[j][1]-orig[j][1])
          if(d>maxMove)maxMove=d
        }
      }
      if(maxMove<=eps)continue
      for(const id of groupIds){
        const k=idxMap.get(id),next=outPts[k]
        // Clone if prepareWriting returned the original reference (e.g. unmoved mark).
        out[id]=next===strokes[id].pts?next.map(p=>[p[0],p[1],p[2]]):next
      }
    }
  }

  return out
}

// Cut waiting stroke boxes at a clear word or line border within the stroke/point limits.
export function portion(boxes,most={strokes:128,points:8000}){
  if(!Array.isArray(boxes)||!boxes.length)return {take:0,skip:false}
  const maxStrokes=Math.max(1,most?.strokes??128)
  const maxPoints=Math.max(1,most?.points??8000)
  const n=boxes.length

  let limit=0,pts=0
  for(let i=0;i<n&&i<maxStrokes;i++){
    const cnt=Number.isFinite(boxes[i]?.n)&&boxes[i].n>0?boxes[i].n:0
    if(pts+cnt>maxPoints)break
    pts+=cnt;limit=i+1
  }
  if(limit===n)return {take:n,skip:false}
  if(limit===0)return {take:1,skip:true}

  const norm=boxes.map((b,id)=>{
    const ok=b&&Number.isFinite(b.l)&&Number.isFinite(b.t)&&Number.isFinite(b.r)&&Number.isFinite(b.b)
    if(!ok)return {id,ok:false,l:0,t:0,r:0,b:0,w:0,h:0,cx:0,cy:0}
    return {id,ok:true,l:b.l,t:b.t,r:b.r,b:b.b,w:b.r-b.l,h:b.b-b.t,cx:(b.l+b.r)/2,cy:(b.t+b.b)/2}
  })
  const valid=norm.filter(b=>b.ok)
  const H=estimateH(valid)
  if(!H)return {take:limit,skip:true}

  // Group strokes that belong to the same word or letter+mark via spatial components.
  const dsu=makeDSU(n)
  const bodies=[],marks=[]
  for(const b of valid){
    if(b.h<.48*H&&b.w<=1.3*H)marks.push(b)
    else bodies.push(b)
  }

  // Widen narrow-stemmed body strokes (like T, t, đ) with touching crossbars before word union.
  const bodySpan=new Map(bodies.map(b=>[b.id,{l:b.l,r:b.r}]))
  for(const m of marks){
    if(m.h<=.35*H&&m.w>=.25*H&&m.w<=1.28*H){
      for(const b of bodies){
        if(m.l<=b.r+.15*H&&m.r>=b.l-.15*H&&m.cy>=b.t-.12*H&&m.cy<=b.b+.08*H){
          const sp=bodySpan.get(b.id)
          sp.l=Math.min(sp.l,m.l);sp.r=Math.max(sp.r,m.r)
        }
      }
    }
  }

  // Sweep-line union of body strokes within word-gap distance on the same line.
  const sorted=bodies.slice().sort((a,b)=>bodySpan.get(a.id).l-bodySpan.get(b.id).l)
  const active=[]
  for(const s of sorted){
    const ss=bodySpan.get(s.id)
    // Prune active strokes far to the left.
    let write=0
    for(let i=0;i<active.length;i++){
      if(bodySpan.get(active[i].id).r>=ss.l-.58*H)active[write++]=active[i]
    }
    active.length=write
    for(const a of active){
      const as=bodySpan.get(a.id)
      const vOv=Math.min(a.b,s.b)-Math.max(a.t,s.t)
      const hGap=Math.max(0,ss.l-as.r,as.l-ss.r)
      if(hGap<=.56*H&&(vOv>=-.15*H)){
        // Avoid uniting two stacked lines whose only overlap is a touching ascender/descender.
        const minH=Math.min(a.h,s.h)
        const cyDist=Math.abs(a.cy-s.cy)
        if(vOv>=.20*minH||cyDist<=.85*H||hGap<=0)dsu.unite(a.id,s.id)
      }
    }
    active.push(s)
  }

  // Attach each mark to its closest body stroke (including late marks written after the word).
  const byX=bodies.slice().sort((a,b)=>a.l-b.l)
  let start=0
  for(const m of marks.slice().sort((a,b)=>a.cx-b.cx)){
    while(start<byX.length&&byX[start].r<m.cx-.35*H)start++
    let best=null,second=null,bestScore=Infinity,secondScore=Infinity
    for(let i=start;i<byX.length&&byX[i].l<=m.cx+.35*H;i++){
      const a=byX[i]
      const dx=Math.max(0,a.l-m.cx,m.cx-a.r)
      if(dx>.28*H)continue
      let dy=Infinity
      if(m.cy<a.t+.20*H&&a.t-m.b<=.95*H)dy=Math.max(0,a.t-m.b)
      else if(m.t>=a.b-.15*H&&m.t-a.b<=.40*H)dy=Math.max(0,m.t-a.b)
      else if(m.cy>=a.t-.15*H&&m.cy<=a.b+.15*H)dy=0
      if(!Number.isFinite(dy))continue
      const score=dx*3+dy+.15*Math.abs(m.cx-a.cx)
      if(score<bestScore){second=best;secondScore=bestScore;best=a;bestScore=score}
      else if(score<secondScore){second=a;secondScore=score}
    }
    if(best)dsu.unite(m.id,best.id)
    if(second&&secondScore<bestScore+.18*H)dsu.unite(m.id,second.id)
  }

  // Any cut k inside [minIdx + 1 .. maxIdx] of a component would split that word or its marks.
  const bounds=new Map()
  for(let i=0;i<n;i++){
    const r=dsu.find(i)
    const b=bounds.get(r)
    if(!b)bounds.set(r,{min:i,max:i})
    else{if(i<b.min)b.min=i;if(i>b.max)b.max=i}
  }
  const diff=new Int32Array(n+1)
  for(const {min,max} of bounds.values()){
    if(max>min){diff[min+1]++;diff[max+1]--}
  }
  let open=0,cut=0
  for(let k=1;k<=limit;k++){
    open+=diff[k]
    if(open===0)cut=k
  }
  return cut>0?{take:cut,skip:false}:{take:limit,skip:true}
}
