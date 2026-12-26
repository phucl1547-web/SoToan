// The page of settings
import {dyes as cases,heights,kits,looks,stuffs} from '../float.js'
import {appear} from '../motion.js'
import {cats,keepApp,kitsOfBar,shortcuts} from '../setup.js'
import {rub as scrape} from '../sound.js'
import {pane} from '../split.js'
import {accents,colors,colours,gifts,inksOf,roles,themes,uses,wear} from '../theme.js'
import {unpack} from './gifts.js'
import {stay,studying} from './clock.js'
import {$,all,amp,app,board,book,btn,hand,escape,ico,inks,mac,mode,neat,neatLevel,neatLevels,put,setupEl,silky,sound,strength,theme,tools,update,volume,color,leadColor} from './state.js'
import {close,toast} from './panels.js'
import {readyToQuit} from './history.js'
import {lies,resize} from './leaves.js'
import {halves,share,tell} from './pair.js'
import {savePen,cursor} from './tool.js'
import {extra,float,floating,hang,highlight,setSimple,simple} from './simple.js'
import {controls,flag,forceFields,forceWire,steadyFields,steadyWire} from './controls.js'
import {shelfEl} from './library.js'
import {voice} from './writing.js'
import {neatly} from './auto-beautify.js'
import * as safe from './safe.js'
import * as pauses from './pauses.js'
import {acts,bars} from './start.js'
// ---- The page of settings: everything that can be set, by subject. It lies over the app and takes no part in writing
let setupAt='general'
const seg=(name,all,on)=>`<div class="seg">${Object.entries(all).map(([k,n])=>`<button data-${name}="${k}" class="${k===String(on)?'on':''}">${Array.isArray(n)?n[0]:n}</button>`).join('')}</div>`
const opt=(name,say,control)=>`<div class="opt"><div><b>${name}</b>${say?`<small>${say}</small>`:''}</div>${control}</div>`
// Copies in a folder, only in the Mac app
const stalls=()=>`<b>Nhật ký khựng</b><p>${pauses.count()?`Đã ghi ${pauses.count()} lần app khựng lại. Chỉ có thời gian và tên công cụ, không có nội dung bài, và chỉ nằm trên máy này.`:'Chưa ghi lần khựng nào.'}</p>${pauses.count()?'<div><button data-stalls="copy">Sao chép</button><button data-stalls="clear">Xóa nhật ký</button></div>':''}`
const press=(k,n)=>`<button data-safe="${k}">${n}</button>`
function safeBlock(left=0){
  const {folder,there,at}=safe.state,name=escape(folder.split('/').filter(Boolean).at(-1)||'')
  if(!folder)return `<b>Tự động sao lưu</b><p>Sổ chỉ nằm trong máy này. Chọn một thư mục, ví dụ trên iCloud Drive hoặc ổ ngoài, để app tự giữ thêm một bản của mọi sổ.</p><div>${press('choose','Chọn thư mục')}</div>`
  const now=!there?'Không thấy thư mục này. Hãy cắm lại ổ hoặc chọn thư mục khác':safe.busy?'Đang sao lưu…':left?`Còn ${left} sổ chờ sao lưu, app sẽ làm khi bạn nghỉ tay`:at?`Mọi sổ đã có bản sao. Lần cuối: ${new Date(at).toLocaleString(language()==='en'?'en-GB':'vi-VN',{dateStyle:'short',timeStyle:'short'})}`:'Chưa có gì để sao lưu'
  return `<b>Tự động sao lưu</b><p title="${escape(folder)}">Thư mục: <b>${name}</b></p><p class="${there?'':'lost'}">${now}</p><div>${there?press('now','Sao lưu ngay'):''}${press('choose','Đổi thư mục')}${press('off','Tắt')}</div>`
}
async function fillSafe(){
  const at=$('#safe');if(!at)return
  const left=await safe.left();if(!at.isConnected)return
  at.innerHTML=safeBlock(left)
  for(const b of at.querySelectorAll('button')){b.disabled=safe.busy;b.onclick=()=>b.dataset.safe==='now'?safe.backUp(true):safe.setFolder(b.dataset.safe)}
}
addEventListener('safe',fillSafe)
const pickOf=(name,ids,on)=>`<div class="picks">${ids.map(k=>{const [,ic,n]=k==='marks'?[,'bookmark','Dấu trang']:k==='upright'?[,'move-vertical','Khóa cuộn ngang']:[...tools,...extra,['focus','maximize-2','Trình chiếu'],['import','file-up','Mở tệp'],['export','download','Xuất']].find(t=>t[0]===k);return `<button data-${name}="${k}" class="${on.includes(k)?'on':''}" aria-pressed="${on.includes(k)}">${ico(ic)}<span>${n}</span></button>`}).join('')}</div>`
const beneath=()=>all('#tabs,header,#desk,#shelf')
export function openSetup(at=setupAt){
  if(studying())return stay()
  if(pane)return tell({do:'cat-'+at})
  const was=!setupEl.hidden;close();setupAt=at;setupEl.hidden=false;for(const e of beneath())e.inert=true
  fillSetup(true);if(!was){window.focus();appear($('#setup .card'))}
}
export function closeSetup(){
  if(setupEl.hidden)return
  setupEl.hidden=true;$('#setup .card').innerHTML='';for(const e of beneath())e.inert=false
  if(halves.active&&shelfEl.hidden)halves.focus()
}
export function fillSetup(anew=false){
  const y=anew?0:$('#setup .fields')?.scrollTop||0,page=pagesOfSetup[setupAt]
  $('#setup .card').innerHTML=`<div class="cats"><h2>Cài đặt</h2>${Object.entries(cats).map(([k,[i,n]])=>btn('cat-'+k,i,n,true,k===setupAt)).join('')}</div><div class="fields"><div class="head"><h3>${cats[setupAt][1]}</h3>${btn('setupClose','x','Đóng cài đặt')}</div>${page.html()}</div>`
  update();page.wire?.();$('#setup .fields').scrollTop=y
}
// Which language: config.js starts the file for it, so the app has to open anew
const tongue='so-toan:language:v1',language=()=>document.documentElement.lang==='en'?'en':'vi'
async function speak(to){
  if(to===language())return
  if(!await readyToQuit())return toast('Chưa lưu xong nên chưa đổi được ngôn ngữ, hãy thử lại')
  try{localStorage.setItem(tongue,to)}catch{}
  location.reload()
}
const every=(q,fn)=>{for(const b of all('#setup '+q))b.onclick=()=>fn(b)}
const pagesOfSetup={
  general:{
    html:()=>opt('Ngôn ngữ · Language','Ứng dụng mở lại ngay, bài vẫn còn nguyên.',seg('language',{vi:'Tiếng Việt',en:'English'},language()))+opt('Khi mở ứng dụng','Giá sách có sẵn nút Tiếp tục để mở lại các tab và chỗ đang viết.',seg('start',{shelf:'Giá sách',last:'Việc đang dở'},app.start))
      +opt('Khi mở PDF','Chỉ đọc nhẹ máy hơn. Sau đó vẫn chuyển được thành sổ để viết.',seg('pdf',{ask:'Hỏi',read:'Chỉ đọc',write:'Để viết'},app.pdf))
      +(halves.on?'':opt('Giao diện','Đơn giản chỉ còn một thanh nổi trên trang giấy.',seg('view',{full:'Đầy đủ',simple:'Đơn giản'},simple()?'simple':'full')))
      +'<div class="block">'+flag('melt','Thanh công cụ tan đi khi viết tới','Dừng bút một lúc thì thanh hiện lại')+flag('grow','Tự thêm trang ở cuối sổ','Cuộn quá trang cuối đã viết thì có ngay trang mới')+flag('mini','Bản đồ nhỏ ở góc trên','Cho biết đang xem phần nào của trang hoặc bảng. Phím N')+flag('ahead','Chuẩn bị sẵn quanh bảng vô hạn','Kéo nhanh mượt hơn nhưng tốn thêm bộ nhớ. Nên tắt khi chia sẻ màn hình')+'</div>'
      +'<h4>Đồng hồ tập trung</h4><div class="block">'+flag('session','Chỉ còn trang giấy khi đếm giờ','Đầy màn hình, giấu tab, trang và menu cho tới hết giờ. Nhấn Esc hai lần để thoát')+flag('days','Lịch ngày học trên giá sách','Tô màu mỗi ngày có ít nhất một phiên trọn vẹn. Chỉ lưu ngày và số phút trên máy này')+'</div>'
      +(safe.mac()?`<div id="safe">${safeBlock()}</div>`:'')
      +'<div class="saves"><b>Đèn lưu bài ở góc trên bên phải</b><p><i></i>Xanh: đã lưu trên máy</p><p><i class="saving"></i>Vàng: đang lưu</p><p>Nếu không lưu được, chữ <b>Chưa lưu</b> hiện cạnh đèn. Hãy xuất tệp .sotoan để giữ bài.</p></div>'+`<div class="plainly" id="stalls">${stalls()}</div>`,
    wire(){fillSafe();every('[data-stalls]',async b=>{if(b.dataset.stalls==='clear')pauses.clear();else{try{await navigator.clipboard.writeText(pauses.text());toast('Đã sao chép nhật ký',1800)}catch{toast('Không sao chép được')}}fillSetup()});every('[data-language]',b=>speak(b.dataset.language));every('[data-pdf]',b=>{put.app={...app,pdf:b.dataset.pdf};keepApp(app);share();fillSetup()});every('[data-start]',b=>{put.app={...app,start:b.dataset.start};keepApp(app);fillSetup()});every('[data-view]',b=>{setSimple(b.dataset.view==='simple');fillSetup()})}
  },
  look:{
    html:()=>Object.entries(uses).map(([u,[name,why]])=>`<h4>${name}</h4>${why?`<p>${why}</p>`:''}<div class="themes">${Object.entries(themes).filter(([,t])=>t[5].use===u).map(([k,[n,panel,desk,fg,accent,{veil,art,face}]])=>`<button data-theme="${k}" title="${n}" style="${escape(face?`font-family:${face}`:'')}"><i style="background:${art?art+',':''}${desk};--veil:${veil||'#0000'}"><b style="background:${panel}"></b><s style="background:${accent}"></s><u style="background:${fg}"></u><em>${inksOf({id:k}).slice(0,5).map(c=>`<q style="background:${c}"></q>`).join('')}</em></i>${n}</button>`).join('')}</div>`).join('')+`
    <h4>Đồ nghề đi kèm</h4><p>Chọn một giao diện thì món của nó tự bật. Bật tắt thêm tùy ý.</p>
    <div class="block">${Object.entries(gifts).map(([k,[n,why]])=>`<button class="onoff" role="switch" data-gift="${k}"><span>${n}<small>${why}</small></span><i></i></button>`).join('')}<button id="inked" class="onoff" role="switch"><span>Màu mực theo giao diện<small>Sáu màu bút hợp với từng giao diện. Nét đã viết không đổi màu</small></span><i></i></button></div>
    <div class="block"><button id="veiled" class="onoff" role="switch"><span>Giấy dịu theo giao diện<small>Chỉ trên màn hình. Tệp lưu, bản in và bản xuất vẫn trắng</small></span><i></i></button></div>
    <div class="smoothing palette"><label>Màu nhấn</label><div class="dyes">${accents.map(v=>`<button data-accent="${v}" style="background:${v}" title="Màu nhấn ${v}" aria-label="Màu nhấn ${v}"></button>`).join('')}</div>
    <div class="roles">${Object.entries(roles).map(([k,n])=>`<label>${n}<input type="color" data-role="${k}"></label>`).join('')}</div></div>
    <button id="best">${ico('undo-2')}<span>Về màu gốc của giao diện</span></button>`,
    wire(){
      const mark=()=>{
        const c=colours(theme);for(const b of all('[data-theme]'))b.classList.toggle('on',b.dataset.theme===theme.id)
        for(const b of all('[data-accent]'))b.classList.toggle('on',b.dataset.accent===c.accent);for(const i of all('[data-role]'))i.value=c[i.dataset.role]
        $('#best').disabled=!Object.keys(theme.own).length
        const v=$('#veiled');v.disabled=!themes[theme.id][5].veil;v.classList.toggle('on',!v.disabled&&!theme.white);v.setAttribute('aria-checked',!v.disabled&&!theme.white)
      
        for(const b of all('[data-gift]'))flip(b,theme.gifts.includes(b.dataset.gift));flip($('#inked'),!theme.plain)
      },flip=(b,on)=>{b.classList.toggle('on',on);b.setAttribute('aria-checked',on)}
      // A pen that holds one of the old inks takes the new one of that kind
      const set=t=>{
        const before=[...colors];put.theme=t;wear(theme);unpack()
        const now=v=>{const i=before.indexOf(v);return i<0?v:colors[i]}
        put.color=now(color);if(leadColor!=='#3b3f45')put.leadColor=now(leadColor);savePen();controls();cursor();share();mark()
      }
      every('[data-theme]',b=>set({...theme,id:b.dataset.theme,own:{},gifts:uses[themes[b.dataset.theme][5].use].slice(2)}));every('[data-accent]',b=>set({...theme,own:{...theme.own,accent:b.dataset.accent}}))
      for(const i of all('[data-role]'))i.oninput=()=>set({...theme,own:{...theme.own,[i.dataset.role]:i.value}})
      every('[data-gift]',b=>{const k=b.dataset.gift;set({...theme,gifts:theme.gifts.includes(k)?theme.gifts.filter(g=>g!==k):[...theme.gifts,k]})});$('#inked').onclick=()=>set({...theme,plain:!theme.plain})
      $('#best').onclick=()=>set({...theme,own:{}});$('#veiled').onclick=()=>set({...theme,white:!theme.white});mark()
    }
  },
  bar:{
    html(){
      const {at}=float
      return `<h4>Giao diện đầy đủ</h4><p>Chọn nút hiện trên thanh. Nút còn lại nằm trong dấu ba chấm, phím tắt vẫn dùng được.</p>${pickOf('full',kitsOfBar.flat(),app.bar)}
      <h4>Giao diện đơn giản</h4>${pickOf('pick',kits.flat(),at.tools)}
      <div class="looks">${Object.entries(looks).map(([k,n])=>`<button data-kind="${k}" class="${k===at.look?'on':''}"><i class="${k}" style="--case:${at.dye}"><b></b><b></b><b></b></i>${n}</button>`).join('')}</div>`
      +(at.look==='glass'?`<div class="smoothing"><label for="clear">Độ trong <output for="clear">${at.clear}%</output></label><input id="clear" type="range" min="0" max="100" step="5" value="${at.clear}"></div>`:'')
      +(at.look==='case'?opt('Chất liệu','',seg('stuff',stuffs,at.stuff))+opt('Màu hộp','',`<div class="dyes">${cases.map(v=>`<button data-dye="${v}" class="${v===at.dye?'on':''}" style="background:${v}" aria-label="Màu ${v}"></button>`).join('')}<input id="dye" type="color" value="${at.dye}" title="Màu khác"></div>`):'')
      +opt('Cỡ nút','',seg('size',heights,at.size))+opt('Cạnh màn hình','Cũng có thể kéo thanh tới chỗ khác.',seg('side',{left:'Trái',right:'Phải',top:'Trên',bottom:'Dưới'},at.side))+opt('Vị trí trên cạnh','',seg('spot',{start:'Đầu',middle:'Giữa',end:'Cuối'},at.spot))
    },
    wire(){
      const {at}=float,set=(k,v,again=true)=>{at[k]=v;float.save();share();hang();if(k!=='clear'){floating();update()}float.seat();highlight(true);if(/^(size|side|spot)$/.test(k)&&book&&!board()&&lies())resize();if(again)fillSetup()}
      every('[data-full]',b=>{put.app={...app,bar:kitsOfBar.flat().filter(t=>t===b.dataset.full?!app.bar.includes(t):app.bar.includes(t))};keepApp(app);acts();bars();controls();fillSetup()})
      for(const [k,name] of [['kind','look'],['stuff','stuff'],['size','size'],['dye','dye'],['side','side'],['spot','spot']])every(`[data-${k}]`,b=>set(name,b.dataset[k]))
      every('[data-pick]',b=>set('tools',kits.flat().filter(t=>t===b.dataset.pick?!at.tools.includes(t):at.tools.includes(t))))
      if($('#clear'))$('#clear').oninput=e=>{set('clear',+e.target.value,false);$('output[for=clear]').textContent=at.clear+'%'}
      if($('#dye'))$('#dye').oninput=e=>set('dye',e.target.value,false)
    }
  },
  pen:{
    html(){
      const level=silky?strength:0
      return '<div class="block">'+flag('smooth','Làm mượt khi viết')+`<div class="smoothing"><label for="strength">Độ mượt <output id="percent" for="strength">${level}%</output></label>
      <input id="strength" type="range" min="0" max="100" step="1" value="${level}"><small>0% giữ nét gốc · 100% lọc mạnh</small></div>`
      // The levels stand in the row of their switch, so that nothing below moves when it is switched on
      +`<div class="levels">${flag('neat','Tự làm đẹp sau khi viết','Bút nghỉ một chút thì chữ vừa viết được chỉnh nhẹ. Công thức và hình giữ nguyên').replace('</small>',`</small><small>${neatLevels[neatLevel][1]}</small>`)}
      <div class="seg" id="neatLevel" role="radiogroup" aria-label="Mức làm đẹp" title="Lấy lại nét gốc: Ctrl + Z, hoặc khoanh chữ rồi nhấn Khôi phục nét gốc" ${neat?'':'hidden'}>${Object.entries(neatLevels).map(([k,[n]])=>`<button data-neat="${k}" role="radio" aria-checked="${k===neatLevel}" class="${k===neatLevel?'on':''}">${n}</button>`).join('')}</div></div>`
      +flag('pressure','Nhận lực nhấn','Nhấn mạnh thì nét đậm, tùy bút và bảng vẽ')+flag('predict','Dự đoán nét','Vẽ trước một chút để mực theo sát đầu bút')+flag('fast','Độ trễ thấp','Tắt nếu thấy nét nhấp nháy')
      +`<div class="smoothing"><label for="volume">Tiếng bút <output for="volume">${sound?volume:0}%</output></label><input id="volume" type="range" min="0" max="100" value="${sound?volume:0}"></div></div>`
      +'<div class="block">'+[['steady','settings-2','Ổn định nét (nâng cao)'],['force','gauge','Lực nhấn cho bảng vẽ'+(amp>100||hand?' · đang chỉnh':'')]].map(v=>btn(...v,true).replace('class=""','class="go"').replace('</button>',ico('chevron-right')+'</button>')).join('')+'</div>'
    },
    wire(){
      every('[data-neat]',b=>{put.neatLevel=b.dataset.neat;savePen();neatly();fillSetup();$(`#setup [data-neat=${neatLevel}]`).focus()})
      $('#volume').oninput=e=>{const v=e.target.valueAsNumber;put.sound=v>0;if(sound)put.volume=v;$('output[for=volume]').textContent=v+'%';savePen();scrape(1.6,.6,v/100,voice())}
      $('#volume').onchange=()=>{if(inks(mode))controls()}
      $('#strength').oninput=e=>{const n=e.target.valueAsNumber;put.silky=n>0;if(silky)put.strength=n;$('#percent').textContent=n+'%';$('#setup [data-c=smooth]').setAttribute('aria-checked',silky);savePen()}
    }
  },
  touch:{html:()=>'<div class="block">'+flag('touch','Viết bằng ngón tay','Tắt thì ngón tay dùng để kéo trang')+flag('straight','Giữ để kẻ thẳng','Giữ yên cuối nét, nét thành đường thẳng')+flag('catch','Bắt điểm khi vẽ đường','Đầu đường tự vào đỉnh, trung điểm, giao điểm')+flag('scratch','Gạch bỏ để xóa','Gạch qua lại nhiều lần lên nét')
    +flag('tapping','Nhấn giữ để chọn','Đang viết, giữ bút trên hình hoặc nét')+flag('dialing','Giữ lâu để đổi màu','Vòng màu mở ra quanh bút')+flag('zoomDial','Giữ bàn tay để thu phóng','Giữ yên bàn tay hoặc phím H')+flag('waveBack','Vẫy bút để cầm lại bút','Vẫy nhanh trên không khi đang cầm công cụ khác')+flag('penAfter','Chọn xong về bút','Phần vừa chọn vẫn kéo, xoay được')+'</div>'},
  keys:{html:()=>shortcuts.map(([t,l])=>`<h4>${t}</h4><div class="keys">${l.map(([k,n])=>`<span>${n}</span><kbd><b>${mac?k.replace('Ctrl + Tab','⌃ Tab').replaceAll('Ctrl + ','⌘ ').replaceAll('Shift + ','⇧ '):k}</b></kbd>`).join('')}</div>`).join('')+`<p>Giữ phím công cụ để dùng tạm, thả ra là về công cụ cũ.${globalThis.sotoanMac?.peek?' Giữ X để nhìn xuyên qua cửa sổ.':''}</p><div class="block">`+btn('help','lightbulb','Hướng dẫn đầy đủ',true).replace('class=""','class="go"')+'</div>'},
  steady:{html:()=>steadyFields(),wire:()=>steadyWire()},force:{html:()=>forceFields(),wire:()=>forceWire()}
}

// What this module waits for
export function listen(){
  setupEl.addEventListener('pointerdown',e=>{if(e.target===setupEl)closeSetup()})
}
