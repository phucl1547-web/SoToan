// Real values carry an optional common denominator and signed coefficients
// indexed by square-free radicand. The separate π symbol cancels in ratios.
export function fail(name='Math',pos) {
  throw {name,pos}
}
export function check(ok,name) {
  if (!ok) fail(name)
}
export function real(v) {
  check(Math.abs(v)<1e100)
  return {v:Math.abs(v)<1e-99?0:v}
}
export function gcd(a,b) {
  while (b) [a,b]=[b,a%b]
  return a<0n?-a:a
}
function exact(t,d=1n) {
  check(d!==0n)
  let g=d
  for (const k in t) {
    if (t[k]) g=gcd(g,t[k])
    else delete t[k]
  }
  if (!Object.keys(t).length) return {v:0,t:{1:0n},d:1n}
  if (d<0n) g=-g
  d/=g
  let v=0
  for (const k in t) {
    t[k]/=g
    v+=Number(t[k])/Number(d)*(k==='π'?Math.PI:Math.sqrt(+k))
  }
  if (d>10n**160n || Object.keys(t).length>6 || v && Math.abs(v)<1e-99) return real(v)
  return {...real(v),t,d}
}
export const q=(n,d=1)=>exact({1:BigInt(n)},BigInt(d))
export const pi=exact({'π':1n})
export const rational=a=>a.t && Object.keys(a.t).length===1 && a.t[1]!==undefined
export function literal(str,dots='') {
  check(/^\d*\.?\d*$/.test(str) && str!=='.' && !!str,'Syntax')
  const d=10n**BigInt(str.split('.')[1]?.length||0), m=dots?10n**BigInt(dots.length)-1n:1n
  return q(BigInt(str.replace('.',''))*m+BigInt(dots||0),d*m)
}
export function add(a,b) {
  if (a.im || b.im) return pair(add(re(a),re(b)),add(im(a),im(b)))
  if (!a.t || !b.t) return real(a.v+b.v)
  const t={}
  for (const k in a.t) t[k]=a.t[k]*b.d
  for (const k in b.t) t[k]=(t[k]||0n)+b.t[k]*a.d
  return exact(t,a.d*b.d)
}
export function neg(a) {
  if (a.im) return pair(neg(re(a)),neg(a.im))
  if (!a.t) return real(-a.v)
  return exact({...a.t},-a.d)
}
export const sub=(a,b)=>add(a,neg(b))
export function mul(a,b) {
  if (a.im || b.im) {
    const u=re(a),v=im(a),x=re(b),y=im(b)
    return pair(sub(mul(u,x),mul(v,y)),add(mul(u,y),mul(v,x)))
  }
  if (!a.t || !b.t) return real(a.v*b.v)
  const t={}
  for (const j in a.t) for (const k in b.t) {
    let i='π', g=1n
    if (j!=='π' && k!=='π') {
      g=gcd(BigInt(j),BigInt(k))
      i=String(BigInt(j)*BigInt(k)/(g*g))
      if (+i>1e12) return real(a.v*b.v)
    } else if (j!=='1' && k!=='1') return real(a.v*b.v)
    t[i]=(t[i]||0n)+g*a.t[j]*b.t[k]
  }
  return exact(t,a.d*b.d)
}
export function div(a,b) {
  if (a.im || b.im) {
    const x=re(b),y=im(b),d=add(mul(x,x),mul(y,y))
    const n=mul(a,pair(x,neg(y)))
    return pair(div(re(n),d),div(im(n),d))
  }
  check(b.v!==0)
  if (!a.t || !b.t) return real(a.v/b.v)
  if (rational(b)) return mul(a,q(b.d,b.t[1]))
  const ks=Object.keys(b.t)
  if (b.t.π) {
    if (ks.length===1 && a.t.π && Object.keys(a.t).length===1) return q(a.t.π*b.d,b.t.π*a.d)
  } else if (ks.length<=2) {
    const t={...b.t}
    if (ks.length===2) t[ks[1]]*=-1n
    const c=exact(t,b.d)
    return div(mul(a,c),mul(b,c))
  }
  return real(a.v/b.v)
}
export function sqrt(a) {
  if (a.v===0) return q(0)
  check(a.v>=0)
  // For (√u ± √v)² the rational part is u+v and the cross term is ±2√uv.
  if (a.t?.[1] && !a.t.π && Object.keys(a.t).length===2) {
    const k=Object.keys(a.t).find(k=>k!=='1')
    const r=q(a.t[1],a.d),d=q(a.t[1]**2n-BigInt(k)*a.t[k]**2n,a.d*a.d)
    if (d.v>=0) {
      const delta=sqrt(d)
      if (rational(delta)) {
        const u=sqrt(div(add(r,delta),q(2))),v=sqrt(div(sub(r,delta),q(2)))
        return a.t[k]<0n?sub(u,v):add(u,v)
      }
    }
  }
  if (!rational(a) || a.t[1]*a.d>100000000n) return real(Math.sqrt(a.v))
  let n=Number(a.t[1]*a.d), f=1
  for (let i=2;i*i<=n;i++) while (n%(i*i)===0) {
    n/=i*i
    f*=i
  }
  return exact({[n]:BigInt(f)},a.d)
}
export function power(a,b) {
  check(!b.im)
  if (a.im) {
    if (b.v===.5) return complexRoot(a)
    check(Number.isInteger(b.v) && Math.abs(b.v)<=400)
    let r=q(1)
    for (let i=0;i<Math.abs(b.v);i++) r=mul(r,a)
    return b.v<0?div(q(1),r):r
  }
  check(a.v!==0 || b.v>0)
  if (b.v===.5) return sqrt(a)
  if (b.v===-.5) return div(q(1),sqrt(a))
  if (rational(a) && rational(b) && b.d>1n && b.d<32n && (a.v>=0 || b.d%2n)) {
    const n=Math.round(Number(a.t[1]<0n?-a.t[1]:a.t[1])**(1/Number(b.d)))
    const d=Math.round(Number(a.d)**(1/Number(b.d)))
    const root=q(a.v<0?-n:n,d)
    if (root.t[1]**b.d===a.t[1] && root.d**b.d===a.d) return power(root,q(b.t[1]))
  }
  if (Number.isInteger(b.v) && Math.abs(b.v)<=400 && a.t) {
    let r=q(1), base=b.v<0?div(r,a):a
    for (let n=Math.abs(b.v);n;n>>=1) {
      if (n&1) r=mul(r,base)
      if (n>1) base=mul(base,base)
    }
    return r
  }
  if (a.v<0 && rational(b) && b.d%2n) return real((b.t[1]%2n?-1:1)*(-a.v)**b.v)
  return real(a.v**b.v)
}
export const scale=angle=>({D:Math.PI/180,R:1,G:Math.PI/200})[angle]
export function angleValue(rad,angle) {
  const n=Math.round(rad*12/Math.PI)
  if (Math.abs(rad-n*Math.PI/12)<1e-13) return angle==='R'?mul(q(n,12),pi):q(n*(angle==='G'?200:180),12)
  return real(rad/scale(angle))
}
export function trig(name,a,angle) {
  const rad=a.v*scale(angle)
  check(Math.abs(rad)<5e7*Math.PI)
  const k=Math.round(rad*12/Math.PI)
  if (Math.abs(rad-k*Math.PI/12)<1e-12) {
    const sine=i=>{
      i=(i%24+24)%24
      const s=i>=12?-1:1
      i%=12
      if (i>6) i=12-i
      if (i===1 || i===5) return mul(q(s,4),add(sqrt(q(6)),mul(q(i===1?-1:1),sqrt(q(2)))))
      return mul(q(s,2),sqrt(q([0,0,1,2,3,0,4][i])))
    }
    return name==='sin'?sine(k):name==='cos'?sine(k+6):div(sine(k),sine(k+6))
  }
  return real(Math[name](rad))
}
export function encode(a) {
  if (a.im) return {re:encode(re(a)),im:encode(a.im)}
  return a.t?[String(a.d),...Object.entries(a.t).map(([k,v])=>[k,String(v)])]:a.v
}
export function decode(a,nested=false) {
  if (!nested && a?.im!=null) return pair(decode(a.re,true),decode(a.im,true))
  if (typeof a==='number') return real(a)
  check(Array.isArray(a) && a.length>=2 && a.length<=7 && /^\d{1,161}$/.test(a[0]))
  const t={}
  for (const [k,v] of a.slice(1)) {
    check(k==='π'||/^[1-9]\d{0,12}$/.test(k))
    check(/^-?\d{1,262}$/.test(v))
    t[k]=BigInt(v)
  }
  return exact(t,BigInt(a[0]))
}

export const re=a=>a.im?{v:a.v,t:a.t,d:a.d}:a
export const im=a=>a.im||q(0)
export const pair=(x,y)=>y.v?{...x,im:y}:x
export const magnitude=a=>sqrt(add(mul(re(a),re(a)),mul(im(a),im(a))))
export const argument=(a,angle)=>angleValue(Math.atan2(im(a).v,a.v),angle)
export function complexRoot(a) {
  if (!a.im) return a.v<0?pair(q(0),sqrt(neg(a))):sqrt(a)
  const r=magnitude(a)
  return pair(sqrt(div(add(r,re(a)),q(2))),mul(q(Math.sign(a.im.v)),sqrt(div(sub(r,re(a)),q(2)))))
}
