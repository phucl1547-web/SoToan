import {re,im,neg,magnitude,argument} from './numbers.js'
import {format} from './display.js'

export function complexRow(a,s,style,polar=s.polar) {
  const fmt=x=>format(x,s,style)
  if (polar) return [...fmt(magnitude(a)),'∠',...fmt(argument(a,s.angle))]
  if (!a.im) return fmt(a)
  const row=a.v?fmt(re(a)):[]
  if (a.im.v<0) row.push('−')
  else if (a.v) row.push('+')
  if (Math.abs(a.im.v)!==1) row.push(...fmt(a.im.v<0?neg(im(a)):im(a)))
  return [...row,'i']
}
export function complex(c) {
  return {
    press(id,S){
      if (id!=='eng') return false
      c.insert(S?'∠':'i')
      return true
    },
    options(common,select) {
      const items=['Argument','Conjugate','Real Part','Imaginary Part','▸r∠θ','▸a+bi','','',...common]
      c.list(null,items,i=>{
        if (i<6) c.insert(['Arg(','Conjg(','ReP(','ImP(','▸r∠θ','▸a+bi'][i])
        if (i>=8) select(i-8)
      })
    }}
}
