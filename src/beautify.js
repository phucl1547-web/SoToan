// Selection only. All distances are in page units and relative to the local handwriting.
// Keep point order and pressure intact, including the taper already made by the nib.
export const handwritten=o=>o.kind==='stroke'&&!o.line&&!o.marker&&!o.tip&&!o.dash
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const quantile=(values,f=.5)=>{
  values=values.slice().sort((a,b)=>a-b)
  const n=(values.length-1)*f,i=Math.floor(n)
  return values[i]+(values[Math.ceil(n)]-values[i])*(n-i)
}
function measure(pts,id){
  let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity
  for(const [x,y] of pts){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
  return {id,l,t,r,b,w:r-l,h:b-t,x:(l+r)/2,y:(t+b)/2}
}

// A coherent lean on the long downstrokes matters more than a diagonal in e.g. an x.
// Take one vote per stem, using chords rather than the direction of individual samples.
function lean(row,strokes,h){
  const slopes=[]
  for(const letter of row)for(const s of letter.body){
    const pts=strokes[s.id]
    let a=pts[0]
    for(const b of pts){
      const dy=b[1]-a[1],dx=b[0]-a[0]
      if(Math.abs(dy)<h*.38&&Math.abs(dx)<h*.38)continue
      if(Math.abs(dy)>=h*.38&&Math.abs(dx)<.56*Math.abs(dy))slopes.push(dx/dy)
      a=b
    }
  }
  if(!slopes.length)return 0
  const m=quantile(slopes)
  if(Math.abs(m)<.045||slopes.filter(x=>Math.sign(x)===Math.sign(m)).length<slopes.length*.6)return 0
  return clamp(m,-.34,.34)
}

// A gap between words is deliberately left alone. Within each word, distribute
// the correction about its centre and cap how far any letter can travel.
function spacing(row,h){
  if(row.length<2)return
  const typical=quantile(row.slice(1).map((s,j)=>s.l-row[j].r),.35)
  const space=clamp(1.8*typical,.65*h,h)
  let start=0
  for(let i=1;i<=row.length;i++){
    if(i<row.length&&row[i].l-row[i-1].r<space)continue
    const word=row.slice(start,i);start=i
    if(word.length<2)continue
    const gaps=word.slice(1).map((s,j)=>s.l-word[j].r)
    const ideal=clamp(quantile(gaps),.12*h,.58*h)
    let shift=0
    for(let j=1;j<word.length;j++){shift+=ideal-gaps[j-1];word[j].dx=shift}
    const mean=word.reduce((n,s)=>n+s.dx,0)/word.length
    for(const s of word)s.dx=clamp(s.dx-mean,-.23*h,.23*h)
  }
}

// Make a line out of nearby bottoms, then unite the strokes of a letter. A connected
// cursive run stays one unit. Detached accents are attached afterwards, in any pen order.
function layout(strokes,boxes,h){
  const rows=[],marks=[],letters=[]
  for(const s of boxes.slice().sort((a,b)=>a.b-b.b)){
    if(s.h<.53*h){marks.push(s);continue}
    if(s.h>2.1*h||s.w>6*h)continue
    let row=rows.at(-1)
    if(!row||s.b-row.bottom>.59*h){row={bottom:s.b,body:[]};rows.push(row)}
    row.body.push(s)
    row.bottom+=(s.b-row.bottom)/row.body.length
  }
  for(const {body} of rows){
    const row=[]
    for(const s of body.sort((a,b)=>a.l-b.l)){
      const a=row.at(-1)
      if(a&&a.r-s.l>=.22*Math.max(.12*h,Math.min(a.w,s.w))){
        a.body.push(s);a.r=Math.max(a.r,s.r);a.b=Math.max(a.b,s.b);a.t=Math.min(a.t,s.t)
        a.h=a.b-a.t;a.x=(a.l+a.r)/2
      }else row.push({...s,body:[s],marks:[],dx:0})
    }
    const height=quantile(row.map(a=>a.h)),bottom=quantile(row.map(a=>a.b))
    const slope=lean(row,strokes,height)
    spacing(row,height)
    for(const a of row){
      a.dy=clamp(bottom-a.b,-.27*height,.27*height)
      // Keep the natural contrast between ascenders, lower case letters and subscripts.
      a.scale=a.h<.67*height||a.h>1.36*height?1:clamp(height/a.h,.84,1.2)
      a.slope=slope
      letters.push(a)
    }
  }
  // A dot, tone mark or short crossbar moves with the letter underneath. Search
  // only in its neighbourhood. Leave isolated operators and long fraction bars in place.
  const byX=letters.slice().sort((a,b)=>a.l-b.l)
  let start=0
  for(const s of marks.sort((a,b)=>a.x-b.x)){
    if(s.w>1.1*h)continue
    while(start<byX.length&&byX[start].r<s.x-.21*h)start++
    let target,best=Infinity
    for(let i=start;i<byX.length&&byX[i].l<=s.x+.21*h;i++){
      const a=byX[i],dx=Math.max(0,a.l-s.x,s.x-a.r),dy=Math.max(0,a.t-s.b,s.t-a.b)
      if(dx>.21*h||dy>.93*h||s.t>a.b+.35*h)continue
      const score=dx*3+dy+.16*Math.abs(s.x-a.x)
      if(score<best){target=a;best=score}
    }
    target?.marks.push(s)
  }
  return letters
}

// A bounded arc-length neighbourhood works even for repeated samples. Keep endpoints,
// corners and pointed joins intact, and never average pressure across a movement.
function soften(pts,h){
  const reach=h*.19
  return pts.map((p,i)=>{
    const [x,y]=p
    if(!i||i===pts.length-1)return p
    let j=i,k=i
    while(j>0&&i-j<12&&Math.hypot(pts[j][0]-x,pts[j][1]-y)<reach)j--
    while(k<pts.length-1&&k-i<12&&Math.hypot(pts[k][0]-x,pts[k][1]-y)<reach)k++
    const u=pts[j][0]-x,v=pts[j][1]-y,s=pts[k][0]-x,t=pts[k][1]-y
    const a=Math.hypot(u,v),b=Math.hypot(s,t)
    if(!a||!b)return p
    const straight=-(u*s+v*t)/(a*b)
    const f=clamp((straight-.52)*1.6,0,.82)*Math.min(1,reach/Math.max(a,b))
    if(!f)return p
    // Sample the inside of both arms too, so periodic jitter cannot slip
    // through when both outside samples happen to be on the same side.
    let dx=0,dy=0,weight=0
    for(let n=j;n<=k;n++){
      if(n===i)continue
      const ax=pts[n][0]-x,ay=pts[n][1]-y
      const w=(n<i?b/(i-j):a/(k-i))*(1-.65*Math.abs(n-i)/(n<i?i-j:k-i))
      dx+=ax*w;dy+=ay*w;weight+=w
    }
    // Only take the component across the stroke, even if the pen changed speed.
    const nx=t-v,ny=u-s,d=(dx*nx+dy*ny)*f/(weight*(nx*nx+ny*ny))
    return [x+d*nx,y+d*ny,p[2]]
  })
}

// Cache the geometry for one dialog. All previews start from the same original.
export function prepareWriting(strokes){
  const boxes=strokes.map(measure).filter(s=>s.h>=0)
  const heights=boxes.filter(s=>s.h>0&&s.w<=s.h*6).map(s=>s.h)
  const h=heights.length?quantile(heights,.66):0
  const letters=h?layout(strokes,boxes,h):[]
  const plan=new Map()
  for(const a of letters){
    for(const s of a.body)plan.set(s.id,{a,soft:soften(strokes[s.id],Math.min(a.h,h))})
    for(const s of a.marks)plan.set(s.id,{a})
  }
  return ({amount=.7,baseline=true,slant=true,size=true,spacing=true,smooth=true}={})=>{
    const f=clamp(amount,0,1)
    return strokes.map((pts,i)=>{
      const step=plan.get(i)
      if(!step||!f||!(baseline||slant||size||spacing||smooth))return pts
      const {a,soft}=step,k=size?a.scale:1,lean=slant?a.slope:0
      const dx=spacing?a.dx:0,dy=baseline?a.dy:0
      return pts.map(([x,y,p],j)=>{
        const [u,v]=smooth&&soft?soft[j]:pts[j]
        const X=a.x+k*(u-a.x-lean*(v-a.b))+dx,Y=a.b+k*(v-a.b)+dy
        return [x+f*(X-x),y+f*(Y-y),p]
      })
    })
  }
}
export function beautify(strokes,options){return prepareWriting(strokes)(options)}
