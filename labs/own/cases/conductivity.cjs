// Plan: energy bands and current of two materials
module.exports={
  models(spec,t,kit,at){
    const a=at(0,{kind:0,V:3}),b=at(0,{kind:1,V:3,lamp:true,E:3.3});a.run(2);b.run(5);t.near('metal: current in proportion to voltage',a.m.I({...a.v,V:6})/a.m.I(a.v),2,1e-9);t.ok('insulator: none, not even in violet light',b.m.I(b.v)===0);t.ok('metal conducts in the dark',a.m.I(a.v)>1)
    const c=at(0,{kind:2,V:3}),d=at(0,{kind:2,V:3,lamp:true,E:1.7}),e=at(0,{kind:2,V:3,lamp:true,E:1.9});for(const q of [c,d,e])q.run(8);t.ok('photoconductor: dark, no current',c.m.I(c.v)===0);t.ok('light below the gap, none either',d.m.I(d.v)===0);t.ok('light above the gap, current',e.m.I(e.v)>.1);const on=e.m.I(e.v);e.v.lamp=false;e.run(.8);t.near('after one lifetime 1/e is left',e.m.I(e.v)/on,Math.exp(-1),.01)
  },
  async pages(d,t){await d.setup(0,{});await d.press('Ghi làm vật liệu 1');await d.f.evaluate(()=>[...document.querySelectorAll('label')].find(l=>l.textContent.trim()==='Chất cách điện').click());await d.press('Ghi làm vật liệu 2');await d.rest(200);const s=await d.f.evaluate(()=>[...document.querySelectorAll('p')].map(p=>p.textContent).join(' '));t.ok('two materials are compared in words',/Vật liệu 1: Kim loại.*1,5 A\. Vật liệu 2: Chất cách điện.*cho 0 A/.test(s),s.slice(0,240))},
  looks:[{screen:0,inputs:{'v.kind':2,'v.lamp':true,'v.V':5,'m.a.0':'[0,5,2.5,0]'},run:3},{screen:0,inputs:{'v.kind':0},run:1}]
}
