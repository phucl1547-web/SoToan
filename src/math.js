import {dark,tone,paint} from './ground.js'
const operations={sin:Math.sin,cos:Math.cos,tan:Math.tan,cot:x=>1/Math.tan(x),abs:Math.abs,sqrt:Math.sqrt,exp:Math.exp,log:Math.log10,ln:Math.log,asin:Math.asin,acos:Math.acos,atan:Math.atan,floor:Math.floor,ceil:Math.ceil}
export function parse(raw){
  const s=raw.toLowerCase().replace(/\s+/g,'').replace(/^y=/,'').replaceAll('π','pi').replaceAll('²','^2').replaceAll('³','^3').replace(/[×·]/g,'*').replaceAll('÷','/').replaceAll('−','-')
  const tok=s.match(/\d+(?:\.\d*)?|\.\d+|asin|acos|atan|sin|cos|tan|cot|abs|sqrt|exp|log|ln|floor|ceil|pi|[xe()+\-*/^]/g)||[]
  if(!s||tok.length>160||tok.join('')!==s)throw Error('Biểu thức không hợp lệ')
  let i=0
  const err=()=>{throw Error('Kiểm tra dấu ngoặc hoặc toán tử')}
  function expr(min){
    let t=tok[i++],left
    if(t==='('){left=expr(0);if(tok[i++]!==')')err()}
    else if(t==='-'||t==='+'){const a=expr(3);left=x=>t==='-'?-a(x):a(x)}
    else if(t==='x')left=x=>x
    else if(t==='pi'||t==='e')left=()=>t==='pi'?Math.PI:Math.E
    else if(operations[t]){if(tok[i]!=='(')throw Error('Hãy dùng dấu ngoặc, ví dụ sin(x)');const a=expr(4);left=x=>operations[t](a(x))}
    else if(Number.isFinite(+t))left=()=>+t
    else err()
    while(i<tok.length&&tok[i]!==')'){
      let op=tok[i],p={'+':1,'-':1,'*':2,'/':2,'^':3}[op]
      if((p||2)<min)break
      if(p)i++
      else{op='*';p=2}
      const a=left,b=expr(op==='^'?p:p+1)
      left=x=>op==='+'?a(x)+b(x):op==='-'?a(x)-b(x):op==='*'?a(x)*b(x):op==='/'?a(x)/b(x):a(x)**b(x)
    }
    return left
  }
  let f=expr(0)
  if(i!==tok.length)err()
  return f
}
export function curves(s){
  const f=s.split(/[;\n]/).map(x=>x.trim()).filter(Boolean)
  if(!f.length||f.length>4)throw Error('Nhập từ 1 đến 4 hàm số')
  return f.map(t=>[t,parse(t)])
}
export function graph(c,o){
  const {w,h,range:r}=o,unit=w/(2*r),mx=w/2,my=h/2
  const step=[.1,.2,.5,1,2,5,10,20,50,100].find(s=>s*unit>=30)||100
  c.save();c.beginPath();c.rect(0,0,w,h);c.clip();const night=dark(),rule=night?'rgba(255,255,255,.17)':'#dce5eb',axis=tone('#334155');c.fillStyle=night?'rgba(0,0,0,.14)':'rgba(255,255,255,.85)';c.fillRect(0,0,w,h)
  function line(a,b,d,e,color){c.strokeStyle=color;c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.stroke()}
  c.font='13px "Segoe UI",system-ui,sans-serif';c.textAlign='center';c.fillStyle=night?'#cfd8d2':'#53637b';c.lineWidth=1
  for(let i=-Math.floor(r/step);i<=r/step;i++){
    let x=mx+i*unit*step,y=my-i*unit*step,v=+(i*step).toFixed(3)
    line(x,0,x,h,i?rule:axis)
    if(i) c.fillText(v,x,my+17)
    if(y>0&&y<h){line(0,y,w,y,i?rule:axis);if(i)c.fillText(v,mx-17,y+5)}
  }
  c.fillText('x',w-9,my-8);c.fillText('y',mx+12,14);c.fillText('O',mx-10,my+16)
  let off=10
  curves(o.expr).forEach(([name,f],k)=>{
    let color=paint(c,[o.color,'#e05250','#079c7b','#9054c5'][k])
    c.strokeStyle=c.fillStyle=color;c.lineWidth=2.6;c.beginPath()
    let last=NaN
    for(let i=0;i<=900;i++){
      let x=w*i/900, y=my-unit*f((x-mx)/unit)
      if(Number.isFinite(y)&&Math.abs(y)<h*4) {
        if(Math.abs(last-y)<h*.7)c.lineTo(x,y)
        else c.moveTo(x,y)
      }
      last=y
    }
    c.stroke();c.textAlign='left';c.font='600 15px "Segoe UI",system-ui,sans-serif'
    let label=name.startsWith('y')?name:'y = '+name
    c.fillText(label,off,22);off+=c.measureText(label).width+20
  })
  c.restore()
}
