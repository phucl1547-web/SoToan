// Puts the letters of a word on one line, brings them to one height, sets them upright and evens the gaps, as far as asked.
// autowriting.js has told which strokes are one letter and which marks belong to it. Every letter keeps its shape: it is
// moved, sized and leaned as a whole, with its marks. Heights: an x reaches from the line to the top line, an h above
// it, and the tail of a g hangs below the line and says nothing about where the letter stands.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const middle=l=>{const s=l.slice().sort((a,b)=>a-b),n=(s.length-1)/2;return s.length?(s[Math.floor(n)]+s[Math.ceil(n)])/2:0}

// How far the stems lean: x for each y, downwards. The long straight parts tell it, an o or a c says nothing
export function lean(letters,H){
  const v=[]
  for(const a of letters)for(const {coarse:p} of a.body)for(let i=1,from=0;i<=p.length;i++){
    const y=i<p.length?p[i][1]-p[i-1][1]:0
    if(y&&Math.abs(p[i][0]-p[i-1][0])<.8*Math.abs(y)&&(i-1===from||y*(p[i-1][1]-p[from][1])>0))continue
    const [a0,a1]=p[from],x=p[i-1][0]-a0,h=p[i-1][1]-a1,l=Math.hypot(x,h)
    if(l>=.6*H&&p.slice(from,i).every(([u,w])=>Math.abs((u-a0)*h-(w-a1)*x)<.09*H*l))v.push([x/h,l])
    from=y&&i-1>from&&Math.abs(p[i][0]-p[i-1][0])<.8*Math.abs(y)?i-1:i
  }
  const all=v.reduce((n,[,l])=>n+l,0);if(all<1.2*H)return null
  v.sort((a,b)=>a[0]-b[0]);let n=0
  const m=v.find(([,l])=>(n+=l)>=all/2)[0]
  // The two legs of a v lean both ways: where the stems do not agree, nobody knows
  return v.reduce((n,[g,l])=>Math.abs(g-m)<.14?n+l:n,0)<.6*all?null:clamp(m,-.45,.45)
}

// Whatever carries a horn, a hat, a tone or a dot is a vowel or an i, and none of these is tall unless it is a capital
const vowel=(a,X)=>a.h<1.5*X&&a.marks.some(m=>m.role!=='bar')
// What each letter costs if it is an a, an h or a g, for a top line T and a foot line B that lie X apart. h and g are half
// as high again as an a, or more
const costs=(a,T,B,X)=>{
  const top=Math.abs(a.t-T),foot=Math.abs(a.b-B),short=Math.max(0,1.45*X-a.h)
  return [top+foot,vowel(a,X)?Infinity:foot+short,top+short]
}

// The two lines that explain most letters: top of an x and foot. Far off for one letter costs no more than for another.
// `usual`, if known, is how far apart they are in the words around it: two letters alone do not tell
export function lines(letters,H,usual){
  let best=null
  for(const a of letters)for(const b of letters){
    const T=a.t,B=b.b,X=B-T;if(X<.45*H||X>1.9*H)continue
    // Between equals the smaller height: in "la" the a tells it
    const c=letters.reduce((n,l)=>{const [low,tall,tail]=costs(l,T,B,X);return n+Math.min(.6*X,low,tall+.16*X,tail+.16*X)/X},0)+.02*X/H+(usual?.8*Math.abs(Math.log(X/usual)):0)
    if(!best||c<best.c)best={c,T,B,X}
  }
  if(!best)return null
  const {T,B,X}=best
  const kind=a=>{
    const [low,tall,tail]=costs(a,T,B,X),top=Math.abs(a.t-T),foot=Math.abs(a.b-B)
    if(foot<=.5*X&&a.h>1.1*X&&bar(a))return 'tall'
    // An n written too large is left as it is rather than an h pressed down to an n: low is only what clearly is
    if(low<=Math.min(tall,tail)+.05*X&&a.h>=.6*X&&foot<=.6*X)return 'low'
    return foot<=.5*X&&foot<=top&&tall<Infinity?'tall':top<=.5*X&&a.h>1.2*X?'tail':'other'
  }
  const kinds=letters.map(kind),of=(...k)=>letters.filter((_,i)=>k.includes(kinds[i])),low=of('low'),stand=of('low','tall')
  const foot=stand.length?middle(stand.map(a=>a.b)):B
  const x=low.length?middle(low.map(a=>a.h)):foot-(of('tail').length?middle(of('tail').map(a=>a.t)):T)
  return {foot,x:clamp(x,.7*X,1.4*X),kinds}
}
// t is lower than h and l, and a tail is neither
const bar=a=>a.marks.some(m=>m.role==='bar'),sort=(a,kind)=>kind==='tall'&&bar(a)&&a.body.length<2?'t':kind

