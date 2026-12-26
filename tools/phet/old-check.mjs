// Holds the comparisons of old and HTML5 simulations against their evidence: every quotation has to stand, letter for
// letter, in the file it is said to come from, and what is called missing must not be there under the words searched for.
//   node tools/phet/old-check.mjs <folder made by old.mjs> [ID …]
import fs from 'node:fs'
import {join} from 'node:path'
const [dir,...only]=process.argv.slice(2),rows=JSON.parse(fs.readFileSync(join(dir,'rows.json'),'utf8')).filter(r=>!only.length||only.includes(r.id))
const lines=f=>new Set(fs.readFileSync(f,'utf8').split(/\r?\n/).map(l=>l.trim()).filter(Boolean)),tally={same:0,partial:0,different:0},bad=[];let done=0
for(const r of rows){
  const f=join(dir,'out',r.id+'.json');if(!fs.existsSync(f)){bad.push([r.id,'chưa có']);continue}
  let o;try{o=JSON.parse(fs.readFileSync(f,'utf8'))}catch(e){bad.push([r.id,'JSON hỏng: '+e.message]);continue}
  const no=(m)=>bad.push([r.id,m]),old=lines(join(dir,'old',r.id+'.md')),now=new Set(r.with.flatMap(s=>[...lines(join(dir,'new',s+'.md'))]))
  if(o.id!==r.id)no('sai ID');if(!(o.decision in tally))no('quyết định lạ: '+o.decision);else tally[o.decision]++
  for(const k of ['screens','missing','kept','unsure'])if(!Array.isArray(o[k]))no('thiếu '+k)
  for(const x of [...o.screens||[],...o.missing||[],...o.kept||[]])if(!x.quote||!old.has(x.quote.trim()))no(`không có trong bản cũ: ${x.quote}`)
  for(const x of [...o.screens||[],...o.kept||[]])if(x.nowQuote&&!now.has(x.nowQuote.trim()))no(`không có trong bản mới: ${x.nowQuote}`)
  for(const x of o.kept||[])if(!x.nowQuote)no(`giữ lại mà không dẫn chứng: ${x.what}`)
  if(o.decision==='same'&&o.missing?.some(x=>x.weight==='main'))no('nói giống nhưng thiếu phần chính');if(o.decision==='partial'&&!o.missing?.some(x=>x.weight==='main'))no('nói thiếu nhưng không nêu phần chính')
  done++
}
for(const [id,m] of bad)console.log(id,m)
console.log(`${done}/${rows.length} bài có kết quả, ${bad.length} lỗi dẫn chứng; giống ${tally.same}, thiếu ${tally.partial}, khác ${tally.different}`);process.exitCode=bad.length?1:0
