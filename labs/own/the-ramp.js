// uses: lib-push
// Pushing a thing along flat ground and up a ramp, with graphs of work and energy
;(()=>{
const {num}=kit,{maker,scene,graph,ctl,changing,keep}=kit.pushing,{C}=kit
const make=maker({flat:4,ramp:8}),model=v=>Object.assign(make(v),{read(v){const e=this.energy(v),f=this.forces(v);return [['Thời gian',this.t,'s'],['Vị trí trên đường',this.s,'m'],['Vận tốc',this.u,'m/s'],['Lực ma sát',f.fr,'N'],['Trọng lực dọc dốc',f.pull,'N'],['Hợp lực dọc đường',f.net,'N'],['Động năng',e.k,'J'],['Thế năng',e.p,'J'],['Nhiệt',e.q,'J'],['Năng lượng toàn phần',e.all,'J'],['Công lực đẩy',this.wa,'J'],['Công trọng lực',this.wg,'J'],['Công ma sát',this.wf,'J']]}})
const bars=(g,m,v,[x,y,w,h])=>{const e=m.energy(v),big=Math.max(500,e.all,Math.abs(m.wa),Math.abs(m.wg),Math.abs(m.wf)),up=10**Math.floor(Math.log10(big)),top=Math.ceil(big/up)*up,neg=Math.max(0,-m.wg,-m.wf,-m.wa),low=neg?-Math.max(neg,top*.15):0,half=w/2-6
  g.bars({box:[x,y,half,h],range:[0,top],title:'Năng lượng',unit:'J',items:[{name:'Động',value:e.k,color:C.blue},{name:'Thế',value:e.p,color:C.orange},{name:'Nhiệt',value:e.q,color:C.teal},{name:'Tổng',value:e.all,color:C.soft}]})
  g.bars({box:[x+half+12,y,half,h],range:[low,top],title:'Công',unit:'J',items:[{name:'Đẩy',value:m.wa,color:C.orange},{name:'Trọng lực',value:m.wg,color:C.violet},{name:'Ma sát',value:m.wf,color:C.red}]})}
const {push,angle,thing,mass,g:planet,arrows}=ctl,mu={...ctl.mu,name:'Hệ số ma sát μ'},from={k:'start',name:'Chỗ đặt vật lúc đầu',min:-3.4,max:7.4,step:.2,at:-2,unit:'m'}
const account={text:(m,v)=>`Năng lượng toàn phần ${num(m.energy(v).all,0)} J = lúc đầu ${num(m.e0,0)} J + công lực đẩy ${num(m.wa,0)} J.`},changed=changing(model)
own({slug:'the-ramp',version:'1.0.0',screens:[
  {name:'Đẩy vật lên dốc',time:true,dt:1/120,model,changed,keep,part:62,
    controls:[push,angle,thing,from,arrows,{k:'parts',name:'Tách trọng lực theo dốc',at:false,show:v=>v.arrows},mu,mass,planet,account],
    draw(g,m,v){const h=Math.max(g.h*.5,g.h-240);scene(g,m,v,[0,0,g.w,h]);bars(g,m,v,[12,h+6,g.w-24,g.h-h-8])}},
  {name:'Đồ thị công và năng lượng',time:true,dt:1/120,model,changed,keep,part:70,
    controls:[push,angle,{k:'show',name:'Đồ thị',at:'both',of:[['both','Năng lượng và công'],['force','Lực dọc đường']]},thing,from,mu,mass,arrows,account],
    draw(g,m,v){const h=Math.min(g.h*.4,230);scene(g,m,v,[0,0,g.w,h]);const y=h+6,r=g.h-y-2
      if(v.show==='force')graph(g,m,[8,y,g.w-16,r],'Lực dọc đường',['push','pull','fr','net'],{unit:'N',least:200})
      else{graph(g,m,[8,y,g.w/2-14,r],'Năng lượng',['k','p','q','all']);graph(g,m,[g.w/2+6,y,g.w/2-14,r],'Công',['wa','wg','wf'])}}}
]})
})()
