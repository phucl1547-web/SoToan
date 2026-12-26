// A ball is led through a maze by its place, its velocity or its acceleration. Knocks against the walls are counted
;(()=>{
const {C,num,clamp,push}=kit,W=20,H=12,R=.38
// Walls as x, y, width, height; from the start S to the goal
const mazes=[
  {name:'Tập',s:[2,6],goal:[16.4,4.6,2.8,2.8],walls:[]},
  {name:'Mức 1',s:[2,10],goal:[16.8,.8,2.4,2.4],walls:[[6,4,.6,8],[12,0,.6,8]]},
  {name:'Mức 2',s:[1.6,10.4],goal:[9,5,2.2,2.2],walls:[[3.4,3,.6,9],[3.4,3,13,.6],[16.4,3,.6,6.2],[7,8.8,10,.6],[7,5.6,.6,3.8]]},
  {name:'Mức 3',s:[1.4,1.4],goal:[17.2,9.4,2,2],walls:[[2.8,0,.6,8.6],[5.8,3.2,.6,8.8],[8.8,0,.6,8.6],[11.8,3.2,.6,8.8],[14.8,0,.6,8.6],[14.8,8,3,.6]]}
]
const drives={x:['Vị trí',1],v:['Vận tốc',1],a:['Gia tốc',1]}
const model=v=>{const M=mazes[v.level];return {t:0,x:M.s[0],y:M.s[1],u:0,w:0,px:0,py:0,hits:0,touch:false,state:0,best:null,log:[],flash:0,
  step(dt,v){
    if(this.state)return false;const M=mazes[v.level]
    if(v.drive==='x'){const k=46,d=2*Math.sqrt(k),tx=(this.px+1)/2*W,ty=(this.py+1)/2*H;if(!this.moved){this.moved=true}this.u+=(k*(tx-this.x)-d*this.u)*dt;this.w+=(k*(ty-this.y)-d*this.w)*dt;const s=Math.hypot(this.u,this.w);if(s>9){this.u*=9/s;this.w*=9/s}}
    else if(v.drive==='v'){this.u=this.px*7;this.w=this.py*7}else{this.u+=this.px*7*dt;this.w+=this.py*7*dt}
    this.x+=this.u*dt;this.y+=this.w*dt;this.t+=dt;this.flash=Math.max(0,this.flash-dt)
    let met=0;const knock=(nx,ny,deep)=>{this.x+=nx*deep;this.y+=ny*deep;const n=this.u*nx+this.w*ny;if(n<0){const k=v.drive==='a'?1.6:1;this.u-=k*n*nx;this.w-=k*n*ny}met=Math.max(met,-n)}
    for(const [x,y,w,h] of M.walls){const cx=clamp(this.x,x,x+w),cy=clamp(this.y,y,y+h),dx=this.x-cx,dy=this.y-cy,d=Math.hypot(dx,dy);if(d<R){if(d>1e-9)knock(dx/d,dy/d,R-d);else knock(-Math.sign(this.u||1),0,R)}}
    if(this.x<R)knock(1,0,R-this.x);if(this.x>W-R)knock(-1,0,this.x-W+R);if(this.y<R)knock(0,1,R-this.y);if(this.y>H-R)knock(0,-1,this.y-H+R)
    // Staying against a wall is one knock, not many
    if(met>.05){if(!this.touch){this.hits++;this.flash=.35}this.touch=true;this.rest=0}else if(this.touch&&(this.rest=(this.rest||0)+dt)>.15)this.touch=false
    push(this.log,[this.t,this.x,this.y],.05,1200)
    const [gx,gy,gw,gh]=M.goal;if(this.x>gx&&this.x<gx+gw&&this.y>gy&&this.y<gy+gh){this.state=1;return false}
  },
  back(){},read(v){return [['Mức',mazes[v.level].name],['Thời gian',this.t,'s'],['Số lần chạm tường',this.hits],['Kết quả',this.state?'tới đích':'đang đi']]}}}
const set=(m,v,x,y)=>{const n=Math.hypot(x,y);if(v.drive!=='x'&&n>1){x/=n;y/=n}m.px=clamp(x,-1,1);m.py=clamp(y,-1,1);if(v.drive!=='x'&&n<.09)m.px=m.py=0}
const again=(m,v,k,a)=>{a.m=model(v);a.run=false;if(v.drive==='x'){const s=mazes[v.level].s;a.m.px=s[0]/W*2-1;a.m.py=s[1]/H*2-1}}
own({slug:'maze-game',version:'1.0.0',screens:[{name:'Mê lộ',time:true,dt:1/120,slowly:false,model:v=>{const a={};again(null,v,'',a);return a.m},part:68,keep:['t','x','y','u','w','px','py','hits','state','log'],
  changed(m,v,k,a){if(k!=='way')again(m,v,k,a)},
  controls:[{k:'level',name:'Mức chơi',at:1,of:mazes.map((m,i)=>[i,m.name])},{k:'drive',name:'Điều khiển bằng',at:'v',of:Object.entries(drives).map(([k,d])=>[k,d[0]])},{k:'way',name:'Hiện đường đã đi',at:true},{do(m,v,a){again(m,v,'',a)},name:'Đặt lại mức này'},{do(m,v,a){v.level=(v.level+1)%mazes.length;again(m,v,'',a)},name:'Mức tiếp theo',main:true,off:m=>!m.state},{text:'Nhấn Chạy, rồi kéo nút tròn trong bảng điều khiển ở dưới mê lộ. Bấm phím mũi tên cũng được khi đã chọn nút đó.'}],
  draw(g,m,v){
    const M=mazes[v.level],beside=g.w>g.h*1.55,pad=beside?Math.min(190,g.w*.28):clamp(g.h*.34,96,170),k=beside?Math.min((g.w-pad-28)/W,(g.h-44)/H):Math.min((g.w-16)/W,(g.h-pad-46)/H),X0=beside?8:(g.w-W*k)/2,Y0=34,X=x=>X0+x*k,Y=y=>Y0+y*k
    g.text(`${M.name} · ${num(m.t,1)} s · chạm tường ${m.hits} lần`,X0+2,17,{bold:true})
    g.rect(X(0),Y(0),W*k,H*k,{fill:m.flash?'#fdeae6':'#f7fafb',color:m.flash?C.red:C.ink,width:3});const [a,b,c,d]=M.goal;g.rect(X(a),Y(b),c*k,d*k,{fill:'#cfeadf',color:C.green,width:2,r:6});g.text('Đích',X(a+c/2),Y(b+d/2),{align:'center',bold:true,halo:null})
    g.circle(X(M.s[0]),Y(M.s[1]),k*.75,{color:C.steel,dash:[4,4]});for(const [x,y,w,h] of M.walls)g.rect(X(x),Y(y),w*k,h*k,{fill:'#5a6d78',r:2});if(v.way)g.path(m.log.map(r=>[X(r[1]),Y(r[2])]),{color:C.blue,width:2,alpha:.45})
    const p=[X(m.x),Y(m.y)];if(v.drive!=='x'&&(m.px||m.py))g.arrow(...p,p[0]+m.px*k*3,p[1]+m.py*k*3,{color:v.drive==='v'?C.green:C.violet,width:4});g.circle(...p,Math.max(5,R*k),{fill:C.red,color:'#7f150e',width:1.5})
    // The pad: the round knob is the place, the velocity or the acceleration
    const cx=beside?g.w-pad/2-6:g.w/2,cy=beside?Y0+H*k/2:g.h-pad/2-2,rx=v.drive==='x'?Math.min(pad*.8,beside?pad*.46:pad*.8):pad/2-8,ry=v.drive==='x'?rx*H/W:pad/2-8;if(v.drive==='x')g.rect(cx-rx,cy-ry,2*rx,2*ry,{fill:'#edf4f6',color:C.line,r:6});else{g.circle(cx,cy,rx,{fill:'#edf4f6',color:C.line});g.line(cx-rx,cy,cx+rx,cy,{color:C.line,width:1});g.line(cx,cy-rx,cx,cy+rx,{color:C.line,width:1})}
    const q=[cx+m.px*rx,cy+m.py*ry];if(v.drive!=='x')g.line(cx,cy,...q,{color:C.orange,width:4});g.circle(...q,12,{fill:C.orange,color:C.paper,width:3});g.text(drives[v.drive][0],beside?cx:cx-rx-12,beside?cy-ry-16:cy,{align:beside?'center':'right'});if(v.drive!=='x'&&!beside)g.text('Thả ở giữa để '+(v.drive==='v'?'dừng':'thôi tăng tốc'),cx+rx+12,cy,{color:C.soft,max:g.w-cx-rx-16})
    g.grip('knob',...q,{name:'Bảng điều khiển '+drives[v.drive][0].toLowerCase(),value:`${num(m.px)}; ${num(-m.py)}`,r:26,by:(x,y)=>set(m,v,m.px+x*.1,m.py+y*.1),move:(x,y)=>set(m,v,(x-cx)/rx,(y-cy)/ry)})
    if(m.state){g.rect(g.w/2-130,Y(H/2)-24,260,48,{fill:C.green,r:10,alpha:.95});g.text(m.hits?`Tới đích, chạm tường ${m.hits} lần`:'Tới đích mà không chạm tường!',g.w/2,Y(H/2),{align:'center',bold:true,color:'#fff',halo:null})}
  }}]})
})()
