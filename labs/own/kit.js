// What the simulations written for Sổ Toán share: a stage to draw on, controls beside it, a clock of equal steps, and the
// talk with the notebook (src/labs/protocol.js). A simulation is one call of own({slug,version,screens}); each screen has
//   name, controls, model(v), draw(g,m,v), and may have time, auto, dt, rate, hop, changed, tap, keys, keep.
// A model knows nothing of the screen: step(dt,v) moves it on, read(v) tells its numbers, and `keep` names what a notebook
// must remember of it. Without a page (the checks run models in Node) own() only hands the description over.
;(()=>{
const V=1
const C={ink:'#192e3c',soft:'#52626d',line:'#b9c6cc',faint:'#e6ecee',paper:'#ffffff',wash:'#f3f7f8',green:'#087664',blue:'#2060cf',orange:'#e0661a',teal:'#009c82',violet:'#8a3fb8',red:'#cf3b30',amber:'#a86c00',sky:'#dcecf6',ground:'#d9cbb0',steel:'#8696a0'}
const S=[C.blue,C.orange,C.teal,C.violet]
const TAU=Math.PI*2,clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t
const up='⁰¹²³⁴⁵⁶⁷⁸⁹'
// Numbers as they are written in Vietnamese schools: a decimal comma, a true minus, powers of ten for the very large and small
function num(x,d=2){
  if(!Number.isFinite(x))return x>0?'∞':x<0?'−∞':'–'
  const a=Math.abs(x);if(a&&(a>=1e6||a<.5*10**-d&&a<1e-3)){const e=Math.floor(Math.log10(a));return num(x/10**e,2)+'·10'+(e<0?'⁻':'')+[...String(Math.abs(e))].map(c=>up[c]).join('')}
  let s=a.toFixed(d);if(d&&s.includes('.'))s=s.replace(/\.?0+$/,'')
  return (x<0&&+s?'−':'')+s.replace('.',',')
}
// The same numbers every time from the same start, so that a notebook can go on where it stopped
const next=m=>{let t=m.seed=(m.seed||1)+0x6D2B79F5|0;t=Math.imul(t^t>>>15,1|t);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
const bell=m=>Math.sqrt(-2*Math.log(1-next(m)))*Math.cos(TAU*next(m))
// One step of Runge–Kutta 4 for y'=f(t,y), y an array
function rk4(f,t,y,h){const add=(a,b,k)=>a.map((q,i)=>q+k*b[i]),a=f(t,y),b=f(t+h/2,add(y,a,h/2)),c=f(t+h/2,add(y,b,h/2)),d=f(t+h,add(y,c,h));return y.map((q,i)=>q+h/6*(a[i]+2*b[i]+2*c[i]+d[i]))}
// A row of numbers against time, at most one each `every` seconds; the oldest go first
const push=(log,row,every=.05,most=1500)=>{const l=log.at(-1);if(l&&row[0]-l[0]<every-1e-9)return;log.push(row);if(log.length>most)log.splice(0,log.length-most)}
const span=(log,cols,least=1,room=.1)=>{let a=0,b=0;for(const r of log)for(const i of cols){if(r[i]<a)a=r[i];if(r[i]>b)b=r[i]}if(b-a<least){b=a<0?b:a+least;if(b-a<least)a=b-least}const p=(b-a)*room;return [a<0?a-p:0,b>0?b+p:0]}
const nice=(range,n)=>{const r=range/Math.max(1,n),p=10**Math.floor(Math.log10(r)),q=r/p;return (q<=1?1:q<=2?2:q<=5?5:10)*p}

// A pen for one picture of the stage. Sizes are CSS pixels whatever the screen
class Pen{
  constructor(c,w,h,at,grip){this.c=c;this.w=w;this.h=h;this.at=at;this.grip=grip||(()=>{});c.lineJoin=c.lineCap='round'}
  font(size=14,bold){this.c.font=`${bold?600:400} ${size}px "Segoe UI",system-ui,sans-serif`}
  wide(s,size,bold){this.font(size,bold);return this.c.measureText(s).width}
  path(pts,{color,width=2,dash,fill,close,alpha}={}){
    const c=this.c;if(pts.length<2)return;c.save();if(alpha!==undefined)c.globalAlpha=alpha
    c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1]);if(close||fill)c.closePath()
    if(fill){c.fillStyle=fill;c.fill()}if(color||!fill){c.strokeStyle=color||C.ink;c.lineWidth=width;if(dash)c.setLineDash(dash);c.stroke()}c.restore()
  }
  line(x1,y1,x2,y2,o){this.path([[x1,y1],[x2,y2]],o)}
  shape(o,make){const c=this.c;c.save();if(o.alpha!==undefined)c.globalAlpha=o.alpha;c.beginPath();make(c);if(o.fill){c.fillStyle=o.fill;c.fill()}if(o.color){c.strokeStyle=o.color;c.lineWidth=o.width??1.5;if(o.dash)c.setLineDash(o.dash);c.stroke()}c.restore()}
  rect(x,y,w,h,o={}){this.shape(o,c=>c.roundRect(x,y,w,h,o.r||0))}
  circle(x,y,r,o={}){this.shape(o,c=>c.arc(x,y,Math.max(0,r),0,TAU))}
  arc(x,y,r,a,b,o={}){this.shape({color:C.ink,...o},c=>c.arc(x,y,r,a,b,o.back))}
  turned(x,y,a,draw){const c=this.c;c.save();c.translate(x,y);c.rotate(a);draw(this);c.restore()}
  within(x,y,w,h,draw){const c=this.c;c.save();c.beginPath();c.rect(x,y,w,h);c.clip();draw(this);c.restore()}
  text(s,x,y,{size=14,color=C.ink,align='left',base='middle',bold,halo=C.paper,max,keep=true}={}){
    const c=this.c;s=String(s);this.font(size,bold);c.textAlign=align;c.textBaseline=base
    const w=Math.min(max||1e9,c.measureText(s).width)
    // Words stay on the stage
    if(keep){const l=align==='center'?x-w/2:align==='right'?x-w:x;x+=l<3?3-l:l+w>this.w-3?this.w-3-l-w:0}
    if(halo){c.save();c.strokeStyle=halo;c.lineWidth=4;c.globalAlpha*=.85;c.strokeText(s,x,y,max);c.restore()}
    c.fillStyle=color;c.fillText(s,x,y,max);return w
  }
  // Lines of words under one another, broken to fit; tells where it ended
  words(s,x,y,w,o={}){const size=o.size||14,line=size*1.35;this.font(size,o.bold);let now='';const put=t=>{this.text(t,x,y,o);y+=line};for(const q of String(s).split(' ')){const t=now?now+' '+q:q;if(now&&this.wide(t,size,o.bold)>w){put(now);now=q}else now=t}if(now)put(now);return y}
  arrow(x1,y1,x2,y2,{color=C.ink,width=4,name,size=14,dash,least=2}={}){
    const l=Math.hypot(x2-x1,y2-y1);if(l<least)return;const u=(x2-x1)/l,v=(y2-y1)/l,h=Math.min(l,6+width*2),k=h*.52
    if(l>h)this.line(x1,y1,x2-u*h*.8,y2-v*h*.8,{color,width,dash})
    this.path([[x2,y2],[x2-u*h-v*k,y2-v*h+u*k],[x2-u*h+v*k,y2-v*h-u*k]],{fill:color})
    if(name)this.text(name,x2+u*10,y2+v*(size*.7+4),{size,color:C.ink,bold:true,align:u>.35?'left':u<-.35?'right':'center'})
  }
  spring(x1,y1,x2,y2,{turns=10,wide=8,color=C.soft,width=2}={}){const l=Math.hypot(x2-x1,y2-y1)||1,u=(x2-x1)/l,v=(y2-y1)/l,e=Math.min(8,l*.12),p=[[x1,y1]];for(let i=0;i<=turns*2;i++){const s=e+(l-2*e)*i/(turns*2),k=i===0||i===turns*2?0:i%2?wide:-wide;p.push([x1+u*s-v*k,y1+v*s+u*k])}p.push([x2,y2]);this.path(p,{color,width})}
  // The names of the lines or bars beside a sample of their colour; tells the height it took
  legend(items,x,y,w){let at=x,row=y;for(const i of items){const l=this.wide(i.name,14)+30;if(at>x&&at+l>x+w){at=x;row+=20}if(i.block)this.rect(at,row-5,12,10,{fill:i.color,r:2});else if(i.dots)this.circle(at+8,row,4.5,{fill:i.color});else this.line(at,row,at+16,row,{color:i.color,width:3,dash:i.dash});this.text(i.name,at+(i.block?17:21),row,{halo:null});at+=l+8}return row+20-y}
  // A graph. lines: {f} a function, or {pts,i}: rows with x first and the value at place i. Tells how to find a place in it
  graph({box:[x,y,w,h],x:[a,b],y:[p,q],xname='',yname='',title,lines=[],marks=[],ticks=true,xticks=ticks,yticks=ticks,legend=lines.filter(l=>l.name).length>1,shade=[],digits,gutter=8}){
    let top=y;if(title){top+=9;this.text(title,x,top,{bold:true,max:w});top+=14}
    if(legend)top+=this.legend(lines.filter(l=>l.name),x,top+8,w)
    if(yname){this.text(yname,x,top+8,{color:C.soft});top+=20}else top+=4
    let n=Math.max(2.2,(h-(top-y)-40)/34),sy;do sy=nice(q-p,n++);while(n<9&&Math.floor(q/sy+1e-9)-Math.ceil(p/sy-1e-9)<2)
    const sx=nice(b-a,w/82),dp=Math.max(0,-Math.floor(Math.log10(sy)+1e-9)),dx=Math.max(0,-Math.floor(Math.log10(sx)+1e-9))
    let left=gutter;const ys=[];if(yticks)for(let k=Math.ceil(p/sy-1e-9)*sy;k<=q+sy*1e-6;k+=sy){const s=num(Math.abs(k)<sy*1e-6?0:k,dp);ys.push([k,s]);left=Math.max(left,this.wide(s,14)+8)}
    const L=x+left,R=x+w-6,T=top+4,B=y+h-(xticks||xname?22:6),X=t=>L+(t-a)/(b-a)*(R-L),Y=t=>B-(t-p)/(q-p)*(B-T)
    this.rect(L,T,R-L,B-T,{fill:C.paper});for(const s of shade)this.rect(X(clamp(s.from,a,b)),T,X(clamp(s.to,a,b))-X(clamp(s.from,a,b)),B-T,{fill:s.color,alpha:s.alpha??.15})
    for(const [k,s] of ys){this.line(L,Y(k),R,Y(k),{color:Math.abs(k)<sy*1e-6?C.line:C.faint,width:1});this.text(s,L-5,Y(k),{align:'right',color:C.soft,halo:null})}
    const end=xname?this.wide(xname,14)+10:0
    if(xticks)for(let k=Math.ceil(a/sx-1e-9)*sx;k<=b+sx*1e-6;k+=sx){this.line(X(k),B,X(k),B+4,{color:C.line,width:1});const s=num(Math.abs(k)<sx*1e-6?0:k,dx);if(X(k)+this.wide(s,14)/2<R-end+4)this.text(s,X(k),B+13,{align:'center',color:C.soft,halo:null})}
    if(xname)this.text(xname,R,B+13,{align:'right',color:C.soft,halo:null})
    this.line(L,B,R,B,{color:C.line,width:1});this.line(L,T,L,B,{color:C.line,width:1})
    this.within(L-3,T-3,R-L+6,B-T+6,()=>{
      for(const l of lines){const pts=[];if(l.f)for(let i=0,n=Math.max(60,Math.min(400,R-L|0));i<=n;i++){const t=a+(b-a)*i/n,u=l.f(t);if(Number.isFinite(u))pts.push([X(t),clamp(Y(u),T-99,B+99)]);else{this.path(pts.splice(0),l)}}
        else{const i=l.i||1,every=Math.max(1,Math.floor(l.pts.length/900));for(let k=0;k<l.pts.length;k+=every){const r=l.pts[k];if(r[0]>=a-(b-a)*.02)pts.push([X(r[0]),clamp(Y(r[i]),T-99,B+99)])}const r=l.pts.at(-1);if(r)pts.push([X(r[0]),clamp(Y(r[i]),T-99,B+99)])}
        if(l.area)this.path([[pts[0]?.[0]??L,Y(clamp(0,p,q))],...pts,[pts.at(-1)?.[0]??L,Y(clamp(0,p,q))]],{fill:l.color,alpha:.14})
        if(l.dots)for(const d of pts)this.circle(d[0],d[1],4.5,{fill:l.color,color:C.paper});else this.path(pts,{color:l.color,width:l.width||2.2,dash:l.dash})
        if(l.end&&pts.length)this.circle(...pts.at(-1),4.5,{fill:l.color,color:C.paper,width:2})
      }
    })
    for(const k of marks){if(k.x!==undefined&&k.y!==undefined){if(k.x>=a&&k.x<=b){this.circle(X(k.x),clamp(Y(k.y),T,B),5.5,{fill:k.color||C.red,color:C.paper,width:2});if(k.name)this.text(k.name,X(k.x)+(X(k.x)>(L+R)/2?-10:10),clamp(Y(k.y)-13,T+8,B-8),{align:X(k.x)>(L+R)/2?'right':'left'})}}
      else if(k.x!==undefined){if(k.x>=a&&k.x<=b){this.line(X(k.x),T,X(k.x),B,{color:k.color||C.soft,width:1.5,dash:[6,4]});if(k.name)this.text(k.name,X(k.x)+(X(k.x)>(L+R)/2?-6:6),T+9+(k.row||0)*18,{align:X(k.x)>(L+R)/2?'right':'left'})}}
      else if(k.y>=p&&k.y<=q){this.line(L,Y(k.y),R,Y(k.y),{color:k.color||C.soft,width:1.5,dash:[6,4]});if(k.name)this.text(k.name,k.left?L+6:R-4,Y(k.y)-10,{align:k.left?'left':'right'})}}
    // Under the pointer: the values at that place
    const at=this.at;if(at&&at[0]>L&&at[0]<R&&at[1]>T&&at[1]<B&&lines.length){const t=a+(at[0]-L)/(R-L)*(b-a),say=[];let xx=t
      for(const l of lines){let u;if(l.f)u=l.f(t);else{let n;for(const r of l.pts)if(!n||Math.abs(r[0]-t)<Math.abs(n[0]-t))n=r;if(!n)continue;u=n[l.i||1];xx=n[0]}if(Number.isFinite(u)&&u>=p-(q-p)*.05&&u<=q+(q-p)*.05){this.circle(X(xx),Y(u),4.5,{fill:l.color,color:C.paper,width:2});say.push([l.name||yname||title||'',u,l.color])}}
      if(say.length){this.line(X(xx),T,X(xx),B,{color:C.soft,width:1});const dig=digits??dp+1,rows=[(xname||'x')+' = '+num(xx,dx+1),...say.map(s=>(s[0]?s[0]+': ':'')+num(s[1],dig))],wide=Math.max(...rows.map(r=>this.wide(r,14)))+16,X0=at[0]+wide+16>R?at[0]-wide-10:at[0]+12,Y0=clamp(at[1]-10,T,Math.max(T,B-rows.length*19-8));this.rect(X0,Y0,wide,rows.length*19+8,{fill:'#fffffff2',color:C.line,r:6});rows.forEach((r,i)=>this.text(r,X0+8,Y0+13+i*19,{halo:null}))}}
    return {X,Y,L,R,T,B,x:t=>a+(t-L)/(R-L)*(b-a),y:t=>p+(B-t)/(B-T)*(q-p)}
  }
  // Upright bars from one zero line, each with its name below and its value at its end
  bars({box:[x,y,w,h],items,range:[p,q],title,unit='',digits=0}){
    let T=y;if(title){this.text(title+(unit?` (${unit})`:''),x,y+9,{bold:true,max:w});T+=24}
    const B=y+h-20,room=w/items.length,wide=Math.min(26,room*.5),lo=p<0?18:0,hi=18,Y=t=>B-lo-(t-p)/(q-p)*(B-T-lo-hi)
    this.line(x,Y(0),x+w,Y(0),{color:C.soft,width:1})
    items.forEach((i,k)=>{const X=x+room*(k+.5),u=clamp(i.value,p,q),a=Y(0),b=Y(u),down=b>a;if(Math.abs(b-a)>.6)this.rect(X-wide/2,Math.min(a,b),wide,Math.abs(b-a),{fill:i.color,r:down?[0,0,4,4]:[4,4,0,0]});this.text(num(i.value,digits),X,down?b+10:b-10,{align:'center'});this.text(i.name,X,y+h-8,{align:'center',color:C.soft,halo:null,max:room-3})})
  }
}
const kit=globalThis.kit={C,S,TAU,clamp,lerp,num,next,bell,rk4,push,span,nice,Pen}
if(typeof document==='undefined'){globalThis.own=spec=>{kit.made=spec};return}

const make=(tag,given={},...kids)=>{const e=document.createElement(tag);for(const [k,v] of Object.entries(given)){if(k==='class')e.className=v;else if(k.startsWith('on'))e[k]=v;else if(v===true)e.setAttribute(k,'');else if(v!==false&&v!==undefined)e.setAttribute(k,v)}e.append(...kids);return e}
const icon=d=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.innerHTML=`<path d="${d}"/>`;return s}
const icons={play:'M7 4.5v15l13-7.5z',stop:'M6.5 5h4v14h-4zM13.5 5h4v14h-4z',hop:'M5 5v14l10-7zM16.5 5h3v14h-3z',again:'M12 5V1.8L6.8 6.3 12 10.6V7.4a5.2 5.2 0 1 1-5.2 5.2H4.4A7.6 7.6 0 1 0 12 5z'}
const css=`*{box-sizing:border-box}html,body{height:100%}body{margin:0;background:#fff!important;color:${C.ink};font:15px/1.35 "Segoe UI",system-ui,sans-serif;overflow:hidden;-webkit-user-select:none;user-select:none}
#lab{height:100%;display:grid;grid-template:auto minmax(0,var(--part,57fr)) auto minmax(0,var(--rest,43fr))/minmax(0,1fr);grid-template-areas:"tabs" "stage" "clock" "panel"}
nav{grid-area:tabs;display:flex;gap:4px;padding:6px 8px 0;overflow-x:auto;scrollbar-width:none;border-bottom:1px solid ${C.faint}}nav button{flex:none;border:0;border-radius:9px 9px 0 0;background:none;padding:0 14px;min-height:40px;color:${C.soft};box-shadow:none}nav button[aria-current=true]{color:${C.green};font-weight:600;box-shadow:inset 0 -3px ${C.green}}
#stage{grid-area:stage;position:relative;min-height:0;overflow:hidden}#stage canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;outline-offset:-3px}
.grip{position:absolute;left:0;top:0;border-radius:50%;touch-action:none;cursor:grab;outline-offset:-2px}.grip:active{cursor:grabbing}
#clock{grid-area:clock;display:flex;gap:6px;padding:6px 8px;border-top:1px solid ${C.faint};flex-wrap:wrap}#clock:empty{display:none}
#panel{grid-area:panel;overflow-y:auto;background:${C.wash};border-top:1px solid ${C.line};padding:10px 12px 14px;display:grid;grid-template-columns:repeat(auto-fit,minmax(178px,1fr));gap:8px 16px;align-content:start;align-items:center;scrollbar-width:thin}
#panel>[hidden]{display:none}h3{grid-column:1/-1;margin:4px 0 0;font-size:15px;font-weight:600}p{grid-column:1/-1;margin:0;font-size:15px;white-space:pre-line}
button,select{font:inherit;color:inherit;min-height:40px;border:1px solid ${C.line};border-radius:9px;background:#fff;padding:0 12px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:7px}button:hover:not(:disabled),select:hover{border-color:${C.green}}button:disabled{opacity:.45;cursor:default}button.main{background:${C.green};border-color:${C.green};color:#fff}button[aria-pressed=true]{background:#dff1ec;border-color:${C.green};color:#065a4c}button.held{background:${C.green};color:#fff}
svg{width:18px;height:18px;fill:currentColor;flex:none}:focus-visible{outline:3px solid #2f7de1;outline-offset:1px}
.slide{display:block}.slide span{display:flex;justify-content:space-between;gap:8px}.slide output{font-weight:600;white-space:nowrap}input{font:inherit}input[type=range]{width:100%;height:40px;margin:-4px 0;accent-color:${C.green};cursor:pointer;touch-action:pan-y}
.tick{display:flex;align-items:center;gap:9px;min-height:40px;cursor:pointer}input[type=checkbox]{width:21px;height:21px;accent-color:${C.green};flex:none;margin:0}
fieldset{border:0;margin:0;padding:0;min-width:0}legend{padding:0 0 3px}.seg{display:flex;flex-wrap:wrap;gap:4px}.seg label{position:relative;flex:1 1 auto;display:flex}.seg input{position:absolute;inset:0;opacity:0;margin:0;width:100%;height:100%;cursor:pointer}.seg span{flex:1;display:flex;align-items:center;justify-content:center;text-align:center;min-height:40px;padding:2px 10px;border:1px solid ${C.line};border-radius:9px;background:#fff}.seg input:checked+span{background:#dff1ec;border-color:${C.green};color:#065a4c;font-weight:600}.seg input:focus-visible+span{outline:3px solid #2f7de1;outline-offset:1px}
label.pick{display:block}label.pick select{width:100%;margin-top:3px;justify-content:flex-start}.full{grid-column:1/-1}
@media (min-width:700px){#lab{grid-template:auto minmax(0,1fr) auto/minmax(0,1fr) 290px;grid-template-areas:"tabs tabs" "stage panel" "clock panel"}#panel{border-top:0;border-left:1px solid ${C.line};grid-template-columns:minmax(0,1fr);gap:9px}}
@media (min-width:700px) and (max-width:860px){#lab{grid-template-columns:minmax(0,1fr) 250px}}`

