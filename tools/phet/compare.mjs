// Puts the comparisons of PhET's old versions with the newer ones together:
//   node tools/phet/compare.mjs <folder with out/ and review/>      writes labs/compare.json and labs/CON-THIEU.md
//   node tools/phet/compare.mjs                                     only writes labs/CON-THIEU.md again
// out/<ID>.json is the comparison, review/<ID>.json what a second reader said who set out to doubt it, and
// labs/compare-notes.json how the doubts were settled, with the place in PhET's source that shows it.
// A row counts as equivalent only when every main function is found, and the second reader agrees or the doubt is settled.
import fs from 'node:fs'
import {join} from 'node:path'
import {root} from './common.mjs'
const at=f=>join(root,'labs',f),read=f=>JSON.parse(fs.readFileSync(f,'utf8')),from=process.argv[2]
const cat=read(at('catalog.json')).sims,notes=read(at('compare-notes.json')),idOf=new Map(cat.filter(s=>s.id[0]==='H').map(s=>[s.slug,s.id]))
let kept=read(at('compare.json'))
if(from){
  const rows={}
  for(const s of cat){
    const f=join(from,'out',s.id+'.json');if(!fs.existsSync(f))continue
    const o=read(f),g=join(from,'review',s.id+'.json'),second=fs.existsSync(g)?read(g).verdict:null,n=notes[s.id]
    const same=o.decision==='same'&&(second==='stands'||n?.holds),covered=n?.covered,mine=s.own||(['J109','J13','J6'].includes(s.id)?s.slug:null)
    const targets=[...new Set([...covered||o.with,...n?.also||[]])]
    // What a note says is there after all, or was never shown to pupils, is not missing
    const missing=o.missing.filter(m=>!n?.there?.some(t=>m.what.includes(t)))
    rows[s.id]={...o,missing,...covered||n?.also?{with:targets}:{},review:{second,...n?{note:n.note}:{}},result:same||covered?'equivalent':mine?'added':'open',targets:targets.map(t=>idOf.get(t)||(t===s.now||t==='sound-waves'?s.id:cat.find(c=>c.slug===t||c.own===t)?.id)),...mine?{added:mine}:{}}
  }
  kept={about:'So các bản cũ của PhET với bản mới. Người so: Gemini Neon qua Antigravity (J119, J125: Claude). Người đọc lại để tìm chỗ sai: Gemini Neon. Người phân xử: Claude, theo mã nguồn. Dựng lại: node tools/phet/compare.mjs <thư mục>',rows}
  fs.writeFileSync(at('compare.json'),JSON.stringify(kept,null,1)+'\n')
}
const name=i=>{const s=cat.find(c=>c.id===i);return `${i} ${s?.name||''}`},list=Object.entries(kept.rows),count={};for(const [,o] of list)count[o.result]=(count[o.result]||0)+1
const left=list.filter(([,o])=>o.missing?.some(m=>m.weight!=='main'))
fs.writeFileSync(at('CON-THIEU.md'),`# Bản cũ còn hơn bản mới chỗ nào

Tệp này do \`node tools/phet/compare.mjs\` viết ra từ \`compare.json\`. ${list.length} bản cũ có một bản HTML5 cùng chủ đề:

- ${count.equivalent||0} bản được thay thế trọn các chức năng chính.
- ${count.added||0} bản có chức năng chính mà PhET bỏ đi. Sổ Toán viết riêng phần đó.
- ${count.open||0} bản còn thiếu chức năng chính.

Dưới đây là các khác biệt nhỏ còn lại. Mỗi dòng là một việc riêng, làm lúc nào cũng được.

${left.map(([i,o])=>`## ${name(i)}\n\nSo với ${o.targets.map(name).join(', ')}.\n\n${o.missing.filter(m=>m.weight!=='main').map(m=>'- '+m.what).join('\n')}\n`).join('\n')}`)
console.log(list.length,'bản cũ;',JSON.stringify(count),'; còn',left.reduce((n,[,o])=>n+o.missing.filter(m=>m.weight!=='main').length,0),'khác biệt nhỏ;',list.filter(([,o])=>o.result==='open').map(([i])=>i).join(' '))
