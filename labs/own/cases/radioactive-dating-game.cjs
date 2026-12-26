// Plan: graph of the share left against time, one half-life marked
module.exports={
  models(spec,t,kit,at){
    let s=0,q=0;for(let i=0;i<40;i++){const a=at(0,{});a.m.seed=100+i*77;a.run(8);s+=a.m.count();a.run(8);q+=a.m.count()}t.near('after one half-life half is left',s/40,100,.03);t.near('after two a quarter',q/40,50,.05);const a=at(0,{kind:'c14'});a.run(8);t.near('the clock shows 5730 years then',a.read()['Thời gian đã qua'],5730,.001)
    const d=at(1,{thing:1,probe:'c14'}),press=n=>spec.screens[1].controls.find(c=>c.name===n).do(d.m,d.v,d.a);t.near('870 years leave 90,0 % of carbon-14',d.m.shows(d.v),90.0,.001);d.v.age=-5730*Math.log2(d.m.shows(d.v)/100);press('Kiểm tra tuổi');t.ok('t = −T·log₂(share) is accepted',d.m.done[1]===1,d.m.said);d.v.thing=6;press('Kiểm tra tuổi');t.ok('carbon cannot date a rock',d.m.done[6]===0&&/urani/.test(d.m.said));d.v.probe='u238';t.near('1,9 thousand million years leave 74,5 % of uranium-238',d.m.shows(d.v),74.5,.001);d.v.old=1.9;press('Kiểm tra tuổi');t.ok('uranium can',d.m.done[6]===1)
  },
  looks:[{screen:0,inputs:{},run:9},{screen:1,inputs:{'v.thing':3,'v.age':9000,'m.done.0':'[1,1,0,0,0,0,0,0]'}}]
}
