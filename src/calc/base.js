import {check,q} from './numbers.js'
import {digit,editor,edit,render} from './editor.js'
import {minus,tex} from './display.js'

const baseKeys={sq:10,pow:16,logb:2,ln:8}
const operators={or:1,xor:1,xnor:1,and:2,'+':3,'−':3,'×':4,'÷':4}
const width=base=>base===2?16:base===8?30:32
function checked(n,base) {
  check(BigInt.asIntN(width(base),n)===n)
  return n
}
function evaluate(row,base,ans) {
  let i=0,depth=0
  const signed=n=>BigInt.asIntN(width(base),n)
  function parse(min=0) {
    check(++depth<32,'Stack')
    const k=row[i++]
    let a
    if (k==='−'||k==='﹣'||k==='+') a=parse(5)*(k==='+'?1n:-1n)
    else if (k==='('||k==='Not('||k==='Neg(') {
      a=parse()
      if (row[i]===')') i++
      if (k==='Not(') a=signed(~a)
      if (k==='Neg(') a=signed(-a)
    } else if (k==='Ans') a=BigInt(Math.trunc(ans))
    else {
      const prefix={d:10,h:16,b:2,o:8}[k]
      const radix=prefix||base
      if (!prefix) i--
      const start=i
      a=0n
      while (typeof row[i]==='string' && /^[0-9A-F]$/.test(row[i])) {
        const v=parseInt(row[i++],16)
        check(v<radix,'Syntax')
        a=a*BigInt(radix)+BigInt(v)
        check(a<1n<<BigInt(width(radix)))
      }
      check(i>start,'Syntax')
      if (radix!==10) a=BigInt.asIntN(width(radix),a)
    }
    while (operators[row[i]]>=min) {
      const op=row[i++],b=parse(operators[op]+1)
      switch (op) {
        case '+': a+=b;break
        case '−': a-=b;break
        case '×': a*=b;break
        case '÷': check(b);a/=b;break
        case 'and': a&=b;break
        case 'or': a|=b;break
        case 'xor': a^=b;break
        case 'xnor': a=signed(~(a^b));break
      }
      checked(a,base)
    }
    depth--
    return a
  }
  const n=parse()
  check(i===row.length,'Syntax')
  return checked(n,base)
}
export function baseN(c) {
  const {t}=c
  let base=10
  function display(n) {
    checked(n,base)
    const str=base===10?minus(n):BigInt.asUintN(width(base),n).toString(base).toUpperCase()
    const expr=tex(render(t.e,false))
    t.result=[str]
    t.value=q(n)
    t.answer={expr,result:str,tex:expr+'='+str,value:Number(n)}
  }
  function insert(k) {
    if (t.result) {
      c.clear()
      if (operators[k]) t.e=editor(['Ans'])
    }
    edit(t.e,k)
  }
  return {marks:()=>({math:false}),options(){
    const names=['Neg','Not','and','or','xor','xnor','d','h','b','o']
    c.list(null,names,i=>insert(names[i]+(i<2?'(':'')),6)
  },press(id,S,A,k,mapped){
    if (baseKeys[id]) {
      base=baseKeys[id]
      if (t.result) display(BigInt(t.value.v))
    } else if (id==='eq') {
      const n=evaluate(t.e.row,base,c.mem.Ans.v)
      display(n)
      c.remember(t.value)
      c.history()
    } else if (['ac','up','down','left','right','del'].includes(id)) return false
    else if (base===16 && /^[A-F]$/.test(mapped)) insert(mapped)
    else if (digit(k) || operators[k] || ['(',')','﹣','Ans'].includes(k)) insert(k)
    return true
  }}
}
