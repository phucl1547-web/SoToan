import {q,real,check} from './numbers.js'
import {grid} from './grid.js'
import {decimal} from './display.js'

const types=['1-Variable','y=a+bx','y=a+bx+cx²','y=a+b·ln(x)','y=a·e^(bx)','y=a·b^x','y=a·x^b','y=a+b/x']
const sums=['Σx²','Σx','Σy²','Σy','Σxy','Σx³','Σx²y','Σx⁴']
const vars=['n','x̄','σx²','σx','sx²','sx','ȳ','σy²','σy','sy²','sy']
const ranges=['min(x)','Q1','Med','Q3','max(x)']
function statisticsOf(rows,type,freq) {
  const data=rows.filter(r=>r[0] || type && r[1]).map(r=>[r[0]?.v||0,type?r[1]?.v||0:0,freq?r.at(-1)?.v??1:1])
  const sum=f=>data.reduce((s,[x,y,w])=>s+f(x,y)*w,0)
  const n=sum(()=>1),out={n}
  check(n>0)
  const mean=f=>sum(f)/n
  for (const i of type?[0,1]:[0]) {
    const k=i?'y':'x', f=i?(x,y)=>y:x=>x
    const avg=mean(f),ss=sum((x,y)=>(f(x,y)-avg)**2)
    out['Σ'+k]=sum(f)
    out['Σ'+k+'²']=sum((x,y)=>f(x,y)**2)
    out[i?'ȳ':'x̄']=avg
    out['σ'+k+'²']=ss/n
    out['σ'+k]=Math.sqrt(ss/n)
    out['s'+k+'²']=ss/(n-1)
    out['s'+k]=Math.sqrt(ss/(n-1))
    const sorted=data.filter(a=>a[2]).sort((a,b)=>a[i]-b[i])
    const at=j=>{
      for (const a of sorted) {
        if (j<a[2]) return a[i]
        j-=a[2]
      }
    }
    const median=(a,b)=>(at(Math.floor((a+b-1)/2))+at(Math.floor((a+b)/2)))/2
    out['min('+k+')']=at(0)
    out['max('+k+')']=at(n-1)
    if (!type) {
      out.Med=median(0,n)
      out.Q1=n===1?avg:median(0,Math.floor(n/2))
      out.Q3=n===1?avg:median(Math.ceil(n/2),n)
    }
  }
  if (!type) return out
  out.Σxy=sum((x,y)=>x*y)
  out['Σx³']=sum(x=>x**3)
  out['Σx⁴']=sum(x=>x**4)
  out['Σx²y']=sum((x,y)=>x*x*y)
  const X=x=>type===7?1/x:type===3||type===6?Math.log(x):x
  const logY=type>=4 && type<=6
  const Y=(x,y)=>logY?Math.log(y):y
  const u=mean(X),v=mean(Y),z=mean(x=>x*x)
  const xx=sum(x=>(X(x)-u)**2),yy=sum((x,y)=>(Y(x,y)-v)**2),xy=sum((x,y)=>(X(x)-u)*(Y(x,y)-v))
  let b=xy/xx,a=v-b*u,d=0
  if (type===2) {
    const xz=sum(x=>(x-u)*(x*x-z)),zz=sum(x=>(x*x-z)**2),yz=sum((x,y)=>(x*x-z)*(y-v))
    d=(xx*yz-xy*xz)/(xx*zz-xz*xz)
    b=(xy-d*xz)/xx
    a=v-b*u-d*z
    out.c=d
  } else out.r=xy/Math.sqrt(xx*yy)
  out.a=logY?Math.exp(a):a
  out.b=type===5?Math.exp(b):b
  out.ŷ=x=>logY?Math.exp(a+b*X(x)):a+b*X(x)+d*x*x
  out.x̂=y=>{
    const w=(Y(0,y)-a)/b
    return type===7?1/w:type===3||type===6?Math.exp(w):w
  }
  out['x̂1']=y=>(-b+Math.sqrt(b*b-4*d*(a-y)))/(2*d)
  out['x̂2']=y=>(-b-Math.sqrt(b*b-4*d*(a-y)))/(2*d)
  return out
}
export function statistics(c) {
  const {t,list,lines}=c
  let g,type,data,screen='edit',summary,top=0
  const values=()=>statisticsOf(data,type,c.s.freq)
  function select() {
    list('Select Type',types,i=>{
      type=i
      const head=['x',...(i?['y']:[]),...(c.s.freq?['Freq']:[])]
      data=[head.map(()=>null)]
      g=grid(c,data,{head,vertical:true,side:true,set(a,r,j){
        if (head[j]==='Freq') check(Number.isInteger(a.v) && a.v>=0 && a.v<1e10)
        data[r][j]=a
        if (c.s.freq && !data[r].at(-1)) data[r][head.length-1]=q(1)
        if (r===data.length-1 && r+1<([0,160,80,53][head.length])) data.push(head.map(()=>null))
      }})
      screen='edit'
    },4,true)
  }
  function calc() {
    screen='calc'
    c.clear()
  }
  function report(reg) {
    const v=values()
    const names=reg?['a','b',type===2?'c':'r']:Object.keys(v).filter(k=>k.length>1||k==='n').filter(k=>typeof v[k]==='number')
    summary=names.map(k=>[k+'=',...(Number.isFinite(v[k])?decimal(v[k],c.s):['−'])])
    screen='report'
    top=0
  }
  function options() {
    if (!g) return select()
    if (screen==='edit') {
      list(null,['Select Type','Editor',type?'2-Variable Calc':'1-Variable Calc',...(type?['Regression Calc']:[]),'Statistics Calc'],i=>{
        if (i===0) select()
        else if (i===1) list('Editor',['Insert Row','Delete All'],j=>{
          if (j) data.splice(0,data.length,data[0].map(()=>null))
          else if (data.length<160) data.splice(g.r,0,data[0].map(()=>null))
          g.move(j?0:g.r,g.col)
        })
        else if (i===2 || type && i===3) report(i===3)
        else calc()
      },4,true)
    } else {
      const groups=[type?sums:sums.slice(0,2),type?vars:vars.slice(0,6),type?['min(x)','max(x)','min(y)','max(y)']:ranges,
        type===2?['a','b','c','x̂1','x̂2','ŷ']:['a','b','r','x̂','ŷ']]
      list(null,['Select Type','Data',type?'2-Variable Calc':'1-Variable Calc',type?'Regression Calc':'','Summation','Variable','Min/Max',...(type?['Regression']:[])],i=>{
        if (!i) select()
        else if (i===1) {screen='edit';c.clear()}
        else if (i<4) report(i===3)
        else list(null,groups[i-4],j=>{
          const key=groups[i-4][j],v=values()[key]
          if (typeof v==='function') {
            const x=t.result?t.value:c.compute(t.e.row)
            c.show(real(v(x.v)),true)
          } else {
            check(Number.isFinite(v))
            c.insert('$'+key)
          }
        },4,true)
      })
    }
  }
  select()
  return {options,resolve:k=>real(values()[k]),view(){
    if (!g) return lines('Select Type','[OPTN]')
    if (screen==='report') return lines(...summary.slice(top,top+4))
    if (screen==='edit') return g.view()
  },press(id,S,A,k){
    if (!g) select()
    else if (screen==='report') {
      if (id==='up') top=Math.max(0,top-4)
      if (id==='down' && top+4<summary.length) top+=4
      if (id==='ac'||id==='eq') screen='edit'
    } else if (screen==='edit') {
      if (id==='ac' && !t.e.row.length) calc()
      else if (id==='del' && !t.e.row.length && data.length>1) {
        data.splice(g.r,1)
        g.move(g.r,g.col)
      } else g.press(id,S,A,k)
    } else return false
    return true
  }}
}
