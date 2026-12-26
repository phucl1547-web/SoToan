import {q,add,sub,mul,div,neg,check,fail,sqrt,angleValue} from './numbers.js'
import {grid,matrix} from './grid.js'
import {editor,continues} from './editor.js'
import {compile} from './evaluate.js'

const array=data=>({data})
const dimension=ok=>check(ok,'Dimension')
const map=(a,f)=>array(a.data.map((row,i)=>row.map((x,j)=>f(x,i,j))))
const dot=(a,b)=>a.reduce((s,x,i)=>add(s,mul(x,b[i])),q(0))
const norm=a=>sqrt(dot(a,a))
function vectors(k,a,b,s) {
  dimension(a.length===b.length)
  if (k==='·') return dot(a,b)
  if (k==='Angle') {
    const cos=div(dot(a,b),mul(norm(a),norm(b)))
    return angleValue(Math.acos(Math.max(-1,Math.min(1,cos.v))),s.angle)
  }
  dimension(k==='×' && a.length===3)
  return array([a.map((_,i)=>{
    const j=(i+1)%3,l=(i+2)%3
    return sub(mul(a[j],b[l]),mul(a[l],b[j]))
  })])
}
export function vector(c) {
  return arrays(c,true)
}
function arrays(c,vec) {
  const {t,list}=c,title=vec?'Vector':'Matrix',prefix=vec?'Vct':'Mat'
  const names=[...'ABCD'].map(k=>prefix+k),ans=prefix+'Ans',bank={}
  let g,output=false
  function open(data,name,result=false) {
    output=result
    g=grid(c,data,{form:[name],readonly:result,side:!vec})
  }
  function close() {
    g=null
    output=false
    c.clear()
  }
  function define(edit=false) {
    list((edit?'Edit ':'Define ')+title,names,i=>{
      const key=names[i]
      function create(m,n) {
        bank[key]=matrix(m,n,()=>q(0))
        open(bank[key],key)
      }
      if (edit) {
        dimension(bank[key])
        open(bank[key],key)
      } else if (vec) list('Dimension',['2','3'],i=>create(1,i+2),4,false,2)
      else list('Rows',['1','2','3','4'],r=>list('Columns',['1','2','3','4'],j=>create(r+1,j+1)))
    })
  }
  function options() {
    const editing=g && !output
    const items=editing?[title+' Calc']:[...names,ans,...(vec?['Dot Product','Angle','Unit Vector']:['Determinant','Transposition','Identity'])]
    list(null,['Define '+title,'Edit '+title,...items],i=>{
      if (i<2) return define(i===1)
      if (editing) return close()
      const k=i<7?'$'+items[i-2]:(vec?['·','Angle(','UnitV(']:['Det(','Trn(','Identity('])[i-7]
      if (output) {
        close()
        if (k==='·') t.e=editor(['$'+ans])
      }
      c.insert(k)
    },6)
  }
  function binary(k,a,b) {
    if (k==='^' && a.data && !vec) {
      if (b.v===-1) return inverse(a.data)
      check(b.v===2 || b.v===3,'Argument')
      const square=binary('×',a,a)
      return b.v===2?square:binary('×',square,a)
    }
    if (!a.data || !b.data) {
      if (k==='×') return a.data?map(a,x=>mul(x,b)):map(b,x=>mul(a,x))
      if (k==='÷' && a.data) return map(a,x=>div(x,b))
      fail('Dimension')
    }
    const u=a.data,v=b.data
    if (k==='+'||k==='−') {
      dimension(u.length===v.length && u[0].length===v[0].length)
      return map(a,(x,i,j)=>(k==='+'?add:sub)(x,v[i][j]))
    }
    if (vec) return vectors(k,u[0],v[0],c.s)
    return matProduct(k,u,v)
  }
  function apply(k,args) {
    const [a,b]=args
    if (!k) return a
    if (k==='Angle') return binary(k,a,b)
    if (!vec) return matrixFunction(k,a)
    dimension(a.data)
    const n=norm(a.data[0])
    if (k==='Abs') return n
    if (k==='UnitV') return map(a,x=>div(x,n))
    fail('Argument')
  }
  define()
  return {options,binary,apply,resolve(key){
    dimension(bank[key])
    return array(bank[key])
  },store(key){
    if (!g || !'ABCD'.includes(key)) return false
    bank[prefix+key]=structuredClone(g.data)
    return true
  },view:()=>g?.view(),press(id,S,A,k){
    if (g) {
      if (id==='sto') return false
      if (id==='ac') close()
      else if (!output || ['left','right','up','down'].includes(id)) g.press(id,S,A,k)
      else {
        close()
        if (continues(k)) t.e=editor(['$'+ans])
        return false
      }
      return true
    }
    if (id!=='eq') return false
    const a=compile(t.e.row,c)()
    if (a.data) {
      bank[ans]=a.data
      open(a.data,ans,true)
    } else {
      c.remember(a)
      c.show(a,S)
    }
    return true
  }}
}

export function matrices(c) {
  return arrays(c,false)
}
const transpose=a=>matrix(a[0].length,a.length,(i,j)=>a[j][i])
const minor=(a,i,j)=>a.filter((_,r)=>r!==i).map(row=>row.filter((_,k)=>j!==k))
function determinant(a) {
  dimension(a.length===a[0].length)
  if (a.length===1) return a[0][0]
  return a[0].reduce((v,x,j)=>(j%2?sub:add)(v,mul(x,determinant(minor(a,0,j)))),q(0))
}
function inverse(a) {
  const d=determinant(a)
  check(d.v)
  if (a.length===1) return array([[div(q(1),d)]])
  return array(matrix(a.length,a.length,(i,j)=>div(determinant(minor(a,j,i)),(i+j)%2?neg(d):d)))
}
function matProduct(k,a,b) {
  dimension(k==='×' && a[0].length===b.length)
  const cols=transpose(b)
  return array(a.map(row=>cols.map(col=>dot(row,col))))
}
function matrixFunction(k,a) {
  if (k==='Identity') {
    check(Number.isInteger(a.v) && a.v>=1 && a.v<=4,'Argument')
    return array(matrix(a.v,a.v,(i,j)=>q(i===j?1:0)))
  }
  if (k==='Det') return determinant(a.data)
  if (k==='Trn') return array(transpose(a.data))
  if (k==='Abs') return map(a,x=>x.v<0?neg(x):x)
  fail('Argument')
}