// How much higher than an x this hand writes a t, an h and a g: from all the words at once, if there are enough of them
export function manner(words){
  const all={}
  for(const {letters,own} of words)for(const [i,a] of letters.entries())if(own.kinds[i]==='tall'||own.kinds[i]==='tail')(all[sort(a,own.kinds[i])]??=[]).push(a.h/own.x)
  return Object.fromEntries(Object.entries(all).filter(([,l])=>l.length>1).map(([k,l])=>[k,middle(l)]))
}

// A few letters without a mark: ta, cho, and just as well x₁ or a². Letters of a word are as high as the others and stand
// on the same line. One that comes later and hangs a little, floats, is small, or is a bare stick, may be an index
export function plainly(letters,to){
  const X=to.x
  return letters.every((a,i)=>{
    const h=a.h/X,foot=(a.b-to.foot)/X,top=(a.t-to.foot)/X+1,before=letters.slice(0,i)
    const low=h>.78&&h<1.32&&Math.abs(foot)<.26,tall=h>=1.32&&h<2.4&&Math.abs(foot)<.26,tail=h>=1.32&&h<2.6&&Math.abs(top)<.3
    if(!low&&!tall&&!tail)return false
    if(h<1.45&&a.w<.36*a.h)return false
    if(!i||tail||tall)return true
    const stand=before.filter(b=>(b.b-to.foot)/X<.3)
    return !stand.length||a.b-Math.max(...stand.map(b=>b.b))<.12*X&&a.h>.86*Math.min(X,...before.filter(b=>b.h<1.32*X).map(b=>b.h))
  })
}

// What the words right beside it on the line stand on, how high they are and how far they lean. One that was there before
// counts double. A hand that leans goes on leaning: what looks untidy is one word that leans otherwise than the rest
export function level(own,others){
  let foot=own.foot,x=Math.log(own.x),leans=own.lean===null?[]:[own.lean],n=1
  for(const {foot:f,x:h,lean:g,fixed} of others){
    if(Math.abs(Math.log(h/own.x))>.35||Math.abs(f-own.foot)>.55*own.x)continue
    const w=fixed?2:1;foot+=f*w;x+=Math.log(h)*w;n+=w;if(g!==null)for(let i=0;i<w;i++)leans.push(g)
  }
  return {foot:foot/n,x:Math.exp(x/n),lean:leans.length?middle(leans):null}
}

