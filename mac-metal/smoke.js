import * as glassHost from './glass.js'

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
   // Wait for activation before sending the synthetic mouse-down. WebKit
   // delivers it asynchronously, so verify the gesture before sending drags.
   for(let i=0;i<80&&!document.hasFocus();i++)await sleep(25)
   check(document.hasFocus(),'QA window did not receive focus')
   await log('event0')
   for(let i=0;i<40&&!gesture?.metal?.native;i++)await sleep(25)
   check(!!gesture?.metal?.native,'AppKit start '+JSON.stringify({mode,style,focused:document.hasFocus(),type:gesture?.type}))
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
   // The glass is bent by the graphics card here, and the paper follows the hand to the pixel
   if(!simple())await command('plain')
   setMode('pan');await sleep(700)
   {
     // Core Animation bends the glass by itself, and goes on doing so while the paper and the panes change
     const {useCanvas,bentByHost}=glassHost,all=async(name,...ids)=>{const on=await bentByHost();for(const id of ids)check(on.includes(id),name+': '+id+' is not bent natively, only '+on)}
     await all('at rest','lens','lid0','lid1');check(!$('.behind'),'the page still draws glass')
     for(let i=0;i<5;i++){magnify(1+i*.05);camera(view.x+20,view.y+9);travel();await sleep(30);await all('moving','lens','lid0','lid1')}
     setMode('pen');await sleep(200);await command('props').catch(()=>{});await sleep(500)
     const was=float.at.look;float.at.look='solid';controls();stir(300);await sleep(400);check(!(await bentByHost()).includes('lens'),'a solid bar is bent')
     float.at.look=was;controls();stir(600);await sleep(700);await all('glass again','lens')
     document.body.classList.remove('props');setMode('pan');magnify(1);camera(0,0,1)
     await log('PASS native glass')
     // Where that is not possible the page does it
     useCanvas(true);await sleep(700);check(!(await bentByHost()).length,'both ways at once');globalThis.glassBack=()=>useCanvas(false)
   }
   check($('#float .strip>.behind')?.width>0&&$('#tabs .lid>.behind'),'glass')
   camera(0,0,1);await sleep(60)
   gesture={id:9,type:'pan',cx:400,cy:400,sx:view.x,sy:view.y,path:[]}
   for(const y of [380,350,301])stage.onpointermove(new PointerEvent('pointermove',{pointerId:9,clientX:390,clientY:y}))
   gesture=null;await sleep(60)
   check(Math.abs(view.x-10)<1&&Math.abs(view.y-99)<1,'hand '+JSON.stringify(view))
   // The middle is plain frost and the rim is bent, at rest and also in every picture while the paper moves
   const strip=$('#float .strip'),glass=strip.querySelector(':scope>.behind')
   const print=()=>{const d=glass.getContext('2d').getImageData(0,0,glass.width,glass.height).data;let h=0;for(let i=0;i<d.length;i+=4)h=(h*31+d[i]+d[i+1]*3+d[i+2]*7+d[i+3])|0;return h}
   const alpha=(x,y)=>glass.getContext('2d').getImageData(Math.round(x*glass.width),Math.round(y*glass.height),1,1).data[3]
   const lens=()=>glass.isConnected&&getComputedStyle(glass).visibility==='visible'&&getComputedStyle(strip).backdropFilter.includes('blur')&&alpha(.02,.5)>200&&alpha(.5,.5)<12
   const moved=async(name,step,end)=>{
     let same=0,last=print();for(let i=0;i<6;i++){step(i);await sleep(34);check(lens(),name+': glass while moving');const now=print();if(now===last)same++;last=now}
     check(same<2,name+': the rim does not follow, '+same);end?.();await sleep(200);check(lens(),name+': glass at rest')
   }
   const wave=Array.from({length:40},(_,i)=>({kind:'stroke',color:'#1d3c78',size:5,smooth:true,crisp:true,pts:Array.from({length:60},(_,j)=>[j*30-500,i*37-400+15*Math.sin(j+i),1])}))
   pg().objs.push(...wave.map(pack));onPaper=null;draw();await sleep(300);check(lens(),'glass before moving '+[alpha(.02,.5),alpha(.5,.5)])
   await moved('pan',i=>{camera(view.x+30,view.y-20);travel()})
   await moved('zoom',i=>magnify(1+i*.03));camera(0,0,1);await sleep(300)
   for(const end of ['pointerup','pointercancel'])await moved('hand '+end,i=>{
     if(!gesture)gesture={id:9,type:'pan',cx:400,cy:400,sx:view.x,sy:view.y,path:[]}
     stage.onpointermove(new PointerEvent('pointermove',{pointerId:9,clientX:391-9*i,clientY:390-7*i}));arrive()
   },()=>stage.onpointerup(new PointerEvent(end,{pointerId:9,clientX:364,clientY:390})))
   check(!gesture,'hand let go')
   glassBack();await sleep(700);check((await glassHost.bentByHost()).includes('lens')&&!$('.behind'),'native glass does not come back')
   // Between two pictures of the page the app moves the paper itself, which it can only do while it finds WebKit's layers
   const carried=async name=>{
     setMode('pan');await sleep(300)
     const from=board()?view.x:stage.scrollTop
     await log('event0');for(let i=0;i<40&&gesture?.type!=='pan';i++)await sleep(25)
     for(let i=1;i<=9;i++){await log('event'+i);await sleep(13)}
     check(await log('gliding'),name+': the app does not move the paper')
     for(let i=10;i<=19;i++){await log('event'+i);await sleep(13)}
     await sleep(300);check(!gesture&&!await log('gliding'),name+': still moving after release')
     check((board()?view.x:stage.scrollTop)!==from,name+': the page did not follow')
   }
   check(base.width>live.width&&$('#ferry'),'margin of the board')
   // The lower canvas is moved and enlarged instead of copied. What is seen of it has to be what a new drawing shows
   {
     const seen=()=>{
       const d=devicePixelRatio,c=F.canvas(stage.clientWidth*d,stage.clientHeight*d),q=base.getBoundingClientRect(),r=stage.getBoundingClientRect(),x=c.getContext('2d')
       x.drawImage(base,(q.left-r.left)*d,(q.top-r.top)*d,q.width*d,q.height*d);return x.getImageData(0,0,c.width,c.height).data
     }
     const whole=name=>{
       const a=seen();onPaper=null;draw();const b=seen();let n=0;for(let i=0;i<a.length;i++)if(Math.abs(a[i]-b[i])>40)n++
       check(n<a.length/20000,name+': the moved picture differs in '+n+' of '+a.length)
     }
     const by=(x,y)=>{camera(view.x+x/scale,view.y+y/scale);travel()},was=pg().objs.length
     camera(0,0,1);travel();whole('start')
     for(const [x,y] of [[31,17],[-40,55],[-90,-20],[70,-95],[300,260],[-520,33]]){by(x,y);by(x/3,y/3);whole('pan '+[x,y])}
     by(50,40);check(base.style.transform.includes('50px'),'not moved but copied '+base.style.transform)
     setMode('pen');const at=(t,i)=>stage.dispatchEvent(new PointerEvent(t,{bubbles:true,pointerType:'pen',pointerId:6,buttons:t==='pointerup'?0:1,pressure:.5,clientX:stage.getBoundingClientRect().left+300+9*i,clientY:300+4*i}))
     at('pointerdown',0);for(let i=1;i<12;i++)at('pointermove',i);at('pointerup',12);check(pg().objs.length===was+1,'no stroke after moving');whole('written after moving')
     by(-30,60);pg().objs=pg().objs.slice();const gone=pg().objs.splice(3,1)[0];draw();whole('taken away after moving');by(20,20);pg().objs.push(gone);draw();whole('put back')
     by(45,-35);magnify(1.13);travel();magnify(1.27);travel();check(blurry&&/scale/.test(base.style.transform),'zoom does not enlarge the picture');await sleep(220);check(!blurry,'not sharp again');whole('zoomed in')
     magnify(.9);by(30,10);magnify(.5);travel();await sleep(220);whole('zoomed out');by(33,-61);whole('moved while small');setMode('pan');camera(0,0,1);await sleep(200)
   }
   stage.setPointerCapture=capture
   await carried('board')
   ferry.carry(3000,3000);camera(view.x+5,view.y);travel()
   await switchBook(fresh('Carried '+Date.now(),[blank(),blank()]));stage.scrollTop=200
   const middle=stage.scrollLeft;check(Math.abs(middle-stage.clientWidth/2)<2&&stage.scrollWidth===$('#spacer').offsetWidth,'page in the middle after a board '+[middle,stage.scrollWidth]);check(base.width===live.width,'margin on a page');await carried('pages')
   check(middle>100&&Math.abs(stage.scrollLeft-middle+180)<12,'pages follow the hand sideways '+[middle,stage.scrollLeft])
   stage.setPointerCapture=()=>{}
   await command('plain')
   await log('PASS glass and hand')
   // WebKit uses the same reader for PDF references as the browser build.
   const notes=fresh('Reference '+Date.now(),[blank()])
   const bg=F.add(await F.encode(F.canvas(100,140)))
   attach(notes,Array.from({length:4},()=>({bg,w:100,h:140})))
   await switchBook(notes);setMode('pen');await sleep(350)
   const pdf=$('#slides'),slide=$('.slide'),noteY=stage.scrollTop
   slide.setPointerCapture=()=>{}
   for(const kind of ['touch','pen','mouse']){
     const start=pdf.scrollTop
     for(const [t,y] of [['pointerdown',280],['pointermove',200],['pointerup',200]]){
       slide.dispatchEvent(new PointerEvent(t,{bubbles:true,pointerType:kind,pointerId:11,isPrimary:true,
         clientX:160,clientY:y,buttons:t==='pointerup'?0:1}))
     }
     await sleep(70)
     check(Math.abs(pdf.scrollTop-start-80)<2&&!gesture&&!list().length&&stage.scrollTop===noteY,'PDF drag '+kind)
   }
   send('pointerdown',0);send('pointermove',8);send('pointerup',9);await sleep(150)
   check(list().length===1&&mode==='pen','writing beside PDF')
   await log('PASS PDF pan and notebook ink')
   // An endless board can stand beside a PDF too
   const plane=fresh('Board beside '+Date.now(),[{...blank(),board:true}])
   attach(plane,Array.from({length:4},()=>({bg,w:100,h:140})))
   // Narrow, so that the pointer of this test comes down on the board
   plane.reader.ratio=25;check(plane.pages.length===1&&!('slide' in plane.pages[0]),'a board stays one sheet')
   await switchBook(plane);await sleep(350)
   const left=stage.getBoundingClientRect().left
   check(board()&&reader.active()&&$('.slide')&&left>200&&Math.abs(base.width-live.width-2*rim())<2,'board beside a PDF '+left)
   setMode('pen');send('pointerdown',0);send('pointermove',8);send('pointerup',9);await sleep(150)
   check(list().length===1,'writing on a board beside a PDF')
   stage.setPointerCapture=capture;await carried('board beside a PDF')
   check(getComputedStyle(stage).overflowX==='clip'&&document.elementFromPoint(left-60,300)?.closest('#reference'),'the board stays on its side')
   await log('PASS board beside a PDF')
   await log('END OK')
 }catch(e){await log('END ERROR '+e+' '+e.stack)}
},1100)
