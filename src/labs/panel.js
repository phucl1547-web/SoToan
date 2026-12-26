// The laboratory beside the page: the list to choose from, the bar over a simulation, the numbers written down, and
// writing on a picture of it. main.js gives it what it needs of the notebook; it never touches the pen's own drawing.
import {catalogue,openLab} from './host.js'
import {png,readings} from './protocol.js'
import {card,table,graph,number} from './cards.js'
import {encode} from '../encode.js'
const key='so-toan:labs:v1',named={Lý:'Vật lí',Hóa:'Hóa học',Sinh:'Sinh học',Đất:'Trái Đất và vũ trụ',Toán:'Toán'},subjects=Object.keys(named)
// The schools a simulation is for, from labs/levels.json. Many are for more than one
const levels={m:['THCS','Trung học cơ sở'],h:['THPT','Trung học phổ thông'],c:['ĐH','Đại học']}
// The list names its topics in Vietnamese; the build puts the English on the right side
const topicNames={'Cơ học, dao động và năng lượng':'Cơ học, dao động và năng lượng','Nguyên tử, hạt nhân và lượng tử':'Nguyên tử, hạt nhân và lượng tử','Điện và từ':'Điện và từ','Hóa học và cấu tạo vật chất':'Hóa học và cấu tạo vật chất','Đại số, hàm số và hình học':'Đại số, hàm số và hình học','Sinh học, môi trường và thiên văn':'Sinh học, môi trường và thiên văn','Sóng, ánh sáng và cảm nhận':'Sóng, ánh sáng và cảm nhận','Số học và phân số':'Số học và phân số','Chất lưu, nhiệt và trạng thái vật chất':'Chất lưu, nhiệt và trạng thái vật chất','Tỉ lệ, dữ liệu và xác suất':'Tỉ lệ, dữ liệu và xác suất'},topicName=t=>topicNames[t]||t||''
// The app in English shows the English names; simulations of our own speak Vietnamese only
const english=document.documentElement.lang==='en'
const fold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase()

