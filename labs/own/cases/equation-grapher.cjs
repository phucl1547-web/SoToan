module.exports={
  models(spec,t,kit,at){
    const u=at(0,{a:2,b:-4,c:-6,x:1})
    let r=u.read()
    t.near('Đỉnh x',r['Hoành độ đỉnh'],1);t.near('Đỉnh y',r['Tung độ đỉnh'],-8)
    t.near('Nghiệm trái',r['Nghiệm 1'],-1);t.near('Nghiệm phải',r['Nghiệm 2'],3)
    u.q.controls.find(c=>c.do).do(u.m,u.v)
    for(const [a,b,c] of [[-1,3,1],[.5,2,2],[2,0,4],[0,2,-3],[0,0,1],[0,0,0]]){
      Object.assign(u.v,{a,b,c,x:-1.5});r=u.read()
      for(const [x,p,q,z,y] of u.m.table(u.v)){
        t.near('Từng số hạng',p+q+z,y,1e-10)
        t.near('Thay x vào đa thức',y,a*x**2+b*x+c,1e-10)
      }
      t.near('Dòng giữa đi theo điểm',u.m.table(u.v)[2][4],r.y,1e-10)
      const f=u.m.features(u.v)
      if(a){
        const [h,k]=f.vertex
        t.near('Đối xứng qua trục',u.m.value(u.v,h+2),u.m.value(u.v,h-2))
        t.near('Dạng đỉnh',r.y,a*(u.v.x-h)**2+k)
      }else t.ok('Không có đỉnh',!f.vertex)
      for(const x of f.roots)t.near('Thay nghiệm vào',a*x*x+b*x+c,0)
      t.ok('Số nghiệm',r['Số nghiệm thực']===(a?Math.sign(b*b-4*a*c)+1:b?1:c?0:'Vô số'))
    }
    t.near('Giữ nguyên đồ thị đã lưu',u.m.value(u.m.saved[0],1),-8)
  },
  looks:[{screen:0},{screen:0,inputs:{'v.a':-.5,'v.b':1,'v.c':2,'v.term1':true,'v.term2':true,'m.saved.0':'[{"a":1,"b":0,"c":-1}]'}}]
}
