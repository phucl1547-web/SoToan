import {re,im,pair,argument,magnitude,complexRoot,check,fail,q,real,pi,literal,add,sub,mul,div,neg,power,sqrt,gcd,trig,scale,angleValue} from './numbers.js'
import {digit,variable} from './editor.js'
import {symbols,exponents} from './display.js'
import {constant,convert} from './catalog.js'

export function tick(c) {
  if (performance.now()>c.deadline) fail('Time Out')
}
function perm(n,r,choose) {
  check(Number.isInteger(n) && Number.isInteger(r) && n>=r && r>=0 && n<1e10)
  if (choose) r=Math.min(r,n-r)
  let a=1n
  for (let i=1;i<=r;i++) {
    a=a*BigInt(n-i+1)/(choose?BigInt(i):1n)
    check(a<10n**100n)
  }
  return q(a)
}
function binary(k,a,b,c) {
  if (a.data || b.data) return c.t.mode.binary(k,a,b)
  if (a.im || b.im) check(c.mode===1 && ['+','−','×','÷','⌟','^'].includes(k))
  const x=a.v,y=b.v
  switch (k) {
    case '+': return add(a,b)
    case '−': {
      // Near cancellation exposes the calculator's 15-digit decimal registers.
      if (!a.im && !b.im && (!a.t || !b.t) && Math.abs(x-y)<.01*Math.abs(x)) {
        const scale=10**(14-Math.floor(Math.log10(Math.abs(x))))
        const delta=Math.round(x*scale)-Math.round(y*scale)
        return real(Math.abs(delta)<10?0:delta/scale)
      }
      return sub(a,b)
    }
    case '×': return mul(a,b)
    case '÷': case '⌟': return div(a,b)
    case '^': return power(a,b)
    case 'root': return power(b,div(q(1),a))
    case '∠': return pair(mul(a,trig('cos',b,c.s.angle)),mul(a,trig('sin',b,c.s.angle)))
    case 'nPr': case 'nCr': return perm(x,y,k==='nCr')
    case '÷R':
      if ([x,y].every(v=>Number.isInteger(v) && v>=0 && v<1e10) && y) {
        c.remainder=x%y
        c.quotient=q(Math.floor(x/y))
        return c.quotient
      }
      return div(a,b)
    default: fail('Syntax')
  }
}
function apply(k,args,c) {
  const [a,b]=args,x=a?.v,y=b?.v,s=c.s
  if (args.some(x=>x.data) || k==='Identity') return c.t.mode.apply(k,args)
  if (args.some(x=>x.im)) check(c.mode===1 && ['','Arg','Conjg','ReP','ImP','Abs','√'].includes(k))
  const two=['Pol','Rec','GCD','LCM','RanInt#']
  check(args.length===(two.includes(k)?2:1) || k==='log' && args.length===2,'Argument')
  switch (k) {
    case '': return a
    case 'Arg': return argument(a,s.angle)
    case 'Conjg': return pair(re(a),neg(im(a)))
    case 'ReP': return re(a)
    case 'ImP': return im(a)
    case '√': return c.mode===1?complexRoot(a):sqrt(a)
    case '³√': return power(a,q(1,3))
    case 'sin': case 'cos': case 'tan': return trig(k,a,s.angle)
    case 'sin⁻¹': case 'cos⁻¹': case 'tan⁻¹': return angleValue(Math['a'+k.slice(0,3)](x),s.angle)
    case 'sinh': case 'cosh': case 'tanh': return real(Math[k](x))
    case 'sinh⁻¹': case 'cosh⁻¹': case 'tanh⁻¹': return real(Math['a'+k.slice(0,4)](x))
    case 'ln': return real(Math.log(x))
    case '10^': return power(q(10),a)
    case 'e^': return real(Math.exp(x))
    case 'log':
      check(x>0 && (!b || x!==1 && y>0))
      return real(b?Math.log(y)/Math.log(x):Math.log10(x))
    case 'Abs': return a.im?magnitude(a):x<0?neg(a):a
    case 'Int': return q(Math.trunc(x))
    case 'Intg': return q(Math.floor(x))
    case 'Rnd': {
      const f=10**s.digits
      return real(s.format==='FIX'?Math.sign(x)*Math.round((Math.abs(x)+Math.abs(x)*Number.EPSILON)*f)/f:Number(x.toPrecision(s.format==='SCI'?s.digits||10:10)))
    }
    case 'RanInt#':
      check(Number.isInteger(x) && Number.isInteger(y) && x<y && y-x<1e10 && Math.max(Math.abs(x),Math.abs(y))<1e10)
      return q(x+Math.floor(c.random()*(y-x+1)))
    case 'GCD': case 'LCM': {
      check([x,y].every(v=>Number.isInteger(v) && Math.abs(v)<1e10 && (k==='GCD'||v>=0)))
      const g=gcd(BigInt(x),BigInt(y))
      return q(k==='GCD'?g:g?BigInt(x)*BigInt(y)/g:0n)
    }
    case 'Pol': case 'Rec': {
      const pol=k==='Pol'
      check(pol?x!==0 || y!==0:x>=0)
      const r=pol?sqrt(add(mul(a,a),mul(b,b))):mul(a,trig('cos',b,s.angle))
      const t=pol?angleValue(Math.atan2(y,x),s.angle):mul(a,trig('sin',b,s.angle))
      c.pair=[pol?'r=':'x=',r,pol?'θ=':'y=',t]
      return r
    }
    default: fail('Syntax')
  }
}
function calculus(k,fs,c) {
  const diff=k==='diff', integral=k==='int', size=diff?2:3
  check(fs.length===size || (integral||diff) && fs.length===size+1,'Argument')
  const lo=fs[1](),hi=diff?null:fs[2]()
  const a=lo.v,b=hi?.v, tol=fs[size]?.().v??1e-10
  check(tol>=1e-14,'Argument')
  const old=c.mem.x
  const f=x=>{
    tick(c)
    c.mem.x=real(x)
    return fs[0]().v
  }
  try {
    if (diff) {
      let h=Math.max(1,Math.abs(a))*.001, last
      for (let i=0;i<16;i++,h/=2) {
        const v=(8*(f(a+h)-f(a-h))-(f(a+2*h)-f(a-2*h)))/(12*h)
        if (Math.abs(v-last)<tol*Math.max(1,Math.abs(v))) return real(Math.abs(v)<1e-13?0:v)
        last=v
      }
      fail('Time Out')
    }
    if (integral) {
      function area(l,r,u,m,v,eps,depth) {
        const mid=(l+r)/2,p=f((l+mid)/2),t=f((mid+r)/2)
        const coarse=(r-l)*(u+4*m+v)/6, fine=(r-l)*(u+4*p+2*m+4*t+v)/12
        if (Math.abs(fine-coarse)<=15*eps) return fine+(fine-coarse)/15
        if (!depth) fail('Time Out')
        return area(l,mid,u,p,m,eps/2,depth-1)+area(mid,r,m,t,v,eps/2,depth-1)
      }
      let sum=0
      for (let i=0;i<8;i++) {
        const l=a+(b-a)*i/8,r=a+(b-a)*(i+1)/8
        sum+=area(l,r,f(l),f((l+r)/2),f(r),Math.min(tol,1e-10)/8,24)
      }
      // Preserve a symbolic interval when the integral agrees to roundoff.
      if ((lo.t?.π || hi.t?.π) && b!==a) {
        const factor=Math.round(sum/(b-a))
        if (factor && Math.abs(sum-factor*(b-a))<=1e-14*Math.abs(sum)) return mul(q(factor),sub(hi,lo))
      }
      return real(sum)
    }
    check(Number.isInteger(a) && Number.isInteger(b) && a<=b && a> -1e10 && b<1e10)
    if (b-a>1000000) fail('Time Out')
    let r=q(k==='sum'?0:1)
    for (let i=a;i<=b;i++) {
      tick(c)
      c.mem.x=q(i)
      r=(k==='sum'?add:mul)(r,fs[0]())
    }
    return r
  } finally {
    c.mem.x=old
  }
}

