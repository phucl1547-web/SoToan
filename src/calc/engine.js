import {equation,inequality} from './equation.js'
import {table} from './table.js'
import {complex,complexRow} from './complex.js'
import {statistics} from './statistics.js'
import {ratio} from './ratio.js'
import {vector,matrices} from './arrays.js'
import {distribution} from './distribution.js'
import {baseN} from './base.js'
import {verify} from './verify.js'
import {keys} from './keys.js'
import {q,add,sub,encode,decode,check} from './numbers.js'
import {editor,edit,render,variable,digit,continues,token,goto} from './editor.js'
import {translate} from './language.js'
import {compile,solve} from './evaluate.js'
import {decimal,format,recurring,symbols,tex,memoryRow} from './display.js'
import {constants,conversions} from './catalog.js'

const ids='123456789ABCDEFMx'
const modes=['Calculate','Complex','Base-N','Matrix','Vector','Statistics','Distribution','Table','Equation/Func','Inequality','Verify','Ratio']
const controllers=[null,complex,baseN,matrices,vector,statistics,distribution,table,equation,inequality,verify,ratio]
const icons=modes.map((name,i)=>({key:ids[i],name,icon:name.toLowerCase().split('/')[0].replace('-','')}))
const names=[...'ABCDEFMxyz','Ans','PreAns']
const defaults={angle:'D',io:1,format:null,digits:0,norm:1,eng:false,mixed:false,polar:false,freq:false,complex:true,both:true,
  recurring:true,comma:false,separator:false,language:1,contrast:5}
const memory=()=>Object.fromEntries(names.map(k=>[k,q(0)]))
const setup=['Input/Output','Angle Unit','Number Format','Engineer Symbol','Fraction Result','Complex','Statistics','Equation/Func',
  'Table','Recurring Dec','Decimal Mark','Digit Separator','Language','Contrast']
const settings=['io','angle','format','eng','mixed','polar','freq','complex','both','recurring','comma','separator','language']
const choices=[['MathI/MathO','MathI/DecimalO','LineI/LineO','LineI/DecimalO'],['Degree','Radian','Gradian'],['Fix','Sci','Norm'],
  null,['ab/c','d/c'],['a+bi','r∠θ'],null,null,['f(x)','f(x),g(x)'],null,['Dot','Comma'],null,['English','Tiếng Việt']]
const keyMap=new Map(keys.map(k=>[k.id,k]))
const lines=(...rows)=>({kind:'lines',lines:rows.map(row=>row.row?{right:false,...row}:{row:[].concat(row),right:false})})
// A name at the left and its value at the right of the same line
const pair=(name,value)=>[name,{row:value,right:true,same:true}]
// About how many dots wide a row is, to know how far it can be moved
const width=r=>(r||[]).reduce((n,o)=>n+(typeof o==='string'?10*o.length:o.t==='frac'?Math.max(width(o.a),width(o.b))+4:o.t==='mixed'?width(o.w)+Math.max(width(o.a),width(o.b))+4:
  o.t==='sup'||o.t==='sub'||o.t==='small'?width(o.a)*.6:o.t==='sqrt'?width(o.a)+10:width(o.a)),0)
