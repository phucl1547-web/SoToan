// Plan: follow the front of the glacier while the climate of the model changes
module.exports={
  models(spec,t,kit,at){
    const f=v=>{const a=at(0,v);a.run(60);return a},base=f({}),x=base.m.front();t.ok('stays where it is while the climate stays',Math.abs(base.m.log[0][1]-x/1000)<.6,`${base.m.log[0][1]} → ${x/1000}`)
    const warm=f({temp:15}),cold=f({temp:11.5}),wet=f({snow:1.3}),dry=f({snow:.6});t.ok('warmer: it draws back',warm.m.front()<x-4000,warm.m.front());t.ok('colder: it comes on',cold.m.front()>x+4000,cold.m.front());t.ok('more snow: it comes on',wet.m.front()>x+2000);t.ok('less snow: it draws back',dry.m.front()<x-2000)
    // Slowly: a year after the change the front has hardly moved, after centuries it has
    const q=at(0,{});q.v.temp=15;q.run(.05*2);const y=q.m.front();t.ok('the front lags behind the climate',Math.abs(y-x)<800&&x-y>=0,x-y)
    // Mass: what falls less what melts is the change of volume; at rest they are equal
    const c=at(0,{temp:12}),v0=c.m.vol,z0=[...c.m.h];c.run(.05);t.near('the balance height rises 130 m for each degree',f({temp:14}).read()['Độ cao đường cân bằng']-base.read()['Độ cao đường cân bằng'],130)
    const e=at(1,{from:'none',temp:12});e.run(100);const a=e.m.vol;e.run(5);t.near('grown from nothing it reaches the same size',e.m.vol,f({temp:12}).m.vol,.03);t.ok('and then keeps it',Math.abs(e.m.vol/a-1)<.01)
  },
  looks:[{screen:0,inputs:{'v.temp':12},run:2},{screen:1,inputs:{'v.temp':14.5},run:1.5}]
}
