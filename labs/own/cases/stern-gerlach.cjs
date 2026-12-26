// Plan: the branches of the beam and the statistics of the results
module.exports={
  models(spec,t,kit,at){
    const go=(v,want)=>{const a=at(0,{many:30,...v});a.run(70);const r=a.read();t.near(`rule for ${JSON.stringify(v)}`,r['Phần đi lên theo công thức cos²(θ/2)'],want,0,1e-6);t.near('and the count agrees',r['Phần đi lên theo thí nghiệm'],want,0,5)}
    go({magnets:1},50);go({magnets:1,from:'up',a1:0},100);go({magnets:2,a1:0,b1:'down',a2:60},75);go({magnets:2,a1:0,b1:'down',a2:180},0);go({magnets:3,a1:0,b1:'down',a2:90,b2:'down',a3:0},50);const x=at(0,{magnets:2,b1:'down',many:30});x.run(30);t.ok('one half is stopped after the first magnet',Math.abs((x.m.n[1][0]+x.m.n[1][1])/x.m.n[0][0]-1)<.08,JSON.stringify(x.m.n))
  },
  looks:[{screen:0,inputs:{'v.many':6},run:6},{screen:0,inputs:{'v.magnets':3,'v.b2':'up','v.many':8},run:6}]
}