const right=row=>({row,right:true})
const arrows=['up','down','left','right']
const vertical=k=>k==='up'||k==='down'
const clearAnswer=t=>{t.result=null;t.answer=null;t.value=null;t.extra=null;t.style=null;t.exp=null}
function fresh(row=[]) {
  return {e:editor(row),result:null,answer:null,hist:[],index:0}
}
function restore(saved) {
  try {
    const {mode,s,mem}=saved
    check(Number.isInteger(mode) && mode>=0 && mode<12)
    const out={}
    for (const [k,v] of Object.entries(defaults)) {
      check(k==='format' || typeof s[k]===typeof v)
      if (typeof v==='number') check(Number.isInteger(s[k]) && s[k]>=0 && s[k]<=10)
      out[k]=s[k]
    }
    check([null,'FIX','SCI'].includes(s.format) && ['D','R','G'].includes(s.angle) && s.io>=1 && s.io<=4 && [1,2].includes(s.norm))
    return {mode,s:out,mem:Object.fromEntries(names.map(k=>[k,decode(mem[k])]))}
  } catch {
    return {mode:0,s:{...defaults},mem:memory()}
  }
}
export function createCalculator({saved,random=Math.random}={}) {
  const c={...restore(saved),random,on:true}
  const memoryStyles=new Map()
  let t,menu,overlay,error,shift=false,alpha=false,store=false,moved=0
  function resetKeys() {
    shift=alpha=store=false
    menu=overlay=error=null
  }
  function start(mode) {
    resetKeys()
    if (mode!==c.mode) c.mem.PreAns=q(0)
    c.mode=mode
    t=c.t=fresh()
    t.mode=controllers[mode]?.(c)
  }
  function list(title,items,select,size=4,unique=false,first=1,prompt=null) {
    menu={title,items:items.map((v,i)=>[first!==1?String(first+i):ids[unique?i:i%size],v]),size,select,top:0,unique,prompt}
  }
  function choose(id,key) {
    const m=menu
    if (m.icons) {
      if (arrows.includes(id)) {
        m.at=(m.at+({up:-4,down:4,left:-1,right:1})[id]+12)%12
      } else if (id==='eq') start(m.at)
      else if (ids.slice(0,12).includes(key)) start(ids.indexOf(key))
    } else if (vertical(id)) {
      const pages=Math.ceil(m.items.length/m.size)
      m.top=((m.top/m.size+(id==='up'?-1:1)+pages)%pages)*m.size
    } else {
      const i=m.items.findIndex(([v],i)=>v===key && (m.unique || i>=m.top && i<m.top+m.size))
      if (i>=0) {
        menu=null
        m.select(i)
      }
    }
  }
  function configure(i) {
    const key=settings[i],name=setup[i]
    if (i===13) {
      overlay={view:()=>lines('Contrast','◀ '+ '■'.repeat(c.s.contrast)+' ▶'),press:id=>{
        if (id==='left'||id==='right') c.s.contrast=Math.max(0,Math.min(10,c.s.contrast+(id==='right'?1:-1)))
        else overlay=null
      }}
    } else list(name,choices[i]||['On','Off'],j=>{
      if (i===2) {
        const v=['FIX','SCI',null][j]
        if (j===2) list('Norm',['Norm 1','Norm 2'],n=>Object.assign(c.s,{format:null,norm:n+1}))
        else list(choices[2][j],Array.from({length:10},(_,n)=>String(n)),digits=>Object.assign(c.s,{format:v,digits}),4,true,0)
      } else {
        c.s[key]=i===0||i===12?j+1:i===1?'DRG'[j]:[5,8,10].includes(i)?!!j:!j
        if (i===0 || i===6 && c.mode===5 || i===8 && c.mode===7) start(c.mode)
      }
    })
  }
  function reset(i) {
    overlay={view:()=>lines(['Setup Data','Memory','Initialize All'][i]+'?','[=] Yes','[AC] Cancel'),press:id=>{
      if (id!=='eq') return
      if (i!==0) c.mem=memory()
      if (i!==1) c.s={...defaults,contrast:c.s.contrast,language:c.s.language}
      start(i===1?c.mode:0)
      overlay={view:()=>lines('Complete','[AC]'),press:()=>{overlay=null}}
    }}
  }
  function catalog(groups) {
    list(null,groups.map(g=>g[0]),i=>{
      const [name,items]=groups[i]
      list(name,items,j=>insert((groups===constants?'#':'@')+items[j]),4,true)
    })
  }
  function options() {
    const common=['Hyperbolic Func','Angle Unit','Engineer Symbol']
    const items=[['sinh','cosh','tanh','sinh⁻¹','cosh⁻¹','tanh⁻¹'],['°','r','g'],symbols]
    const select=i=>list(i?null:common[i],items[i],j=>insert(i?'~'+items[i][j]:items[i][j]+'('),i?items[i].length:4,true)
    if (t.mode?.options) return t.mode.options(common,select)
    list(null,common,select)
  }
  function remember(a) {
    if (!c.mode) c.mem.PreAns=c.mem.Ans
    c.mem.Ans=a
  }
  function expression() {
    if (!t.parts) return render(t.e,false)
    const current=t.parts[t.part]
    const suffix=t.suffix?[t.suffix]:[]
    return [...render({row:current},false),...suffix]
  }
  function refresh() {
    const s={...c.s,mixed:t.mixed},a=t.value
    if (t.extra?.pair) {
      const [x,u,y,v]=t.extra.pair
      t.result=[x,...decimal(u.v,s),s.comma?';':',',y,...decimal(v.v,s)]
    } else {
      t.result=c.mode===1?complexRow(a,s,t.style,t.extra?.polar):format(a,s,t.style,t.exp)
      if (t.extra?.remainder!=null) t.result.push(s.comma?';':',','R=',String(t.extra.remainder))
    }
    const expr=tex(expression()),result=tex(t.result)
    t.answer={expr,result,tex:expr+'='+result,value:a.im?null:a.v}
  }
  function show(a,approx=false,extra={}) {
    t.value=a
    t.extra=extra
    t.mixed=c.s.mixed
    t.exp=null
    const scientific=t.e.row.includes('×10') && Math.abs(a.v)<(c.s.norm===1?0.01:1e-9)
    const decimalOnly=approx || scientific || c.s.io%2===0 || c.s.io===3 && !t.e.row.includes('⌟')
    t.style=extra.dms?'dms':decimalOnly?'decimal':'exact'
    refresh()
  }
  function modify(id,S) {
    if (!t.value || t.extra?.remainder!=null) return
    const a=t.value
    if (id==='eng') {
      const order=a.v?Math.log10(Math.abs(a.v)):0
      const e=t.exp==null?3*(Math.floor(order/3)+(S?1:c.s.eng?-1:0)):t.exp+(S?3:-3)
      if (Math.abs(e)>99 || Math.abs(order-e)>9) return
      t.exp=e
      t.style='decimal'
    } else {
      t.exp=null
      if (id==='sd') {
        if (S) {
          t.mixed=!t.mixed
          t.style='exact'
        } else t.style=t.style==='exact'?(recurring(a,c.s)?'repeat':'decimal'):t.style==='repeat'?'decimal':'exact'
      } else if (S) t.style=t.style==='fact'?'exact':'fact'
      else t.style=t.style==='dms'?'decimal':'dms'
    }
    refresh()
  }
  function history() {
    const {e,result,answer,value,extra,style,mixed,parts,part,suffix}=t
    t.hist.push({e:editor(e.row),result,answer,value,extra,style,mixed,parts,part,suffix})
    if (t.hist.length>40) t.hist.shift()
    t.index=t.hist.length-1
  }
  function compute(row,group=false) {
    c.dms=false
    c.remainder=c.quotient=c.pair=null
    c.polar=undefined
    const input=row
    if (c.mode===1 && ['▸r∠θ','▸a+bi'].includes(row.at(-1))) {
      c.polar=row.at(-1)==='▸r∠θ'
      row=row.slice(0,-1)
    }
    const assignment=variable(row[0]) && row[1]==='='
    const body=assignment?row.slice(2):row,groups=group?[]:null
    const a=compile(body,c,0,groups)()
    if (groups?.length) {
      // Insert from the right so nested divisors keep their original indices.
      const edits=groups.flatMap(({row,start,end})=>[[row,end,')'],[row,start,'(']])
      for (const [r,i,k] of edits.sort((a,b)=>b[1]-a[1])) r.splice(i,0,k)
      if (assignment) row.splice(2,Infinity,...body)
      if (input!==row) input.splice(0,input.length-1,...row)
    }
    check(!a.data && (c.mode===1 || !a.im))
    if (c.quotient) {
      c.mem.E=c.quotient
      c.mem.F=q(c.remainder)
      if (a!==c.quotient) c.remainder=null
    }
    if (assignment) c.mem[row[0]]=a
    if (c.pair) {
      c.mem.x=c.pair[1]
      c.mem.y=c.pair[3]
    }
    return a
  }
  function run(approx=false,action) {
    const row=t.e.row
    if (!row.length && !action) return
    if (!t.result || !t.parts) {
      t.parts=[[]]
      for (const k of structuredClone(row)) {
        if (k===':') t.parts.push([])
        else t.parts.at(-1).push(k)
      }
      t.part=0
    } else t.part=(t.part+1)%t.parts.length
    const a=action && (t.result || !row.length)?t.value||c.mem.Ans:compute(t.parts[t.part],true)
    t.e=editor(t.parts.flatMap((r,i)=>i?[':',...r]:r))
    t.suffix=action && (action==='M+' || action==='M−'?action:'→'+action)
    if (action==='M+' || action==='M−') c.mem.M=(action==='M+'?add:sub)(c.mem.M,a)
    else if (action) {
      c.mem[action]=a
      memoryStyles.set(action,{value:a,style:t.result?t.style:c.dms?'dms':'exact'})
    }
    if (!action || !t.result) remember(a)
    show(a,approx,{polar:c.polar,pair:c.pair,remainder:c.remainder,dms:c.dms})
    history()
  }
  function ask(solving) {
    const row=t.e.row
    const vars=[]
    function scan(r) {
      for (const k of r) {
        if (solving) check(!['sum','prod'].includes(k.t) && !['Pol(','Rec(','Σ(','Π(','÷R',':'].includes(k),'Syntax')
        if (variable(k) && !vars.includes(k)) vars.push(k)
        if (k?.t) for (const a of Object.values(k)) if (Array.isArray(a)) scan(a)
      }
    }
    scan(!solving && row[1]==='='?row.slice(2):row)
    check(vars.length,'Variable')
    const previous=solving && t.solution?vars.indexOf(t.solution[0]):-1
    t.ask={solving,vars,i:Math.max(0,previous),e:editor(),done:false,revisit:previous>=0}
    clearAnswer(t)
  }
  function promptKey(id,S,k) {
    if (id==='ac') return clear()
    const p=t.ask,{vars,i,solving}=p,v=vars[i]
    if (vertical(id)) {
      p.i=(i+(id==='up'?-1:1)+vars.length)%vars.length
      p.e=editor()
      return
    }
    if (id==='eq'||id==='calc') {
      if (p.e.row.length) c.mem[v]=compile(p.e.row,c)()
      p.e=editor()
      if (solving && (vars.length===1 || p.done)) {
        const [result,difference]=solve(t.e.row,c,v)
        c.mem[v]=result
        remember(result)
        t.ask=null
        show(result,true)
        t.solution=[v,difference]
      } else if (!p.done && i+1<vars.length) {
        p.i++
        p.done=p.revisit
      } else if (!p.done && vars.length>1) p.done=true
      else {
        t.ask=null
        run()
        t.calced=true
      }
    } else if (k) edit(p.e,k,S,true)
  }
  function insert(k,S=false) {
    if (!k) return
    if (t.ask) return edit(t.ask.e,k,S,true)
    if (t.mode?.insert && t.mode.insert(k,S)) return
    if (t.result) {
      t.e=editor(k==='Rnd('?['Rnd(']:continues(k)?['Ans']:[])
      if (k==='Rnd(') k='Ans'
      clearAnswer(t)
      t.parts=null
      t.calced=t.solution=null
      t.index=t.hist.length
    }
    edit(t.e,k,S,c.s.io>2)
  }
  function recall() {
    const rows=names.slice(0,10).map(v=>{
      const a=c.mem[v],entry=memoryStyles.get(v)
      return [v+'=',...memoryRow(a,defaults,entry?.value===a?entry.style:null)]
    })
    overlay={view:()=>({kind:'recall',items:rows}),press:(id,key)=>{
      if (variable(key)) {
        overlay=null
        insert(key)
      }
    }}
  }
  function handle(id,key,S,A) {
    const mapped=id==='x'?'x':key.alpha||id
    const label=A|| (S && key.shift) ||key.label
    if (!c.on && id!=='on') return
    if (id==='on') {
      c.on=true
      start(c.mode)
      return
    }
    if (S && id==='ac') {
      resetKeys()
      c.on=false
      return
    }
    if (error) {
      if (id==='left' || id==='right') {
        goto(t.ask?.e||t.e,error)
        error=null
        clearAnswer(t)
      } else if (id==='ac') {
        error=null
        clear()
        t.mode?.cancel?.()
      }
      return
    }
    if (id==='shift'||id==='alpha') {
      shift=id==='shift' && !S
      alpha=id==='alpha' && !alpha
      return
    }
    if (id==='menu') {
      resetKeys()
      if (S) list(null,setup,configure)
      else menu={icons:true,at:c.mode}
      return
    }
    if (id==='ac' && (menu || overlay || store)) {
      resetKeys()
      return
    }
    if (menu) return choose(id,digit(id)?id:mapped)
    if (overlay) return overlay.press?.(id,mapped)
    if (store) {
      store=false
      if (variable(mapped) && !t.mode?.store?.(mapped)) run(false,mapped)
      return
    }
    if (S && id==='9') return list('Reset',['Setup Data','Memory','Initialize All'],reset)
    if (S && (id==='7'||id==='8')) return catalog(id==='7'?constants:conversions)
    if (id==='optn') return options()
    if ((id==='left'||id==='right') && far()) {
      moved=Math.max(0,Math.min(far(),moved+(id==='right'?1:-1)))
      return
    }
    const k=id==='del'?(A?'undo':S?'ins':'del'):arrows.includes(id)?id:token(id,S,A)
    if (t.ask) return promptKey(id,S,k)
    if (t.mode?.press(id,S,A,k,mapped)) return
    if (id==='ac') return clear()
    if (!A && id==='sto') {
      if (S) recall()
      else store=true
      return
    }
    if (!A && id==='mplus') return run(false,label)
    if (!A && (id==='calc' || id==='eq' && (t.solution || t.calced && t.part===t.parts?.length-1))) return ask(S && id==='calc'||!!t.solution)
    if (id==='eq') return run(S)
    if (!A && (id==='sd'||id==='eng'||id==='dms' && (t.result || S))) return modify(id,S)
    if (arrows.includes(id)) {
      if (vertical(id) && (t.result || !t.e.path.length) && t.hist.length) {
        const index=Math.min(t.hist.length-1,Math.max(0,t.index+(id==='up'?-1:1)))
        const entry=t.hist[index]
        Object.assign(t,entry,{index,e:editor(entry.e.row),solution:null,calced:false,exp:null})
      } else if (t.result) {
        t.parts=null
        clearAnswer(t)
        t.calced=t.solution=null
        t.e=editor(t.e.row,id==='right'?0:t.e.row.length)
      } else edit(t.e,id,S)
      return
    }
    if (t.result && id==='del') return
    insert(k,S)
  }
  // How many steps an answer that is wider than the screen can be moved to the left
  function far() {
    if (t.ask) return 0
    const v=screen(),row=v.kind==='calc'?v.result:v.kind==='lines' && v.answer?v.lines.at(-1).row:null
    return Math.max(0,Math.ceil((width(row)-188)/30))
  }
  function clear() {
    Object.assign(t,{e:editor(),index:t.hist.length,ask:null,solution:null,calced:false,parts:null})
    clearAnswer(t)
  }
  function press(id) {
    const key=keyMap.get(id)
    if (!key) return {did:''}
    const S=shift,A=alpha && key.alpha
    let did=A||S && key.shift||key.label
    if (!menu && !overlay && !store) {
      if (c.mode===1 && id==='eng') did=key.cplx[Number(!!S)]
      if (c.mode===2 && key.base) did=key.base
    } else if (key.alpha && variable(key.alpha)) did=key.alpha
    if (id!=='alpha') alpha=false
    shift=false
    if (id!=='left' && id!=='right') moved=0
    try {
      c.deadline=performance.now()+1500
      handle(id,key,S,A)
    } catch (e) {
      error={name:['Syntax','Argument','Math','Stack','Variable','Range','Dimension','Time Out','Cannot Solve'].includes(e?.name)?e.name:'Syntax',pos:e?.pos,path:e?.path}
    }
    return {did}
  }
  function screen() {
    if (!c.on) return {kind:'off'}
    if (error) return lines(error.name.includes(' ')?error.name:error.name+' ERROR','[AC]  :Cancel','[◀][▶]:Goto')
    if (menu?.prompt) return lines(...menu.prompt)
    if (menu) return menu.icons?{kind:'icons',items:icons,at:menu.at}:{kind:'list',title:menu.title,items:menu.items,top:menu.top,rows:menu.size}
    if (overlay) return overlay.view()
    if (t.ask) {
      const {e,i,vars}=t.ask,v=vars[i]
      return lines(render(t.e,false),{row:[v,' =',...(e.row.length?render(e):decimal(c.mem[v].v,c.s))],dark:true})
    }
    if (t.solution) return lines(render(t.e,false),...pair([t.solution[0],'='],t.result),...pair('L−R=',decimal(t.solution[1].v,c.s)))
    const mode=t.mode?.view?.()
    if (mode) return mode
    if (t.result && c.s.io>2) {
      if (t.extra?.pair) {
        const [x,u,y,v]=t.extra.pair
        return lines(expression(),...pair(x,decimal(u.v,c.s)),...pair(y,decimal(v.v,c.s)))
      }
      if (t.extra?.remainder!=null) return lines(expression(),right(decimal(t.value.v,c.s)),...pair('R=',[String(t.extra.remainder)]))
      if (t.parts?.length>1) {
        const inputs=t.parts.map((row,i)=>[...render({row},false),...(i<t.parts.length-1?[':']:[])])
        const results=t.hist.slice(Math.max(0,t.index-t.part),t.index+1).map(h=>right(h.result))
        return lines(...inputs.slice(-2),...results.slice(-2))
      }
    }
    return {kind:'calc',input:t.result?expression():render(t.e),result:t.result,more:!!(t.result && t.parts && t.part<t.parts.length-1)}
  }
  function view() {
    try {
      const data=screen()
      const up=menu?menu.icons?menu.at>=8:menu.top>0:t.ask?t.ask.i>0:!t.solution && (!!t.result || t.index>0)
      const down=menu?menu.icons?menu.at<8:menu.top+menu.size<menu.items.length:t.ask?t.ask.i<t.ask.vars.length-1:t.index<t.hist.length-1
      const marks={S:shift,A:alpha,STO:store,angle:c.s.angle,num:c.s.format,math:c.on && c.s.io<=2,M:!!c.mem.M.v,
        up,down,pause:!!(t.result && t.parts && t.part<t.parts.length-1),cplx:c.mode===1,eng:c.s.eng,...(!menu && t.mode?.marks?.())}
      const copy=structuredClone({on:c.on,marks,...data,...(moved && {scroll:30*moved})})
      return c.s.language===2?translate(copy):copy
    } catch {
      return {on:true,marks:{S:false,A:false,STO:false,angle:'D',num:null,math:true,M:false,up:false,down:false,pause:false,cplx:false,eng:false},...lines('Syntax ERROR')}
    }
  }
  function save() {
    return {mode:c.mode,s:{...c.s},mem:Object.fromEntries(names.map(k=>[k,encode(c.mem[k])]))}
  }
  Object.assign(c,{list,lines,right,insert,clear,show,remember,start,compute,history,modify})
  start(c.mode)
  return {press,view,save,answer:()=>c.on && !menu && !overlay && !error && t.answer?{...t.answer}:null}
}
