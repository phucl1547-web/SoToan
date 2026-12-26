// Plan: two energy graphs of a teaching model, no advice for a real person
module.exports={
  models(spec,t,kit,at){
    const {base,parts,eaten,even,sum}=kit.food,a=at(0,{}),v=a.v;t.near('at rest, man 30 y, 168 cm, 64 kg: 1545 kcal',base(v,64,30),1545,1e-9);t.near('300 g + 80 g + 70 g: 2150 kcal',sum(eaten(v)),2150,1e-9);t.near('30 min walk (3,5 MET) above rest: 80 kcal',parts(v,64,30)[2],80,1e-9)
    const d=sum(eaten(v))-sum(parts(v,64,30));a.run(.1);t.near('first day: difference/7700',(a.m.m-64)/a.m.t,d/7700,.01);const b=at(0,{carb:380,pace:60});b.run(120);t.near('long after, mass comes to where both meet',b.m.m,even(b.v,b.m.age(b.v)),.01);t.ok('and the two lines lie together',Math.abs(b.read()['Chênh lệch'])<40,b.read()['Chênh lệch'])
    const c=at(0,{carb:120,prot:40,fat:30,mass:50,tall:170,pace:60});c.run(60);t.ok('outside its range the model stops by itself',c.m.stop===1&&c.m.m/1.7**2>16.8,c.m.m);const words=spec.screens[0].controls.map(q=>typeof q.text==='string'?q.text:'').join(' ');t.ok('says that it is not advice',/không phải là lời khuyên/.test(words))
  },
  looks:[{screen:0,inputs:{'v.carb':380},run:14}]
}
