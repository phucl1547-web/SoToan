import {q,mul,div,check} from './numbers.js'
import {grid} from './grid.js'
import {format} from './display.js'

export function ratio(c) {
  let g,answer,form
  const forms=['A:B=X:D','A:B=C:X']
  const select=()=>c.list(null,forms,i=>{
    const data=[[q(1),q(1),q(1)]]
    form=[forms[i]]
    answer=null
    g=grid(c,data,{head:i?['A','B','C']:['A','B','D'],form,finish(){
      const a=data[0]
      check(a.every(x=>x.v))
      answer=div(mul(a[i],a[2]),a[1-i])
    },cancel(){data[0].fill(q(1));g.move(0,0)}})
  })
  select()
  return {options:()=>c.list(null,['Select Type'],select),
    view:()=>answer?c.lines('X=',c.right(format(answer,c.s,c.s.io%2?'exact':'decimal'))):g?.view()||c.lines('Select Type','[OPTN]'),
    press(id,S,A,k){
      if (!g) select()
      else if (answer) {
        if (id==='eq'||id==='ac') answer=null
      } else g.press(id,S,A,k)
      return true
    }}
}
