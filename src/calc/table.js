import {q,add,sub,mul,check} from './numbers.js'
import {editor,edit,render} from './editor.js'
import {decimal} from './display.js'
import {compile,tick} from './evaluate.js'
import {grid} from './grid.js'

export function table(c) {
  const {t,lines}=c
  let stage=0,g,functions=[]
  const range=[q(1),q(5),q(1)]
  const labels=[' Start:',' End  :',' Step :']
  function make() {
    const [start,end,step]=range
    check(step.v>0 && end.v>=start.v,'Range')
    const n=1+Math.floor((end.v-start.v)/step.v+1e-10)
    check(n<=(c.s.both?30:45),'Range')
    const fs=functions.filter(row=>row?.length).map(row=>compile(row,c))
    function row(x) {
      const old=c.mem.x
      c.mem.x=x
      try {
        return [x,...fs.map(f=>{
          tick(c)
          try {return f()} catch (e) {
            if (e.name==='Time Out') throw e
            return 'ERROR'
          }
        })]
      } finally {c.mem.x=old}
    }
    const data=Array.from({length:n},(_,i)=>row(add(start,mul(q(i),step))))
    g=grid(c,data,{side:true,head:['x','f(x)','g(x)'].slice(0,fs.length+1),vertical:true,set(a,i){data[i]=row(a)}})
    g.setX=(a,i)=>{data[i]=row(a)}
  }
  function back() {
    g=null
    stage=0
    t.e=editor(functions[0]||[])
  }
  return {
    view() {
      if (g) return g.view()
      if (stage<2) return lines([stage?'g(x)=':'f(x)=',...render(t.e)])
      return lines('Table Range',...range.map((a,i)=>({row:[labels[i],...(stage===i+2 && t.e.row.length?render(t.e):decimal(a.v,c.s))],dark:stage===i+2})))
    },
    cancel(){t.e=editor()},
    press(id,S,A,k) {
      if (g) {
        if (id==='ac') back()
        else if (!g.col && g.r && !t.e.row.length && ['eq','add','sub'].includes(id)) {
          const a=(id==='sub'?sub:add)(g.data[g.r-1][0],range[2])
          const old=g.r
          g.setX(a,old)
          g.next()
        } else if (!g.col || ['up','down','left','right'].includes(id)) g.press(id,S,A,k)
      } else if (id==='ac') {
        if (t.e.row.length) t.e=editor()
        else back()
      } else if (id==='eq') {
        if (stage<2) {
          if (!stage || t.e.row.length) compile(t.e.row,c)
          functions[stage]=t.e.row
          stage=stage===0 && c.s.both?1:2
          t.e=editor(stage===1?functions[1]||[]:[])
        } else if (stage===5 && !t.e.row.length) make()
        else {
          if (stage===5) stage=4
          if (t.e.row.length) range[stage-2]=c.compute(t.e.row)
          stage++
          t.e=editor()
        }
      } else if (stage>=2 && (id==='down'||id==='up')) {
        stage=2+(stage-2+(id==='down'?1:2))%3
        t.e=editor()
      } else if (k) edit(t.e,k,S,c.s.io>2)
      return true
    }}
}