export function labs({btn,ico,update,toast,escape,job,put,taken,covered,laidOut}){
  const $=s=>document.querySelector(s),el=$('#lab'),grip=$('#labGrip'),tabs=$('#labTabs'),body=document.body,narrow=matchMedia('(max-width:760px)')
  const kept={fav:[],recent:[],level:'',side:'left',part:50,as:'side',at:null};recall()
  let list=null,sim=null,lab=null,info=null,shown='',query='',subject='',topic='',rows=[],step=0,still=null,face='lab',busy=false,paused=false,opening=0,thumbs={}
  globalThis.labThumbs=o=>{thumbs=o}
  function recall(){try{const s=JSON.parse(localStorage.getItem(key));if(!s)return
    const ids=a=>Array.isArray(a)?a.filter(x=>typeof x==='string'&&/^[a-z0-9-]{1,80}$/.test(x)).slice(0,200):[]
    kept.fav=ids(s.fav);kept.recent=ids(s.recent).slice(0,12);if(Object.hasOwn(levels,s.level))kept.level=s.level;if(s.side==='right')kept.side='right';if(s.part>=25&&s.part<=75)kept.part=+s.part;if(s.as==='float')kept.as='float'
    if(s.at&&[s.at.x,s.at.y,s.at.w,s.at.h].every(Number.isFinite))kept.at={x:s.at.x,y:s.at.y,w:s.at.w,h:s.at.h}
  }catch{}}
  const keep=()=>{try{localStorage.setItem(key,JSON.stringify(kept))}catch{}}
  const open=()=>!el.hidden,b=(id,i,n,show,on)=>btn(id,i,n,show,on).replace('data-c=','data-l=')

  // ---- Where it stands. Beside the page, or floating where the page already shares the window with a PDF or a second book
  const mode=()=>!open()?'':el.dataset.tucked!==undefined?'tucked':el.dataset.wide!==undefined?'wide':narrow.matches?'tabs':kept.as==='float'||taken()?'float':'side'
  function arrange(){
    const m=mode();if(m!==el.dataset.as){el.dataset.as=m;body.dataset.lab=m}
    if(!m)delete body.dataset.lab
    grip.hidden=m!=='side';tabs.hidden=m!=='tabs';body.dataset.labside=kept.side;body.dataset.labface=face
    el.style.flexBasis=m==='side'?kept.part+'%':'';grip.setAttribute('aria-valuenow',Math.round(kept.part))
    if(m==='float'){
      const w=Math.min(kept.at?.w||Math.min(620,innerWidth*.5),innerWidth-16),h=Math.min(kept.at?.h||Math.min(460,innerHeight*.62),innerHeight-60)
      const x=Math.max(8,Math.min(kept.at?.x??innerWidth-w-20,innerWidth-w-8)),y=Math.max(44,Math.min(kept.at?.y??70,innerHeight-h-8));Object.assign(el.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'})
    }else for(const k of ['left','top','width','height'])el.style[k]=''
    for(const t of tabs.children)t.setAttribute('aria-selected',t.dataset.l===(face==='lab'?'faceLab':'faceBook'))
    rest();laidOut()
  }
  // It stands still while nobody can see it
  function rest(){
    const away=!open()||el.dataset.tucked!==undefined||mode()==='tabs'&&face!=='lab'||document.hidden||covered()||still||step===1||paused||shown==='list'
    if(lab&&info&&away!==lab.away){lab.away=away;lab.ask(away?'pause':'resume').catch(()=>{});paint()}
  }
  document.addEventListener('visibilitychange',rest);narrow.addEventListener('change',arrange);addEventListener('resize',()=>open()&&mode()==='float'&&arrange())

  // ---- The list
  const starred=s=>kept.fav.includes(s.slug)
  function found(){
    const q=fold(query).trim().split(/\s+/).filter(Boolean),all=list.sims
    let out=subject==='fav'?all.filter(starred):subject==='recent'?kept.recent.map(s=>all.find(x=>x.slug===s)).filter(Boolean):all.filter(s=>!subject||s.subjects.includes(subject))
    if(topic)out=out.filter(s=>s.topic===topic)
    if(kept.level)out=out.filter(s=>s.level?.includes(kept.level))
    if(!q.length)return out
    // First what bears these words as a name, then what has words that begin so, then what only contains them
    const all_=q.join(' '),begins=(t,w)=>(' '+t).includes(' '+w)
    const score=s=>{const name=fold(s.title),other=s.names??=fold([s.en,s.vi,...s.also||[]].join(' | ')),rest=s.words??=fold([s.title,s.en,s.vi,...s.also||[],s.topic,topicName(s.topic),s.id,...s.subjects.map(x=>named[x]),...[...s.level||''].flatMap(k=>levels[k])].join(' '));return q.every(w=>rest.includes(w))?(begins(name,all_)?16:0)+(begins(other,all_)?8:0)+(q.every(w=>begins(name,w))?4:0)+(q.every(w=>begins(rest,w))?2:0)+(q.every(w=>name.includes(w))?1:0):-1}
    return out.map(s=>[score(s),s]).filter(x=>x[0]>=0).sort((a,b)=>b[0]-a[0]).map(x=>x[1])
  }
  const tile=s=>`<div class="labCard"><button data-l="open-${s.slug}" title="${escape(s.title)}">${thumbs[s.slug]?`<img src="${thumbs[s.slug]}" alt="" loading="lazy">`:`<span class="none">${ico('flask-conical')}</span>`}<b>${escape(s.title)}</b><small>${escape(topicName(s.topic))}</small><small class="for">${[...s.level||''].map(k=>levels[k][0]).join(' · ')}</small></button><button class="star" data-l="star-${s.slug}" aria-pressed="${starred(s)}" title="${starred(s)?'Bỏ yêu thích':'Yêu thích'}" aria-label="${starred(s)?'Bỏ yêu thích':'Yêu thích'} ${escape(s.title)}">${ico('star')}</button></div>`
  function fill(){
    const at=$('#labCards');if(!at)return
    const got=found();at.innerHTML=got.length?got.map(tile).join(''):`<p>${subject==='fav'?'Chưa có thí nghiệm nào được gắn sao.':subject==='recent'?'Chưa mở thí nghiệm nào.':'Không tìm thấy thí nghiệm nào. Thử tên khác, tiếng Anh cũng được.'}</p>`
    $('#labCount').textContent=got.length+' thí nghiệm';update()
  }
  function showList(){
    if(still)leave();shown='list';el.classList.add('choosing')
    const chip=(k,n)=>`<button data-l="subject-${k}" aria-pressed="${subject===k}">${n}</button>`,topics=[...new Set(list.sims.map(s=>s.topic))]
    $('#labBar').innerHTML=(sim?b('back','arrow-left','Về '+escape(sim.title)):`<i data-i="flask-conical"></i>`)+`<strong>Thí nghiệm</strong><span class="gap"></span>`+tail()
    $('#labList').innerHTML=`<div class="labFind"><input id="labQuery" type="search" placeholder="Tìm, không cần dấu: nem xien, mach dien…" aria-label="Tìm thí nghiệm" value="${escape(query)}"><div class="chips">${chip('','Tất cả')}${chip('fav','★ Yêu thích')}${chip('recent','Gần đây')}${subjects.map(s=>chip(s,named[s])).join('')}</div><div class="chips" role="group" aria-label="Cấp học">${[['','Mọi cấp học'],...Object.entries(levels).map(([k,v])=>[k,v[1]])].map(([k,n])=>`<button data-l="level-${k}" aria-pressed="${kept.level===k}">${n}</button>`).join('')}</div><label><select id="labTopic" aria-label="Chuyên đề"><option value="">Mọi chuyên đề</option>${topics.map(t=>`<option value="${escape(t)}"${t===topic?' selected':''}>${escape(topicName(t))}</option>`).join('')}</select><small id="labCount"></small></label></div><div id="labCards"></div><p class="labNote">Phần lớn điều chỉnh từ mô phỏng của <a href="https://phet.colorado.edu" target="_blank" rel="noopener">PhET Interactive Simulations, University of Colorado Boulder</a>, một số do Sổ Toán viết mới. Không phải sản phẩm của PhET.</p>`
    fill();rest();if(!narrow.matches)$('#labQuery').focus({preventScroll:true})
  }
  // Older simulations that are like this one: some can be opened too
  // Measurements are named in Vietnamese; in the English app the list brings the names for the table along
  const say=n=>english&&(list?.names?.[sim?.slug+':'+n]||list?.names?.[n])||n,told=()=>rows.map(r=>r.map(q=>({name:say(q.name),unit:say(q.unit),value:typeof q.value==='string'?say(q.value):q.value})))
  const versions=s=>{const can=(s.old||[]).filter(o=>o.open);return can.length?`<small>Phiên bản</small>${can.map(o=>b('open-'+o.open,'flask-conical',escape(english&&o.en||o.name),true)).join('')}<hr>`:''}
  const link=(to,name)=>`<a href="${to}" target="_blank" rel="noopener">${name}</a>`
  const source=s=>s.own?`${escape(s.id)}, bản ${escape(info.version)}. ${s.was?`Sổ Toán viết mới phần mà bản HTML5 của PhET không có so với bài “${escape(s.was)}” cũ, không dùng mã hay hình của bài đó.`:`Sổ Toán viết mới theo ý tưởng của bài “${escape(s.from||s.en)}” cũ của PhET, không dùng mã hay hình của bài đó, và không đủ hết các chức năng.`}${english?' Bài này chỉ có tiếng Việt.':''}<br>${link('https://phet.colorado.edu/vi/simulations/'+(s.page||s.slug),'Trang PhET của bài cũ')}`
    :`Điều chỉnh từ PhET, ${escape(s.id)}, bản ${escape(info.version)}. ${s.old?.length?'Bản cũ cùng chủ đề: '+escape(s.old.map(o=>o.id).join(', '))+'. ':''}<br>${link('https://phet.colorado.edu/vi/simulations/'+s.slug,'Trang PhET')} · ${link(`https://github.com/phetsims/${s.of||s.slug}/tree/${s.sha}`,'Mã nguồn')} · Giấy phép ${escape(s.licence)}`
  const tail=()=>b('tuck','minus','Thu gọn')+(narrow.matches?'':b('wide',el.dataset.wide!==undefined?'minimize-2':'maximize-2',el.dataset.wide!==undefined?'Về cạnh trang':'Toàn màn hình'))+b('close','x','Đóng thí nghiệm')

  // ---- The bar over a simulation, and the numbers below it
  function paint(){
    if(shown!=='sim')return
    const go=!!info,can=go&&!busy,held=el.contains(document.activeElement)&&document.activeElement.dataset.l
    $('#labBar').innerHTML=`<button class="labName" data-l="list" title="Chọn thí nghiệm khác"><i data-i="flask-conical"></i><b>${escape(sim.title)}</b>${ico('chevron-down')}</button><span class="gap"></span>`+
      (go?(still?b('done','check','Chèn hình đã viết',true)+b('leave','x','Bỏ hình này'):b('picture','image-plus','Chèn vào sổ',true)+b('draw','pen-line','Viết lên hình')+b('pause',paused?'play':'pause',paused?'Chạy tiếp':'Dừng hình',false,paused)+b('reset','rotate-ccw','Đặt lại'))+b('more','ellipsis','Tùy chọn khác'):'')+'<span class="sep"></span>'+tail()
    for(const x of el.querySelectorAll('#labBar [data-l]'))if(/^(picture|draw|pause|reset|done)$/.test(x.dataset.l))x.disabled=!can||step===1&&x.dataset.l!=='reset'
    const read=go&&info.reads&&!still,steps=['Dự đoán','Thử','Giải thích']
    $('#labFoot').hidden=!read&&!step&&!still
    const shownRows=told(),heads=[];for(const r of shownRows)for(const {name,unit} of r)if(!heads.some(h=>h.name===name))heads.push({name,unit})
    $('#labFoot').innerHTML=still?`<div class="labRow"><span>Màu</span>${inks.map(c=>`<button class="ink" data-l="ink-${c.slice(1)}" style="--c:${c}" aria-label="Màu ${c}" aria-pressed="${c===still.color}"></button>`).join('')}${b('unink','undo-2','Bỏ nét cuối')}<small>Thí nghiệm đang dừng. Viết thẳng lên hình.</small></div>`:
      (step?`<div class="labRow steps">${steps.map((n,i)=>`<button data-l="step-${i+1}" aria-pressed="${step===i+1}">${i+1}. ${n}</button>`).join('')}${b('stepTitle','type','Ghi tiêu đề vào sổ')}${b('step-0','x','Thôi')}</div>`:'')+
      (read?`<div class="labRow">${b('note','table-2','Ghi số liệu',true)}${rows.length?b('table','table-properties','Chèn bảng',true)+(sim.curve?b('curve','chart-spline','Vẽ đồ thị',true):'')+b('unnote','undo-2','Bỏ dòng cuối'):`<small>Mỗi lần nhấn ghi một dòng.</small>`}</div>`:'')+
      (rows.length&&read?`<div class="labTable${step===1?' secret':''}" tabindex="0" aria-label="Số liệu đã ghi"><table><tr><th>Lần</th>${heads.map(h=>`<th>${escape(h.name)}${h.unit?` <small>(${escape(h.unit)})</small>`:''}</th>`).join('')}</tr>${shownRows.map((r,i)=>`<tr><td>${i+1}</td>${heads.map(h=>{const x=r.find(q=>q.name===h.name);return `<td>${x?escape(number(x.value)):''}</td>`}).join('')}</tr>`).join('')}</table></div>`:'')
    $('#labCover').hidden=step!==1
    update();if(held)el.querySelector(`[data-l="${held}"]:not(:disabled)`)?.focus({preventScroll:true})
  }
  function away(text){$('#labSay').innerHTML=text;$('#labSay').hidden=!text;update()}
  async function run(next,from){
    const turn=++opening;lab?.close();lab=info=null;rows=[];step=0;paused=false;still=null;$('#labStill').hidden=true
    sim=next;shown='sim';el.classList.remove('choosing');$('#labList').innerHTML='';face='lab';delete el.dataset.tucked
    kept.recent=[sim.slug,...kept.recent.filter(s=>s!==sim.slug)].slice(0,12);keep()
    away(`<div class="spin"></div>Đang mở ${escape(sim.title)}…`);paint();arrange()
    const mine=lab=openLab(sim,$('#labView'),{error(t){console.warn('Thí nghiệm '+sim.slug+':',t)},screen(i){if(mine===lab&&info)info.at=i},escape(){el.focus({preventScroll:true});if(el.dataset.wide!==undefined)act('wide')}})
    try{
      const got=await mine.ready;if(turn!==opening)return
      if(from){const r=await mine.ask('restore',{screen:from.screen,inputs:from.inputs});if(from.version&&from.version!==got.version)toast('Thí nghiệm này đã có bản khác từ lúc chèn hình. Đã đặt lại '+r.took+' thông số.',4500);else if(r.asked)toast('Đã đặt lại thông số như lúc chèn hình.')}
      if(turn!==opening)return
      info=got;away('');paint();rest()
    }catch(e){
      if(turn!==opening)return
      console.error(e);lab=null;away(`<b>Không mở được thí nghiệm này.</b><small>${escape(e.message)}</small>${b('again','rotate-ccw','Thử lại',true)}`)
    }
  }
  const read=async()=>readings(await lab.ask('read'))
  // Nothing is written into the notebook if, meanwhile, another simulation or another notebook was opened
  async function carry(fn){
    if(!lab||!info||busy)return
    const here=lab,target=put.where();busy=true;paint()
    try{await job(async()=>{await fn(()=>{if(here!==lab||!put.same(target))throw Error('Bạn đã chuyển sang chỗ khác nên chưa chèn. Hãy nhấn lại.')})},'')}finally{busy=false;paint();rest()}
  }

  // ---- Writing on a picture of the simulation: a layer of its own, in the measure of the picture
  const inks=['#dc473e','#2060cf','#087664','#ef961e','#111820','#ffffff']
  async function draw(){
    const here=lab;busy=true;paint();await lab.ask('pause')
    try{
      const p=png(await lab.ask('picture',{},15000)),bitmap=await createImageBitmap(new Blob([p.bytes],{type:'image/png'}));if(here!==lab)return
      still={...p,bitmap,lines:[],color:inks[0],state:await lab.ask('snapshot'),read:info.reads?await read():[]}
      const c=$('#labStill');c.width=p.w;c.height=p.h;c.hidden=false;repaint()
    }catch(e){toast(e.message,4000)}finally{busy=false;if(!still&&here===lab)lab.away=undefined;paint();rest()}
  }
  function trace(c,l,from=0){
    c.strokeStyle=l.color;c.lineWidth=l.size;c.lineCap=c.lineJoin='round';c.beginPath()
    const p=l.pts;if(p.length<2){c.moveTo(...p[0]);c.lineTo(p[0][0]+.01,p[0][1]);return c.stroke()}
    const i0=Math.max(0,from-2);c.moveTo(...p[i0]);for(let i=i0+1;i<p.length-1;i++)c.quadraticCurveTo(p[i][0],p[i][1],(p[i][0]+p[i+1][0])/2,(p[i][1]+p[i+1][1])/2);c.lineTo(...p.at(-1));c.stroke()
  }
  function repaint(){const c=$('#labStill').getContext('2d');c.drawImage(still.bitmap,0,0);for(const l of still.lines)trace(c,l)}
  function leave(){still?.bitmap.close();still=null;$('#labStill').hidden=true;$('#labStill').width=1;paint();if(lab)lab.away=undefined;rest()}
  {
    const c=$('#labStill');let line=null,id=null,pen=0
    const at=e=>{const r=c.getBoundingClientRect();return [(e.clientX-r.x)*c.width/r.width,(e.clientY-r.y)*c.height/r.height]}
    c.onpointerdown=e=>{
      // A hand resting on the screen while the pen is in use is not writing
      if(!still||id!==null||e.button||e.pointerType==='touch'&&e.timeStamp-pen<4000)return
      if(e.pointerType==='pen')pen=e.timeStamp
      e.preventDefault();id=e.pointerId;try{c.setPointerCapture(id)}catch{};line={color:still.color,size:Math.max(3,c.width/300),pts:[at(e)]};still.lines.push(line);trace(c.getContext('2d'),line)
    }
    c.onpointermove=e=>{if(e.pointerId!==id||!line)return;if(e.pointerType==='pen')pen=e.timeStamp;const n=line.pts.length;for(const q of e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e]){const p=at(q),l=line.pts.at(-1);if(Math.hypot(p[0]-l[0],p[1]-l[1])>.7)line.pts.push(p)}if(line.pts.length>n)trace(c.getContext('2d'),line,n)}
    const end=(e,drop)=>{if(e.pointerId!==id)return;id=null;if(line&&still){if(drop)still.lines=still.lines.filter(l=>l!==line);repaint()}line=null}
    c.onpointerup=e=>end(e);c.onpointercancel=e=>end(e,true);c.onlostpointercapture=e=>end(e)
  }

  // ---- Everything its buttons do
  async function act(id,at){
    const [what,...more]=id.split('-'),arg=more.join('-')
    if(what==='open'){const s=list.sims.find(s=>s.slug===arg);return s&&run(s)}
    if(what==='star'){kept.fav=kept.fav.includes(arg)?kept.fav.filter(s=>s!==arg):[...kept.fav,arg];keep();if(shown==='list'){fill();$(`[data-l="star-${arg}"]`)?.focus()}else paint();return}
    if(what==='subject'){subject=arg;for(const c of el.querySelectorAll('[data-l^=subject-]'))c.setAttribute('aria-pressed',c.dataset.l==='subject-'+arg);return fill()}
    if(what==='level'){kept.level=Object.hasOwn(levels,arg)?arg:'';keep();for(const c of el.querySelectorAll('[data-l^=level-]'))c.setAttribute('aria-pressed',c.dataset.l==='level-'+arg);return fill()}
    if(what==='list')return showList()
    if(what==='back'){shown='sim';el.classList.remove('choosing');$('#labList').innerHTML='';paint();return rest()}
    if(what==='again')return run(sim)
    if(what==='close')return shut()
    if(what==='tuck'){el.dataset.tucked='';delete el.dataset.wide;return arrange()}
    if(what==='untuck'){delete el.dataset.tucked;arrange();return paint()}
    if(what==='wide'){if(el.dataset.wide===undefined)el.dataset.wide='';else delete el.dataset.wide;arrange();return shown==='list'?showList():paint()}
    if(what==='side'){kept.side=kept.side==='left'?'right':'left';keep();return arrange()}
    if(what==='float'||what==='dockHere'){kept.as=what==='float'?'float':'side';keep();delete el.dataset.wide;return arrange()}
    if(what==='faceLab'||what==='faceBook'){face=what==='faceLab'?'lab':'book';return arrange()}
    if(what==='ink'){still.color='#'+arg;return paint()}
    if(what==='unink'){still.lines.pop();return repaint()}
    if(what==='leave')return leave()
    if(what==='step'){step=+arg;if(step===2)paused=false;paint();return rest()}
    if(what==='unnote'){rows.pop();return paint()}
    if(!lab||!info)return
    if(what==='more')return at&&put.menu(at,`<strong>${escape(sim.title)}</strong><small>${escape(sim.en)}</small>${b('star-'+sim.slug,'star',starred(sim)?'Bỏ khỏi yêu thích':'Thêm vào yêu thích',true,starred(sim))}${b('step-1','lightbulb','Dự đoán → Thử → Giải thích',true)}<hr>${info.screens.length>1?`<small>Màn</small>${info.screens.map((n,i)=>b('screen-'+i,'layers',escape(n),true,info.at===i)).join('')}<hr>`:''}${narrow.matches?'':b('side','arrow-left-right','Đổi bên',true)+(kept.as==='float'?b('dockHere','columns-2','Đặt cạnh trang',true):b('float','picture-in-picture-2','Để nổi trên trang',true))+'<hr>'}${versions(sim)}<small class="labSource">${source(sim)}</small>`,act)
    if(what==='screen'){if(paused){paused=false;paint();rest()}await lab.ask('screen',{to:+arg});info.at=+arg;return}
    if(what==='pause'){paused=!paused;paint();return rest()}
    if(what==='reset'){if(still)leave();await lab.ask('reset');return}
    if(what==='draw')return draw()
    if(what==='note'){const r=await read();if(!r.length)return toast('Màn này không có số để ghi. Hãy chọn một màn khác hoặc chèn hình.');rows.push(r);paint();$('.labTable')?.scrollTo(0,1e6);return}
    if(what==='picture')return carry(async sure=>{const state=await lab.ask('snapshot'),read_=info.reads?await read():[],p=png(await lab.ask('picture',{},15000));sure();await put.put({image:p.bytes,card:card(sim,state,read_,info.version)},sure,'Đã chèn hình vào sổ.')})
    if(what==='done')return carry(async sure=>{const s=still,c=$('#labStill'),blob=await encode(c);await put.put({image:new Uint8Array(await blob.arrayBuffer()),card:card(sim,s.state,s.read,info.version)},sure,'Đã chèn hình và nét viết vào sổ.');leave()})
    if(what==='table')return carry(sure=>put.put({tex:table(told())},sure,'Đã chèn bảng số liệu.'))
    if(what==='curve')return carry(async sure=>{const g=graph(sim.curve,rows);await put.put({graph:g},sure,'Đã vẽ '+g.expr.split(';').length+' đường từ số liệu.')})
    if(what==='stepTitle')return carry(sure=>put.put({text:['','Dự đoán','Kết quả','Giải thích'][step]+' · '+sim.title},sure,'Đã ghi tiêu đề.'))
  }
  function shut(){
    opening++;lab?.close();lab=info=sim=null;still=null;rows=[];step=0;shown='';$('#labStill').hidden=true;$('#labList').innerHTML='';away('');el.classList.remove('choosing')
    delete el.dataset.wide;delete el.dataset.tucked;el.hidden=true;arrange();$('#stage')?.focus?.({preventScroll:true})
  }
  el.addEventListener('click',e=>{const t=e.target.closest('[data-l]');if(t&&!t.disabled)act(t.dataset.l,t).catch(err=>{console.error(err);toast(err.message,4000)})})
  tabs.addEventListener('click',e=>{const t=e.target.closest('[data-l]');if(t)act(t.dataset.l)})
  el.addEventListener('input',e=>{if(e.target.id==='labQuery'){query=e.target.value;fill()}})
  el.addEventListener('change',e=>{if(e.target.id==='labTopic'){topic=e.target.value;fill()}})
  // Esc leaves one thing at a time
  el.addEventListener('keydown',e=>{
    if(/^(Page|Arrow|Home|End)/.test(e.key))e.stopPropagation()
    if(e.key!=='Escape')return
    e.preventDefault();e.stopPropagation()
    if(e.target.id==='labQuery'&&query){query=e.target.value='';fill()}else if(still)leave();else if(step)act('step-0');else if(el.dataset.wide!==undefined)act('wide');else if(shown==='list'&&sim)act('back');else if(shown==='list')shut();else $('#stage')?.focus?.({preventScroll:true})
  })
  // ---- Dragging the line between, and the floating window by its bar and its corner
  const inert=v=>body.classList.toggle('labDrag',v)
  let pull=null
  grip.onpointerdown=e=>{if(e.button)return;e.preventDefault();pull={id:e.pointerId};grip.setPointerCapture(e.pointerId);inert(true)}
  grip.onpointermove=e=>{if(pull?.id!==e.pointerId)return;const r=grip.parentElement.getBoundingClientRect(),v=(e.clientX-r.x)/r.width*100;kept.part=Math.max(25,Math.min(75,kept.side==='left'?v:100-v));arrange()}
  grip.onlostpointercapture=()=>{if(pull){pull=null;inert(false);keep()}}
  grip.ondblclick=()=>{kept.part=50;keep();arrange()}
  grip.onkeydown=e=>{const d={ArrowLeft:-3,ArrowRight:3}[e.key];if(d){e.preventDefault();e.stopPropagation();kept.part=Math.max(25,Math.min(75,kept.part+(kept.side==='left'?d:-d)));keep();arrange()}}
  let move=null
  el.addEventListener('pointerdown',e=>{
    if(mode()!=='float'||e.button||!e.target.closest('#labBar,.labCorner')||e.target.closest('button,input,select,a'))return
    e.preventDefault();const r=el.getBoundingClientRect();move={id:e.pointerId,x:e.clientX,y:e.clientY,r,size:!!e.target.closest('.labCorner')};el.setPointerCapture(e.pointerId);inert(true)
  })
  el.addEventListener('pointermove',e=>{if(move?.id!==e.pointerId)return;const dx=e.clientX-move.x,dy=e.clientY-move.y,r=move.r;kept.at=move.size?{x:r.x,y:r.y,w:Math.max(320,r.width+dx),h:Math.max(260,r.height+dy)}:{x:r.x+dx,y:r.y+dy,w:r.width,h:r.height};arrange()})
  el.addEventListener('lostpointercapture',()=>{if(move){move=null;inert(false);const r=el.getBoundingClientRect();kept.at={x:r.x,y:r.y,w:r.width,h:r.height};keep()}})

  async function show(from){
    if(!list){list=await catalogue();if(list&&english)for(const s of list.sims)[s.vi,s.title]=[s.title,s.en||s.title];if(list){const s=document.createElement('script');s.src='labs/thumbs.js';s.onload=()=>{s.remove();if(shown==='list')fill()};s.onerror=()=>s.remove();document.head.append(s)}}
    if(!list)throw Error('Máy này chưa có gói thí nghiệm. Xem mục Thí nghiệm trong HUONG-DAN.txt.')
    if(from){const s=list.sims.find(s=>s.slug===from.slug||s.id===from.id)||list.sims.find(s=>s.old?.some(o=>o.id===from.id));if(!s)throw Error('Máy này chưa có thí nghiệm “'+from.title+'”. Hình và số liệu trong sổ vẫn xem được.');el.hidden=false;delete el.dataset.tucked;return run(s,from)}
    if(open()&&el.dataset.tucked!==undefined)return act('untuck')
    if(open())return shut()
    el.hidden=false;face='lab';arrange();showList();arrange()
  }
  return {show,arrange,get open(){return open()},shut,act,get state(){return {mode:mode(),slug:sim?.slug,ready:!!info,rows,step,still:!!still,paused}}}
}
