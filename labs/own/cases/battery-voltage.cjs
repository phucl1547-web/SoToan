// Plan: how the voltage is shown, and the charges moving inside the battery
module.exports={
  models(spec,t,kit,at){const a=at(0,{V:1.5});t.near('nothing parted: 0 V',a.m.volts(),0,0,1e-9);a.run(30);t.near('comes to the voltage wanted',a.m.volts(),1.5,1e-9);t.ok('and then stops moving charges',!a.m.moving);t.ok('six pairs parted for 1,5 V',a.m.apart()===6);const b=at(0,{V:-3,pace:4});b.run(40);t.near('the other way round',b.m.volts(),-3,1e-9);t.ok('no charge is lost',b.m.left.length===36&&b.m.left.every(x=>x===0||x===1))},
  looks:[{screen:0,inputs:{'v.V':3,'v.pace':2.5},run:3}]
}
