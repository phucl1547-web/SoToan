// What every button does, by its data-c
import {clock,lasting,stay,studying} from './clock.js'
import {did} from './pauses.js'
import {leave} from './slide.js'
import * as F from '../files.js'
import {commands,decorCommands,makeGeo} from '../geo.js'
import {dark} from '../ground.js'
import {clean as cleanLab} from '../labs/cards.js'
import {swap} from '../motion.js'
import {wide} from '../orient.js'
import {parts,render,renderOverlay,transform} from '../render.js'
import {cats,keepApp,hasLab} from '../setup.js'
import {pane} from '../split.js'
import {$,app,board,book,btn,busy,catching,color,construction,dialing,escape,fast,foresee,gesture,holding,ico,idx,keys,list,merging,mode,modes,neat,
  penAfter,penOnly,pg,pop,pressure,put,rotate,row,scale,scratch,selected,silky,sound,stage,straight,strength,tabs,tapping,volume,waveBack,writer,zoom,
  zoomDial} from './state.js'
import {close,hint,modal,popup,teach,toast} from './panels.js'
import {changed,dirty,historyStep,record} from './history.js'
import {openAll,overlay,strips} from './canvas.js'
import {overview,scrollView} from './camera.js'
import {bring,centreAcross,holdPage,magnify,removePage,resize,show} from './leaves.js'
import {beside,halves,pairOf,reach,share,tell} from './pair.js'
import {closeTab,editable,insert,place,rename,reopen} from './books.js'
import {cursor,letGo,savePen,setMode} from './tool.js'
import {float,leaf,moreMenu,setSimple,simple} from './simple.js'
import {closeSetup,openSetup} from './settings.js'
import {editMark,goHome,goMark,markMenu,marksButton,toggleMark,writeMark} from './marks.js'
import {controls,flip,paperMenu,recolor,restyle} from './controls.js'
import {turnBook,turnPages} from './turning.js'
import {newBook,openShelf,shelfCommand} from './library.js'
import {lab} from './lab.js'
import {reckoner} from './calc.js'
import {chooseFigure,editor,figureMenu,shapeMenu,toText} from './inserts.js'
import {polishWriting,restoreWriting} from './polish.js'
import {neatly} from './auto-beautify.js'
import {chooseBesidePdf,chooseMore,newBeside,notePage,notesItem,pdfBeside,quickSplit,reader,swapSides,toggleReading} from './reading.js'
import {job,ours,pick,readPdf,whileReading} from './opening.js'
import {exportBoard,exportPdfDialog,searchBookPdf} from './exporting.js'
import {constructionHint,finishPlane,renameGeoPoints,undoGeoPart} from './constructing.js'
import {clearPage,lowLatency,smoothPage} from './writing.js'
import {spinHint} from './spacing-gesture.js'
import {combine,offer,split} from './selecting.js'
// What leads away from the notebook, and waits while a stretch of work is counted
const elsewhere=/^(open|tab|shut|cat|beside|bk)-|^(openTab|reopen|splitView|swapSides|besidePdf|sideNew|sideBoard|sidePdf|shelf|library|new|newBoard|import|setup|settings|theme|dress|plain|focus|reading|refClose)$/
export async function command(id,el){
  if(busy||!book||gesture)return
  did(id)
  // The menu stays for the next step of the size
  if(el?.matches('.onoff'))queueMicrotask(flip)
  else if(!((/^(plus|minus|fit)$/.test(id)||lasting.test(id))&&el&&pop.contains(el)))close()
  if(pane&&ours.test(id))return tell({do:id})
  if(studying()&&elsewhere.test(id))return stay()
  if(id.startsWith('cat-'))return Object.hasOwn(cats,id.slice(4))&&openSetup(id.slice(4))
  if(id==='setupClose')return closeSetup()
  if(id==='calc')return reckoner.show()
  if(id==='splitView')return quickSplit()
  if(id==='swapSides')return swapSides()
  if(id==='besidePdf')return chooseBesidePdf()
  if(id==='sideNew'||id==='sideBoard'){close();return newBeside(id==='sideBoard')}
  if(id==='sidePdf'){close();return pdfBeside()}
  if(id==='morePdf')return chooseMore()
  if(id.startsWith('beside-')){
    const other=id.slice(7)
    if(!halves.on&&tabs.some(t=>t.id===other&&other!==book.id&&!pairOf(other)))return beside(other,'right')
    return
  }
  if(id==='reading'||id==='refClose')return toggleReading()
  if(id.startsWith('ref')||['insertClip','clipText','cancelClip'].includes(id))return reader.action(id)
  if(id==='space'&&!board()){setMode(mode==='space'?writer:'space');return}
  if(reader.only){
    // Nothing here is about paper or pens
    if(id==='next'||id==='prev')return reader.action(id==='next'?'refNext':'refPrev')
    if(!whileReading.test(id))return
  }
  if(pg().away)await bring(pg())
  if(id.startsWith('#'))return recolor(id)
  if(id.startsWith('bk-'))return shelfCommand(id.slice(3))
  if(id==='marks')return markMenu(el?.getClientRects().length?el:marksButton())
  if(id==='home')return goHome()
  if(id==='mk-toggle')return toggleMark()
  if(id.startsWith('mk-go-'))return goMark(id.slice(6))
  if(id.startsWith('mk-edit-'))return editMark(id.slice(8))
  if(id.startsWith('mk-drop-')){writeMark(id.slice(8),null);return markMenu(marksButton())}
  if(id.startsWith('style-'))return restyle(id.slice(6))
  if(['graph','formula','text'].includes(id))return editor(id)
  if(id==='img')return pick('image/png,image/jpeg,image/webp')
  if(!hasLab&&/^lab/.test(id))return
  if(id==='lab')return lab.show()
  if(id==='labOpen'){const l=cleanLab(selected?.lab);return l&&(pane?tell({lab:l}):lab.show(l))}
  if(id==='shapes'||id==='two'||id==='three')return shapeMenu($('[data-c=shapes]'),id!=='two')
  if(id.startsWith('shape-')){
    const t=id.slice(6),g=makeGeo(t,0,0,Math.min(405,pg().h*.74),color)
    place(g);if(t==='axes')hint('Chọn Tên trục để ghi tên theo bài: x, y, t, v…')
    if(g.solid)hint('Kéo đỉnh để chỉnh (giữ Shift để khóa trục). Chọn Xoay để xoay khối.');return
  }
  if(id==='select')teach('select','Khoanh quanh phần cần chọn, hoặc nhấn vào một đối tượng')
  if(id.startsWith('clock-')){clock(id.slice(6));return}
  if(id.startsWith('rub-')){put.rubber=id.slice(4);put.doomed=null;savePen();controls();cursor();overlay();return}
  if(id.startsWith('only-')){put.onlyColor=id.slice(5);controls();return}
  if(id.startsWith('fig-'))return chooseFigure(id.slice(4))
  if(modes.includes(id)){setMode(id);if(id==='tape'&&el&&simple()&&!float.at.tools.includes(id))float.set(true);if(id==='line'&&el&&!simple())figureMenu(el);return}
  if(board()&&(id==='next'||id==='prev'))return scrollView(0,(id==='next'?.8:-.8)*stage.clientHeight)
  if(/^p\d+$/.test(id)||id==='next'||id==='prev'){
    if(innerWidth<=820)document.body.classList.add('closed')
    holdPage(!!el?.closest('#pages'))
    document.body.classList.remove('showPages')
    await show(id==='next'?idx+1:id==='prev'?idx-1:+id.slice(1));dirty(false);return
  }
  if(id.startsWith('aux-')){
    put.construction=id.slice(4);put.picks=[];put.rotate=false;controls();overlay();constructionHint();return
  }
  if(id.startsWith('dec-')){
    put.construction='dec:'+id.slice(4);put.picks=[];put.rotate=false;controls();overlay();constructionHint();return
  }
  if(id==='finishPlane'){finishPlane();return}
  if(id==='geoNames'){renameGeoPoints();return}
  if(id==='undoAux'){undoGeoPart('aux');return}
  if(id==='undoDecor'){undoGeoPart('decor');return}
  if(/^(open|tab)-/.test(id))return reach(id.replace(/^\w+-/,''))
  if(id.startsWith('shut-'))return closeTab(id.slice(5))
  if(id.startsWith('paper-')){record();pg().paper=id.slice(6);changed();return}
  switch(id){
    case 'openTab':{
      const books=await F.books()
      popup(el,btn('new','book-plus','Tạo sổ mới',true)+btn('newBoard','infinity','Tạo bảng vô hạn',true)+btn('import','folder-open','Mở PDF hoặc tệp sổ',true)+btn('rename','pen-line','Đổi tên sổ này',true)+'<hr><strong>Sổ trên máy</strong>'+books.map(b=>`<button class="book ${book.id===b.id?'on':''}" data-c="open-${b.id}">${ico(b.board?'infinity':'book-open')}<span>${escape(b.title)}</span><small>${b.board?'Bảng':b.n+' tr.'}</small></button>`).join(''));break
    }
    case 'new':case 'newBoard':newBook(id==='newBoard');break
    case 'shelf':await openShelf();break
    case 'theme':openSetup('look');break
    case 'setup':openSetup();break
    case 'plain':swap(()=>setSimple(!simple()));break
    case 'dress':openSetup('bar');break
    case 'more':moreMenu(el);break
    case 'force':openSetup('force');break
    case 'sound':put.sound=!sound;if(sound&&!volume)put.volume=50;savePen();controls();break
    case 'overview':overview();break
    case 'rename':rename();break
    case 'help':
      modal('Cách dùng',keys('<p><b>Chia đôi màn hình</b> bằng nút cạnh dấu + hoặc Ctrl + \\. Nhấn lại để trở về một khung. Bạn cũng có thể kéo một tab xuống nửa trái hoặc nửa phải của trang. Viết được ở cả hai bên. Nhấn tab khác để xem riêng sổ đó, nhấn lại tab đôi để trở về hai bên. Kéo hai nửa tab rời nhau, hoặc kéo vạch giữa sát mép, để thôi. Kéo một tệp PDF từ máy vào trang để vừa đọc vừa ghi chú: bật Đồng bộ nếu muốn chuyển trang cùng nhau; chọn Cắt vùng, khoanh một phần PDF rồi kéo sang trang viết hoặc nhấn Chèn.</p><p><b>Giãn dòng</b> cho phép kéo xuống giữa hai dòng để chèn chỗ trống, kéo lên để thu lại. Phần không vừa sẽ sang trang tiếp theo. Ctrl + Z để hoàn tác.</p><p>Viết bằng bút hoặc chuột. Bút máy (F) cho nét thanh nét đậm, bút chì (P) có vân giấy và tiếng viết. Dùng một ngón tay để kéo trang, hai ngón để thu phóng. Giữ nét cuối khoảng nửa giây để kẻ thẳng.</p><p>Vẽ từng cạnh bằng Đường và hình, các đầu cạnh tự chụm vào nhau. Sau đó dùng Chọn nhấn vào hình: các cạnh thành một khối kéo đỉnh và xoay được.</p><p>Ở chế độ Chọn, khoanh trọn những nét cần chọn rồi kéo đi, đổi màu, nhân đôi hoặc xóa. Nét nào còn lòi ra ngoài vùng khoanh thì không được chọn. Nhấn vào một đối tượng để chọn riêng.</p><p>Đang viết, nhấn giữ vào hình, ảnh, chữ hoặc nét khoảng nửa giây, thấy hiện khung thì thả ra là chọn được: kéo để di chuyển, kéo mũi tên vòng để xoay. Nhấn ra ngoài là viết tiếp. Nhấn nhanh vẫn là chấm mực. Giữ yên hơn một giây thì vòng màu mở ra quanh bút: đưa bút về phía một màu rồi thả để đổi, về giữa rồi thả để thôi.</p><p>Chọn hình rồi kéo đỉnh, kéo góc dưới để đổi cỡ, kéo mũi tên vòng ở góc trên để xoay. Đổi cỡ không làm đổi độ dày nét. Chọn Xoay để xoay khối trong không gian. Chọn Dựng rồi chạm các điểm theo thứ tự.</p><p>Bảng vô hạn: mở từ nút + cạnh các tab. Lăn chuột hoặc kéo để đi mọi hướng, nút khung ngắm cạnh số % để xem toàn bảng.</p><p>Đường và hình (L): chọn đường, mũi tên hoặc hình rồi kéo để vẽ. Giữ Shift để vẽ vuông, tròn đều.</p><p>Giá sách (nút ở góc trên bên phải): xem mọi quyển sổ, gom vào thư mục, chọn kiểu bìa và màu bìa. Sổ để lâu bìa sẽ cũ dần.</p><p>Cài đặt (nút bánh răng cạnh Giá sách): chọn nút nào hiện ra, bút, cử chỉ, màu giao diện.</p><p>Nút lông vũ ở góc trên bên phải: giao diện đơn giản, chỉ còn một thanh nổi. Kéo thanh tới bốn cạnh để đổi chỗ, nó tự bám vào góc hoặc giữa cạnh. Nhấn lại công cụ đang dùng, hoặc rê vào nút mũi tên cạnh nó, để chọn màu, độ dày, kiểu nét.</p><p>Mỗi sổ mở trong một tab ở trên cùng. Nhấn + để mở thêm sổ hoặc nhiều tệp cùng lúc, nhấn × để đóng tab. Đóng tab không xóa sổ.</p><p>Thanh trang bên trái: kéo một trang lên xuống để xếp lại. Kéo trang ra ngoài thanh, hoặc nhấn vào trang rồi nhấn Delete, để xóa.</p><p>Tẩy (E): xóa cả nét, từng phần, hoặc khúc thừa tới giao điểm gần nhất. Khi viết, gạch qua lại nhiều lần lên nét cũng xóa được.</p><p>B · Bút &nbsp; E · Tẩy &nbsp; V · Chọn &nbsp; H · Kéo trang (giữ H rồi rê chuột, không cần nhấn)<br>Giữ phím công cụ · Dùng tạm, thả ra là về công cụ cũ<br>Ctrl + Z / Y · Hoàn tác / Làm lại<br>Ctrl + B · Đánh dấu trang hoặc vị trí<br>Ctrl + cộng, trừ, 0 · Phóng to, thu nhỏ, về 100%<br>Ctrl + S · Tải bản sao có thể sửa<br>Esc · Bỏ chọn hoặc thoát trình chiếu</p><p>Sổ tự lưu trong trình duyệt trên máy. Tải tệp .sotoan trước khi xóa dữ liệu trình duyệt, chuyển máy hoặc đổi hồ sơ.</p>'),()=>{},'Đã hiểu');break
    case 'settings':openSetup('pen');break
    case 'steady':openSetup('steady');break
    case 'melt':put.app={...app,melt:!app.melt};keepApp(app);share();break
    case 'clock':clock('',el);break
    case 'mini':put.app={...app,mini:!app.mini};keepApp(app);share();controls();if(app.mini)teach('mini','Bản đồ hiện ra khi phóng to trang, hoặc khi bảng đã có nét',3200);break
    case 'ahead':put.app={...app,ahead:!app.ahead};keepApp(app);share();if(!app.ahead)leave();break
    case 'session':put.app={...app,session:!app.session};keepApp(app);break
    case 'days':put.app={...app,days:!app.days};keepApp(app);break
    case 'grow':put.app={...app,grow:!app.grow};keepApp(app);share();break
    case 'pressure':put.pressure=!pressure;savePen();toast(pressure?'Đã bật lực nhấn':'Nét đều');break
    case 'touch':put.penOnly=!penOnly;savePen();toast(penOnly?'Dùng ngón tay để di chuyển':'Có thể viết bằng ngón tay');break
    case 'straight':put.straight=!straight;savePen();toast(straight?'Giữ để kẻ thẳng':'Đã tắt kẻ thẳng tự động');break
    case 'scratch':put.scratch=!scratch;savePen();toast(scratch?'Dùng bút gạch qua lại nhiều lần lên nét để xóa':'Đã tắt gạch bỏ để xóa',3500);break
    case 'merging':put.merging=!merging;savePen();controls();toast(merging?'Tô chồng lên nhau vẫn một màu, không đậm thêm':'Tô chồng lên nhau sẽ đậm dần',3000);break
    case 'penAfter':
      put.penAfter=!penAfter;savePen();if(mode==='select'){if(penAfter&&selected)setMode(writer,selected);else controls()}
      toast(penAfter?'Khoanh hoặc nhấn chọn xong là cầm lại bút. Phần đã chọn vẫn kéo, xoay được':'Chọn xong vẫn giữ công cụ Chọn',3500);break
    case 'waveBack':put.waveBack=!waveBack;savePen();toast(waveBack?'Đang cầm công cụ khác, vẫy nhanh trên không để cầm lại bút':'Đã tắt vẫy bút',3500);break
    case 'zoomDial':put.zoomDial=!zoomDial;savePen();toast(zoomDial?'Giữ yên bàn tay hoặc phím H để mở vòng thu phóng':'Đã tắt vòng thu phóng',3500);break
    case 'dialing':put.dialing=!dialing;savePen();toast(dialing?'Giữ yên bút hơn một giây để mở vòng màu, đưa bút về phía màu rồi thả':'Đã tắt vòng màu',3500);break
    case 'tapping':put.tapping=!tapping;savePen();toast(tapping?'Đang viết, nhấn giữ vào hình hoặc nét tới khi hiện khung rồi thả ra để chọn':'Đã tắt nhấn giữ để chọn',3500);break
    case 'catch':put.catching=!catching;savePen();toast(catching?'Đầu đường thẳng tự bắt vào đỉnh, trung điểm, giao điểm':'Đã tắt bắt điểm');break
    case 'predict':put.foresee=!foresee;savePen();toast(foresee?'Đã bật dự đoán nét':'Đã tắt dự đoán nét');break
    case 'fast':put.fast=!fast;savePen();lowLatency();toast(fast?'Đã bật độ trễ thấp. Tắt nếu thấy nét nhấp nháy.':'Đã tắt độ trễ thấp',3500);break
    case 'neat':put.neat=!neat;savePen();neatly();toast(neat?'Viết xong, nghỉ bút một chút là chữ được chỉnh nhẹ':'Đã tắt tự làm đẹp',3500);break
    case 'smooth':put.silky=!silky;savePen();toast(silky?'Độ mượt '+strength+'%':'Đã tắt làm mượt nét');break
    case 'smoothPage':smoothPage();break
    case 'focus':document.body.classList.toggle('focus');controls();requestAnimationFrame(resize);break
    case 'leaves':leaf();break
    case 'sidebar':document.body.classList.toggle(reader.active()||document.body.dataset.lab==='side'?'showPages':'closed');break
    case 'append':put.idx=book.pages.length-1
    case 'add':record();book.pages.splice(idx+1,0,notePage(pg()));show(idx+1);dirty();break
    case 'page':
      popup(el,row([['duplicate','copy','Nhân đôi trang',true],['earlier','arrow-up','Đưa lên',true],['later','arrow-down','Đưa xuống',true],['deletePage','trash-2','Xóa trang',true]])+(pg().bg?'':btn('turn',wide(pg())?'rectangle-vertical':'rectangle-horizontal',wide(pg())?'Xoay dọc trang này':'Xoay ngang trang này',true))+turnBook()+(book.pages.some(p=>p.pdf)?btn('findPdf','search','Tìm chữ trong PDF',true):'')+notesItem());break
    case 'reopen':return reopen()
    case 'readPdf':job(readPdf,'');break
    case 'findPdf':searchBookPdf();break
    case 'turn':job(()=>turnPages(!wide(pg())),'');break
    case 'lieAll':case 'standAll':job(()=>turnPages(id==='lieAll',true),'');break
    case 'paper':paperMenu(el);break
    case 'duplicate':record();book.pages.splice(idx+1,0,{...structuredClone(pg()),mark:undefined,key:undefined});show(idx+1);dirty();break
    case 'earlier':case 'later':{
      const to=idx+(id==='earlier'?-1:1);if(!book.pages[to])return
      record();let item=book.pages.splice(idx,1)[0];book.pages.splice(to,0,item);show(to);dirty();break
    }
    case 'deletePage':modal('Xóa trang '+(idx+1)+'?',keys('Có thể hoàn tác bằng Ctrl + Z.'),()=>{
      record();const [gone]=book.pages.splice(idx,1);if(!book.pages.length)book.pages.push(notePage(gone));show(idx);dirty()
    },'Xóa trang');break
    case 'clearPage':clearPage();break
    case 'dropPage':removePage(idx);break
    case 'undo':case 'redo':historyStep(id==='undo');break
    case 'restore':historyStep(true);break
    case 'done':letGo();break
    case 'bare':case 'shut':openAll(id==='bare');break
    case 'copy':{const o=structuredClone(selected);const d=board()?22/scale:22;transform(o,selected,d,d);insert(o);break}
    case 'remove':{const gone=new Set(parts(selected));record();pg().objs=list().filter(o=>!gone.has(o));setMode(holding());changed();break}
    case 'rotate':put.rotate=!rotate;put.construction='';put.picks=[];hint(rotate?spinHint:'');controls();overlay();break
    case 'join':{const made=offer(selected,true);if(made)combine(made);break}
    case 'split':split();break
    case 'labels':editable().labels=!selected.labels;controls();changed();break
    case 'construct':
      if(construction){setMode(holding(),selected);break}
      popup(el,'<strong>Dựng điểm & đường</strong><div class="aux-grid">'+Object.entries(commands).map(([k,[n]])=>btn('aux-'+k,'triangle',n,true)).join('')+'</div><hr><strong>Ký hiệu & thiết diện</strong><div class="aux-grid">'+Object.entries(decorCommands).map(([k,[n]])=>btn('dec-'+k,'pen-line',n,true)).join('')+'</div><hr>'+btn('geoNames','type','Đổi tên các điểm',true)+(selected.aux.length?btn('undoAux','undo-2','Bỏ bước dựng cuối',true):'')+(selected.decor?.length?btn('undoDecor','trash-2','Bỏ ký hiệu / thiết diện cuối',true):''));break
    case 'edit':editor(selected.kind,selected);break
    case 'toText':toText();break
    case 'beautify':polishWriting();break
    case 'originalInk':restoreWriting();break
    case 'upright':if(book.upright)delete book.upright;else book.upright=true;controls();dirty(false);toast(book.upright?'Chỉ cuộn lên xuống':'Cuộn được mọi hướng',1800);break
    case 'fit':magnify(1);if(!board())centreAcross();break
    case 'plus':case 'minus':magnify(zoom*(id==='plus'?1.2:1/1.2));break
    case 'import':pick('.pdf,.sotoan',true);break
    case 'export':popup(el,row([['backup','book-marked','Tệp sổ có thể sửa',true],['pdf','file-text',board()?'PDF cả bảng':'PDF toàn bộ sổ',true],...!board()?[['pdfCustom','sliders-horizontal','PDF tùy chọn…',true]]:[],...dark()?[['pdfPrint','file-text','PDF nền trắng để in',true]]:[],['png','image',board()?'Ảnh PNG cả bảng':'Ảnh PNG trang này',true]])+(strips.length?'<small>Băng đang che cũng che trong PDF và ảnh.</small>':''));break
    case 'backup':job(async()=>{toast('Đang đóng gói…',0);await F.backup(book)});break
    case 'pdfCustom':if(!board())exportPdfDialog();break
    case 'pdf':case 'pdfPrint':case 'png':if(board()){exportBoard(id);break}
      if(id==='pdf')job(()=>F.exportPdf(book,render,(i,n)=>toast(`Đang xuất PDF · ${i}/${n}`,0),{overlay:renderOverlay}))
      else job(async()=>F.download(await F.encode(await render(pg())),book.title+'-'+(idx+1)+'.png'));break
  }
}
