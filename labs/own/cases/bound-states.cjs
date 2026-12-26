module.exports={models(spec,t,kit,at){
 const a=at(0)
 a.m.energies.forEach((E,i)=>t.near('Hiđrô n = '+(i+1),E,-13.6/(i+1)**2,.0002))
 const b=at(0,{radial:0})
 t.ok('Đáy hữu hạn',Math.abs(Math.min(...b.m.V)+4)<.01)
 let last=Infinity
 for(const d of [2,3,4,6,8,10]){
   const c=at(1,{d}),gap=c.m.energies[1]-c.m.energies[0]
   t.ok('Độ tách giảm ở '+d,gap>0&&gap<last,gap);last=gap
 }
 for(const N of [1,2,5,10]){
   const c=at(2,{N,level:2}),m=c.m
   t.ok('Hai dải tách biệt',m.energies.length===2*N&&m.energies[N]>m.energies[N-1])
   t.near('Số mức mỗi dải',m.result.band.length,N,0)
   t.near('Chuẩn mật độ trung bình',m.result.norm,1,1e-10)
   for(const [j,u] of m.waves.entries()){
     let s=0,res=0
     for(let i=0;i<u.length;i++){
       s+=u[i]**2*m.h
       res+=m.h*((2*u[i]-(u[i-1]||0)-(u[i+1]||0))/m.h**2+(m.V[i]-m.energies[j]/13.6)*u[i])**2
     }
     t.near('Chuẩn hàm riêng',s,1,1e-10);t.ok('Phương trình sai phân',res<1e-12,res)
   }
 }
},looks:[{screen:0},{screen:0,inputs:{'v.radial':0,'v.level':2}},{screen:1},{screen:2,inputs:{'v.N':10}}]}
