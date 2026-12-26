module.exports={models(spec,t,kit,at){
 const a=at(0,{n:1,E:4,angle:90,u0:2,w0:0,q0:1.5,m0:3})
 a.run(1.5)
 t.near('Chuyển động đều ngang',a.read().x,8,1e-10)
 t.near('Ném ngang',a.read().y,5+1.5**2,1e-10)
 t.near('qEt/m',a.m.p[0].w,3,1e-10)
 const b=at(0,{q1:1,m1:3}),s=b.m.totals(b.v)
 b.run(3)
 const z=b.m.totals(b.v)
 for(const k of ['total','px','py'])t.near('Bảo toàn '+k,z[k],s[k],1e-6)
 const c=at(0,{x1:7}),f=c.read()['Fₓ']
 t.near('Định luật Coulomb',f,8.98755179/4,1e-8)
 c.m.p[1].x=9;t.near('Tỉ số lực',f/c.read()['Fₓ'],4,1e-10)
 const d=at(0,{n:1,u0:4,x0:15});d.run(.5)
 t.near('Nảy lại',d.m.p[0].u,-4);t.near('Vị trí',d.m.p[0].x,15)
},looks:[{screen:0,run:2},{screen:0,inputs:{'v.n':1,'v.E':3,'v.u0':2},run:1}]}
