
setTimeout(async()=>{
 const log=s=>webkit.messageHandlers.saveFile.postMessage(s)
 const check=(b,s)=>{if(!b)throw Error(s)}
 const sleep=t=>log('wait'+t)
 try{
   await log('loaded '+JSON.stringify({metal:canUseMetal(),enabled:useMetal(),size:[innerWidth,innerHeight,devicePixelRatio],visibility:document.visibilityState,settings:steady}))
   check(canUseMetal()&&book,'setup')
   await switchBook(fresh('Test '+Date.now(),[blank()]))
   check(!window.pdfReader&&!window.pdfWriter&&!window.MathJax.tex2svgPromise,'eager tools')
   const formula=await F.formula('x^2','#000000')
   check(formula?.getAttribute('viewBox'),'offline formula')
   await log('PASS deferred formula')
   scratch=false;setMode('pen');style='solid'
   await sleep(350)
   const capture=stage.setPointerCapture
   stage.setPointerCapture=()=>{}
   const send=(type,i)=>{
     const el=board()?stage:$('.leaf'),r=el.getBoundingClientRect()
     const e=new PointerEvent(type,{bubbles:true,pointerType:'pen',pointerId:4,buttons:type==='pointerup'?0:1,
       pressure:.55+.35*Math.sin(i/11),clientX:r.x+100+3*i,clientY:r.y+110+34*Math.sin(i/7)+Math.sin(i*11)})
     Object.defineProperty(e,'timeStamp',{value:3000+8*i})
     el.dispatchEvent(e)
   }
   const writeSample=async metal=>{
     $('#inkMode [data-c="ink-'+(metal?0:1)+'"]').click()
     check(useMetal()===metal,'toggle')
     await log('sample scale '+scale+' view '+JSON.stringify(view)+' page '+JSON.stringify(live.getBoundingClientRect()))
     send('pointerdown',0)
     check(!!gesture?.metal===metal&&gesture.stab,'pen stabilization')
     for(let i=1;i<=182;i++){
       send('pointermove',i)
       if(metal&&i%3===0)await sleep(14)
     }
     if(metal){await sleep(100);check(!!gesture.metal,'fallback')}
     send('pointerup',183)
     await sleep(110)
     return JSON.stringify(list().at(-1))
   }
   const first=await writeSample(true)
   await command('undo');check(list().length===0,'undo')
   await command('redo');check(JSON.stringify(list()[0])===first,'redo')
   await command('undo')
   const second=await writeSample(false)
   if(first!==second)await log('difference '+first.slice(0,260)+' / '+second.slice(0,260))
   check(first===second,'difference in saved stroke')
   await log('PASS Metal = Canvas, '+JSON.parse(first).pts.length+' corrected points. Undo/redo OK')
   await command('settings',$('[data-c=settings]'));$('[data-c=ink-toggle]').click()
   check(useMetal(),'settings')
   setMode('marker');send('pointerdown',0);check(!gesture.metal,'marker');endGesture(true)
   setMode('pen');style='dash';send('pointerdown',0);check(!gesture.metal,'dash');endGesture(true)
   style='solid';send('pointerdown',0);send('pointerup',0)
   await switchBook(fresh('Board '+Date.now(),[{...blank(),board:true}]))
   camera(12,-20,1.25)
   const b=await writeSample(true)
   check(JSON.parse(b).q,'board')
   await log('PASS marker, dashes, dot, board')
   check(await window.prepareToQuit(),'flush')
   check((await F.read(book.id)).pages[0].objs.length===1,'save')
   stage.setPointerCapture=capture
   await sleep(150)
   const n=list().length
   await log('event0')
   await sleep(120)
   check(!!gesture?.metal?.native,'AppKit start')
   for(let i=1;i<=18;i++){await log('event'+i);await sleep(13)}
   check(gesture?.metal?.last>0,'AppKit drag')
   await log('event19');await sleep(130)
   check(!gesture&&list().length===n+1,'AppKit finish')
   await log('PASS native drag')
   await sleep(140)
   check(await log('hidden'),'overlay left visible after pen up')
   stage.setPointerCapture=()=>{}
   send('pointerdown',0);send('pointermove',6);send('pointerup',7)
   send('pointerdown',14);send('pointermove',16)
   await sleep(125)
   check(!await log('hidden'),'stale clear hid next stroke')
   endGesture(true);await sleep(45)
   check(await log('hidden'),'cancel did not clear overlay')
   await log('PASS rapid strokes and cancellation')
   await log('END OK')
 }catch(e){await log('END ERROR '+e+' '+e.stack)}
},1100)
