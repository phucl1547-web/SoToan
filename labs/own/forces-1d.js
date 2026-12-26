// uses: lib-push
// Forces along one line, the forces on the thing, and graphs of force, acceleration, velocity and position together
;(()=>{
const {maker,scene,body,graph,ctl,changing,keep}=kit.pushing
const model=v=>Object.assign(maker({flat:10,ramp:10})(v),{read(v){const f=this.forces(v);return [['Thời gian',this.t,'s'],['Vị trí',this.s,'m'],['Vận tốc',this.u,'m/s'],['Gia tốc',f.net/v.mass,'m/s²'],['Lực ma sát',f.fr,'N'],['Hợp lực',f.net,'N'],['Phản lực N',f.N,'N']]}})
const which=[['f','Lực'],['a','Gia tốc'],['v','Vận tốc'],['x','Vị trí']]
own({slug:'forces-1d',version:'1.0.0',screens:[{name:'Lực trên một trục',time:true,dt:1/120,model,changed:changing(model),keep,part:70,
  controls:[ctl.push,ctl.thing,{title:'Đồ thị theo thời gian'},...which.map(([k,n])=>({k:'g'+k,name:n,at:true})),{k:'body',name:'Hình các lực lên vật',at:true},ctl.mus,ctl.mu,ctl.mass,{...ctl.g,of:[[9.8,'Trái Đất'],[1.6,'Mặt Trăng'],[24.8,'Sao Mộc'],[0,'Không trọng lực']]},{k:'start',name:'Chỗ đặt vật lúc đầu',min:-9.4,max:9.4,step:.2,at:-5,unit:'m'},ctl.walls,ctl.arrows],
  draw(g,m,v){
    const list=which.filter(([k])=>v['g'+k]),side=v.body?Math.min(170,g.w*.32):0,h=list.length?Math.min(g.h*.36,210):g.h;scene(g,m,v,[0,0,g.w-side,h]);if(side)body(g,m,v,[g.w-side+2,4,side-6,h-8])
    const cols=list.length<2?1:2,rows=Math.ceil(list.length/cols),y=h+4,w=(g.w-12)/cols,r=(g.h-y-2)/Math.max(1,rows),what={f:['Lực','N',200,0],a:['Gia tốc','m/s²',2,2],v:['Vận tốc','m/s',2,2],x:['Vị trí','m',4,2]}
    list.forEach(([k],i)=>{const [t,unit,least,digits]=what[k],box=[8+w*(i%cols),y+r*Math.floor(i/cols),w-8,r-2];graph(g,m,box,t,k==='f'?['push','fr','net']:[k],{unit,least,digits,lone:k!=='f'})})
  }}]})
})()
