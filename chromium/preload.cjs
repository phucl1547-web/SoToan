// The few things the page can ask of the Mac: to hide the window while a key is held, to give back memory, to fill the screen while a stretch of work is counted, to keep copies of the notebooks in a folder, and which words are in a picture. The
// last is only there if the helper for it was built
const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('sotoanMac',{peek:()=>ipcRenderer.send('peek'),tidy:()=>ipcRenderer.send('tidy'),fill:on=>ipcRenderer.send('fill',on===true),backup:(...q)=>ipcRenderer.invoke('backup',...q),...process.argv.includes('--reads-text')?{readText:png=>ipcRenderer.invoke('read-text',png)}:{}})
// The page leaves room for the buttons of the window (.inset), except in full screen (.full), and says when its tabs step aside
if(window===window.top){
  const root=()=>document.documentElement
  ipcRenderer.on('full',(e,v)=>{const was=root().classList.contains('full');root().classList.toggle('full',v===true);if(was&&v!==true)document.dispatchEvent(new Event('sotoan-unfilled'))})
  document.addEventListener('readystatechange',()=>{
    if(document.readyState!=='interactive')return
    root().classList.add('inset')
    ipcRenderer.send('language',root().lang)
    const has=k=>document.body.classList.contains(k);let last=''
    const look=()=>{const now=[!has('tuck')&&!has('focus')&&!has('session')||has('shelved'),has('simple')&&!has('shelved')];if(now.join()!==last){last=now.join();ipcRenderer.send('buttons',...now)}}
    new MutationObserver(look).observe(document.body,{attributeFilter:['class']});look()
  })
}
