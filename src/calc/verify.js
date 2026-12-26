import {check} from './numbers.js'
import {compile} from './evaluate.js'
import {editor,render} from './editor.js'
import {tex} from './display.js'

const relations=['=','≠','>','<','≥','≤']
export function verify(c) {
  const {t}=c
  return {view:()=>!t.e.row.length?c.lines(render(t.e),c.right(['Verify'])):null,
    options:()=>c.list(null,relations,i=>c.insert(relations[i]),6),press(id){
    if (id!=='eq') return false
    const parts=[[]],ops=[]
    for (const k of t.e.row) {
      if (relations.includes(k)) {
        ops.push(relations.indexOf(k))
        parts.push([])
      } else parts.at(-1).push(k)
    }
    check(ops.length && new Set(ops.filter(i=>i>1).map(i=>i%2)).size<=1,'Syntax')
    if (t.result?.[0]==='True' && ops.length===1) {
      c.clear()
      t.e=editor([...parts[1],relations[ops[0]]])
      return true
    }
    const values=parts.map(row=>compile(row,c)().v)
    const ok=ops.every((op,i)=>{
      const x=values[i],y=values[i+1]
      const eq=Math.abs(x-y)<=1e-14*Math.max(Math.abs(x),Math.abs(y))
      return [eq,!eq,!eq && x>y,!eq && x<y,eq || x>y,eq || x<y][op]
    })
    const expr=tex(render(t.e,false)),result=ok?'True':'False'
    t.answer={expr,result,tex:expr+'\\quad\\text{'+result+'}',value:null}
    t.result=[result]
    c.history()
    return true
  }}
}
