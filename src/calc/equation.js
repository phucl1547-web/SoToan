import {complexRow} from './complex.js'
import {complexRoot,q,add,sub,mul,div,neg,sqrt,real,check,rational} from './numbers.js'
import {sup,format,minus} from './display.js'
import {grid,matrix} from './grid.js'

function linear(data) {
  const a=data.map(row=>row.slice()), n=a.length
  let r=0
  for (let j=0;j<n;j++) {
    let pivot=r
    for (let i=r+1;i<n;i++) if (Math.abs(a[i][j].v)>Math.abs(a[pivot][j].v)) pivot=i
    if (!a[pivot][j].v) continue
    const row=a[pivot]
    a[pivot]=a[r]
    a[r]=row.map(x=>div(x,row[j]))
    for (let i=0;i<n;i++) if (i!==r) a[i]=a[i].map((x,k)=>sub(x,mul(a[i][j],a[r][k])))
    r++
  }
  if (r<n) return [a.slice(r).some(row=>row[n].v)?'No Solution':'Infinite Solution']
  return a.map((row,i)=>['xyzt'[i]+'=',row[n]])
}
const at=(p,x)=>p.reduce((y,a)=>add(mul(x,y),a))
const derivative=p=>p.slice(0,-1).map((a,i)=>mul(a,q(p.length-i-1)))
const complex=(a,b)=>b.v?{...a,im:b}:a
function quadratic([a,b,c]) {
  const d=sub(mul(b,b),mul(q(4),mul(a,c))), den=mul(q(2),a)
  const u=div(neg(b),den),v=div(sqrt(d.v<0?neg(d):d),den)
  return d.v<0?[complex(u,v),complex(u,neg(v))]:[add(u,v),sub(u,v)]
}
// Use stationary points to isolate real roots, including tangencies.
function isolate(p) {
  if (p.length===3) return quadratic(p).filter(x=>!x.im).map(x=>x.v)
  const a=p.map(x=>x.v/p[0].v),bound=1+Math.max(...a.slice(1).map(Math.abs))
  const val=x=>a.reduce((v,z)=>v*x+z)
  const points=[-bound,...isolate(derivative(p)).sort((a,b)=>a-b),bound], out=[]
  for (let j=1;j<points.length;j++) {
    let l=points[j-1],r=points[j],s=val(l)
    if (Math.abs(s)<1e-12) out.push(l)
    if (s*val(r)>=0) continue
    for (let k=0;k<100;k++) {
      const m=(l+r)/2
      if (s*val(m)>0) l=m
      else r=m
    }
    out.push((l+r)/2)
  }
  return out
}
function recover(p,x) {
  for (let i=1;i<=500;i++) {
    const n=Math.round(x*i)
    if (Math.abs(x*i-n)<1e-6) {
      const a=q(n,i)
      if (at(p,a).v===0) return a
    }
  }
  return real(x)
}
// Split a depressed quartic when the squared linear coefficient is rational.
function factorQuartic(p) {
  const [,b,c,d,e]=p.map(a=>div(a,p[0]))
  const shift=div(b,q(4)),square=mul(shift,shift)
  const u=sub(c,mul(q(6),square))
  const v=add(d,mul(shift,sub(mul(q(8),square),mul(q(2),c))))
  const w=sub(add(e,mul(square,sub(c,mul(q(3),square)))),mul(shift,d))
  if (!v.v) {
    return roots([q(1),q(0),u,q(0),w]).map(x=>sub(x,shift))
  }
  const resolvent=[q(1),mul(q(2),u),sub(mul(u,u),mul(q(4),w)),neg(mul(v,v))]
  for (const candidate of isolate(resolvent)) {
    if (candidate<=0) continue
    const z=recover(resolvent,candidate),h=sqrt(z)
    if (!rational(h)) continue
    return [h,neg(h)].flatMap(a=>{
      const constant=div(sub(add(u,z),div(v,a)),q(2))
      return quadratic([q(1),a,constant]).map(x=>sub(x,shift))
    })
  }
}
function roots(p) {
  if (p.length===3) return quadratic(p)
  if (p.length===5 && !p[1].v && !p[3].v) {
    const ys=quadratic([p[0],p[2],p[4]])
    return ys.flatMap(y=>{
      if (!y.im) return quadratic([q(1),q(0),neg(y)])
      const a=complexRoot(y)
      return [a,neg(a)]
    })
  }
  if (p.length===5 && p.every(rational)) {
    const split=factorQuartic(p)
    if (split) return split
  }
  const candidates=isolate(p).map(x=>recover(p,x))
  const x=candidates.find(x=>x.t)||candidates[0]
  if (x) {
    const out=[p[0]]
    for (const a of p.slice(1,-1)) out.push(add(a,mul(x,out.at(-1))))
    return [x,...roots(out)]
  }
  // A quartic without real zeros factors into two real quadratics.
  const [,b,c,d,e]=p.map(a=>a.v/p[0].v)
  const u=c-3*b*b/8,v=d-b*c/2+b**3/8,w=e-b*d/4+b*b*c/16-3*b**4/256
  const z=Math.max(...isolate([1,2*u,u*u-4*w,-v*v].map(real)),0)
  const h=Math.sqrt(z)
  const pair=[1,-1].flatMap(s=>quadratic([real(1),real(s*h),real((u+z-(h?s*v/h:0))/2)]))
  return pair.map(a=>complex(real(a.v-b/4),a.im||q(0)))
}
const sorted=p=>roots(p).sort((a,b)=>Number(!!a.im)-Number(!!b.im)||b.v-a.v||(b.im?.v||0)-(a.im?.v||0))
  .filter((a,i,arr)=>!i || Math.abs(a.v-arr[i-1].v)>1e-9 || Math.abs((a.im?.v||0)-(arr[i-1].im?.v||0))>1e-9)
