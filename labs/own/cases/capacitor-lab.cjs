module.exports={models(spec,t,kit,at){
 const a=at(0,{A:600,d:2,mat:0,k:4,insert:25}),get=()=>a.m.state(a.v)
 t.near('Hai phần diện tích',get().c,.0088541878128*(450+4*150)/2,1e-11)
 t.near('Điện trường',get().free+get().pol,3000)
 t.near('Điện tích liên kết',get().bound,-3*.0088541878128*150*6/2)
 const before=get()
 a.v.on=false;a.q.changed(a.m,a.v,'on');a.v.insert=100;a.q.changed(a.m,a.v,'insert')
 t.near('Ngắt nguồn',get().q,before.q,1e-10)
 t.near('Điện áp giảm',get().u,before.u*1.75/4)
 t.near('Năng lượng',get().W,before.q**2/(2*get().c))
 for(const [type,c] of [2,1.2,5,1,11,7.2,30/11].entries()){
   const b=at(1,{type}),{root,rows:r}=b.m.network(b.v)
   t.near('Điện dung mạch '+type,root.c,c,1e-10)
   t.near('Tổng năng lượng',r.reduce((s,b)=>s+b.W,0),18*c,1e-10)
   t.near('Điện tích nguồn',r[0].q+([2,4,6].includes(type)?r[1].q:0)+([4,5].includes(type)?r[2].q:0),6*c,1e-10)
   if(type===3||type===1)for(const b of r)t.near('Nối tiếp cùng Q',b.q,6*c)
   if(type===6)t.near('Điện áp hai nhóm',r[1].u+r[2].u,6)
 }
},looks:[{screen:0},{screen:0,inputs:{'v.insert':90,'v.charge':2}},{screen:1},{screen:1,inputs:{'v.type':6}}]}
