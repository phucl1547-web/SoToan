// The calculator over the page: a window that is moved by its edge, the keys pressed so far written out below it, and what
// goes into the notebook. The calculator itself is app/calculator.js (engine.js and face.js), loaded when it is first wanted.
import {keys} from './keys.js'
import {names} from './names.js'
import {encode} from '../encode.js'
const key='so-toan:calc:v1',most=200,byId=new Map(keys.map(k=>[k.id,k]))
// The keys of a computer keyboard that mean the same
const typed={'+':'add','-':'sub','*':'mul','/':'div','(':'lp',')':'rp','.':'dot',',':'dot','^':'pow',Enter:'eq','=':'eq',Backspace:'del',Delete:'ac',Escape:'ac',ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',x:'x',X:'x'}
const quiet=new Set(['left','right','up','down','sd','eng','shift','alpha','sto','mplus','optn','menu','ac','dms'])

export function calculator({btn,ico,update,toast,escape,job,put,load}){
  const el=document.querySelector('#calc'),$=s=>el.querySelector(s),b=(id,i,n,show,on)=>btn(id,i,n,show,on).replace('data-c=','data-k=')
  const kept={x:null,y:null,w:340,trail:true,mind:null}
  let made=null,face=null,machine=null,trail=[],from=null,playing=0,done=false
  try{const s=JSON.parse(localStorage.getItem(key));if(s){for(const k of ['x','y','w'])if(Number.isFinite(s[k]))kept[k]=s[k];kept.trail=s.trail!==false;kept.mind=s.mind||null}}catch{}
  let saving=0
  const keep=()=>{clearTimeout(saving);saving=setTimeout(()=>{if(machine&&!playing)kept.mind=machine.save();try{localStorage.setItem(key,JSON.stringify(kept))}catch{}},400)}

  // ---- Where it lies. All of the front is always to be seen: a class must see which key is pressed
  function arrange(){
    if(el.hidden)return
    const extra=el.offsetHeight-(face?.el.offsetHeight||0),room=innerHeight-12-extra,w=Math.round(Math.max(200,Math.min(kept.w,room*770/1655,innerWidth-16)))
    el.style.width=w+'px';const h=el.offsetHeight
    el.style.left=Math.max(8,Math.min(kept.x??innerWidth-w-24,innerWidth-w-8))+'px';el.style.top=Math.max(6,Math.min(kept.y??60,innerHeight-h-6))+'px'
    if(face)face.show(machine.view())
  }
  function drag(e,resize){
    if(e.button)return
    e.preventDefault();const r=el.getBoundingClientRect(),x=e.clientX,y=e.clientY,on=e.currentTarget;on.setPointerCapture(e.pointerId)
    const move=q=>{if(resize)kept.w=Math.max(200,Math.min(720,r.width+Math.max(q.clientX-x,(q.clientY-y)*770/1655)));else{kept.x=r.left+q.clientX-x;kept.y=r.top+q.clientY-y}arrange()}
    const end=()=>{on.removeEventListener('pointermove',move);on.removeEventListener('pointerup',end);on.removeEventListener('pointercancel',end);const q=el.getBoundingClientRect();kept.x=q.left;kept.y=q.top;keep()}
    on.addEventListener('pointermove',move);on.addEventListener('pointerup',end);on.addEventListener('pointercancel',end)
  }

  // ---- What was pressed. A new row begins with AC, with MENU and when a new calculation is typed after a result
  function note(id,did,view,before){
    if(id==='ac'||id==='on'){trail=[];from=null;done=false;return}
    // What goes on from the result belongs to the same row
    if(done&&!quiet.has(id)&&id!=='eq'&&(id==='ans'||!JSON.stringify(view.input||'').includes('Ans')))trail=[]
    if(id==='menu'&&trail.at(-1)?.id!=='shift'){trail=[];done=false}
    if(!trail.length||trail.length>=most){trail=[];from=before}
    if(!quiet.has(id))done=false
    if(id==='eq'&&view.kind==='calc')done=true
    trail.push({id,did})
  }
  const chip=({id,did},i)=>{
    const k=byId.get(id),before=trail[i-1]?.id,second=(before==='shift'||before==='alpha')&&did&&did!==k.label
    return `<kbd class="${id==='shift'?'yellow':id==='alpha'?'red':k.kind}" data-n="${i}">${escape(k.label)}</kbd>${second?`<small>(${escape(did)})</small>`:''}`
  }
  function write(){
    const t=$('.calcTrail');t.hidden=!kept.trail;if(!kept.trail)return
    $('.calcKeys').innerHTML=trail.length?trail.map(chip).join(''):'<span>Các phím đã bấm sẽ hiện ở đây.</span>';$('.calcKeys').scrollTop=1e6
    for(const k of ['play','keys'])$(`[data-k=${k}]`).disabled=!trail.length
  }
  // Something worth a place in the notebook: a result, or a screen other than the menu
  const fit=()=>!!machine.answer()||['lines','grid'].includes(machine.view().kind)
  function press(id){
    halt();const before=machine.save(),got=machine.press(id),view=machine.view();note(id,got?.did,view,before);face.show(view);write();$('[data-k=result]').disabled=!fit();keep()
  }
  // The same keys once more, slowly, each going down as if by itself. It is done on a second machine that starts as this one did
  async function play(){
    const again=[...trail],mine=++playing,other=made.createCalculator({saved:from||undefined}),stop=()=>playing!==mine||el.hidden
    el.classList.add('playing');$('[data-k=play]').innerHTML=ico('pause');update();face.show(other.view());await rest(350)
    for(const [i,k] of again.entries()){
      if(stop())break
      $('.calcKeys .now')?.classList.remove('now');const c=$(`.calcKeys [data-n="${i}"]`);c?.classList.add('now');c?.scrollIntoView({block:'nearest'})
      face.flash(k.id,420);other.press(k.id);face.show(other.view());await rest(k.id==='shift'||k.id==='alpha'?520:760)
    }
    if(playing!==mine)return
    playing=0;el.classList.remove('playing');$('.calcKeys .now')?.classList.remove('now');$('[data-k=play]').innerHTML=ico('play');update();face.show(machine.view())
  }
  const rest=ms=>new Promise(ok=>setTimeout(ok,ms))
  function halt(){if(playing){playing=0;el.classList.remove('playing');$('.calcKeys .now')?.classList.remove('now');$('[data-k=play]').innerHTML=ico('play');update();face.show(machine.view())}}

  // ---- Into the notebook
  // The row of keys as a picture, as sharp as a page is when it is enlarged
  async function picture(){
    const k=3,size=17,pad=9,high=32,c=document.createElement('canvas'),g=c.getContext('2d'),font=(s,w=600)=>`${w} ${s*k}px "Segoe UI",system-ui,sans-serif`
    const width=560,lines=[[]];let x=0
    for(const [i,q] of trail.entries()){
      const n=byId.get(q.id),before=trail[i-1]?.id,small=(before==='shift'||before==='alpha')&&q.did&&q.did!==n.label?`(${q.did})`:''
      g.font=font(size);const w=Math.max(high,g.measureText(n.label).width/k+2*pad);g.font=font(13,400);const s=small?g.measureText(small).width/k+7:0
      if(x+w+s>width&&x){lines.push([]);x=0}
      lines.at(-1).push({n,q,small,x,w});x+=w+s+6
    }
    c.width=Math.ceil(Math.max(...lines.map(l=>{const e=l.at(-1);g.font=font(13,400);return e.x+e.w+(e.small?g.measureText(e.small).width/k+7:0)}))+2)*k;c.height=(lines.length*(high+8)-6)*k;g.textBaseline='middle'
    for(const [j,l] of lines.entries())for(const {n,q,small,x,w} of l){
      const y=j*(high+8)+1,kind=q.id==='shift'?'yellow':q.id==='alpha'?'red':n.kind,[back,front]={yellow:['#f1cf4a','#2b2508'],red:['#d8475f','#fff'],blue:['#2458c5','#fff'],white:['#f7f6f0','#15191d']}[kind]||['#24292e','#fff']
      g.beginPath();g.roundRect((x+1)*k,y*k,w*k,high*k,7*k);g.fillStyle=back;g.fill();g.lineWidth=1.4*k;g.strokeStyle='#15191d';g.stroke()
      g.textAlign='center';g.fillStyle=front;g.font=font(size);g.fillText(n.label,(x+1+w/2)*k,(y+high/2+.5)*k)
      if(small){g.textAlign='left';g.fillStyle='#4b5862';g.font=font(13,400);g.fillText(small,(x+w+5)*k,(y+high/2+.5)*k)}
    }
    return new Uint8Array(await (await encode(c)).arrayBuffer())
  }
  // What the screen shows, black on white: roots and tables are no single calculation that could go in as a formula
  async function shot(){
    const w=192,h=63,k=5,edge=4,small=document.createElement('canvas'),c=document.createElement('canvas'),g=c.getContext('2d');small.width=w;small.height=h
    made.paint(small,machine.view(),{blink:false});const dots=small.getContext('2d').getImageData(0,0,w,h).data
    c.width=(w+2*edge)*k;c.height=(h+2*edge)*k;g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.strokeStyle='#5b6872';g.lineWidth=3;g.beginPath();g.roundRect(2,2,c.width-4,c.height-4,10);g.stroke();g.fillStyle='#15191d'
    for(let i=0;i<w*h;i++)if(dots[i*4]+dots[i*4+1]+dots[i*4+2]<240)g.fillRect((i%w+edge)*k,((i/w|0)+edge)*k,k,k)
    return new Uint8Array(await (await encode(c)).arrayBuffer())
  }
  const carry=fn=>job(async()=>{const at=put.where();await fn(()=>{if(!put.same(at))throw Error('Bạn đã sang chỗ khác, nên chưa chèn gì.')})},'')
  async function act(what){
    if(what==='shut')return shut()
    if(what==='trail'){kept.trail=!kept.trail;$('[data-k=trail]').setAttribute('aria-pressed',kept.trail);write();arrange();return keep()}
    if(what==='play')return playing?halt():play()
    if(what==='result'){const a=machine.answer();return carry(async sure=>a?put.put({tex:a.tex},sure,'Đã chèn phép tính vào sổ.'):put.put({image:await shot(),scale:.42},sure,'Đã chèn màn hình máy tính vào sổ.'))}
    if(what==='keys')return trail.length&&carry(async sure=>{const image=await picture();await put.put({image,scale:.45},sure,'Đã chèn dãy phím vào sổ.')})
  }
  function shut(){halt();el.hidden=true;face.show({on:false,kind:'off',marks:{}});document.querySelector('#stage')?.focus?.({preventScroll:true})}
  async function show(){
    if(!el.hidden)return shut()
    if(!made){
      made=await load();machine=made.createCalculator({saved:kept.mind||undefined});face=made.face({press,names})
      el.innerHTML=`<div class="calcBar">${ico('grip-vertical')}<b>Máy tính</b><i></i>${b('result','corner-down-left','Chèn kết quả vào sổ')}${b('trail','keyboard','Hiện dãy phím đã bấm',false,kept.trail)}${b('shut','x','Đóng máy tính')}</div><div class="calcFace"></div>`
        +`<div class="calcTrail"><div class="calcKeys" aria-live="polite"></div><div>${b('play','play','Bấm lại từng phím')}${b('keys','image-plus','Chèn dãy phím vào sổ')}</div></div><div class="calcCorner" title="Kéo để đổi cỡ"></div>`
      $('.calcFace').append(face.el);$('[data-k=trail]').setAttribute('aria-pressed',kept.trail)
      $('.calcBar').onpointerdown=e=>{if(!e.target.closest('button'))drag(e)};$('.calcCorner').onpointerdown=e=>drag(e,true)
      el.onclick=e=>{const k=e.target.closest('[data-k]')?.dataset.k;if(k)act(k).catch(e=>toast(e.message))}
      update()
    }
    el.hidden=false;write();$('[data-k=result]').disabled=!fit();arrange();arrange();el.focus({preventScroll:true})
  }
  // While it was touched last, the keyboard is for it; what goes with Ctrl stays with the notebook
  el.addEventListener('pointerdown',()=>el.focus({preventScroll:true}))
  el.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.target.closest('button')&&/^(Enter| )$/.test(e.key))return
    const id=/^\d$/.test(e.key)?e.key:typed[e.key];if(!id)return
    e.preventDefault();e.stopPropagation();face.flash(id,110);press(id)
  })
  document.addEventListener('pointerdown',e=>{if(!el.contains(e.target)&&el.contains(document.activeElement))document.activeElement.blur()},true)
  addEventListener('resize',arrange)
  return {show,get open(){return !el.hidden}}
}