function polynomial(p,s) {
  check(p[0].v!==0)
  const xs=sorted(p).filter(a=>s.complex || !a.im)
  // Three real cubic branches are shown from the two outer roots inward.
  if (p.length===4 && xs.length===3 && !xs.some(x=>x.im)) xs.unshift(xs.pop())
  const pages=xs.map((x,i)=>[['x',...(xs.length>1?[{t:'sub',a:[String(i+1)]}]:[]),'='],x])
  if (!pages.length) pages.push('No Real Roots')
  const d=derivative(p)
  const critical=p.length===3?[div(neg(d[1]),d[0])]:p.length===4?sorted(d).filter(x=>!x.im):[]
  if (p.length===4 && p[0].v>0) critical.reverse()
  if (p.length===3 || critical.length===2) for (const x of critical) {
    const type=at(derivative(d),x).v>0?'Min':'Max'
    pages.push(['x=',x,type],['y=',at(p,x),type])
  }
  return pages
}
const degreePrompt=['Polynomial','Degree?','','Select 2~4']
function term(n) {
  return n?['x',...(n>1?[sup(n)]:[])]:[]
}
const formula=n=>Array.from({length:n+1},(_,i)=>[(i?'+':'')+'abcde'[i],...term(n-i)]).flat()
function coefficient(a,i) {
  return (i && a.v>=0?'+':'')+minus(+a.v.toPrecision(6))
}
export function equation(c) {
  const {list,lines,right}=c
  let g,pages,index=0,form,degree,decimal=false
  function options() {
    list(null,['Simul Equation','Polynomial'],j=>{
      list(j?'Degree':'Unknowns',['2','3','4'],i=>setup(i+2,j),4,false,2,j?degreePrompt:['Simul Equation','Number of','Unknowns?','Select 2~4'])
    })
  }
  function setup(n,poly) {
    pages=null
    const data=matrix(poly?1:n,n+1,()=>q(0))
    degree=poly?n:0
    form=poly?formula(n):null
    g=grid(c,data,{form,cell:(a,_,i)=>poly?[coefficient(a,i),...term(n-i)]:
      i===n?['='+coefficient(a,0)]:[coefficient(a,i),'xyzt'[i]],
      finish(){
        pages=poly?polynomial(data[0],c.s):linear(data)
        index=0
        decimal=c.s.io%2===0 || degree===4
      },cancel(){setup(n,poly)}})
  }
  options()
  return {options,marks:()=>({up:!!pages && index>0,down:!!pages && typeof pages[index]!=='string' && index<pages.length-1,cplx:!!degree && c.s.complex}),
    store(key) {
      if (!pages || typeof pages[index]==='string') return false
      c.mem[key]=pages[index][1]
      return true
    },
    view(){
      if (!pages) return g?.view()||lines('Select type','[OPTN]')
      const page=pages[index]
      if (typeof page==='string') return lines(right([page]))
      const [name,x,type]=page
      const style=decimal?'decimal':'exact'
      const row=complexRow(x,c.s,style)
      const say=(...rows)=>{const v=lines(...rows);return {...v,answer:true,lines:v.lines.map((l,i,a)=>({...l,upright:i<a.length-1}))}}
      if (!degree) return say(name,right(row))
      if (type) {
        const title=[type+' of y=',...form]
        return degree===2?say(title,name,right(row)):say('Local '+type+' of',['y=',...form],name,right(row))
      }
      const header=degree===4?['ax',sup(4),'+bx',sup(3),'+···+e']:form
      return say([...header,'=0'],name,right(row))
    },
    press(id,S,A,k) {
      if (!g) {options();return true}
      if (!pages) return g.press(id,S,A,k)
      if (id==='ac' || id==='eq' && index===pages.length-1) pages=null
      else if (id==='eq'||id==='down') index=Math.min(index+1,pages.length-1)
      else if (id==='up') index=Math.max(0,index-1)
      else if (id==='sd') decimal=!decimal
      else if (id==='sto' && typeof pages[index]!=='string') return false
      return true
    }}
}

