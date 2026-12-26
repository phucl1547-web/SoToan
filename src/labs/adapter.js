// Runs inside a simulation's own frame, after PhET's code and before the simulation starts. It is the only thing there
// that talks to Sổ Toán, through the one port the frame was given. It never gets code, paths of files or the notebook:
// only the short requests named in `able`. tools/phet/pack.mjs makes it a pack of its own.
(()=>{
  const V=1,slug=phet.chipper.project,given=phet.chipper.lab||{},data=v=>v===null||['boolean','string'].includes(typeof v)||typeof v==='number'&&Number.isFinite(v)
  const {port,session}=window.labLine;delete window.labLine
  let frozen=false
  const sim=()=>phet.joist?.sim,wait=ms=>new Promise(r=>setTimeout(r,ms))
  const screens=()=>sim().simScreens||sim().screens.filter(s=>s!==sim().homeScreen)
  // A simulation opened at some of its screens only counts them anew; the readings go by the number in the whole
  const some=(new URLSearchParams(location.search).get('screens')||'').split(',').map(n=>n-1).filter(n=>n>=0),whole=i=>some.length?some[i]:i
  const chosen=()=>{const s=sim().selectedScreenProperty.value;return s===sim().homeScreen?null:s}
  const up=()=>{const s=sim();return !!s?.isConstructionCompleteProperty?.value&&!!s.selectedScreenProperty.value}
  // A path of names from the screen's model to something with a value: "voltageProperty", "circuit.batteries.0.voltageProperty".
  // @last and @count are about a list, and a name with () is asked for its answer
  const listed=o=>Array.isArray(o)?o:o?.getArrayCopy?.()||o?._array||o?.getArray?.()||(typeof o?.slice==='function'?o.slice():[])
  function find(path,from){
    let o=from
    for(const k of path.split('.')){
      if(o==null)return
      o=k==='@last'?listed(o).at(-1):k==='@count'?listed(o).length:k.endsWith('()')?o[k.slice(0,-2)]?.():typeof o.get==='function'&&typeof o.length==='number'&&/^\d+$/.test(k)?o.get(+k):o[k]
    }
    return o
  }
  const valueOf=p=>{const o=p&&typeof p==='object'&&'value' in p?p.value:p;return o&&typeof o==='object'&&typeof o.name==='string'?o.name:o}
  // What can be put back later: every setting the model of a screen can be told, by its path. Not what follows from
  // others, not the clock, and nothing that is not a plain number, word or yes and no
  const skip=/^(phetio|tandem|_|parent|view|step|stopwatch|timer|clock|time|elapsed|random|seed|listeners|disposed|changed|validat|unit|hover|focus|press|dragging|over|user)/i
  const nth=p=>{const all=p.validValues||p.valueValidator?.validValues;return Array.isArray(all)&&all.length<60&&p.value&&typeof p.value==='object'?all.indexOf(p.value):-1}
  // What a view keeps for itself lies in one of these
  const ofView=['viewProperties','visibleProperties','visibilityProperties']
  function settings(s){
    const found=new Map,seen=new Set([s.model,s.view]),todo=[[s.model,'',0],...ofView.filter(k=>s.view?.[k]).map(k=>[s.view[k],'VIEW.'+k,3])];let left=4000
    while(todo.length&&found.size<400&&left-->0){
      const [o,at,deep]=todo.shift()
      let names;try{names=o.map&&typeof o.length==='number'&&typeof o.get==='function'?[...Array(Math.min(o.length,24)).keys()].map(String):Object.keys(o)}catch{continue}
      for(const k of names.slice(0,240)){
        if(skip.test(k))continue
        const at2=at?at+'.'+k:k;let v;try{v=find(k,o)}catch{continue}
        if(!v||typeof v!=='object'||seen.has(v))continue;seen.add(v)
        if(typeof v.isSettable==='function'&&'value' in v){
          let now;try{if(!v.isSettable())continue;now=v.value}catch{continue}
          if(data(now))found.set(at2,v)
          else if(now&&typeof now.name==='string'&&typeof now.constructor?.enumeration==='object')found.set(at2,v)
          else if(now&&phet.dot?.Vector2&&now instanceof phet.dot.Vector2)found.set(at2,v)
          else if(nth(v)>=0||parts(at2))found.set(at2,v)
          continue
        }
        if(deep<(given.deep||4)&&!(v instanceof Node||ArrayBuffer.isView(v)||phet.scenery?.Node&&v instanceof phet.scenery.Node))todo.push([v,at2,deep+1])
      }
    }
    return found
  }
  // Values that are small things of their own, such as a line through two points: which numbers make them, from labs/fields.json
  const parts=k=>(given.keep||[]).find(x=>x.path===k)?.of
  const isVector=v=>phet.dot?.Vector2&&v instanceof phet.dot.Vector2
  const plain=(p,k)=>{const v=p.value,of=parts(k);return data(v)?v:of&&v?{set:Object.fromEntries(of.filter(n=>Number.isFinite(v[n])).map(n=>[n,v[n]]))}:v&&typeof v.name==='string'&&v.constructor?.enumeration?{pick:v.name}:isVector(v)?{x:v.x,y:v.y}:nth(p)>=0?{nth:nth(p)}:undefined}
  const sort=v=>v&&typeof v==='object'?Object.keys(v)[0]:typeof v
  function made(p,v){
    if(!v||typeof v!=='object')return v
    if('pick' in v)return p.value?.constructor?.enumeration?.getValue(v.pick)
    if('nth' in v)return (p.validValues||p.valueValidator?.validValues)?.[v.nth]
    if('set' in v)return p.value&&Object.assign(Object.create(Object.getPrototypeOf(p.value)),p.value,v.set)
    return p.value?.copy?.().setXY(v.x,v.y)
  }
  function keep(){
    const s=chosen(),put={};if(s)for(const [k,p] of settings(s)){const v=plain(p,k);if(v!==undefined)put[k]=typeof v==='string'?v.slice(0,200):v}
    return {screen:s?screens().indexOf(s):-1,inputs:put}
  }
  // Twice, because one setting may move the limits of another. Says how many took
  function back({screen,inputs}){
    const all=screens();if(Number.isInteger(screen)&&all[screen])sim().selectedScreenProperty.value=all[screen]
    const s=chosen();if(!s)return {asked:0,took:0}
    // Which of several things is chosen comes first: the others may belong to it
    const now=settings(s),asked=Object.entries(inputs||{}).filter(([k])=>now.has(k)).sort((a,b)=>(b[1]?.nth!==undefined)-(a[1]?.nth!==undefined));let took=0
    for(let round=0;round<2;round++){took=0;for(const [k,v] of asked){
      const p=now.get(k);try{
        const was=plain(p,k),to=made(p,v);if(to===undefined||was!==null&&v!==null&&sort(was)!==sort(v))continue
        if(JSON.stringify(was)!==JSON.stringify(v))p.value=to
        took++
      }catch{}
    }}
    return {asked:asked.length,took}
  }
  // The numbers a teacher writes down. Their names, units and places are in labs/fields.json
  const rounded=(v,n)=>Math.abs(v)<1e-15&&n!==undefined?0:v&&(Math.abs(v)>=1e6||Math.abs(v)<10**-(n??2))?+v.toPrecision(3):+v.toFixed(n??2)
  function read(){
    const s=chosen();if(!s)return []
    const at=whole(screens().indexOf(s)),list=(given.fields||[]).filter(f=>f.screen===undefined||[f.screen].flat().includes(at)),out=[]
    for(const f of list){let v;try{if(f.when&&!valueOf(find(f.when,s.model)))continue;v=valueOf(find(f.path,s.model))}catch{}
      if(typeof v==='number')v=v*(f.times??1)+(f.plus||0)
      if(data(v)&&v!==null)out.push({name:f.name,unit:f.unit||'',value:typeof v==='number'?rounded(v,f.digits):String(f.words?.[v]??(typeof v==='boolean'?(v?'có':'không'):v)).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]|<[^>]*>/g,'').slice(0,60)})
    }
    return out
  }
  // The button of the simulation itself where there is one: it also puts back what belongs to the view
  function again(){
    const s=chosen();if(!s){for(const x of screens())x.model.reset?.();return}
    const Button=phet.sceneryPhet?.ResetAllButton;let button
    if(Button){const todo=[s.view];while(todo.length&&!button){const n=todo.pop();if(n instanceof Button)button=n;else if(n?.children)todo.push(...n.children)}}
    if(button?.buttonModel?.fire)button.buttonModel.fire();else if(button?.pdomClick)button.pdomClick();else s.model.reset?.()
  }
  const freeze=on=>{frozen=on;sim().activeProperty.value=!on}
  // The simulation without its bar at the bottom, about as large as it is on the screen
  async function picture(){
    const s=sim(),w=s.display.width,h=Math.round(s.screenBoundsProperty?.value?.maxY||s.display.height),scale=Math.min(2,2400/w,1800/h)
    s.display.updateDisplay()
    const made=document.createElement('canvas');made.width=Math.round(w*scale);made.height=Math.round(h*scale)
    const c=made.getContext('2d'),back=s.display.domElement.style.backgroundColor;c.fillStyle=back||'#fff';c.fillRect(0,0,made.width,made.height)
    // Three-dimensional simulations draw on canvases of their own, under the rest or over it
    const box=s.display.domElement.getBoundingClientRect(),own=[...s.display.domElement.querySelectorAll('canvas')].filter(x=>x.dataset.lab3d||x.getContext&&x.width>50&&isGL(x))
    for(const x of own){const b=x.getBoundingClientRect();if(b.width&&getComputedStyle(x).display!=='none')c.drawImage(x,(b.left-box.left)*scale,(b.top-box.top)*scale,b.width*scale,b.height*scale)}
    c.scale(scale,scale)
    const {CanvasContextWrapper}=phet.scenery,M=phet.dot.Matrix3
    s.rootNode.renderToCanvasSubtree(new CanvasContextWrapper(made,c),M.scaling(scale))
    return {png:made.toDataURL('image/png'),w:made.width,h:made.height}
  }
  const gl=new WeakSet,isGL=c=>gl.has(c),ask=HTMLCanvasElement.prototype.getContext
  // Whether a canvas is a three-dimensional one is only known to whoever asked for its context. Its picture must also
  // still be there when it is copied, which browsers do not promise unless asked
  HTMLCanvasElement.prototype.getContext=function(kind,how){
    if(/^(webgl|experimental-webgl)/.test(kind)){gl.add(this);how={...how,preserveDrawingBuffer:true}}
    return ask.call(this,kind,how)
  }
  // Then PhET's own drawing has to be told as well. It counts on the browser to wipe the canvas before every frame, and does
  // so itself only where it knows that the last one is kept: rabbits, gas particles and photons left a trail of old copies
  // Its code is there once runWebpack has run, and the canvases are made after that
  const begin=phet.chipper.runWebpack
  phet.chipper.runWebpack=()=>{
    const r=begin.call(phet.chipper),Block=phet.scenery?.WebGLBlock?.prototype,draw=Block?.update
    // At every drawing, not when one is made: they are used again for other screens, past anything done at the start
    if(draw)Block.update=function(){this.preserveDrawingBuffer=true;return draw.call(this)}
    return r
  }
  const able={
    state:()=>({screen:chosen()?screens().indexOf(chosen()):-1,frozen}),
    screen:({to})=>{const s=screens()[to];if(s)sim().selectedScreenProperty.value=s},
    pause:()=>freeze(true),resume:()=>freeze(false),reset:again,read,snapshot:keep,restore:back,picture,
    dispose:()=>{freeze(true);try{for(const c of document.querySelectorAll('canvas'))if(isGL(c))(c.getContext('webgl2')||c.getContext('webgl'))?.getExtension('WEBGL_lose_context')?.loseContext()}catch{};setTimeout(()=>port.close(),50)}
  }
  // A canvas that changes its size is empty. The three-dimensional ones are drawn by the simulation's clock, so while that
  // stands still they would stay so: it goes on once, by no time at all
  addEventListener('resize',()=>{if(frozen&&window.THREE)setTimeout(()=>{const s=sim();if(!frozen||!s)return;s.activeProperty.value=true;try{s.stepSimulation(0)}finally{s.activeProperty.value=false}},60)})
  const tell=(kind,what)=>port.postMessage({lab:V,session,kind,...what})
  const say=e=>String(e?.message||e).slice(0,300)
  addEventListener('error',e=>tell('error',{text:say(e.error||e.message)}))
  addEventListener('unhandledrejection',e=>tell('error',{text:say(e.reason)}))
  // Esc that the simulation has no use for gives the keyboard back to the notebook
  addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.defaultPrevented)tell('escape',{})})
  port.onmessage=async({data:q})=>{
    if(!q||q.lab!==V||q.session!==session||!Object.hasOwn(able,q.want))return
    try{tell('answer',{id:q.id,ok:true,data:await able[q.want](q.with||{})??null})}catch(x){tell('answer',{id:q.id,ok:false,text:say(x)})}
  }
  ;(async()=>{
    while(!up())await wait(60)
    const names=screens().map(s=>s.nameProperty?.value||'')
    sim().selectedScreenProperty.lazyLink(()=>tell('screen',{to:chosen()?screens().indexOf(chosen()):-1}))
    tell('ready',{slug,version:phet.chipper.version,screens:names,at:chosen()?screens().indexOf(chosen()):-1,reads:(given.fields||[]).length>0,able:Object.keys(able)})
  })()
})()
