module.exports={models(spec,t,kit,at){
 const a=at(0),m=a.m
 const expected=[2,-3,1.25,.2,-.04]
 for(const n of [5,9,16]){
   const data=Array.from({length:n},(_,i)=>{
     const x=-2+i*.5
     return [x,2-3*x+1.25*x*x+.2*x**3-.04*x**4,.1+(i%3)*.3]
   })
   const fit=m.fit(data,4)
   expected.forEach((e,i)=>t.near('Khôi phục hệ số '+i,fit[i],e,1e-9))
   const s=m.stats(data,fit)
   t.near('r²',s.r2,1,1e-10);t.near('χ²',s.chi,0)
   if(n===5)t.ok('Không chia cho 0',s.reduced===null)
 }
 for(let d=1;d<=4;d++){
   const best=m.fit(m.data,d),s=m.stats(m.data,best)
   for(let j=0;j<=d;j++){
     const z=m.data.reduce((z,[x,y,sigma])=>z+x**j*(y-m.value(best,x))/sigma**2,0)
     t.near('Phương trình chuẩn '+j,z,0,0,1e-8)
     for(const delta of [-.01,.01,.5]){
       const b=best.slice();b[j]+=delta
       t.ok('Cực tiểu',m.stats(m.data,b).chi>s.chi)
     }
   }
   t.near('Số bậc tự do',s.reduced,s.chi/(8-d),1e-10)
 }
 const line=m.fit([[0,1,1],[1,2,1],[2,5,1]],1)
 t.near('Tổng y = 8',line[0],2/3);t.near('Tổng xy = 12',line[1],2)
 t.ok('Thiếu hạng',!m.fit([[1,1,1],[1,2,1]],1))
 const other=at(0,{manual:true,a:2});t.ok('Chỉnh tay',other.m.s.chi>=other.m.opt.chi)
},looks:[{screen:0},{screen:0,inputs:{'v.degree':2,'v.manual':true,'v.c':.2}}]}
