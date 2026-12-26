import {editor,edit,render} from './editor.js'
import {format,decimal} from './display.js'

export const matrix=(r,n,f)=>Array.from({length:r},(_,i)=>Array.from({length:n},(_,j)=>f(i,j)))
export function grid(c,data,options={}) {
  const t=c.t
  t.e=editor()
  let r=0,col=0
  const cell=a=>a==null?null:typeof a==='string'?[a]:decimal(a.v,{...c.s,format:null})
  const g={
    data,
    get r(){return r},
    get col(){return col},
    move(i,j) {
      r=Math.max(0,Math.min(data.length-1,i))
      col=Math.max(0,Math.min(data[r].length-1,j))
      t.e=editor()
    },
    next() {
      if (options.finish && r===data.length-1 && col===data[r].length-1) g.move(r,col)
      else if (options.vertical) g.move(r+1,col)
      else {
        const n=data[r].length
        g.move((r+Math.floor((col+1)/n))%data.length,(col+1)%n)
      }
    },
    view() {
      const a=data[r][col]
      const line=t.e.row.length?render(t.e):a==null?[]:typeof a==='string'?[a]:format(a,c.s,c.s.io%2?'exact':'decimal')
      return {kind:'grid',head:(options.head||[]).map(k=>[k]),side:options.side?data.map((_,i)=>[String(i+1)]):[],
        cells:data.map((row,i)=>row.map((a,j)=>options.cell?options.cell(a,i,j):cell(a))),
        at:[r,col],top:Math.max(0,r-2),form:options.form||null,line}
    },
    press(id,S,A,k) {
      if (id==='ac' && t.e.row.length) t.e=editor()
      else if (id==='eq') {
        if (t.e.row.length) {
          const a=c.compute(t.e.row)
          if (options.set) options.set(a,r,col)
          else data[r][col]=a
          g.next()
        } else if (options.finish) options.finish()
        else g.next()
      } else if (!t.e.row.length && ['up','down','left','right'].includes(id)) {
        g.move(r+(id==='down')-(id==='up'),col+(id==='right')-(id==='left'))
      } else if (id==='ac') options.cancel?.()
      else if (k && !options.readonly) edit(t.e,k,S,c.s.io>2)
      return true
    }
  }
  return g
}
