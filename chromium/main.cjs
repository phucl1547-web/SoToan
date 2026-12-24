// Sổ Toán in a Chromium window of its own, made with Electron: its own icon in the Dock, one window, and no Chrome.
// The page is the same as in the browser version. Beyond what a page in a browser can do, it may only have a picture read
// for the words in it and hide its window for a moment, see preload.cjs.
const {app,BrowserWindow,Menu,dialog,shell,session,ipcMain}=require('electron')
const fs=require('fs'),path=require('path'),{execFile}=require('child_process')
app.setName('Sổ Toán')
// The movements of the bars, drawers and tabs belong to this app, also on a Mac that is set to show fewer of them
app.commandLine.appendSwitch('force-prefers-no-reduced-motion')
// The tests use folders of their own, and their windows never take the keyboard from whoever is at the Mac
const data=process.env.SOTOAN_DATA||path.join(app.getPath('appData'),'SoToan Chromium')
const older=process.env.SOTOAN_OLDER||path.join(app.getPath('appData'),'SoToan Nhanh','DuLieu')
fs.mkdirSync(data,{recursive:true});app.setPath('userData',data)
const page=path.join(__dirname,'app','index.html'),placeFile=path.join(data,'window.json'),testing=!!process.env.SOTOAN_DATA&&!process.env.SOTOAN_DEV
let win=null,quitting=false

// Opened again, the app shows the window it has
if(!app.requestSingleInstanceLock())app.quit()
else{
  app.on('second-instance',show)
  app.on('activate',show)
  app.on('before-quit',()=>{quitting=true})
  app.on('window-all-closed',()=>app.quit())
  app.whenReady().then(start)
}
function show(){if(!win)return;unpeek();if(win.isMinimized())win.restore();if(testing)return win.showInactive();win.show();win.focus()}

// Notebooks and settings of "SoToan Nhanh", which lie in a profile of Chrome. They are copied once, before the first page
// opens, and the originals are never written to
const parts=[['IndexedDB/file__0.indexeddb.leveldb'],['IndexedDB/file__0.indexeddb.blob'],['Local Storage/leveldb']]
function inUse(){
  // Chrome keeps a link that names its process while the profile is open
  try{const pid=+fs.readlinkSync(path.join(older,'SingletonLock')).split('-').pop();process.kill(pid,0);return true}catch(e){return e.code==='EPERM'}
}
async function bringOver(){
  const done=path.join(data,'copied.json'),from=path.join(older,'Default')
  if(fs.existsSync(done)||fs.existsSync(path.join(data,'IndexedDB'))||!fs.existsSync(path.join(from,parts[0][0])))return
  const ask=o=>testing?Promise.resolve({response:0}):dialog.showMessageBox({title:'Sổ Toán',noLink:true,...o})
  const {response}=await ask({type:'question',message:'Chép sổ từ SoToan Nhanh sang đây?',detail:'Sổ cũ vẫn giữ nguyên trong SoToan Nhanh. Từ đó về sau hai ứng dụng lưu riêng, nên hãy chỉ viết ở một nơi.',buttons:['Chép sang','Bắt đầu với sổ trống'],defaultId:0,cancelId:1})
  if(response===0){
    while(inUse()){
      const r=await ask({type:'warning',message:'Hãy đóng cửa sổ SoToan Nhanh trước',detail:'Khi cửa sổ đó còn mở thì sổ chưa chép được trọn vẹn. Bấm ⌘Q ở cửa sổ đó rồi thử lại.',buttons:['Thử lại','Thoát'],defaultId:0,cancelId:1})
      if(r.response===1||testing){app.exit(0);return new Promise(()=>{})}
    }
    // All of it or nothing
    const temp=path.join(data,'copying');fs.rmSync(temp,{recursive:true,force:true})
    try{
      for(const [p] of parts)if(fs.existsSync(path.join(from,p)))fs.cpSync(path.join(from,p),path.join(temp,p),{recursive:true,filter:f=>path.basename(f)!=='LOCK'})
      for(const dir of ['Local Storage','IndexedDB'])if(fs.existsSync(path.join(temp,dir))){fs.rmSync(path.join(data,dir),{recursive:true,force:true});fs.renameSync(path.join(temp,dir),path.join(data,dir))}
    }catch(e){
      fs.rmSync(temp,{recursive:true,force:true});dialog.showErrorBox('Chưa chép được sổ',String(e.message||e)+'\n\nSổ cũ vẫn còn nguyên. Hãy mở lại ứng dụng để thử lần nữa.');app.exit(1);return new Promise(()=>{})
    }
    fs.rmSync(temp,{recursive:true,force:true})
  }
  fs.writeFileSync(done,JSON.stringify({copied:response===0,at:new Date().toISOString()}))
}

