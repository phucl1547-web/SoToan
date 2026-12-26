// Keeps labs/progress.json: where each of the 255 IDs stands and what showed it.
//   node tools/phet/progress.mjs [results.json …]     adds what cases.cjs, check.cjs or own-cases.cjs wrote
//   node tools/phet/progress.mjs --next               the first ID that is not finished
// Status: catalogued, source-checked, built, tested, equivalent, blocked. Nothing is called tested without a result.
import fs from 'node:fs'
const file=new URL('../../labs/progress.json',import.meta.url),read=u=>JSON.parse(fs.readFileSync(u,'utf8')),catalog=read(new URL('../../labs/catalog.json',import.meta.url)),rows=catalog.sims
const old=fs.existsSync(file)?read(file):{rows:{}},out={about:'Tiến độ PLAN-PHET.md. Chạy lại: node tools/phet/progress.mjs <kết quả…>',updated:new Date().toISOString().slice(0,10),next:null,count:{},commands:old.commands||[],problems:old.problems||[],measured:old.measured,resume:old.resume||'',rows:{}}
const args=process.argv.slice(2)
if(args[0]==='--next'){const r=rows.find(r=>!['tested','equivalent','blocked'].includes(old.rows[r.id]?.status));console.log(r?`${r.id} ${r.slug||r.project} (${r.group})`:'xong hết');process.exit()}
const seen={};for(const a of args){const at=fs.statSync(a).mtime.toISOString().slice(0,10),data=read(a);for(const [slug,r] of Object.entries(data.sims||data))if(r&&r.id)(seen[r.id]??=[]).push({slug,at,...r})}
for(const r of rows){
  const was=old.rows[r.id]||{status:r.sha?'source-checked':'catalogued'},row={slug:r.slug||r.project,group:r.group,...was};delete row.also
  for(const n of seen[r.id]||[]){
    if(n.failed?.length){row.status='built';row.failed=n.failed;row.at=n.at;delete row.case}
    else if(n.passed?.length){row.status='tested';row.case=n.passed;row.at=n.at;delete row.failed}
    if(n.screens)row.screens=n.screens.length??n.screens
  }
  out.rows[r.id]=row
}
// An old version stands as equivalent when compare.mjs found it so and every simulation it points to has passed its test
const compared=new URL('../../labs/compare.json',import.meta.url),same=fs.existsSync(compared)?read(compared).rows:{}
for(const [id,o] of Object.entries(same)){
  const row=out.rows[id];if(!row||!o.targets||o.targets.includes(id))continue // built from its own source, so it has its own test
  if(o.result==='equivalent'&&o.targets.every(t=>['tested','equivalent'].includes(out.rows[t]?.status)))Object.assign(row,{status:'equivalent',as:o.targets,evidence:`labs/compare.json, ${o.screens?.length||0} màn`})
  else if(row.status==='equivalent'){row.status='source-checked';delete row.as;delete row.evidence}
}
for(const r of Object.values(out.rows))out.count[r.status]=(out.count[r.status]||0)+1
out.next=rows.find(r=>!['tested','equivalent','blocked'].includes(out.rows[r.id].status))?.id||null
fs.writeFileSync(file,JSON.stringify(out,null,1).replace(/\{\n\s+"slug": ([^\n]+),\n\s+"group": ([^\n]+),\n\s+"status": ([^\n]+)\n\s+\}/g,'{"slug": $1, "group": $2, "status": $3}')+'\n')
console.log(Object.keys(out.rows).length,'ID;',JSON.stringify(out.count),'; tiếp theo:',out.next)