// Smooth along the stroke. Ends and corners stay where they are, and near them less is taken
export function smooth(pts,X,amount){
  const n=pts.length;if(n<5)return pts
  const way=[0];for(let i=1;i<n;i++)way.push(way[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]))
  const all=way[n-1];if(all<.3*X)return pts
  const arm=.13*X,keep=[0]
  let j=0,k=0,at=-1,sharp=.45
  for(let i=1;i<n-1;i++){
    while(j<i-1&&way[i]-way[j+1]>=arm)j++
    while(k<n-1&&(k<=i||way[k]-way[i]<arm))k++
    if(way[i]-way[j]<arm*.8||way[k]-way[i]<arm*.8)continue
    const u=pts[i][0]-pts[j][0],v=pts[i][1]-pts[j][1],s=pts[k][0]-pts[i][0],t=pts[k][1]-pts[i][1],c=(u*s+v*t)/((Math.hypot(u,v)*Math.hypot(s,t))||1)
    // The sharpest point of a corner, one for each
    if(c<sharp){if(at>=0&&way[i]-way[at]<arm)keep.pop();keep.push(at=i);sharp=c}
    else if(at>=0&&way[i]-way[at]>=arm){at=-1;sharp=.45}
  }
  keep.push(n-1)
  // Taken twice, the second time from what the first took away: a bow keeps its height, only the trembling goes
  const wide=.17*X*(.4+.6*amount),run=q=>{
    let next=1,f=0,b=0
    return q.map((p,i)=>{
      while(next<keep.length-1&&keep[next]<i)next++
      const sigma=Math.min(wide,Math.min(way[i]-way[keep[next-1]],way[keep[next]]-way[i])*.5)
      if(!(sigma>1e-6))return p
      const reach=2.2*sigma
      while(way[i]-way[f]>reach)f++
      while(f>0&&way[i]-way[f-1]<=reach)f--
      b=Math.max(b,i);while(b>i&&way[b]-way[i]>reach)b--
      while(b<n-1&&way[b+1]-way[i]<=reach)b++
      let x=0,y=0,w=0
      for(let k=f;k<=b;k++){const d=(way[k]-way[i])/sigma,m=Math.exp(-d*d/2)*(way[Math.min(n-1,k+1)]-way[Math.max(0,k-1)]+1e-9);x+=m*q[k][0];y+=m*q[k][1];w+=m}
      return [x/w,y/w]
    })
  }
  const once=run(pts),left=run(pts.map((p,i)=>[p[0]-once[i][0],p[1]-once[i][1]]))
  return pts.map((p,i)=>i&&i<n-1?[p[0]+amount*(once[i][0]+left[i][0]-p[0]),p[1]+amount*(once[i][1]+left[i][1]-p[1]),p[2]]:p)
}

// One movement for each letter: k its size, lean how far the top goes back, dx and dy. `to` is the line and height wanted.
// `gentle`: a few letters that may be a name keep their size almost
export function moves(letters,own,to,o,{lean=0,gentle=false,usual={}}={}){
  const f=o.amount,X=own.x,all=to.x/X,[small,large]=gentle?[.92,1.1]:[.78,1.28]
  const plan=letters.map((a,i)=>{
    const kind=own.kinds[i];let k=1
    if(o.size){
      const r=usual[sort(a,kind)]
      k=kind==='low'?to.x/a.h:r&&Math.abs(a.h/X/r-1)<.25?r*to.x/a.h:all
      k=1+f*(clamp(k,small,large)-1)
    }
    // Where the letter stands, or for a tail hangs, before and after
    const hang=kind==='tail',from=hang?a.t:a.b,goal=kind==='other'?a.b+to.foot-own.foot:hang?to.foot-to.x:to.foot
    // The round part of a g may reach a little higher or lower, that is no fault
    const d=clamp(goal-from,-.5*X,.5*X),slack=hang?.07*X:0
    return {a,k,pin:from,dy:o.baseline?f*Math.sign(d)*Math.max(0,Math.abs(d)-slack):0,dx:0,foot:hang?a.t+X:a.b,lean:f*lean}
  })
  if(o.spacing&&letters.length>1){
    // Gaps as they are after that, in the order of the letters
    const row=plan.slice().sort((p,q)=>p.a.cx-q.a.cx),l=p=>p.a.cx-p.k*p.a.w/2,r=p=>p.a.cx+p.k*p.a.w/2,gaps=row.slice(1).map((p,i)=>l(p)-r(row[i]))
    const ideal=clamp(middle(gaps),.1*X,.5*X);let shift=0
    for(const [i,p] of row.entries()){if(i)shift+=ideal-gaps[i-1];p.dx=shift}
    const mean=row.reduce((n,p)=>n+p.dx,0)/row.length
    for(const p of row)p.dx=f*clamp(p.dx-mean,-.4*X,.4*X)
  }
  return plan
}
export const place=({a,k,pin,dy,dx,foot,lean},pts)=>pts.map(([x,y,p])=>[a.cx+k*(x-a.cx-lean*(y-foot))+dx,pin+k*(y-pin)+dy,p])
