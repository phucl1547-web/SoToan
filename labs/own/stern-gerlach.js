// Atoms with spin ½ through magnets: always one of two beams, however they were turned before
;(()=>{
const {C,num,clamp,next,TAU}=kit,RAD=Math.PI/180,SPEED=2.6
// Way of an atom: s runs from 0 (gun) on; magnet i stands from 1.2+2.4i to 2.6+2.4i
const IN=i=>1.3+2.3*i,LONG=1.15
const chance=(a,b)=>Math.cos((a-b)*RAD/2)**2
const model=v=>({t:0,seed:41,wait:0,atoms:[],n:[[0,0],[0,0],[0,0]],
  fire(v){this.atoms.push([0,v.from==='mix'?+(next(this)*360).toFixed(1):v.from==='up'?0:v.from==='down'?180:90,0,0,0,0])}, // way, spin direction, magnets passed, last result, blocked, height
  step(dt,v){this.t+=dt;if(v.go){this.wait-=dt*v.many;while(this.wait<=0){this.wait+=1;this.fire(v)}}
    const M=v.magnets,ang=[v.a1,v.a2,v.a3],stop=[v.b1,v.b2,v.b3];for(const a of this.atoms){a[0]+=dt*SPEED;const i=a[2];if(i<M&&!a[4]&&a[0]>=IN(i)+.1){const up=next(this)<chance(a[1],ang[i]);a[3]=up?1:-1;a[1]=up?ang[i]:ang[i]+180;a[2]++;this.n[i][up?0:1]++;const s=stop[i];if(i<M-1&&((up&&s==='up')||(!up&&s==='down')))a[4]=1}}
    this.atoms=this.atoms.filter(a=>a[4]?a[0]<IN(a[2]-1)+LONG+.35:a[0]<IN(M-1)+LONG+1.5)},
  // What the rule says for the last magnet, out of the atoms that reach it
  rule(v){const ang=[v.a1,v.a2,v.a3],st=[v.b1,v.b2,v.b3];let dir=v.from==='mix'?null:v.from==='up'?0:v.from==='down'?180:90,ways=[[1,dir]];for(let i=0;i<v.magnets;i++){const o=[];let up=0,all=0;for(const [p,d] of ways){const c=d===null?.5:chance(d,ang[i]);up+=p*c;all+=p;if(!(i<v.magnets-1&&st[i]==='up'))o.push([p*c,ang[i]]);if(!(i<v.magnets-1&&st[i]==='down'))o.push([p*(1-c),ang[i]+180])}if(i===v.magnets-1)return all?up/all:0;ways=o}},
  read(v){const [a,b]=this.n[v.magnets-1],s=a+b;return [['Số nguyên tử tới nam châm cuối',s],['Phần đi lên theo thí nghiệm',s?a/s*100:0,'%'],['Phần đi lên theo công thức cos²(θ/2)',this.rule(v)*100,'%'],['Số nam châm',v.magnets]]}
})
const wipe=m=>{m.n=[[0,0],[0,0],[0,0]];m.atoms=[]},angle=(i,at)=>({k:'a'+i,name:`Góc nam châm ${i}`,min:-180,max:180,step:5,at,unit:'°',digits:0,show:v=>v.magnets>=i}),bar=i=>({k:'b'+i,name:`Sau nam châm ${i}, chặn tia`,at:i===1?'down':'none',of:[['none','Không'],['up','Lên'],['down','Xuống']],show:v=>v.magnets>i})
own({slug:'stern-gerlach',version:'1.0.0',screens:[{name:'Tách chùm nguyên tử',time:true,auto:true,dt:1/60,model,keep:['t','seed','wait','atoms','n'],part:66,
  changed(m,v,k){if(k!=='many'&&k!=='go')wipe(m)},
  controls:[{k:'go',name:'Bắn liên tục',at:true},{k:'many',name:'Số nguyên tử mỗi giây',min:.5,max:30,step:.5,at:5,digits:1},{do:(m,v)=>m.fire(v),name:'Bắn một nguyên tử'},{k:'from',name:'Spin lúc ra khỏi nguồn',at:'mix',of:[['mix','Hỗn loạn'],['up','Lên +z'],['down','Xuống −z'],['side','Ngang +x']],most:4},{k:'magnets',name:'Số nam châm',at:2,of:[[1,'1'],[2,'2'],[3,'3']]},angle(1,0),bar(1),angle(2,60),bar(2),angle(3,0),{k:'b3',name:'',at:'none',of:[['none','Không']],show:()=>false},{do:m=>wipe(m),name:'Đếm lại từ đầu'},{text:(m,v)=>{const [a,b]=m.n[v.magnets-1],s=a+b;return s?`Nam châm cuối: ${a} lên, ${b} xuống (${num(a/s*100,1)} % lên). Công thức cho ${num(m.rule(v)*100,1)} %.`:'Chờ các nguyên tử tới nam châm cuối.'}},{text:'Mỗi lần đo chỉ có hai kết quả. Sau khi đo, spin nằm theo hướng của nam châm đó nên kết quả lần đo trước không còn nữa.'}],
  draw(g,m,v){
    const hb=Math.max(128,g.h*.33),h=g.h-hb,M=v.magnets,L=IN(M-1)+LONG+1.5,k=(g.w-16)/L,X=s=>8+s*k,spread=Math.min(h*.24,58,(h-50)/2-26),mid=clamp(h*.5,spread+72,h-spread-28),ang=[v.a1,v.a2,v.a3],st=[v.b1,v.b2,v.b3]
    // Height on the drawing: apart after each magnet, together again before the next one
    const at=a=>{const i=a[2]-1;if(i<0)return mid;const d=a[0]-IN(i),o=clamp(d/LONG,0,1),last=i===M-1;let y=a[3]*spread*o*o;if(last)y+=a[3]*spread*.6*clamp((d-LONG)/1.4,0,1);else y*=1-clamp((d-LONG-.35)/(2.3-LONG-.4),0,1);return mid-y}
    g.rect(X(0)-6,mid-17,k*.75,34,{fill:C.ink,r:6});g.text('nguồn',X(0)-4,mid+31,{color:C.soft})
    for(let i=0;i<M;i++){const x=X(IN(i)),w=k*LONG,c=x+w/2,H=spread+26;g.rect(x,mid-H,w,2*H,{fill:'#eef2f6',color:C.steel,width:1.5,r:8});g.rect(x,mid-H,w,17,{fill:C.red,alpha:.8,r:[8,8,0,0]});g.rect(x,mid+H-17,w,17,{fill:C.blue,alpha:.8,r:[0,0,8,8]});g.text('N',c,mid-H+9,{align:'center',color:'#fff',halo:null,bold:true});g.text('S',c,mid+H-8,{align:'center',color:'#fff',halo:null,bold:true})
      const r=15,cy=mid-H-24;g.circle(c,cy,r+3,{fill:'#fff',color:C.line,width:1.5});g.arrow(c-Math.sin(ang[i]*RAD)*r*.8,cy+Math.cos(ang[i]*RAD)*r*.8,c+Math.sin(ang[i]*RAD)*r,cy-Math.cos(ang[i]*RAD)*r,{color:C.green,width:3});g.text(`${ang[i]}°`,c+r+7,cy,{bold:true});g.grip('m'+i,c,cy,{name:`Góc nam châm ${i+1}`,value:ang[i]+'°',r:22,by:(a,b)=>{v['a'+(i+1)]=clamp(ang[i]+(a-b)*5,-180,180);wipe(m)},move:(a,b)=>{v['a'+(i+1)]=Math.round(Math.atan2(a-c,cy-b)/RAD/5)*5;wipe(m)}})
      if(i<M-1&&st[i]!=='none'){const y=st[i]==='up'?mid-spread:mid+spread;g.rect(X(IN(i)+LONG+.27),y-15,9,30,{fill:C.ink,r:2})}}
    const xs=X(IN(M-1)+LONG+1.45);g.rect(xs-3,mid-spread*1.6-22,7,spread*3.2+44,{fill:C.steel,r:2})
    for(const a of m.atoms){const x=X(a[0]),y=at(a);g.circle(x,y,6,{fill:'#c9ced2',color:C.soft,width:1});g.arrow(x-Math.sin(a[1]*RAD)*9,y+Math.cos(a[1]*RAD)*9,x+Math.sin(a[1]*RAD)*12,y-Math.cos(a[1]*RAD)*12,{color:C.violet,width:2.2})}
    const [u,d]=m.n[M-1],s=u+d,R=m.rule(v)*100,w=g.w/2;g.bars({box:[8,h+4,w-14,hb-8],range:[0,Math.max(10,u,d)*1.1],title:'Số nguyên tử trên màn',digits:0,items:[{name:'Lên',value:u,color:C.violet},{name:'Xuống',value:d,color:C.teal}]});g.bars({box:[w+6,h+4,w-14,hb-8],range:[0,110],title:'Phần đi lên (%)',digits:1,items:[{name:'Đo được',value:s?u/s*100:0,color:C.violet},{name:'Công thức',value:R,color:C.steel}]})
  }}]})
})()
