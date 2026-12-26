// app/labs/LICENSES.txt: whose work the laboratory is, that it was changed, where each source is, and every licence in full
//   node tools/phet/licences.mjs <folder with the packs>
import fs from 'node:fs'
import {join,resolve} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {root,work,readLock} from './common.mjs'
const out=resolve(process.argv[2]||join(root,'app/labs')),lock=readLock(),cat=JSON.parse(fs.readFileSync(join(root,'labs/catalog.json'),'utf8')).sims,packed=JSON.parse(fs.readFileSync(join(out,'packed.json'),'utf8')),ownFile=join(out,'own.json'),own=fs.existsSync(ownFile)?JSON.parse(fs.readFileSync(ownFile,'utf8')).sims:[]
const pack=fs.readFileSync(join(out,'p/licences.js'),'utf8').match(/^labPack\("licences","([^"]+)"\)$/)[1],box={phet:{chipper:{}}};new Function('window','phet',gunzipSync(Buffer.from(pack,'base64')).toString('utf8'))(box,box.phet)
const third=box.phet.chipper.thirdPartyLicenseEntries,rows=packed.sims.map(s=>({...s,...cat.find(c=>c.slug===s.slug&&c.id[0]==='H')})),texts=new Map(),line='\n'+'='.repeat(100)+'\n'
// The same licence is printed once, with all that stand under it
const text=(name,t)=>{const body=t.replace(/\r/g,'').trim(),k=createHash('sha1').update(body.replace(/\s+/g,' ')).digest('hex');if(!texts.has(k))texts.set(k,{body,of:[]});texts.get(k).of.push(name)}
for(const r of [...rows.map(r=>r.slug),...Object.keys(lock.shared)]){const f=join(work,r==='perennial'?'perennial-alias':r,'LICENSE');if(fs.existsSync(f))text(r,fs.readFileSync(f,'utf8'))}
for(const [name,e] of Object.entries(third.lib||{}))if(e.licenseText)text(name,e.licenseText.join('\n'))
const media=['images','sounds','mipmaps','audio'].flatMap(k=>Object.entries(third[k]||{})).map(([f,e])=>`${f}\n    ${[].concat(e.text||[]).join(' ')} · ${e.license} · ${e.projectURL||''}${e.notes?' · '+e.notes:''}`)
const say=`PHÒNG THÍ NGHIỆM CỦA SỔ TOÁN

Các mô phỏng trong thư mục này dựng từ mã nguồn mở của PhET Interactive Simulations, University of Colorado Boulder
(https://phet.colorado.edu), và ĐÃ ĐƯỢC SỬA ĐỔI cho Sổ Toán ngày ${JSON.parse(fs.readFileSync(join(root,'labs/catalog.json'),'utf8')).source.date}: chạy ngoại tuyến trong khung riêng, nối với trang sổ,
đổi một số từ tiếng Việt, bỏ phần thống kê và các liên kết ra mạng. Đây không phải sản phẩm của PhET, và PhET không bảo
trợ hay xác nhận Sổ Toán. Tên và biểu tượng PhET thuộc về University of Colorado.

Phần lớn mã theo GNU General Public License phiên bản 3 (GPL-3.0), một số theo MIT, ghi rõ ở từng bài bên dưới. Ai nhận
Phòng thí nghiệm này đều được nhận mã nguồn tương ứng: mã gốc ở đúng địa chỉ commit bên dưới, phần sửa đổi và công cụ dựng
nằm trong labs/, src/labs/ và tools/phet/ của mã nguồn Sổ Toán. Không có bảo hành nào kèm theo.

These simulations are modified versions of open source code by PhET Interactive Simulations, University of Colorado
Boulder. They are not endorsed by PhET. Source code: the commits listed below, together with labs/, src/labs/ and
tools/phet/ in the source of Sổ Toán.
`
fs.writeFileSync(join(out,'LICENSES.txt'),[say,
  `MÔ PHỎNG / SIMULATIONS (${rows.length})\n\n`+rows.map(r=>`${r.id}  ${r.en}  ${r.licence}\n    https://github.com/phetsims/${r.slug}/tree/${r.sha}`).join('\n'),
  ...own.length?[`VIẾT MỚI CHO SỔ TOÁN, THEO CHỨC NĂNG CỦA BẢN JAVA/FLASH CŨ / WRITTEN ANEW (${own.length})\n\nKhông dùng mã hay hình của bản cũ.\n`+own.map(o=>`${o.id}  ${o.en}`).join('\n')]:[],
  `MÃ DÙNG CHUNG CỦA PHET / SHARED CODE (${Object.keys(lock.shared).length})\n\n`+Object.entries(lock.shared).map(([k,v])=>`https://github.com/phetsims/${k}/tree/${v.sha}`).join('\n'),
  `HÌNH VÀ ÂM THANH CỦA BÊN THỨ BA / THIRD-PARTY MEDIA (${media.length})\n\n`+media.join('\n'),
  `THƯ VIỆN CỦA BÊN THỨ BA / THIRD-PARTY LIBRARIES (${Object.keys(third.lib||{}).length})\n\n`+Object.entries(third.lib||{}).map(([k,e])=>`${k} · ${e.license} · ${e.projectURL||''}`).join('\n'),
  ...[...texts.values()].sort((a,b)=>b.of.length-a.of.length).map(t=>`GIẤY PHÉP CỦA / LICENCE OF: ${t.of.length>12?t.of.slice(0,12).join(', ')+` … (${t.of.length})`:t.of.join(', ')}\n\n${t.body}`)
].join(line).replace(/\r/g,'')+'\n')
const doubt=['images','sounds','mipmaps'].flatMap(k=>Object.entries(third[k]||{})).filter(([,e])=>!/public domain|creative commons|\bMIT\b|NASA|CC0|GPL-3/i.test(e.license))
console.log(`${rows.length} mô phỏng, ${own.length} viết mới, ${texts.size} văn bản giấy phép, ${(fs.statSync(join(out,'LICENSES.txt')).size/1024).toFixed(0)} KB${doubt.length?'; cần xem quyền: '+doubt.map(([f,e])=>`${f} (${e.license})`).join(', '):''}`)
