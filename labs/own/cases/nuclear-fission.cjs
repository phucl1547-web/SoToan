// Plan: the first nucleus and what the split leaves
module.exports={
  models(spec,t,kit,at){
    const {ways,free,energy}=kit.fission;for(const w of ways){t.ok(`${w[0]} + ${w[4]}: protons and nucleons add up`,w[2]+w[6]===92&&w[1]+w[5]+free(w)===236);t.ok('and two or three neutrons',[2,3].includes(free(w)))}t.near('Ba-141 + Kr-92: 173,3 MeV',energy(ways[0]),173.3,.002);t.near('Xe-140 + Sr-94: 184,7 MeV',energy(ways[1]),184.7,.002)
    const a=at(0,{pick:1}),go=spec.screens[0].controls[0].do;t.ok('nothing splits by itself',(a.run(2),a.m.stage===0));go(a.m,a.v);a.run(4);t.ok('after the neutron it does',a.m.stage===3&&/¹⁴⁰Xe \+ ⁹⁴Sr \+ 2/.test(a.read()['Sản phẩm']),a.read()['Sản phẩm'])
    const send=spec.screens[1].controls[0].do,burn=o=>{let s=0;for(let i=0;i<6;i++){const q=at(1,o);q.m.seed=50+i;for(let k=0;k<3;k++)send(q.m,q.v);q.run(15);s+=q.m.burn/o.n235}return s/6};const big=burn({n235:90,n238:0}),small=burn({n235:12,n238:0}),mixed=burn({n235:20,n238:70}),box=burn({n235:12,n238:0,box:true});t.ok('a large lump burns on, a small one goes out',big>.45&&small<big-.2,[big,small].join());t.ok('uranium-238 stops it',mixed<big-.2,mixed);t.ok('walls that keep neutrons help',box>small+.2,box)
    const lit=o=>{const q=at(2,o);spec.screens[2].controls[0].do(q.m,q.v);q.run(14);return q.m.ns.length};t.ok('rods all in: the reactor goes out',lit({rods:100})===0);t.ok('rods out: it runs',lit({rods:0,fresh:20})>0)
  },
  async pages(d,t){await d.setup(0,{'v.pick':0});await d.press('Bắn một nơtron');await d.rest(3200);const r=(await d.ask('read')).find(x=>x.name==='Sản phẩm').value;t.ok('the button splits it into barium and krypton',/¹⁴¹Ba \+ ⁹²Kr \+ 3/.test(r),r)},
  looks:[{screen:0,inputs:{'m.stage.0':'3','m.s.0':'1','m.way.0':'0'}},{screen:1,inputs:{'v.n235':70,'m.ns.0':'[[0.1,3.5,1,0,0],[0.1,3,1,0,0]]'},run:2.2},{screen:2,inputs:{'m.ns.0':'[[3,5.5,1,0.2,0],[6,5,0.4,0.9,0],[8,6,-1,0.1,0]]','v.rods':35},run:4}]
}
