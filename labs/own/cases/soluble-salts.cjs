module.exports={
  models(spec,t,kit,at){
    for(const [salt,a,b,K] of [[0,1,1,1.8e-10],[1,1,2,3.9e-11],[2,2,1,1.1e-12],[3,1,1,37.21],[4,3,2,1e-18]]){
      const u=at(0,{salt,dose:60,water:500}),s=(K/(a**a*b**b))**(1/(a+b))
      u.run(9);const r=u.read(),[p,q]=Object.keys(r).filter(k=>k.startsWith('Nồng độ'))
      t.near('Độ tan '+salt,r['Độ tan mol']/s,1,1e-9)
      t.near('Tích nồng độ ion '+salt,r[p]**a*r[q]**b/K,1,1e-9)
      t.near('Điện tích tổng bằng 0',r[p]*b,r[q]*a,1e-10)
      t.near('Lượng tan bằng sV',r['Lượng muối đã tan']/s,.5,1e-9)
      t.ok('Còn tinh thể',r['Muối rắn']>0&&r['Trạng thái']==='Bão hoà')
      u.v.water=250
      t.ok('Bay hơi dẫn đến kết tủa',u.read()['Tích ion Q']>K)
      u.run(9);t.near('Sau khi lắng',u.m.free/s,.25,1e-9)
      t.near('Bảo toàn muối',(u.m.free+u.read()['Muối rắn'])/r['Lượng muối đã cho'],1,1e-10)
    }
    const u=at(0,{salt:0,dose:10,water:250});u.run(10);u.v.water=1000;u.run(10)
    t.near('Tan hết khi pha loãng',u.read()['Muối rắn'],0)
    t.near('Q ở nồng độ 5 µmol/L',u.read()['Tích ion Q']/2.5e-11,1,1e-8)
    u.v.dose=0;u.q.changed(u.m,u.v,'dose');t.near('Lấy hết muối',u.m.free,0)
  },
  looks:[{screen:0,run:7},{screen:0,inputs:{'v.salt':4,'v.dose':50,'v.water':800},run:7}]
}
