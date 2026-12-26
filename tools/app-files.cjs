// Which files of app/ go into a package. The files beside index.html, and of the laboratory only what its list names:
// left-overs of building and testing stay out, and a pack that is missing or was changed stops the packaging.
const fs=require('node:fs'),{join}=require('node:path'),vm=require('node:vm'),{createHash}=require('node:crypto')
const plain=f=>{const s=fs.lstatSync(f,{throwIfNoEntry:false});return !!s&&s.isFile()}

function appFiles(app='app'){
  const list=fs.readdirSync(app,{withFileTypes:true}).filter(f=>f.isFile()&&!f.name.startsWith('.')).map(f=>f.name),labs=join(app,'labs')
  if(!plain(join(labs,'index.js')))return list
  let index;vm.runInNewContext(fs.readFileSync(join(labs,'index.js'),'utf8'),{labIndex:i=>index=JSON.parse(JSON.stringify(i))},{timeout:2000})
  const again='Hãy chạy lại npm run labs.'
  if(!index?.sims?.length)throw Error('Danh mục thí nghiệm rỗng. '+again)
  for(const f of ['index.js','frame.html','thumbs.js','LICENSES.txt']){if(!plain(join(labs,f)))throw Error(`Thiếu app/labs/${f}. ${again}`);list.push('labs/'+f)}
  for(const name of [...new Set(index.sims.flatMap(s=>s.packs))].sort()){
    if(!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name)||name.includes('..'))throw Error('Tên gói lạ: '+name)
    const f=join(labs,'p',name+'.js');if(!plain(f))throw Error(`Thiếu gói ${name}. ${again}`)
    const m=fs.readFileSync(f,'utf8').match(/^labPack\("([^"]+)","([A-Za-z0-9+/=]+)"\)$/)
    if(m?.[1]!==name||createHash('sha256').update(Buffer.from(m[2],'base64')).digest('hex').slice(0,16)!==index.sums[name])throw Error(`Gói ${name} không khớp danh mục. ${again}`)
    list.push(`labs/p/${name}.js`)
  }
  return list
}

// Reads the package back: only the names meant to be in it, none that would land outside its folder, and the same bytes
function checkZip(file,want){
  const got=require('fflate').unzipSync(fs.readFileSync(file)),names=Object.keys(got)
  for(const n of names)if(/^[/\\]|^[A-Za-z]:|\\|(^|\/)\.\.(\/|$)/.test(n))throw Error(`${file}: đường dẫn lạ ${n}`)
  const extra=names.filter(n=>!(n in want)),missing=Object.keys(want).filter(n=>!(n in got))
  if(extra.length||missing.length)throw Error(`${file}: thừa ${extra.join(', ')||'không'}; thiếu ${missing.join(', ')||'không'}`)
  for(const n of names)if(Buffer.compare(Buffer.from(got[n]),Buffer.from(want[n])))throw Error(`${file}: ${n} không khớp`)
  return names.length
}
module.exports={appFiles,checkZip}
