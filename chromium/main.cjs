// Sổ Toán in a Chromium window of its own, made with Electron: its own icon in the Dock, one window, and no Chrome.
// The page is the same as in the browser version. Beyond what a page in a browser can do, it may only have a picture read
// for the words in it and hide its window for a moment, see preload.cjs.
const {app,BrowserWindow,Menu,dialog,shell,session,ipcMain}=require('electron')
const fs=require('fs'),path=require('path'),{execFile}=require('child_process')
const {productName:name}=require('./package.json')
app.setName(name)
// The movements of the bars, drawers and tabs belong to this app, also on a Mac that is set to show fewer of them
app.commandLine.appendSwitch('force-prefers-no-reduced-motion')
// The tests use folders of their own, and their windows never take the keyboard from whoever is at the Mac
const data=process.env.SOTOAN_DATA||path.join(app.getPath('appData'),'SoToan Chromium')
const older=process.env.SOTOAN_OLDER||path.join(app.getPath('appData'),'SoToan Nhanh','DuLieu')
fs.mkdirSync(data,{recursive:true});app.setPath('userData',data)
const page=path.join(__dirname,'app','index.html'),placeFile=path.join(data,'window.json'),testing=!!process.env.SOTOAN_DATA&&!process.env.SOTOAN_DEV
let win=null,quitting=false
const tongue=()=>path.join(data,'language.txt')
let english=(()=>{try{return fs.readFileSync(tongue(),'utf8').trim()==='en'}catch{return false}})()
const say=(vi,en)=>english?en:vi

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
  const ask=o=>testing?Promise.resolve({response:0}):dialog.showMessageBox({title:name,noLink:true,...o})
  const {response}=await ask({type:'question',message:say('Chép sổ từ SoToan Nhanh sang đây?',"Copy your notebooks from SoToan Nhanh?"),detail:say('Sổ cũ vẫn giữ nguyên trong SoToan Nhanh. Từ đó về sau hai ứng dụng lưu riêng, nên hãy chỉ viết ở một nơi.',"The old ones stay in SoToan Nhanh. From then on the two apps save separately, so write in one place only."),buttons:[say('Chép sang',"Copy"),say('Bắt đầu với sổ trống',"Start empty")],defaultId:0,cancelId:1})
  if(response===0){
    while(inUse()){
      const r=await ask({type:'warning',message:say('Hãy đóng cửa sổ SoToan Nhanh trước',"Close SoToan Nhanh first"),detail:say('Khi cửa sổ đó còn mở thì sổ chưa chép được trọn vẹn. Bấm ⌘Q ở cửa sổ đó rồi thử lại.',"While it is open the notebooks cannot be copied completely. Press ⌘Q in that window and try again."),buttons:[say('Thử lại',"Try again"),say('Thoát',"Quit")],defaultId:0,cancelId:1})
      if(r.response===1||testing){app.exit(0);return new Promise(()=>{})}
    }
    // All of it or nothing
    const temp=path.join(data,'copying');fs.rmSync(temp,{recursive:true,force:true})
    try{
      for(const [p] of parts)if(fs.existsSync(path.join(from,p)))fs.cpSync(path.join(from,p),path.join(temp,p),{recursive:true,filter:f=>path.basename(f)!=='LOCK'})
      for(const dir of ['Local Storage','IndexedDB'])if(fs.existsSync(path.join(temp,dir))){fs.rmSync(path.join(data,dir),{recursive:true,force:true});fs.renameSync(path.join(temp,dir),path.join(data,dir))}
    }catch(e){
      fs.rmSync(temp,{recursive:true,force:true});dialog.showErrorBox(say('Chưa chép được sổ',"The notebooks could not be copied"),String(e.message||e)+say('\n\nSổ cũ vẫn còn nguyên. Hãy mở lại ứng dụng để thử lần nữa.',"\n\nThe old notebooks are as they were. Open the app again to retry."));app.exit(1);return new Promise(()=>{})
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
  win=new BrowserWindow({...p,minWidth:480,minHeight:360,title:name,backgroundColor:'#eef2f3',show:false,focusable:!testing,titleBarStyle:'hidden',trafficLightPosition:spots.full,webPreferences:{preload:path.join(__dirname,'preload.cjs'),additionalArguments:reads?['--reads-text']:[],nodeIntegrationInSubFrames:true,contextIsolation:true,sandbox:true,nodeIntegration:false,spellcheck:false,backgroundThrottling:!testing}})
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
    const go=dialog.showMessageBoxSync(win,{type:'warning',message:say('Sổ chưa lưu xong',"Your work is still being saved"),detail:say('Nếu thoát bây giờ, những nét cuối có thể bị mất.',"If you quit now, the last strokes may be lost."),buttons:[say('Ở lại',"Stay"),say('Vẫn thoát',"Quit anyway")],defaultId:0,cancelId:0,noLink:true})
    if(go===1)app.exit(0)
  })
  const leave=all=>{if(!win)return;if(all)app.quit();else win.close()}
  web.on('before-input-event',(e,input)=>{tries=0;watchKey(input)})
  for(const gone of ['blur','hide','minimize'])win.on(gone,()=>{xDown=false;unpeek()})
  const tellFull=()=>web.send('full',win.isFullScreen())
  for(const e of ['enter-full-screen','leave-full-screen'])win.on(e,tellFull)
  for(const e of ['enter-full-screen','leave-full-screen'])win.on(e,seatButtons)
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
  // In full screen macOS keeps them out of sight itself, in the bar that comes down when the mouse is at the top. That bar
  // must have them, also while a stretch of work is counted
  win.setWindowButtonVisibility(placed[0]||win.isFullScreen());win.setWindowButtonPosition(placed[1]?spots.simple:spots.full)
}
// Only the notebook itself may ask, not a page inside it such as a simulation
// The second half of a split window is the notebook too: the same file in a frame
const bare=u=>String(u||'').split(/[?#]/)[0],ours=e=>!!win&&e.sender===win.webContents&&!!e.senderFrame&&e.senderFrame.url.startsWith('file:')&&bare(e.senderFrame.url)===bare(win.webContents.mainFrame.url)
ipcMain.on('buttons',(e,shown,simple)=>{
  if(!win||e.sender!==win.webContents||e.senderFrame?.parent)return
  placed=[shown===true,simple===true];seatButtons()
})
// When nobody has moved for a while the page asks for this. The graphics process keeps what it drew earlier in case it is
// of use again, more than a hundred megabytes after scrolling or changing the view. Told that memory is short, it lets go
// of what is not on the screen
let tidied=0,tidying=0
function tidy(){
  tidying=0;if(!win||win.isDestroyed())return
  const d=win.webContents.debugger;if(d.isAttached())return
  tidied=Date.now()
  try{d.attach('1.3')}catch{return}
  d.sendCommand('Memory.simulatePressureNotification',{level:'moderate'}).catch(()=>{}).finally(()=>{try{d.detach()}catch{}})
}
ipcMain.on('tidy',e=>{
  if(!ours(e)||tidying)return
  tidying=setTimeout(tidy,Math.max(0,tidied+10000-Date.now()))
})
// The whole screen while a stretch of work is counted, and back to how it was
let filled=false
ipcMain.on('fill',(e,on)=>{
  if(!win||e.sender!==win.webContents||e.senderFrame?.parent)return
  if(on===true){if(!win.isFullScreen()){filled=true;win.setFullScreen(true)}}
  else if(filled){filled=false;win.setFullScreen(false)}
})
ipcMain.on('peek',e=>{if(ours(e))peek()})
// A program of its own reads the picture and ends, so the window goes on meanwhile and nothing stays in memory
const reader=path.join(__dirname,'readtext'),reads=fs.existsSync(reader)
let reading=false
ipcMain.handle('read-text',async(e,png)=>{
  if(!reads||!ours(e)||!(png instanceof ArrayBuffer)||png.byteLength>6e7)return {error:say('Không đọc được ảnh',"The picture could not be read")}
  if(reading)return {error:say('Đang đọc phần trước, thử lại sau một chút',"Still reading the last part, try again in a moment")}
  reading=true
  try{
    return await new Promise(done=>{
      const p=execFile(reader,[],{timeout:20000,maxBuffer:2e7},(err,out)=>{try{if(err)throw err;const q=JSON.parse(out);if(q.error&&english)q.error='macOS could not read this part';done(q)}catch{done({error:say('macOS chưa đọc được phần này',"macOS could not read this part")})}})
      p.stdin.on('error',()=>{});p.stdin.end(Buffer.from(png))
    })
  }finally{reading=false}
})
// Copies of the notebooks. The folder is only ever the one chosen in the dialog of macOS
const backup=require('./backup.cjs')({file:path.join(data,'backup.json'),older:()=>say('Bản trước','Earlier'),ask:async()=>{
  if(testing)return process.env.SOTOAN_BACKUP||''
  const r=await dialog.showOpenDialog(win,{properties:['openDirectory','createDirectory'],message:say('Chọn thư mục để giữ bản sao các sổ','Choose a folder for the copies of your notebooks'),buttonLabel:say('Chọn','Choose')})
  return r.canceled?'':r.filePaths[0]
}})
ipcMain.handle('backup',(e,...q)=>win&&e.sender===win.webContents&&!e.senderFrame?.parent&&e.senderFrame.url.startsWith('file:')?backup(...q):false)
// The page says which language it speaks; that is kept for the questions that come before there is a page
ipcMain.on('language',(e,v)=>{
  if(!win||e.sender!==win.webContents||e.senderFrame?.parent||(v==='en')===english)return
  english=v==='en';Menu.setApplicationMenu(menu());try{fs.writeFileSync(tongue(),english?'en':'vi')}catch{}
})
function menu(){
  return Menu.buildFromTemplate([
    {label:name,submenu:[{role:'about',label:say('Giới thiệu '+name,'About '+name)},{type:'separator'},{role:'hide',label:say('Ẩn '+name,'Hide '+name)},{role:'hideOthers',label:say('Ẩn ứng dụng khác',"Hide Others")},{type:'separator'},{role:'quit',label:say('Thoát '+name,'Quit '+name)}]},
    {label:say('Chỉnh sửa',"Edit"),submenu:[{role:'cut',label:say('Cắt',"Cut")},{role:'copy',label:say('Sao chép',"Copy")},{role:'paste',label:say('Dán',"Paste")},{role:'selectAll',label:say('Chọn tất cả',"Select All")}]},
    {label:say('Cửa sổ',"Window"),submenu:[{role:'minimize',label:say('Thu nhỏ',"Minimize")},{role:'togglefullscreen',label:say('Toàn màn hình',"Full Screen")}]}
  ])
}