function intervals(p,sign,s,cRight) {
  const xs=sorted(p).filter(x=>!x.im).reverse()
  const inclusive=sign>=2,rel=inclusive?'≤':'<'
  const good=Array.from({length:xs.length+1},(_,i)=>{
    const x=i===0?(xs[0]?.v||0)-1:i===xs.length?xs.at(-1).v+1:(xs[i].v+xs[i-1].v)/2
    return (at(p,real(x)).v>0)===(sign%2===0)
  })
  const out=[],bounds=[]
  const endpoint=x=>{
    const name='abcd'[bounds.length]
    bounds.push([name,x])
    return name
  }
  const fmt=x=>format(x,s,s.io%2?'exact':'decimal')
  for (let i=0;i<good.length;i++) {
    if (!good[i]) {
      if (inclusive && i && !good[i-1]) out.push(['x=',endpoint(xs[i-1])])
      continue
    }
    const left=xs[i-1]
    while (inclusive && good[i+1]) i++
    const right=xs[i]
    if (!left && !right) return [cRight(['All Real Numbers'])]
    out.push([...(left?[endpoint(left),rel]:[]),'x',...(right?[rel,endpoint(right)]:[])])
  }
  if (!out.length) return [cRight(['No Solution'])]
  const header=out.map(r=>r.join('')).join(',')
  const values=new Map(bounds)
  const rows=out.map(r=>r.flatMap(k=>values.has(k)?fmt(values.get(k)):[k]))
  if (s.io!==1 && bounds.length<=3) return [header,...bounds.map(([k,x])=>[k+'=',...fmt(x)])]
  if (rows.length>2) return [header,...rows.map(cRight)]
  return [header,cRight(rows.flatMap((r,i)=>i?[',',...r]:r))]
}
export function inequality(c) {
  let g,answer,form
  const {lines,list}=c
  function degree() {
    list('Degree',['2','3','4'],i=>{
      const n=i+2
      const terms=Array.from({length:n+1},(_,j)=>(j?'+':'')+'abcde'[j]+(j===n?'':'x'+('  ²³⁴'[n-j]||'').trim())).join('')
      const forms=['>','<','≥','≤'].map(op=>terms+op+'0')
      list(null,forms,sign=>{
        const relation=forms[sign].slice(-2)
        form=[...formula(n),relation]
        answer=null
        const data=matrix(1,n+1,()=>q(0))
        g=grid(c,data,{form,cell:(a,_,i)=>[coefficient(a,i),...term(n-i),...(i===n?[relation]:[])],finish(){
          check(data[0][0].v!==0)
          answer=intervals(data[0],sign,c.s,c.right)
        },cancel(){data[0].fill(q(0));g.move(0,0)}})
      })
    },4,false,2,degreePrompt)
  }
  degree()
  return {options:()=>list(null,['Polynomial'],degree),
    view:()=>answer?{kind:'lines',answer:true,lines:lines(...answer).lines.map(l=>({...l,upright:true}))}:g?.view()||lines('Degree','[OPTN]'),
    press(id,S,A,k) {
      if (!g) degree()
      else if (answer) {
        if (id==='ac'||id==='eq') answer=null
      } else g.press(id,S,A,k)
      return true
    }}
}
