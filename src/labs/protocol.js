// What Sổ Toán and a simulation may say to each other. The simulation runs in a sandboxed frame whose origin is
// "null", so nothing is decided by origin: a message counts only if it came through the port that this page made for
// that frame, and carries the word that belongs to this opening of it.
export const V=1
const kinds={hello:[],ready:['slug','version','screens','at','reads','able'],answer:['id','ok'],screen:['to'],error:['text'],escape:[]}
const short=(s,n)=>typeof s==='string'&&s.length<=n
export function understood(m,session){
  if(!m||typeof m!=='object'||m.lab!==V||m.session!==session||!Object.hasOwn(kinds,m.kind))return false
  if(m.kind==='ready')return short(m.slug,80)&&short(m.version,40)&&Array.isArray(m.screens)&&m.screens.length<=12&&m.screens.every(s=>short(s,200))&&Number.isInteger(m.at)
  if(m.kind==='answer')return Number.isInteger(m.id)&&typeof m.ok==='boolean'
  if(m.kind==='screen')return Number.isInteger(m.to)
  return m.kind!=='error'||short(m.text,400)
}
// Settings of a simulation, as they are kept in a notebook: plain values by name, so many and no larger
export function inputs(o){
  const out={};if(!o||typeof o!=='object'||Array.isArray(o))return out
  for(const [k,v] of Object.entries(o).slice(0,400)){
    if(!/^[\w.]{1,160}$/.test(k)||k.split('.').some(p=>p==='__proto__'||p==='constructor'||p==='prototype'))continue
    if(v===null||typeof v==='boolean'||short(v,200)||Number.isFinite(v))out[k]=v
    else if(v&&typeof v==='object'&&short(v.pick,80))out[k]={pick:v.pick}
    else if(v&&Number.isInteger(v.nth)&&v.nth>=0&&v.nth<60)out[k]={nth:v.nth}
    else if(v?.set&&typeof v.set==='object'){const set=Object.entries(v.set).filter(([n,x])=>/^\w{1,30}$/.test(n)&&!n.startsWith('__')&&Number.isFinite(x)).slice(0,12);if(set.length)out[k]={set:Object.fromEntries(set)}}
    else if(v&&Number.isFinite(v.x)&&Number.isFinite(v.y))out[k]={x:v.x,y:v.y}
  }
  return out
}
export function readings(list){
  if(!Array.isArray(list))return []
  return list.slice(0,24).filter(r=>r&&short(r.name,60)&&short(r.unit,20)&&(Number.isFinite(r.value)||short(r.value,60))).map(({name,unit,value})=>({name,unit,value}))
}
// The PNG a simulation made of itself, as bytes. Its size is read from the file, not believed
export function png(answer){
  if(!short(answer?.png,24e6)||!answer.png.startsWith('data:image/png;base64,'))throw Error('Thí nghiệm không gửi được hình.')
  const raw=atob(answer.png.slice(22)),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0)),head=[137,80,78,71,13,10,26,10]
  const at=i=>(bytes[i]<<24|bytes[i+1]<<16|bytes[i+2]<<8|bytes[i+3])>>>0
  if(bytes.length<100||head.some((b,i)=>bytes[i]!==b)||raw.slice(12,16)!=='IHDR')throw Error('Hình của thí nghiệm bị hỏng.')
  const w=at(16),h=at(20);if(w<40||h<40||w>4096||h>4096)throw Error('Hình của thí nghiệm có cỡ không dùng được.')
  return {bytes,w,h}
}
