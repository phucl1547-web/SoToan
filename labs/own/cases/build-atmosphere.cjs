module.exports={models(spec,t,kit,at){
 const mix={a:0,b:0,c:0,d:90,e:80}
 const a=at(0,mix);a.run(10)
 for(const c of a.m.counts)t.ok('Khí trong suốt',c[0]===200&&c[1]===200&&!c[2]&&!c[3])
 t.near('Vật đen',a.m.T,(240/5.670374419e-8)**.25,1e-10)
 for(const [k,tau] of [['a',.8],['b',1.4],['c',2]]){
   let last=0
   for(const n of [20,80]){
     const b=at(0,{...mix,[k]:n});b.run(80)
     const [vis,ir]=b.m.counts,E=1-Math.exp(-n*tau/100)
     t.near('Xác suất hấp thụ',ir[2]/ir[0],E,0,.035)
     t.ok('Hấp thụ tăng',ir[2]>last);last=ir[2]
     t.ok('Phát lại và truyền qua',ir[2]===ir[3]&&ir[1]+ir[2]===ir[0]&&vis[0]===vis[1])
     t.near('Cân bằng năng lượng',b.m.balance(b.v).out,240,1e-7)
     t.near('Nhiệt độ một lớp',b.m.T,a.m.T/(1-E/2)**.25,1e-7)
   }
 }
},looks:[{screen:0,run:4},{screen:0,inputs:{'v.a':0,'v.b':0,'v.c':0},run:2}]}