function place(){
  try{const p=JSON.parse(fs.readFileSync(placeFile,'utf8'));const {screen}=require('electron'),a=screen.getDisplayMatching(p).workArea;if(p.width>=480&&p.height>=360&&p.x<a.x+a.width-80&&p.x+p.width>a.x+80&&p.y>=a.y-5&&p.y<a.y+a.height-60)return p}catch{}
  return {width:1280,height:840}
}
// The tabs take the place of the title bar, with the three buttons of the window at their left
const spots={full:{x:13,y:12},simple:{x:24,y:11}}
async function start(){
  await bringOver()
  Menu.setApplicationMenu(menu())
  // A page of notes needs none of these
  session.defaultSession.setPermissionRequestHandler((w,what,answer)=>answer(['clipboard-sanitized-write','clipboard-read','fullscreen','pointerLock'].includes(what)))
  const p=place()
  win=new BrowserWindow({...p,minWidth:480,minHeight:360,title:'Sổ Toán',backgroundColor:'#eef2f3',show:false,focusable:!testing,titleBarStyle:'hidden',trafficLightPosition:spots.full,webPreferences:{preload:path.join(__dirname,'preload.cjs'),additionalArguments:reads?['--reads-text']:[],nodeIntegrationInSubFrames:true,contextIsolation:true,sandbox:true,nodeIntegration:false,spellcheck:false,backgroundThrottling:!testing}})
  if(p.full)win.maximize()
  win.once('ready-to-show',()=>testing?win.showInactive():win.show())
  win.on('page-title-updated',e=>e.preventDefault())
  const web=win.webContents
  web.setWindowOpenHandler(({url})=>{if(/^https?:/.test(url))shell.openExternal(url);return {action:'deny'}})
  web.on('will-navigate',(e,url)=>{if(url.split(/[?#]/)[0]!==web.getURL().split(/[?#]/)[0]){e.preventDefault();if(/^https?:/.test(url))shell.openExternal(url)}})
  web.on('render-process-gone',(e,d)=>{unpeek();if(d.reason!=='clean-exit')web.reload()})
  // The page holds the window open while something is not on the disk yet, and saves it. So try again a little later, and
  // only ask if that takes long
  let tries=0
  web.on('will-prevent-unload',()=>{
    const leaving=quitting;quitting=false
    if(++tries<=25)return void setTimeout(()=>leave(leaving),200)
    tries=0;unpeek()
    const go=dialog.showMessageBoxSync(win,{type:'warning',message:'Sổ chưa lưu xong',detail:'Nếu thoát bây giờ, những nét cuối có thể bị mất.',buttons:['Ở lại','Vẫn thoát'],defaultId:0,cancelId:0,noLink:true})
    if(go===1)app.exit(0)
  })
  const leave=all=>{if(!win)return;if(all)app.quit();else win.close()}
  web.on('before-input-event',(e,input)=>{tries=0;watchKey(input)})
  for(const gone of ['blur','hide','minimize'])win.on(gone,()=>{xDown=false;unpeek()})
  const tellFull=()=>web.send('full',win.isFullScreen())
  for(const e of ['enter-full-screen','leave-full-screen'])win.on(e,tellFull)
  win.on('leave-full-screen',seatButtons)
  web.on('dom-ready',tellFull)
  win.on('close',()=>{try{fs.writeFileSync(placeFile,JSON.stringify({...win.getNormalBounds(),full:win.isMaximized()}))}catch{}})
  win.on('closed',()=>{win=null;hidden=false})
  win.loadFile(page)
}
// ---- While X is held the window is invisible, and what is behind it takes the mouse and the scrolling. The page asks
// for it, as it knows whether someone is typing or drawing. Bringing it back never waits for the page: letting go,
// any other key, or another window coming to the front is enough.
let xDown=false,hidden=false
function peek(){
  if(hidden||!xDown||!win||win.isFullScreen()||!testing&&!win.isFocused())return
  hidden=true;win.setIgnoreMouseEvents(true);win.setOpacity(0)
}
function unpeek(){
  if(!hidden)return
  hidden=false;if(win&&!win.isDestroyed()){win.setOpacity(1);win.setIgnoreMouseEvents(false)}
}
function watchKey({type,code,isAutoRepeat}){
  if(code==='KeyX'&&type==='keyDown'){if(!isAutoRepeat)xDown=true}
  else{if(code==='KeyX')xDown=false;if(type!=='char')unpeek()}
}
// The buttons follow the tabs: out of the way of the pen at the very top, and out of sight in a presentation
// Showing them again puts them at the place macOS has for them, so where they belong is always set last
let placed=[true,false]
function seatButtons(){
  if(!win)return
  win.setWindowButtonVisibility(placed[0]);win.setWindowButtonPosition(placed[1]?spots.simple:spots.full)
}
ipcMain.on('buttons',(e,shown,simple)=>{
  if(!win||e.sender!==win.webContents||e.senderFrame?.parent)return
  placed=[shown===true,simple===true];seatButtons()
})
ipcMain.on('peek',e=>{if(e.senderFrame?.url.startsWith('file:'))peek()})
// A program of its own reads the picture and ends, so the window goes on meanwhile and nothing stays in memory
const reader=path.join(__dirname,'readtext'),reads=fs.existsSync(reader)
let reading=false
ipcMain.handle('read-text',async(e,png)=>{
  if(!reads||!e.senderFrame?.url.startsWith('file:')||!(png instanceof ArrayBuffer)||png.byteLength>6e7)return {error:'Không đọc được ảnh'}
  if(reading)return {error:'Đang đọc phần trước, thử lại sau một chút'}
  reading=true
  try{
    return await new Promise(done=>{
      const p=execFile(reader,[],{timeout:20000,maxBuffer:2e7},(err,out)=>{try{if(err)throw err;done(JSON.parse(out))}catch{done({error:'macOS chưa đọc được phần này'})}})
      p.stdin.on('error',()=>{});p.stdin.end(Buffer.from(png))
    })
  }finally{reading=false}
})
function menu(){
  return Menu.buildFromTemplate([
    {label:'Sổ Toán',submenu:[{role:'about',label:'Giới thiệu Sổ Toán'},{type:'separator'},{role:'hide',label:'Ẩn Sổ Toán'},{role:'hideOthers',label:'Ẩn ứng dụng khác'},{type:'separator'},{role:'quit',label:'Thoát Sổ Toán'}]},
    {label:'Chỉnh sửa',submenu:[{role:'cut',label:'Cắt'},{role:'copy',label:'Sao chép'},{role:'paste',label:'Dán'},{role:'selectAll',label:'Chọn tất cả'}]},
    {label:'Cửa sổ',submenu:[{role:'minimize',label:'Thu nhỏ'},{role:'togglefullscreen',label:'Toàn màn hình'}]}
  ])
}
