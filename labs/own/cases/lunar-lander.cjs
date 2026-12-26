// Plan: the way down, the speed at touch-down and how it ended
module.exports={
  models(spec,t,kit,at){
    const a=at(0,{});a.run(5);t.near('free fall: v = gt',a.m.w,-1.62*5,1e-6);t.near('free fall: gt²/2',210-a.m.y,1.62*25/2,1e-6);t.near('and on sideways',a.m.u,14,1e-9);a.run(60);t.ok('left alone it is wrecked',a.m.state===2,a.m.why);t.ok('the speed at the touch is told',Math.abs(a.read()['Vận tốc thẳng đứng'])>15)
    const b=at(0,{throttle:100});b.run(1);t.near('full thrust: a = F/m − g',b.m.w,45000/7655-1.62,.003);t.near('fuel burnt',816-b.m.fuel,14.8,1e-6)
    for(const land of [0,1,2]){const q=at(0,{land,pilot:true});q.run(240);t.ok(`the pilot lands safely on ground ${land+1}`,q.m.state===1,`${q.m.why} ${JSON.stringify(q.m.hit)} fuel ${q.m.fuel.toFixed(0)}`)}
  },
  looks:[{screen:0,inputs:{'v.pilot':true},run:3},{screen:0,inputs:{'v.land':1,'v.throttle':10,'v.near':true},run:2.5}]
}
