
// ---- Only in test builds, after scenario.js: mac-metal/quit.cjs opens the app again and again. Each time what was written
// last is read from the disk, before any book is changed, and then something new is written and the app told to quit.
if(!pane)setTimeout(async()=>{
  const drive=c=>webkit.messageHandlers.saveFile.postMessage({qa:c}),say=(tag,v)=>drive({do:'log',text:tag+' '+JSON.stringify(v)}),sleep=ms=>drive({do:'wait',ms})
  const job=JSON.parse(await drive({do:'case'}));if(!job)return
  const until=async ok=>{for(let i=0;i<300;i++){try{if(ok())return true}catch{}await sleep(20)}return false}
  try{
    if(job.look){const found={};for(const id of job.look){const b=await F.read(id);found[id]=b?{title:b.title,objs:b.pages.map(p=>JSON.stringify(p.objs))}:null}await say('FOUND',found)}
    if(!job.write)return say('END',{ok:true})
    const {side,who,metal,after,twist,kinds}=job.write,make=async(t,kind)=>{const b=fresh(t,kind==='board'?[{...blank(),board:true}]:[blank(),blank()]);await F.save(b);tabs.push({id:b.id,title:b.title,board:kind==='board'});return b}
    await until(()=>qa.ready());const main=await make('Chính',kinds[0]),guest=await make('Phụ',kinds[1]);await goTab(main.id);await beside(guest.id,side)
    const w=()=>document.querySelector('#pane').contentWindow,G=()=>w().qa;await until(()=>G().ready()&&qa.ready());if(useMetal()!==metal)toggleRenderer();scratch=false;await sleep(400)
    const pen=async(q,inner,k)=>{
      q.setMode('pen');await sleep(30);const f=inner?document.querySelector('#pane').getBoundingClientRect():{left:0,top:0},r=q.state().room,x=f.left+r[0]+r[2]*.45,y=f.top+r[1]+r[3]*(.35+.08*k)
      const m=(t,i)=>drive({do:'mouse',t,x:x+7*i,y:y+20*Math.sin(i/3)});await m('move',0);await m('down',0);for(let i=1;i<10;i++)await m('drag',i);const live=q.state().ink;if(twist!=='pen down'||k)await m('up',9);return live
    }
    const live=[]
    if(who!=='guest')live.push(await pen(qa,false,1))
    if(who!=='host')live.push(await pen(G(),true,twist==='pen down'?0:2))
    if(twist==='folded')halves.fold()
    if(twist==='title'){w().eval;halves.tell({title:'Tên mới'});halves.active=true}
    if(twist==='disk error'){const p=w().IDBDatabase.prototype,t=p.transaction;p.transaction=function(...a){if(a[1]==='readwrite')throw new Error('QA: disk');return t.apply(this,a)}}
    if(twist==='no answer')w().addEventListener('message',e=>{if(e.data?.keep||e.data?.release)e.stopImmediatePropagation()},true)
    const kept={[main.id]:{objs:book.pages.map(p=>JSON.stringify(p.objs))},[guest.id]:{objs:G().pages()}}
    // What has not reached the disk when the app is told to quit
    say('EXPECT',{kept,live,unsaved:[!qa.ready(),!G().ready()]});drive({do:'quit',ms:after})
  }catch(e){say('END',{ok:false,error:String(e),stack:e.stack?.slice(0,300)})}
},1300)
