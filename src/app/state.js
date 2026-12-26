// What the whole app shares: the elements of the page, names of tools, pen settings, and every variable that more than
// one module changes. Any module may read them. To change one, write `put.zoom=2`, so a search for `put.zoom` finds all
// places that do. Nothing here may import from the other modules, as this is what runs first
import {palette} from '../figures.js'
import {hasLab,recallApp} from '../setup.js'
import {restore} from '../stabilizer.js'
import {colors,markers,recall} from '../theme.js'
export {colors,markers}
import {Calculator,CornerDownLeft,FlaskConical,Star,PictureInPicture2,Table2,TableProperties,ArrowLeft,RotateCcw,Play,Pause,ArrowDown,ArrowLeftRight,ArrowUp,Blend,BookMarked,BookOpen,BookPlus,Bookmark,BookmarkPlus,Brush,BrushCleaning,ChartSpline,Check,CheckCheck,
  ChevronDown,ChevronLeft,ChevronRight,CircleDashed,Columns2,Copy,Dot,Download,Ellipsis,Infinity as Endless,Eraser,Eye,EyeOff,Feather,FileDown,
  FilePlus,FileText,FileUp,FlipHorizontal2,Focus,Folder,FolderInput,FolderOpen,FolderPlus,Gauge,Grid2x2,GripVertical,Hand,Highlighter,Image,ImagePlus,
  Keyboard,LassoSelect,Layers,Library,Lightbulb,Link2,LocateFixed,Magnet,Map as MapIcon,MapPin,MapPinPlus,Maximize2,Menu,Minimize2,Minus,
  MousePointer2,MousePointerClick,Move,MoveDiagonal,MoveVertical,NotebookPen,Palette,PanelLeft,PanelRight,PanelsTopLeft,Pen,PenLine,PenTool,Plus,
  Coffee,Pointer,RectangleHorizontal,RectangleVertical,Redo2,Rotate3D,Scan,Scissors,Search,Settings,Settings2,Shapes,Sigma,Slash,SlidersHorizontal,
  SquareDashedMousePointer,TableOfContents,Trash2,Triangle,Type,Undo2,UnfoldVertical,Ungroup,Volume2,VolumeX,X,createIcons} from 'lucide'
const icons={Coffee,Calculator,CornerDownLeft,FlaskConical,Star,PictureInPicture2,Table2,TableProperties,ArrowLeft,RotateCcw,Play,Pause,MapIcon,MoveVertical,TableOfContents,BrushCleaning,Search,Settings,Keyboard,RectangleHorizontal,RectangleVertical,ChevronDown,Plus,X,BookOpen,BookPlus,PanelLeft,PanelRight,Columns2,ArrowLeftRight,UnfoldVertical,Link2,LocateFixed,MousePointer2,Hand,PenTool,Highlighter,Eraser,Slash,Shapes,ChartSpline,Sigma,Type,ImagePlus,Undo2,Redo2,FileUp,FilePlus,Download,Maximize2,Minimize2,Check,CheckCheck,Copy,Trash2,Minus,MoveDiagonal,Scan,FileText,FileDown,Image,Rotate3D,Move,PenLine,ArrowUp,ArrowDown,Grid2x2,Ellipsis,SquareDashedMousePointer,Dot,Lightbulb,Focus,Pen,FolderOpen,Magnet,Settings2,MousePointerClick,Triangle,Pointer,BookMarked,ChevronLeft,ChevronRight,Layers,Blend,Eye,EyeOff,FlipHorizontal2,NotebookPen,LassoSelect,Ungroup,Scissors,CircleDashed,Menu,Library,Palette,Folder,FolderPlus,FolderInput,Volume2,VolumeX,Gauge,Brush,Feather,GripVertical,PanelsTopLeft,Bookmark,BookmarkPlus,MapPin,MapPinPlus,SlidersHorizontal,Infinity:Endless,
  // Lucide's pencil looks just like its pen, so this one has wood, a dark tip and a line it has drawn
  Graphite:[['path',{d:'M8.2 17.6 4 19l1.4-4.2L16.2 4a1.7 1.7 0 0 1 2.4 0l.4.4a1.7 1.7 0 0 1 0 2.4z'}],['path',{d:'m5.4 14.8 2.8 2.8M14 6.2 16.8 9M10 14.7 15.2 9.4'}],['path',{d:'m4 19 .7-2.1 1.4 1.4z',fill:'currentColor'}],['path',{d:'M10 20.5c1.6-1.6 2.6-1.6 3.6-.4s2 1.2 3.4-.2 2.4-1.2 3.5-.2'}]]}
