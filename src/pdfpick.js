// Which pages of a long PDF to take: all, some by number, or whole chapters when the PDF has a table of contents
const $=q=>document.querySelector(q),safe=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c])
// "1-40, 55, 80-" as page numbers. Throws when it cannot be read
export function ranges(text,n){
  const out=new Set()
  if(!text.trim())throw Error('Hãy nhập các trang cần lấy, ví dụ 1-40, 55')
  // Spaces round a dash belong to the range
  for(const s of text.replace(/\s*[-–—]\s*/g,'-').split(/[,;\s]+/).filter(Boolean)){
    const m=/^(\d+)?(-)?(\d+)?$/.exec(s);if(!m||!m[1]&&!m[3])throw Error('Không hiểu “'+s+'”. Hãy nhập như 1-40, 55')
    const a=m[1]?+m[1]:1,b=m[2]?m[3]?+m[3]:n:a
    if(a<1||a>b)throw Error('Khoảng “'+s+'” không đúng')
    if(b>n)throw Error('PDF này chỉ có '+n+' trang')
    for(let i=a;i<=b;i++)out.add(i)
  }
  return [...out].sort((a,b)=>a-b)
}
// Resolves to a list of page numbers, or null when the window is closed. `have` are here already and not taken again
export function choosePages(modal,{name,n,contents,have,room,more}){
  return new Promise(done=>{
    let way='all',result=null
    const dialog=$('dialog'),left=Array.from({length:n},(_,i)=>i+1).filter(i=>!have.has(i))
    const fresh=list=>list.filter(i=>!have.has(i))
    const ways=[['all',more?'Phần còn lại':'Tất cả'],['range','Khoảng trang'],...contents.length?[['parts','Theo chương']]:[]]
    const rows=contents.map((c,i)=>{const all=!fresh(span(c)).length;return `<label class="part${c.level?' sub':''}"><input type="checkbox" value="${i}"${all?' disabled':''}><span>${safe(c.title)}</span><small>${all?'đã có':c.first===c.last?c.first:c.first+'–'+c.last}</small></label>`}).join('')
    modal(more?'Thêm trang từ PDF':'Nhập phần nào của PDF?',`<p class="about">“${safe(name)}” có ${n} trang${have.size?`, ${have.size} trang đã có trong sổ`:''}. Tệp gốc được giữ nguyên${more?'.':', và sau này bạn vẫn thêm được trang khác.'}</p>
      <div class="seg" role="radiogroup" aria-label="Phần cần nhập">${ways.map(([k,t])=>`<button type="button" role="radio" data-way="${k}">${t}</button>`).join('')}</div>
      <div data-for="range" hidden><label for="which">Các trang cần lấy</label><input id="which" inputmode="text" autocomplete="off" placeholder="1-40, 55, 80-95"></div>
      <div data-for="parts" class="parts" hidden>${rows}</div><p id="taken" role="status"></p>`,()=>{
        const list=wanted();if(!list.length)throw Error(way==='parts'?'Hãy chọn ít nhất một chương':'Những trang này đã có trong sổ')
        if(list.length>room)throw Error(`Một sổ chứa tối đa 800 trang${more?`, còn chỗ cho ${Math.max(0,room)}`:''}. Hãy chọn ít trang hơn.`)
        result=list
      },'Nhập')
    dialog.classList.add('picking')
    const boxes=[...dialog.querySelectorAll('.part input')]
    const wanted=()=>way==='all'?left:way==='range'?fresh(ranges($('#which').value,n)):[...new Set(boxes.filter(b=>b.checked&&!b.disabled).flatMap(b=>fresh(span(contents[b.value]))))].sort((a,b)=>a-b)
    const tell=()=>{
      let text='';$('#error').textContent=''
      try{const k=wanted().length;text=k>room?`${k} trang, nhiều hơn mức ${Math.max(0,room)} trang còn chứa được`:k?`Sẽ nhập ${k} trang`:way==='parts'?'Chưa chọn chương nào':'Những trang này đã có trong sổ'}
      catch(e){text=$('#which').value.trim()?e.message:'Ví dụ: 1-40, 55'}
      $('#taken').textContent=text
    }
    const turn=k=>{
      way=k;for(const b of dialog.querySelectorAll('[data-way]')){b.classList.toggle('on',b.dataset.way===k);b.setAttribute('aria-checked',b.dataset.way===k)}
      for(const el of dialog.querySelectorAll('[data-for]'))el.hidden=el.dataset.for!==k
      if(k==='range')$('#which').focus();tell()
    }
    for(const b of dialog.querySelectorAll('[data-way]'))b.onclick=()=>turn(b.dataset.way)
    $('#which').oninput=tell
    // A chapter stands for its sections too
    boxes.forEach((b,i)=>b.onchange=()=>{
      if(!contents[i].level)for(let k=i+1;contents[k]?.level;k++)if(!boxes[k].disabled)boxes[k].checked=b.checked
      if(contents[i].level&&!b.checked){let k=i;while(k>=0&&contents[k].level)k--;if(k>=0)boxes[k].checked=false}
      tell()
    })
    dialog.addEventListener('close',()=>done(result),{once:true})
    turn('all')
  })
}
const span=c=>Array.from({length:c.last-c.first+1},(_,i)=>c.first+i)
