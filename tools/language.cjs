// English from Vietnamese: every text of the app is written in Vietnamese where it is used, and src/en.txt says what it is
// in English. The build makes a second main.en.js from the same code with the texts exchanged, so that neither language
// costs anything while the app runs. npm run lint names the texts that have no English yet.
//   A text of src/en.txt:   Trang § trên § => Page § of §       § is a value; §2 §1 puts two values the other way round;
//                                                               page~s gets its s unless the first value is 1
const ac=require('acorn'),fs=require('fs'),{join}=require('path')
const vietnamese=/[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i
const base=0xE000,mark=i=>String.fromCharCode(base+i),marks=/[\uE000-\uEFFF]/g,plural='\uF000'
function words(file='src/en.txt'){
  const map=new Map()
  for(const line of fs.readFileSync(file,'utf8').split('\n')){if(!line.trim()||line.startsWith('#'))continue;const i=line.indexOf(' => ');if(i<0)throw Error(file+': no " => " in '+line);map.set(...[line.slice(0,i),line.slice(i+4)].map(t=>t.trim().replaceAll('⏎','\n')))}
  return map
}
// The texts in a string: all of it, or if it is HTML what stands between the tags and in the attributes that are read out
function each(text,change){
  const one=t=>{const key=t.trim();if(!/\p{L}/u.test(key.replace(/&\w+;/g,'')))return t;const got=change(key.replace(marks,'§'),key);return got===undefined?t:t.replace(key,()=>got)}
  if(!/<[a-z/][^]*>|<[a-z]+ |="[^"]*$/i.test(text))return one(text)
  return text.replace(/((?:title|aria-label|placeholder|label|alt)=")([^"]*)(")|(<[^>]*>?)|([^<]+)/g,(all,a,v,b,tag,between)=>{
    if(a)return a+one(v)+b
    if(tag)return tag.replace(/((?:title|aria-label|placeholder|label|alt)=")([^"]*)(")/g,(_,a,v,b)=>a+one(v)+b)
    return one(between)
  })
}
const english=(map,used)=>(key,raw)=>{
  const to=map.get(key);if(to===undefined)return
  used?.add(key);const values=raw.match(marks)||[];let n=0;return to.replace(/§(\d)?/g,(_,i)=>values[i?i-1:n++]??'').replaceAll('~s',()=>plural+values[0])
}
// The source with its texts exchanged by `change`
function source(code,change){
  const cuts=[],text=(from,to)=>{let out='',at=from;for(const c of cuts.filter(c=>c.start>=from&&c.end<=to&&!cuts.some(d=>d!==c&&d.start<=c.start&&d.end>=c.end&&d.start>=from&&d.end<=to)).sort((a,b)=>a.start-b.start)){out+=code.slice(at,c.start)+c.to;at=c.end}return out+code.slice(at,to)}
  const walk=(n,up,name)=>{
    if(!n||typeof n.type!=='string')return
    for(const k in n){const v=n[k];if(Array.isArray(v))for(const x of v)walk(x,n,k);else if(v&&typeof v==='object')walk(v,n,k)}
    if(/^(Import|Export)/.test(up?.type||'')&&name==='source'||up?.type==='Property'&&name==='key')return
    if(n.type==='Literal'&&typeof n.value==='string'){const to=each(n.value,change);if(to!==n.value)cuts.push({start:n.start,end:n.end,to:JSON.stringify(to)})}
    if(n.type==='TemplateLiteral'&&up?.type!=='TaggedTemplateExpression'){
      const whole=n.quasis.map((q,i)=>(i?mark(i-1):'')+q.value.cooked).join(''),to=each(whole,change)
      if(to!==whole)cuts.push({start:n.start,end:n.end,to:'`'+to.replace(/[\\`]|\$\{/g,'\\$&').replace(/\uF000?[\uE000-\uEFFF]/g,m=>{const e=n.expressions[m.charCodeAt(m.length-1)-base],t=text(e.start,e.end);return m.length>1?'${('+t+")==1?'':'s'}":'${'+t+'}'})+'`'})
    }
  }
  walk(ac.parse(code,{sourceType:'module',ecmaVersion:'latest'}));return text(0,code.length)
}
const files=(dir='src')=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(f=>f.isDirectory()?files(join(dir,f.name)):/\.js$/.test(f.name)&&!['language.js','accents.js'].includes(f.name)?[join(dir,f.name)]:[])
// Every text there is, with the files it is in
function all(){
  const found=new Map(),add=f=>key=>{found.has(key)||found.set(key,new Set());found.get(key).add(f)}
  for(const f of files())source(fs.readFileSync(f,'utf8'),add(f));each(fs.readFileSync('src/index.html','utf8').replace(/<!--[^]*?-->/g,''),add('src/index.html'));return found
}
module.exports={words,each,english,source,files,all,vietnamese}
if(require.main===module){const a=[...all()];console.log(a.filter(([k])=>vietnamese.test(k)).map(([k])=>k).join('\n'))}
