module.exports={models(spec,t,kit,at){
 for(const g of [0,9.8,30]){
   const a=at(0,{g,T:330});a.run(35)
   for(const [i,M] of [.004,.028].entries()){
     let sum=0
     for(let j=0;j<20;j++){
       const h=(j+.5)*500,p=a.m.sample(i,j).p,ref=a.m.profile(i,0).p*Math.exp(-M*g*h/(8.314462618*330))
       t.near('Áp suất theo độ cao '+h,p,ref,.045,.08)
       t.near('Khí lí tưởng',p,a.m.sample(i,j).c*8.314462618*330/1000,1e-10)
       sum+=a.m.sample(i,j).c
     }
     t.near('Tổng lượng khí',sum/20,15,1e-10)
   }
   a.v.h=4.75;t.near('Đầu đo',a.read()['Áp suất lớp khí'],a.m.sample(0,9).p+a.m.sample(1,9).p)
 }
},looks:[{screen:0,run:3},{screen:0,inputs:{'v.g':0,'v.what':'c'},run:1}]}
