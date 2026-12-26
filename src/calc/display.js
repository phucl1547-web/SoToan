import {rational,check} from './numbers.js'

export const sup=s=>({t:'sup',a:[String(s)]})
export const minus=s=>String(s).replaceAll('-','−')
export const symbols=['m','μ','n','p','f','k','M','G','T','P','E']
export const exponents=[-3,-6,-9,-12,-15,3,6,9,12,15,18]
export function decimal(v,s,eng) {
  const a=Math.abs(v), n=s.format==='SCI'?s.digits||10:10
  let e=Number(a.toExponential(n-1).split('e')[1])
  const use=eng!=null || s.eng && a && (e>=3 || e<0)
  const scientific=use || e>=10 || s.format==='SCI' || s.format!=='FIX' && e<(s.norm===1?-2:-9)
  if (use) e=eng??(3*Math.floor(e/3))
  const x=scientific?Number(a.toPrecision(n))/10**e:a
  let text
  if (s.format==='FIX') {
    const f=10**s.digits
    text=(Math.round((x+x*Number.EPSILON)*f)/f).toFixed(s.digits)
  } else if (s.format==='SCI') text=x.toFixed(Math.max(0,n-1))
  else {
    text=String(Number(x.toPrecision(10)))
    if (!scientific && text.includes('e')) text=x.toFixed(9-e).replace(/0+$/,'')
  }
  if (s.comma) text=text.replace('.',',')
  if (s.separator) text=text.replace(/^\d+/,m=>m.replace(/\B(?=(\d{3})+(?!\d))/g,' '))
  const row=[(v<0?'−':'')+text]
  if (scientific && !(s.eng && !e)) {
    const suffix=s.eng && symbols[exponents.indexOf(e)]
    if (suffix) row.push(suffix)
    else row.push({t:'small',a:['×10']},sup(minus(e)))
  }
  return row
}
function exactRow(a,s) {
  if (!a.t || !a.v) return null
  let {t,d}=a
  if (rational(a)) {
    if (d===1n) return null
    const n=t[1]<0n?-t[1]:t[1], w=s.mixed?n/d:0n
    const top=String(w?n%d:n), bottom=String(d)
    if (top.length+bottom.length+1+(a.v<0?1:0)+(w?String(w).length+1:0)>10) return null
    const sign=a.v<0?['−']:[]
    if (s.io>2) return [...sign,(w?w+'⌟':'')+top+'⌟'+bottom]
    return [...sign,w?{t:'mixed',w:[String(w)],a:[top],b:[bottom]}:{t:'frac',a:[top],b:[bottom]}]
  }
  const ks=Object.keys(t)
  if (s.io>2 || ks.length>2 || d>9999n || t.π && ks.length>1) return null
  if (t.π && d!==1n) {
    const n=t.π<0n?-t.π:t.π
    if (n>9999n) return null
    return [...(t.π<0n?['−']:[]),{t:'frac',a:[String(n)],b:[String(d)]},'π']
  }
  ks.sort((i,j)=>i==='1'?-1:j==='1'?1:j-i)
  const row=[]
  for (const k of ks) {
    const n=t[k]<0n?-t[k]:t[k]
    if (n>9999n || +k>9999) return null
    if (t[k]<0n) row.push('−')
    else if (row.length) row.push('+')
    if (n!==1n || k==='1') row.push(String(n))
    if (k!=='1') row.push(k==='π'?'π':{t:'sqrt',a:[k]})
  }
  return d===1n?row:[{t:'frac',a:row,b:[String(d)]}]
}
export function recurring(a,s) {
  if (!s.recurring || !rational(a) || a.d===1n) return null
  let n=a.t[1]<0n?-a.t[1]:a.t[1], prefix=(a.v<0?'−':'')+String(n/a.d)+(s.comma?',':'.')
  n%=a.d
  let digits=''
  const seen=new Map()
  while (n && digits.length<=10) {
    if (seen.has(n)) {
      const i=seen.get(n)
      return [prefix+digits.slice(0,i),{t:'dots',a:[digits.slice(i)]}]
    }
    seen.set(n,digits.length)
    digits+=String(n*10n/a.d)
    n=n*10n%a.d
  }
  return null
}
export function format(a,s,style='exact',eng) {
  if (style==='dms') {
    check(Math.abs(a.v)<1e7)
    const v=Math.round(Math.abs(a.v)*360000)
    return [(a.v<0?'−':'')+Math.floor(v/360000)+'°'+Math.floor(v/6000)%60+'′'+(v%6000)/100+'″']
  }
  if (style==='fact') {
    let n=a.v
    check(Number.isInteger(n) && n>0 && n<1e10)
    const row=[]
    for (let i=2;i*i<=n && i<1000;i++) {
      let count=0
      while (!(n%i)) {
        n/=i
        count++
      }
      if (count) {
        if (row.length) row.push('×')
        row.push(String(i))
        if (count>1) row.push(sup(count))
      }
    }
    if (n>1 || !row.length) {
      if (row.length) row.push('×')
      row.push(n>999?'('+n+')':String(n))
    }
    return row
  }
  const r=style==='exact'?exactRow(a,s):style==='repeat'?recurring(a,s):null
  return r||decimal(a.v,s,eng)
}
export function memoryRow(a,s,style) {
  if (style==='dms') return format(a,s,style)
  const exact=style!=='decimal' && !a.t?.π && exactRow(a,s)
  if (exact) return exact.flatMap(o=>{
    if (o.t==='frac') return [...o.a,'⌟',...o.b]
    if (o.t==='sqrt') return ['√(',...o.a,')']
    return [o]
  })
  const row=decimal(a.v,s)
  row[0]=row[0].slice(0,10)
  return row
}
export function tex(row) {
  let open=0
  let skip=0
  const body=row.map((o,i)=>{
    if (i<skip) return ''
    if (o.t==='small' && o.a[0]==='×10' && typeof row[i+1]==='string') {
      let j=i+1
      if (['+','−'].includes(row[j])) j++
      while (typeof row[j]==='string' && /^\d$/.test(row[j])) j++
      skip=j
      return '\\times 10^{'+tex(row.slice(i+1,j))+'}'
    }
    if (typeof o==='string' && o.endsWith('(')) open++
    if (o===')' && open) open--
    if (typeof o==='string') return o.replaceAll('−','-').replaceAll('×','\\times ').replaceAll('÷','\\div ')
      .replaceAll('#','\\#').replaceAll('∠','\\angle ').replaceAll('≤','\\le ').replaceAll('≥','\\ge ').replaceAll('≠','\\ne ')
      .replaceAll('π','\\pi ').replaceAll('°','^{\\circ}').replaceAll('%','\\%').replaceAll('⁻¹','^{-1}')
      .replace(/\b(sin|cos|tan|sinh|cosh|tanh|ln|log)\b/g,'\\$1 ')
    const {t}=o,a=o.a?tex(o.a):'', b=o.b?tex(o.b):''
    switch (t) {
      case 'mixed': return tex(o.w)+'\\frac{'+a+'}{'+b+'}'
      case 'frac': return '\\frac{'+a+'}{'+b+'}'
      case 'sqrt': return '\\sqrt{'+a+'}'
      case 'root': return '\\sqrt['+tex(o.n)+']{'+a+'}'
      case 'sup': return '^{'+a+'}'
      case 'sub': return '_{'+a+'}'
      case 'abs': return '\\left|'+a+'\\right|'
      case 'log': return '\\log_{'+b+'}('+a+')'
      case 'diff': return '\\left.\\frac{d}{dx}('+a+')\\right|_{x='+tex(o.at)+'}'
      case 'int': case 'sum': case 'prod':
        return '\\'+t+'_{'+(t==='int'?'':'x=')+tex(o.lo)+'}^{'+tex(o.hi)+'}'+a+(t==='int'?'\\,dx':'')
      case 'dots': case 'bar': return '\\overline{'+a+'}'
      case 'hat': return '\\hat{'+a+'}'
      default: return a
    }
  }).join('')
  return body+')'.repeat(open)
}
