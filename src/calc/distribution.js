import {check,q,real} from './numbers.js'
import {decimal} from './display.js'
import {editor,render,edit} from './editor.js'
import {grid} from './grid.js'
import {tick} from './evaluate.js'

const names=['Normal PD','Normal CD','Inverse Normal','Binomial PD','Binomial CD','Poisson PD','Poisson CD']
const labels=[['x','σ','μ'],['Lower','Upper','σ','μ'],['Area','σ','μ'],['x','N','p'],['x','N','p'],['x','λ'],['x','λ']]
const density=x=>Math.exp(-x*x/2)/Math.sqrt(2*Math.PI)
function cdf(x) {
  if (x< -38) return 0
  if (x>8.3) return 1
  if (Math.abs(x)>3) {
    let tail=0
    for (let i=80;i;i--) tail=i/(Math.abs(x)+tail)
    const p=density(x)/(Math.abs(x)+tail)
    return x>0?1-p:p
  }
  let a=x,sum=x
  for (let i=3;i<100;i+=2) {
    a*=x*x/i
    sum+=a
  }
  return .5+sum*density(x)
}
function logFact(n) {
  if (n<32) {
    let v=0
    for (let i=2;i<=n;i++) v+=Math.log(i)
    return v
  }
  return (n+.5)*Math.log(n)-n+.5*Math.log(2*Math.PI)+1/(12*n)-1/(360*n**3)+1/(1260*n**5)
}
function probability(c,i,[x,a,b,d]) {
  if (i<3) {
    const s=i===1?b:a,m=i===1?d:b
    check(s>0)
    if (i===0) return density((x-m)/s)/s
    if (i===1) {
      check(x<=a)
      return x>m?cdf((m-x)/s)-cdf((m-a)/s):cdf((a-m)/s)-cdf((x-m)/s)
    }
    check(x>0 && x<1)
    let l=-38,h=38
    for (let j=0;j<100;j++) {
      const mid=(l+h)/2
      if (cdf(mid)<x) l=mid
      else h=mid
    }
    return m+s*(x===.5?0:l)
  }
  check(Number.isInteger(x) && x>=0)
  const bin=i<=4
  if (bin) {
    check(Number.isInteger(a) && a>=x && b>=0 && b<=1)
    if (b===0 || b===1) return Number(i===3?x===a*b:x>=a*b)
  } else check(a>0)
  function mass(k) {
    return Math.exp(bin?logFact(a)-logFact(k)-logFact(a-k)+k*Math.log(b)+(a-k)*Math.log1p(-b):k*Math.log(a)-a-logFact(k))
  }
  if (i%2) return mass(x)
  if (x>1000000) check(false,'Time Out')
  let sum=0
  for (let j=0;j<=x;j++) {
    tick(c)
    sum+=mass(j)
  }
  return Math.min(1,sum)
}
export function distribution(c) {
  const {t,list,lines,right}=c
  let type,fields,values,index,g,rows,answer
  function select() {
    list(null,names,i=>{
      type=i
      if (i<3) setup(false)
      else list(names[i],['List','Variable'],j=>setup(!j))
    },4,true)
  }
  function setup(multi) {
    index=0
    answer=g=rows=null
    fields=labels[type].slice(multi?1:0)
    values=fields.map(k=>q(k==='σ'||k==='λ'||k==='N'?1:0))
    t.e=editor()
    if (multi) {
      rows=[[null]]
      g=grid(c,rows,{head:['x'],side:true,vertical:true,set(a,i){
        rows[i][0]=a
        if (i===rows.length-1 && rows.length<45) rows.push([null])
      },finish(){g=null}})
    }
  }
  function finish() {
    const numbers=values.map(a=>a.v)
    if (rows) {
      const results=rows.filter(([x])=>x).map(([x])=>[x,real(probability(c,type,[x.v,...numbers]))])
      check(results.length,'Argument')
      g=grid(c,results,{head:['x','P'],side:true,readonly:true})
    } else {
      answer=real(probability(c,type,numbers))
      c.remember(answer)
    }
  }
  select()
  return {options:()=>list(null,['Select Type'],select),view(){
    if (g) return g.view()
    if (answer) return lines(names[type],type===2?'x=':'P=',right(decimal(answer.v,c.s)))
    if (!fields) return lines('Distribution','[OPTN]')
    return lines(...fields.map((k,i)=>[(i===index?'▶':'')+k+'=',...(i===index && t.e.row.length?render(t.e):decimal(values[i].v,c.s))]))
  },press(id,S,A,k){
    if (g) {
      if (id==='ac' && !t.e.row.length) g=null
      else g.press(id,S,A,k)
    } else if (!fields) select()
    else if (answer) {
      if (id==='eq'||id==='ac') {answer=null;index=0}
    } else if (id==='eq') {
      if (index===fields.length) finish()
      else {
        if (t.e.row.length) values[index]=c.compute(t.e.row)
        index++
        t.e=editor()
      }
    } else if (id==='up'||id==='down') index=(index+fields.length+(id==='up'?-1:1))%fields.length
    else if (id==='ac') {t.e=editor();index=0}
    else if (k) {
      if (index===fields.length) index=0
      edit(t.e,k,S,true)
    }
    return true
  }}
}
