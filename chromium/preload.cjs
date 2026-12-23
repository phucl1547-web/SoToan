// The one thing the page can ask of the Mac: which words are in this picture? Only there if the helper for it was built
const {contextBridge,ipcRenderer}=require('electron')
if(process.argv.includes('--reads-text'))contextBridge.exposeInMainWorld('sotoanMac',{readText:png=>ipcRenderer.invoke('read-text',png)})