export const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
export const update=()=>createIcons({icons,nameAttr:'data-i'})
export const ico=n=>n?`<i data-i="${n}"></i>`:''
export const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const btn=(id,ic,name,show=false,on=false)=>`<button data-c="${id}" title="${name}" aria-label="${name}" class="${on?'on':''}">${ico(ic)}${show?'<span>'+name+'</span>':''}</button>`
export const sep='<div class="sep"></div>', row=a=>a.map(v=>btn(...v)).join('')
export const base=$('#sheet')
export const stage=$('#stage'),paper=$('#paper'),dock=$('#dock'),pop=$('#pop'),dialog=$('dialog'),title=$('#title input')
export let live=$('#live')
export const setupEl=$('#setup'),covered=()=>dialog.open||!setupEl.hidden
export let app=recallApp()
export const tools=[['select','lasso-select','Chọn'],['pan','hand','Di chuyển'],['pen','pen','Bút'],['fountain','pen-tool','Bút máy'],['pencil','graphite','Bút chì'],['marker','highlighter','Tô sáng'],['erase','eraser','Tẩy'],['line','slash','Đường và hình'],['shapes','shapes','Hình học'],['graph','chart-spline','Đồ thị'],['formula','sigma','Công thức'],['text','type','Chữ'],['img','image-plus','Ảnh'],['calc','calculator','Máy tính'],['lab','flask-conical','Thí nghiệm'],['laser','mouse-pointer-click','Laser'],['tape','eye-off','Băng che đáp án']].filter(t=>hasLab||t[0]!=='lab')
export const modes=tools.map(t=>t[0]),papers={dots:'Chấm',grid:'Ô vuông',lines:'Kẻ ngang',white:'Trắng'}
export let book,idx=0,mode='pen'
// Mac keyboards use Command where Windows uses Ctrl
export const mac=/Mac/.test(navigator.platform),mod=e=>e.ctrlKey||mac&&e.metaKey
export const keys=s=>mac?s.replaceAll('Ctrl + Z / Y','⌘ Z / ⇧ ⌘ Z').replaceAll('Ctrl + ','⌘ '):s
const strokeStyles={solid:['Nét liền',''],dash:['Nét đứt','4.5 6'],dot:['Nét chấm','.1 5.9'],dashdot:['Nét gạch chấm','6 4.6 .1 4.6']}
export const styleRow=v=>Object.entries(strokeStyles).map(([k,[n,d]])=>`<button data-c="style-${k}" title="${n}" aria-label="${n}" class="${v===k?'on':''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round"><path d="M3 12h18" stroke-width="2.8" stroke-dasharray="${d}"/></svg></button>`).join('')
// Three ways to erase, and what the eraser may touch
export const rubbers={whole:['eraser','Cả nét'],part:['circle-dashed','Từng phần'],trim:['scissors','Tới giao điểm']}
export const limits={all:'Mọi nét',color:'Chỉ một màu',marker:'Chỉ nét tô sáng',recent:'Nét viết 30 giây qua'}
export const prefsKey='so-toan:pen:v1'
// The pens for writing. The last one used is what other tools return to
export const writes=m=>m==='pen'||m==='fountain'||m==='pencil'
// With one of these in the hand a tap selects what is under it and the tool stays: a press beside it writes on
export const inks=m=>writes(m)||m==='marker'||m==='line',holding=()=>inks(mode)?mode:'select'
// How much handwriting is tidied by itself, see auto-beautify.js
export const neatLevels={light:['Nhẹ','Chỉ làm mượt nét'],natural:['Tự nhiên','Kéo chữ về gần thẳng hàng, đều cỡ, cùng độ nghiêng'],strong:['Nâng cao','Chữ thẳng hàng, đều cỡ hẳn và cách đều nhau']}
export function penPreferences(){
  const defaults={color:colors[0],marker:'#ffda40',size:3,broad:23,nibSize:4,flair:70,leadColor:'#3b3f45',leadSize:3.5,lead:55,sound:true,volume:50,amp:100,hand:0,writer:'pen',penOnly:true,pressure:true,straight:true,foresee:true,catching:true,scratch:true,tapping:true,dialing:true,zoomDial:true,waveBack:true,penAfter:false,merging:true,silky:true,strength:60,fast:false,style:'solid',lineStyle:'solid',figure:'line',rubber:'whole',wipe:12,neat:false,neatLevel:'natural',steady:restore()}
  try{
    const saved=JSON.parse(localStorage.getItem(prefsKey))
    if(saved){
      for(const [k,v] of Object.entries(defaults)){
        if(typeof v==='boolean'&&typeof saved[k]==='boolean')defaults[k]=saved[k]
      }
      for(const k of ['color','marker','leadColor'])if(typeof saved[k]==='string'&&/^#[a-f0-9]{6}$/i.test(saved[k]))defaults[k]=saved[k]
      for(const [k,min,max] of [['size',1,14],['nibSize',1,14],['flair',0,200],['leadSize',1,14],['lead',0,100],['volume',0,100],['amp',100,300],['hand',-100,100],['broad',8,60],['strength',1,100],['wipe',4,40]]){
        if(Number.isFinite(saved[k])&&saved[k]>=min&&saved[k]<=max)defaults[k]=saved[k]
      }
      for(const k of ['style','lineStyle'])if(Object.hasOwn(strokeStyles,saved[k]))defaults[k]=saved[k]
      if(Object.hasOwn(palette,saved.figure)&&!/^(text|line-.*)$/.test(saved.figure))defaults.figure=saved.figure
      if(writes(saved.writer))defaults.writer=saved.writer
      if(Object.hasOwn(rubbers,saved.rubber))defaults.rubber=saved.rubber
      if(Object.hasOwn(neatLevels,saved.neatLevel))defaults.neatLevel=saved.neatLevel
      defaults.steady=restore(saved.steady)
    }
  }catch{}
  return defaults
}
export let {color,marker,size,nibSize,flair,leadColor,leadSize,lead,sound,volume,amp,hand,writer,broad,penOnly,pressure,straight,foresee,catching,scratch,tapping,dialing,zoomDial,waveBack,penAfter,merging,silky,strength,steady,fast,style,lineStyle,figure,rubber,wipe,neat,neatLevel}=penPreferences()
mode=writer
export let selected=null,construction='',picks=[],rotate=false,zoom=1,scale=1,ratio=1,gesture,history=[],future=[],rev=0,saved=0,saving=null,saveTimer,toastTimer,thumbTimer,submit,token=0,busy=false,clickPos=null
// The colour of the tool in the hand
export const tinted=()=>mode==='marker'?marker:mode==='pencil'?leadColor:color
export const pg=()=>book.pages[idx], list=()=>pg().objs, board=()=>!!book?.pages[idx]?.board
export const clamp=(x,l,h)=>Math.min(h,Math.max(l,x))
// What changed is the page being edited, or only something about the book
export let touched=new Set()
// What the lower canvas shows at the moment, or null when that is not known. Changing the tool, erasing, undoing
// or letting go of a selection then only draws what differs, which on a full page saves drawing every stroke again
export let onPaper=null
// Repairs can leave the soft edge of a line a shade different where they meet. Once the hand has been away for a
// while, everything is drawn afresh
export let resting=0,stirred=0
// Goes up with every edit, step of undo, other page, book or tool, and when something is selected. What was begun for one
// state of the page, like tidying the words just written, is worth nothing once it has changed
export let happened=0
// An endless board has no pages. Its canvases are only as large as the window, whatever the size of the
// board, and a camera moves over the paper: `view` is the point in the top left corner.
export let movedAt=0,view={x:0,y:0},shown=null,pending=0,crisp=0,blurry=false,cost=0,fetching=false,camTimer
// Drawing a whole view full of ink takes longer than several pictures of the screen. After zooming nobody waits for it: the
// stretched picture stays while the sharp one is made out of sight, a few tiles for every picture of the screen, and then
// takes its place in one go. Whatever changes the paper or the view meanwhile makes it begin anew, or draw at once
export let slicing=0
export let draft=null
// The hand. A mouse can report far more often than the screen is drawn, so only the last place in a frame is gone to
export let hauling=null
export let leaves=[],seat=null,whole=null,painting=false,looking=0,indexTimer
// A trackpad may send many wheel events, including momentum, for one swipe.
export let wheelScroll=null
// Books that stand side by side belong together: their tabs are joined, and choosing one brings both back. Any
// other tab is shown alone meanwhile.
export let pairs=[]
// As it was when the app was closed
export let laidBy=false
export let tabs=[],wanted=null,turning=null
export let borrowed=null,due=null,theirTool=''
// While the key of the hand is down the page is held: it follows the pointer without any button
export let leash=null,lately=null
export let theirHalf={}
// The bars that float over the paper dissolve when the pen gets to them, so that one can write on below, and come back
// once it has rested there. Where they are is looked up once for each stroke.
export let cold=0
// ---- Colours of the app
export let theme=recall()
// The chosen handwriting as typed text in the same place. What was read can be corrected first
export let readingText=false
export let pinch=null,lastPen=0,hold
export let only='all',onlyColor='',since=0,doomed=null,aimed=null,hovering=0
// A quick swipe keeps rolling and slows down, so long notebooks are easy to skim
export let glide=0,heldAt=null

// The way for other modules to change what is shared
export const put={
  get aimed(){return aimed},set aimed(v){aimed=v},
  get amp(){return amp},set amp(v){amp=v},
  get app(){return app},set app(v){app=v},
  get blurry(){return blurry},set blurry(v){blurry=v},
  get book(){return book},set book(v){book=v;happened++},
  get borrowed(){return borrowed},set borrowed(v){borrowed=v},
  get broad(){return broad},set broad(v){broad=v},
  get busy(){return busy},set busy(v){busy=v},
  get camTimer(){return camTimer},set camTimer(v){camTimer=v},
  get catching(){return catching},set catching(v){catching=v},
  get clickPos(){return clickPos},set clickPos(v){clickPos=v},
  get cold(){return cold},set cold(v){cold=v},
  get color(){return color},set color(v){color=v},
  get construction(){return construction},set construction(v){construction=v},
  get cost(){return cost},set cost(v){cost=v},
  get crisp(){return crisp},set crisp(v){crisp=v},
  get dialing(){return dialing},set dialing(v){dialing=v},
  get doomed(){return doomed},set doomed(v){doomed=v},
  get draft(){return draft},set draft(v){draft=v},
  get due(){return due},set due(v){due=v},
  get fast(){return fast},set fast(v){fast=v},
  get fetching(){return fetching},set fetching(v){fetching=v},
  get figure(){return figure},set figure(v){figure=v},
  get flair(){return flair},set flair(v){flair=v},
  get foresee(){return foresee},set foresee(v){foresee=v},
  get future(){return future},set future(v){future=v},
  get gesture(){return gesture},set gesture(v){gesture=v},
  get glide(){return glide},set glide(v){glide=v},
  get hand(){return hand},set hand(v){hand=v},
  get hauling(){return hauling},set hauling(v){hauling=v},
  get heldAt(){return heldAt},set heldAt(v){heldAt=v},
  get history(){return history},set history(v){history=v},
  get hold(){return hold},set hold(v){hold=v},
  get hovering(){return hovering},set hovering(v){hovering=v},
  get happened(){return happened},set happened(v){happened=v},
  get idx(){return idx},set idx(v){if(v!==idx)happened++;idx=v},
  get indexTimer(){return indexTimer},set indexTimer(v){indexTimer=v},
  get laidBy(){return laidBy},set laidBy(v){laidBy=v},
  get lastPen(){return lastPen},set lastPen(v){lastPen=v},
  get lately(){return lately},set lately(v){lately=v},
  get lead(){return lead},set lead(v){lead=v},
  get leadColor(){return leadColor},set leadColor(v){leadColor=v},
  get leadSize(){return leadSize},set leadSize(v){leadSize=v},
  get leash(){return leash},set leash(v){leash=v},
  get leaves(){return leaves},set leaves(v){leaves=v},
  get lineStyle(){return lineStyle},set lineStyle(v){lineStyle=v},
  get looking(){return looking},set looking(v){looking=v},
  get marker(){return marker},set marker(v){marker=v},
  get merging(){return merging},set merging(v){merging=v},
  get mode(){return mode},set mode(v){if(v!==mode)happened++;mode=v},
  get movedAt(){return movedAt},set movedAt(v){movedAt=v},
  get neat(){return neat},set neat(v){neat=v},
  get neatLevel(){return neatLevel},set neatLevel(v){neatLevel=v},
  get nibSize(){return nibSize},set nibSize(v){nibSize=v},
  get onPaper(){return onPaper},set onPaper(v){onPaper=v},
  get only(){return only},set only(v){only=v},
  get onlyColor(){return onlyColor},set onlyColor(v){onlyColor=v},
  get painting(){return painting},set painting(v){painting=v},
  get pairs(){return pairs},set pairs(v){pairs=v},
  get penAfter(){return penAfter},set penAfter(v){penAfter=v},
  get penOnly(){return penOnly},set penOnly(v){penOnly=v},
  get pending(){return pending},set pending(v){pending=v},
  get picks(){return picks},set picks(v){picks=v},
  get pinch(){return pinch},set pinch(v){pinch=v},
  get pressure(){return pressure},set pressure(v){pressure=v},
  get ratio(){return ratio},set ratio(v){ratio=v},
  get readingText(){return readingText},set readingText(v){readingText=v},
  get resting(){return resting},set resting(v){resting=v},
  get rev(){return rev},set rev(v){rev=v},
  get rotate(){return rotate},set rotate(v){rotate=v},
  get rubber(){return rubber},set rubber(v){rubber=v},
  get saveTimer(){return saveTimer},set saveTimer(v){saveTimer=v},
  get saved(){return saved},set saved(v){saved=v},
  get saving(){return saving},set saving(v){saving=v},
  get scale(){return scale},set scale(v){scale=v},
  get scratch(){return scratch},set scratch(v){scratch=v},
  get seat(){return seat},set seat(v){seat=v},
  get selected(){return selected},set selected(v){if(v)happened++;selected=v},
  get shown(){return shown},set shown(v){shown=v},
  get silky(){return silky},set silky(v){silky=v},
  get since(){return since},set since(v){since=v},
  get size(){return size},set size(v){size=v},
  get slicing(){return slicing},set slicing(v){slicing=v},
  get sound(){return sound},set sound(v){sound=v},
  get steady(){return steady},set steady(v){steady=v},
  get stirred(){return stirred},set stirred(v){stirred=v},
  get straight(){return straight},set straight(v){straight=v},
  get strength(){return strength},set strength(v){strength=v},
  get style(){return style},set style(v){style=v},
  get submit(){return submit},set submit(v){submit=v},
  get tabs(){return tabs},set tabs(v){tabs=v},
  get tapping(){return tapping},set tapping(v){tapping=v},
  get theirHalf(){return theirHalf},set theirHalf(v){theirHalf=v},
  get theirTool(){return theirTool},set theirTool(v){theirTool=v},
  get theme(){return theme},set theme(v){theme=v},
  get thumbTimer(){return thumbTimer},set thumbTimer(v){thumbTimer=v},
  get toastTimer(){return toastTimer},set toastTimer(v){toastTimer=v},
  get token(){return token},set token(v){token=v},
  get touched(){return touched},set touched(v){touched=v},
  get turning(){return turning},set turning(v){turning=v},
  get view(){return view},set view(v){view=v},
  get volume(){return volume},set volume(v){volume=v},
  get wanted(){return wanted},set wanted(v){wanted=v},
  get waveBack(){return waveBack},set waveBack(v){waveBack=v},
  get wheelScroll(){return wheelScroll},set wheelScroll(v){wheelScroll=v},
  get whole(){return whole},set whole(v){whole=v},
  get wipe(){return wipe},set wipe(v){wipe=v},
  get writer(){return writer},set writer(v){writer=v},
  get zoom(){return zoom},set zoom(v){zoom=v},
  get zoomDial(){return zoomDial},set zoomDial(v){zoomDial=v}
}