const priority={'+':2,'−':2,'×':3,'÷':3,'÷R':3,'·':4,nPr:5,nCr:5,'∠':5,'⌟':9}
export function compile(row,c,offset=0,groups) {
  let i=0,depth=0
  function parse(subrow) {
    const pos=i-1
    const key=Object.keys(row[pos]).find(k=>row[pos][k]===subrow)
    function locate(e) {
      e.path=[[pos+offset,key],...(e.path||[])]
      throw e
    }
    try {
      const fn=compile(subrow,c,0,groups)
      return ()=>{
        try {return fn()} catch (e) {locate(e)}
      }
    } catch (e) {locate(e)}
  }
  function wrap(pos,fn) {
    return ()=>{
      try {return fn()} catch (e) {
        if (e.pos===undefined) e.pos=offset+pos
        throw e
      }
    }
  }
  function exponent() {
    const sign=row[i]
    if (['−','﹣','+'].includes(sign)) i++
    const start=i
    while (digit(row[i])) i++
    if (start===i || row[i]==='.' || row[i]==='×10') fail('Syntax',offset+i)
    const n=Number(row.slice(start,i).join(''))
    check(n<=99)
    return power(q(10),q(sign==='−' || sign==='﹣'?-n:n))
  }
  function atom() {
    const p=i,k=row[i++]
    if (['−','﹣','+'].includes(k)) {
      const r=expression(8)
      return k==='+'?r:()=>binary('×',q(-1),r(),c)
    }
    if (digit(k) || k==='.') {
      while (digit(row[i]) || row[i]==='.') i++
      const str=row.slice(p,i).join('')
      let dots=''
      if (row[i]?.t==='dots') {
        const cycle=row[i++].a
        check(str.includes('.') && cycle.length && cycle.every(digit),'Syntax')
        dots=cycle.join('')
      }
      const a=literal(str,dots)
      return ()=>a
    }
    if (k==='i') return ()=>pair(q(0),q(1))
    if (typeof k==='string' && k.startsWith('$')) return ()=>c.t.mode.resolve(k.slice(1))
    if (k==='π') return ()=>pi
    if (k==='e') return ()=>real(Math.E)
    if (k==='Ran#') return ()=>q(Math.floor(c.random()*1000),1000)
    if (k==='×10') {
      const a=exponent()
      return ()=>a
    }
    if (variable(k) || k==='Ans' || k==='PreAns') return wrap(p,()=>{
      const value=c.mem[k]
      check(!value.im || c.mode===1)
      return value
    })
    if (typeof k==='string' && k.startsWith('#')) return ()=>real(constant[k.slice(1)])
    if (typeof k==='string' && k.endsWith('(')) {
      const name=k.slice(0,-1),args=[expression()]
      while (row[i]===',') {
        i++
        args.push(expression())
      }
      if (row[i]===')') i++
      else if (i<row.length) fail('Syntax',offset+i)
      const calc={'∫':'int','d/dx':'diff','Σ':'sum','Π':'prod'}[name]
      return wrap(p,()=>calc?calculus(calc,args,c):apply(name,args.map(f=>f()),c))
    }
    if (k?.t) {
      const a=parse(k.a), b=k.b && parse(k.b)
      switch (k.t) {
        case 'frac': return wrap(p,()=>div(a(),b()))
        case 'mixed': {
          const w=parse(k.w)
          return wrap(p,()=>add(w(),div(a(),b())))
        }
        case 'sqrt': return wrap(p,()=>c.mode===1?complexRoot(a()):sqrt(a()))
        case 'root': {
          const n=parse(k.n)
          return wrap(p,()=>binary('root',n(),a(),c))
        }
        case 'abs': return ()=>apply('Abs',[a()],c)
        case 'log': return wrap(p,()=>apply('log',[b(),a()],c))
        case 'int': case 'diff': case 'sum': case 'prod': {
          const fs=k.at?[a,parse(k.at)]:[a,parse(k.lo),parse(k.hi)]
          return wrap(p,()=>calculus(k.t,fs,c))
        }
      }
    }
    fail('Syntax',offset+p)
  }
  function expression(min=0) {
    check(++depth<=32,'Stack')
    const start=i,divisor=groups && min===4 && row[i-1]==='÷'
    let left=atom(),implicit=false
    while (i<row.length) {
      const k=row[i],p=i,l=left
      if ([')',',',':','=','≠','>','<','≤','≥'].includes(k)) break
      const postfix=typeof k==='string' && (k.startsWith('~') || k.startsWith('@'))
      if (k?.t==='sup' || ['!','%','°','²','³','⁻¹','^(','x√(','×10'].includes(k) || postfix) {
        if (postfix && min>7) break
        i++
        if (k?.t==='sup') {
          const b=k.fixed?()=>q(Number(k.a[0].replace('−','-'))):parse(k.a)
          left=wrap(p,()=>binary('^',l(),b(),c))
        } else if (k==='^(' || k==='x√(') {
          const b=expression()
          if (row[i]===')') i++
          left=wrap(p,()=>binary(k==='^('?'^':'root',l(),b(),c))
        } else if (k==='×10') {
          const scale=exponent()
          left=wrap(p,()=>mul(l(),scale))
        } else if (k==='°') {
          const parts=[]
          for (let j=1;j<=2 && digit(row[i]);j++) {
            parts.push(atom())
            if (row[i++]!=='°') fail('Syntax',offset+i-1)
          }
          left=wrap(p,()=>{
            c.dms=true
            return parts.reduce((v,f,j)=>add(v,div(f(),q(60**(j+1)))),l())
          })
        } else left=wrap(p,()=>{
          const a=l(),key=k.slice(1)
          if (a.im) check(['%','²','³','⁻¹'].includes(k))
          if (k==='!') return perm(a.v,a.v,false)
          if (k==='%') return div(a,q(100))
          if (k.startsWith('@')) return real(convert[key](a.v))
          if (k.startsWith('~')) {
            const unit={'°':'D',r:'R',g:'G'}[key]
            return unit?angleValue(a.v*scale(unit),c.s.angle):mul(a,power(q(10),q(exponents[symbols.indexOf(key)])))
          }
          return power(a,q(k==='²'?2:k==='³'?3:-1))
        })
        continue
      }
      const priorityKey=priority[k],prec=priorityKey||6
      if (prec<min) break
      if (priorityKey) i++
      else implicit=true
      const r=expression(prec+1)
      if (k==='⌟' && row[i]==='⌟') {
        i++
        const d=expression(10)
        left=wrap(p,()=>add(l(),div(r(),d())))
      } else left=wrap(p,()=>binary(priorityKey?k:'×',l(),r(),c))
    }
    if (divisor && implicit) groups.push({row,start,end:i})
    depth--
    return left
  }
  const f=expression()
  if (i!==row.length) fail('Syntax',offset+i)
  return f
}
export function solve(row,c,key) {
  const i=row.indexOf('='),l=compile(i<0?row:row.slice(0,i),c),r=i<0?()=>q(0):compile(row.slice(i+1),c,i+1)
  const f=x=>{
    tick(c)
    c.mem[key]=real(x)
    return l().v-r().v
  }
  const old=c.mem[key]
  let x=old.v
  try {
    for (let j=0;j<80;j++) {
      const y=f(x),h=Math.max(1,Math.abs(x))*1e-5
      if (y===0) return [real(x),real(0)]
      const upper=f(x+h)
      let slope
      try {slope=(upper-f(x-h))/(2*h)} catch {slope=(upper-y)/h}
      if (!slope) {
        x+=1
        continue
      }
      const step=y/slope
      x-=step
      if (Math.abs(step)<1e-12*Math.max(1,Math.abs(x))) {
        const residual=f(x)
        if (Math.abs(residual)<1e-8) return [real(x),real(Math.abs(residual)<1e-14?0:residual)]
      }
    }
  } catch (e) {
    if (e.name==='Syntax') throw e
  } finally {
    c.mem[key]=old
  }
  fail('Cannot Solve')
}
