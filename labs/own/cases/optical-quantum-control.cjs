// Plan: shape of the summed pulse against the goal, in time
module.exports={
  models(spec,t,kit,at){
    for(let g=0;g<6;g++){const a=at(0,{goal:g}),n0=a.m.near(a.v),h=spec.screens[0].controls.find(c=>c.name==='Gợi ý một cột');let n=0;while(!h.off(a.m,a.v)&&n++<20)h.do(a.m,a.v,a.a);t.near(`goal ${g+1}: the hints lead to the goal`,a.m.near(a.v),1,.002);t.ok(`goal ${g+1} is not met at the start`,n0<.96,n0);a.run(5);t.ok(`goal ${g+1}: the molecule breaks`,a.m.broke>0)}
    const b=at(0,{goal:0});b.run(6);t.ok('a pulse that does not match breaks nothing',b.m.broke===0);b.m.amp=b.m.amp.map(()=>0);t.near('no light, no likeness',b.m.near(b.v),0,0,1e-9)
  },
  async pages(d,t){await d.setup(0,{});for(let i=0;i<8;i++)await d.press('Gợi ý một cột');await d.rest(2600);const r=(await d.ask('read')).find(x=>x.name==='Độ giống xung mục tiêu').value;t.ok('hints by the button reach the goal',r>99,r)},
  looks:[{screen:0,inputs:{'v.goal':3,'m.amp.0':'[0.6,0.8,1,0.7,1,0.7,0.4]'},run:.5}]
}