globalThis.own=spec=>{
  const line=window.labLine;delete window.labLine
  const tell=(kind,what)=>line?.port.postMessage({lab:V,session:line.session,kind,...what}),say=e=>String(e?.message||e).slice(0,300)
  addEventListener('error',e=>tell('error',{text:say(e.error||e.message)}));addEventListener('unhandledrejection',e=>tell('error',{text:say(e.reason)}))
  addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.defaultPrevented)tell('escape',{})})
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches
  document.head.append(make('style',{},css))
  const nav=make('nav',{'aria-label':'Màn'}),canvas=make('canvas',{role:'img'}),grips=make('div'),stage=make('div',{id:'stage'},canvas,grips),bar=make('div',{id:'clock',role:'group','aria-label':'Thời gian'}),panel=make('div',{id:'panel',role:'group','aria-label':'Điều khiển'})
  document.body.append(make('div',{id:'lab'},nav,stage,bar,panel))
  const all=spec.screens.map(s=>({s,v:null,m:null,run:false,slow:false}))
  const first=s=>{const v={};for(const c of s.controls)if(c.k)v[c.k]=c.at;return v}
  const begin=a=>{a.v=first(a.s);a.m=a.s.model?a.s.model(a.v):{};a.run=!!a.s.auto&&!calm;a.slow=false}
  all.forEach(begin)
  let at=0,now=all[0],frozen=false,over=false,parts=[],drawn=0,last=0,left=0,pointer=null,held=new Map
  const see=()=>{if(!drawn&&!over)drawn=requestAnimationFrame(frame)}
  // ---- Time: equal steps, however often the screen is drawn
  function frame(t){
    drawn=0;const {s,m,v}=now
    if(s.time&&now.run&&!frozen){const dt=s.dt||1/60;left+=Math.min(.1,last?(t-last)/1000:0)*(s.rate||1)*(now.slow?.25:1);last=t;let n=0;while(left>=dt&&n<400){left-=dt;n++;if(m.step(dt,v)===false){now.run=false;left=0;break}}if(n)live();if(!now.run)clock();see()}else last=0
    paint()
  }
  function advance(sec){const {s,m,v}=now,dt=s.dt||1/60;for(let i=Math.round(sec/dt);i>0;i--)if(m.step(dt,v)===false)break;live();see()}
  // ---- Drawing
  const size=()=>[Math.max(60,stage.clientWidth),Math.max(60,stage.clientHeight)]
  function paint(){
    const [w,h]=size(),d=Math.min(3,devicePixelRatio||1);if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
    const c=canvas.getContext('2d');c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);const seen=new Set
    now.s.draw(new Pen(c,w,h,pointer,(id,x,y,o)=>{seen.add(id);grip(id,x,y,o,seen.size)}),now.m,now.v)
    for(const [id,e] of held)if(!seen.has(id)&&!e.busy){e.remove();held.delete(id)}
  }
  // A place on the stage that can be taken hold of, by hand or with the arrow keys. The simulation draws it; this only feels
  function grip(id,x,y,{name,r=24,move,by,value,axis,tap},z){
    let e=held.get(id)
    if(!e){e=make('div',{class:'grip',tabindex:'0',role:'slider'});held.set(id,e);grips.append(e)
      e.onpointerdown=p=>{if(p.button)return;p.preventDefault();e.setPointerCapture(p.pointerId);const b=stage.getBoundingClientRect();e.busy=[p.clientX-b.left-e.x,p.clientY-b.top-e.y];e.focus({preventScroll:true});if(e.o.tap){e.o.tap();after()}}
      e.onpointermove=p=>{if(!e.busy||!e.o.move)return;const b=stage.getBoundingClientRect();e.o.move(p.clientX-b.left-e.busy[0],p.clientY-b.top-e.busy[1]);after()}
      e.onpointerup=e.onpointercancel=()=>{e.busy=null;see()}
      e.onkeydown=k=>{if(e.o.tap&&(k.key==='Enter'||k.key===' ')){k.preventDefault();e.o.tap();after();return}const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[k.key];if(!d)return;k.preventDefault();const f=k.shiftKey?5:1;if(e.o.by)e.o.by(d[0]*f,d[1]*f);else e.o.move?.(e.x+d[0]*6*f,e.y+d[1]*6*f);after()}}
    e.o={move,by,tap};if(tap&&!move&&!by)e.setAttribute('role','button');e.x=x;e.y=y;e.setAttribute('aria-label',name);e.setAttribute('aria-valuetext',value??`${Math.round(x)}, ${Math.round(y)}`);e.setAttribute('aria-valuenow',Math.round(axis==='y'?y:x))
    const to=`translate(${x-r}px,${y-r}px)`;if(e.style.transform!==to)e.style.transform=to;e.style.zIndex=z;e.style.width=e.style.height=2*r+'px'
  }
  const after=()=>{sync();see()}
  stage.onpointermove=e=>{if(e.pointerType==='touch'&&!e.isPrimary)return;const b=stage.getBoundingClientRect();pointer=[e.clientX-b.left,e.clientY-b.top];see()}
  stage.onpointerleave=()=>{pointer=null;see()}
  canvas.onpointerdown=e=>{const b=stage.getBoundingClientRect();pointer=[e.clientX-b.left,e.clientY-b.top];if(now.s.keys)canvas.focus();now.s.tap?.(now.m,now.v,...pointer);after()}
  const key=(e,down)=>{if(!now.s.keys||e.target.closest?.('input,select,button,.grip')&&e.target!==canvas)return;if(now.s.keys(now.m,now.v,e.key,down)){e.preventDefault();if(down&&!now.run&&now.s.time){now.run=true;clock()}after()}}
  addEventListener('keydown',e=>key(e,true));addEventListener('keyup',e=>key(e,false))
  // ---- Controls
  const changed=k=>{now.s.changed?.(now.m,now.v,k,now);after()}
  const within=c=>c.show?c.show(now.v,now.m)!==false:true
  const told=(c,x)=>c.of?String(c.of.find(o=>o[0]===x)?.[1]??x):c.max!==undefined?(c.fmt?c.fmt(x):num(x,c.digits??2)+(c.unit?(c.unit==='°'||c.unit==='%'?'':' ')+c.unit:'')):x?'có':'không'
  function widget(c){
    const a=now
    if(c.title)return {e:make('h3',{},c.title)}
    if(c.text){const e=make('p');return {e,sync(){const t=typeof c.text==='function'?c.text(a.m,a.v):c.text;if(e.textContent!==t)e.textContent=t}}}
    if(c.do){const e=make('button',{type:'button',class:c.main?'main':'',onclick(){c.do(a.m,a.v,a);after();clock()}},c.name);return {e,sync(){if(c.off)e.disabled=!!c.off(a.m,a.v);if(c.on)e.setAttribute('aria-pressed',!!c.on(a.m,a.v))}}}
    if(c.hold){const e=make('button',{type:'button'},c.name),set=on=>{e.classList.toggle('held',on);a.m[c.hold]=on;if(on&&a.s.time&&!a.run){a.run=true;clock()}see()};e.style.touchAction='none';e.onpointerdown=p=>{e.setPointerCapture(p.pointerId);set(true)};e.onpointerup=e.onpointercancel=e.onblur=()=>set(false);e.onkeydown=k=>{if(k.key===' '||k.key==='Enter'){k.preventDefault();set(true)}};e.onkeyup=k=>{if(k.key===' '||k.key==='Enter')set(false)};return {e}}
    if(c.max!==undefined){const L=c.log,f=x=>L?Math.log10(x):x,g=x=>L?+(10**x).toPrecision(3):x,o=make('output'),r=make('input',{type:'range',min:f(c.min),max:f(c.max),step:L?(f(c.max)-f(c.min))/200:c.step||(c.max-c.min)/100,'aria-label':c.name,oninput(){a.v[c.k]=g(+r.value);changed(c.k)}}),e=make('div',{class:'slide'},make('span',{},make('span',{},c.name),o),r);return {e,sync(){const x=a.v[c.k];if(Math.abs(+r.value-f(x))>1e-9)r.value=f(x);const t=told(c,x);if(o.textContent!==t){o.textContent=t;r.setAttribute('aria-valuetext',t)}}}}
    if(c.of&&(c.of.length>(c.most||4))){const e=make('select',{onchange(){a.v[c.k]=c.of[e.selectedIndex][0];changed(c.k)}},...c.of.map(o=>make('option',{},o[1])));return {e:make('label',{class:'pick'},c.name,e),sync(){e.selectedIndex=c.of.findIndex(o=>o[0]===a.v[c.k])}}}
    if(c.of){const id='r'+Math.random().toString(36).slice(2),rs=c.of.map(o=>make('input',{type:'radio',name:id,'aria-label':o[1],onchange(){a.v[c.k]=o[0];changed(c.k)}}));return {e:make('fieldset',{class:c.full===false?'':'full'},make('legend',{},c.name),make('div',{class:'seg'},...rs.map((r,i)=>make('label',{},r,make('span',{},c.of[i][1]))))),sync(){rs.forEach((r,i)=>r.checked=c.of[i][0]===a.v[c.k])}}}
    const i=make('input',{type:'checkbox',onchange(){a.v[c.k]=i.checked;changed(c.k)}});return {e:make('label',{class:'tick'},i,make('span',{},c.name)),sync(){i.checked=!!a.v[c.k]}}
  }
  function sync(){for(const p of parts){p.e.hidden=!within(p.c);if(!p.e.hidden)p.sync?.()}canvas.setAttribute('aria-label',now.s.name+'. '+read().map(r=>`${r.name}: ${typeof r.value==='number'?num(r.value):r.value} ${r.unit}`).join('; ').slice(0,900))}
  // While time runs only the words that follow the model are renewed, some times a second
  let lately=0;function live(){const t=performance.now();if(t-lately<120)return;lately=t;for(const p of parts)if(p.c.text||p.c.off||p.c.on||p.c.follows){p.e.hidden=!within(p.c);if(!p.e.hidden)p.sync?.()}else if(p.c.show)p.e.hidden=!within(p.c)}
  function clock(){
    const s=now.s;bar.replaceChildren();if(!s.time)return
    bar.append(make('button',{type:'button',class:'main','data-do':'run',onclick(){now.run=!now.run;if(now.run&&s.restart?.(now.m,now.v))now.m=s.model(now.v);last=0;clock();after();bar.querySelector('[data-do=run]').focus()}},icon(now.run?icons.stop:icons.play),now.run?'Dừng':s.go||'Chạy'),
      make('button',{type:'button',title:'Đi một bước ngắn',disabled:now.run,onclick(){advance(s.hop||.1);sync()}},icon(icons.hop),'Bước'),
      make('button',{type:'button',title:'Làm lại từ đầu, giữ các lựa chọn',onclick(){now.m=s.model(now.v);now.run=false;left=0;clock();after()}},icon(icons.again),'Từ đầu'))
    if(s.slowly!==false)bar.append(make('button',{type:'button','aria-pressed':String(now.slow),onclick(e){now.slow=!now.slow;e.currentTarget.setAttribute('aria-pressed',now.slow)}},'Chậm'))
  }
  function show(to){
    at=to;now=all[to];left=last=0;for(const e of held.values())e.remove();held.clear();if(now.s.keys)canvas.tabIndex=0;else canvas.removeAttribute('tabindex')
    const part=now.s.part||57;document.getElementById('lab').style.setProperty('--part',part+'fr');document.getElementById('lab').style.setProperty('--rest',100-part+'fr')
    nav.replaceChildren(...(all.length>1?all.map((a,i)=>make('button',{type:'button','aria-current':String(i===to),onclick(){show(i);tell('screen',{to:i});nav.children[i].focus()}},a.s.name)):[]));nav.hidden=all.length<2;nav.style.display=all.length<2?'none':''
    parts=now.s.controls.map(c=>({...widget(c),c}));panel.replaceChildren(...parts.map(p=>{if(p.c.full)p.e.classList.add('full');return p.e}));panel.scrollTop=0;clock();sync();see()
  }
  // ---- What the notebook may ask
  const round=x=>typeof x==='number'?+x.toPrecision(6):x
  function read(){const out=[];for(const r of now.m.read?.(now.v)||[])out.push({name:r[0],unit:r[2]||'',value:typeof r[1]==='number'&&Number.isFinite(r[1])?+r[1].toPrecision(4):String(r[1])});for(const c of now.s.controls)if(c.k&&c.name&&within(c)&&(c.max!==undefined||c.of)&&c.read!==false)out.push({name:c.name,unit:c.max!==undefined&&!c.fmt?c.unit||'':'',value:c.max!==undefined&&!c.fmt?+now.v[c.k].toPrecision(4):told(c,now.v[c.k])});return out.slice(0,24).map(r=>({...r,name:r.name.slice(0,60),value:typeof r.value==='string'?r.value.slice(0,60):r.value}))}
  function snapshot(){
    const inputs={run:now.run};for(const c of now.s.controls)if(c.k)inputs['v.'+c.k]=round(now.v[c.k])
    for(const k of now.s.keep||[]){if(now.m[k]===undefined)continue;const text=x=>JSON.stringify(x,(_,x)=>round(x));let x=now.m[k],t=text(x);while(t.length>11e3&&x.length>8){x=x.filter((_,i)=>i%2===0||i===x.length-1);t=text(x)}for(let i=0;i*200<t.length&&i<60;i++)inputs[`m.${k}.${i}`]=t.slice(i*200,i*200+200)}
    return {screen:at,inputs}
  }
  function restore({screen=0,inputs={}}={}){
    const a=all[screen];if(!a)return {asked:0,took:0};begin(a);let asked=0,took=0;const kept={}
    for(const [k,x] of Object.entries(inputs||{})){asked++
      if(k==='run'){a.run=!!x&&!!a.s.time;took++}
      else if(k.startsWith('v.')){const c=a.s.controls.find(c=>c.k===k.slice(2));if(!c||typeof x!==typeof c.at)continue;if(c.max!==undefined&&!(x>=c.min-1e-9&&x<=c.max+1e-9))continue;if(c.of&&!c.of.some(o=>o[0]===x))continue;a.v[c.k]=x;took++}
      else{const q=k.match(/^m\.(\w+)\.(\d+)$/);if(q&&a.s.keep?.includes(q[1])&&typeof x==='string'){(kept[q[1]]??=[])[+q[2]]=x;took++}}}
    a.m=a.s.model?a.s.model(a.v):{};for(const k in kept)try{const x=JSON.parse(kept[k].join(''));if(typeof x===typeof a.m[k]||a.m[k]===undefined)a.m[k]=x}catch{took--}
    a.m.back?.(a.v);show(screen);return {asked,took}
  }
  // The stage on its own, larger than on the screen, with the chosen values written under it
  function picture(){
    const [w,h]=size(),probe=new Pen(document.createElement('canvas').getContext('2d'),w,h),said=now.s.controls.filter(c=>c.k&&c.name&&within(c)&&(c.max!==undefined||c.of)).map(c=>`${c.name}: ${told(c,now.v[c.k])}`),rows=[];let row=''
    for(const t of said){const u=row?row+'   ·   '+t:t;if(row&&probe.wide(u,14)>w-20){rows.push(row);row=t}else row=u}if(row)rows.push(row)
    const foot=rows.length?rows.length*20+12:0,k=Math.min(2,2400/w,1800/(h+foot)),made=document.createElement('canvas');made.width=Math.floor(w*k);made.height=Math.floor((h+foot)*k)
    const c=made.getContext('2d');c.scale(k,k);c.fillStyle='#fff';c.fillRect(0,0,w,h+foot);const g=new Pen(c,w,h);c.save();c.beginPath();c.rect(0,0,w,h);c.clip();now.s.draw(g,now.m,now.v);c.restore()
    if(foot){g.h=h+foot;g.line(8,h+4,w-8,h+4,{color:C.faint,width:1});rows.forEach((r,i)=>g.text(r,10,h+18+i*20,{color:C.soft,halo:null}))}
    return {png:made.toDataURL('image/png'),w:made.width,h:made.height}
  }
  const able={state:()=>({screen:at,frozen}),screen:({to})=>{if(all[to]&&to!==at)show(to)},pause:()=>{frozen=true},resume:()=>{frozen=false;last=0;see()},reset:()=>{begin(now);show(at)},read,snapshot,restore,picture,dispose:()=>{over=frozen=true;cancelAnimationFrame(drawn)}}
  new ResizeObserver(see).observe(stage)
  if(line)line.port.onmessage=async({data:q})=>{
    if(!q||q.lab!==V||q.session!==line.session||!Object.hasOwn(able,q.want))return
    try{tell('answer',{id:q.id,ok:true,data:await able[q.want](q.with||{})??null})}catch(x){tell('answer',{id:q.id,ok:false,text:say(x)})}
  }
  show(0);tell('ready',{slug:spec.slug,version:spec.version||'1.0.0',screens:all.map(a=>a.s.name),at,reads:true,able:Object.keys(able)})
}
})()
