// Reads the output of panes.test.cjs and prints what passed: node matrix.cjs log… [--md]
const fs=require('fs'),files=process.argv.slice(2).filter(a=>!a.startsWith('--')),rows=[],ends=[]
for(const f of files)for(const l of fs.readFileSync(f,'utf8').split('\n')){const m=l.match(/TEST (RESULT|END) (.*)/);if(m)try{(m[1]==='RESULT'?rows:ends).push(JSON.parse(m[2]))}catch{console.log('cut off:',l.slice(0,120))}}
const names=[...new Set(rows.map(r=>r.name))],checks=[...new Set(rows.map(r=>r.check))],bad=rows.filter(r=>r.ok===false)
const cell=(n,c)=>{const x=rows.filter(r=>r.name===n&&r.check===c);if(!x.length)return '·';const f=x.filter(r=>r.ok===false);return f.length?'FAIL '+f.map(r=>r.half[0]?.toUpperCase()||'').join(''):x.every(r=>r.ok===null)?'n/a':'ok'}
for(const n of names){const x=rows.filter(r=>r.name===n);console.log(`${n}: ${x.filter(r=>r.ok).length} passed, ${x.filter(r=>r.ok===false).length} failed`)}
console.log('\n'+checks.map(c=>c.padEnd(42)+names.map(n=>cell(n,c).padEnd(8)).join('')).join('\n'))
console.log(`\n${rows.filter(r=>r.ok).length} passed, ${bad.length} failed, ${rows.filter(r=>r.ok===null).length} not applicable; parts that ended: ${ends.filter(e=>e.ok).length}/${ends.length}`,ends.filter(e=>!e.ok).map(e=>JSON.stringify(e)).join('\n'))
if(process.argv.includes('--why'))for(const r of bad)console.log('-',r.name,r.half,'|',r.check,'|',JSON.stringify(r.detail).slice(0,330))
if(bad.length||ends.some(e=>!e.ok))process.exitCode=1
