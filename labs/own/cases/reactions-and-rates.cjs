module.exports={
  models(spec,t,kit,at){
    const a=at(0),E=[9,12],D=[-4,3],RT=.008314*300
    a.run(.1)
    const early=[...a.m.log[1]]
    a.run(30)
    for(let j=0;j<2;j++){
      const K=Math.exp(-D[j]/RT),f=20*Math.exp(-E[j]/RT),end=Math.sqrt(K)/(1+Math.sqrt(K))
      t.near('Độ dốc đầu trên đồ thị '+j,early[j+1]/.1,f,.06)
      t.near('Nồng độ cuối trên đồ thị '+j,a.m.log.at(-1)[j+1],end,.001)
      t.near('Tỉ số nồng độ bằng K '+j,(a.m.x[j]/(1-a.m.x[j]))**2,K,.002)
    }
    const b=at(0,{one:2,two:2,U:450,a:1.2,b:.9,c:.3,d:.4})
    b.run(.5);t.ok('Đun nóng làm tăng tốc độ',b.m.x[1]>b.m.x[0])
    b.run(20);const r=b.read()
    t.near('Bảo toàn M',r['1 · M']+r['1 · MN'],1.5,1e-9)
    t.near('Bảo toàn N',r['1 · NP']+r['1 · MN'],1.2,1e-9)
    t.near('Bảo toàn P',r['1 · NP']+r['1 · P'],1.3,1e-9)
    t.near('Hai chiều cân bằng khi ΔE = 0',r['1 · MN']*r['1 · P'],r['1 · M']*r['1 · NP'],1e-8)
    for(const [reverse,energy,pass] of [[false,8,false],[false,9,true],[true,12,false],[true,15,true]]){
      const s=at(1,{reverse,energy});s.run(.3)
      t.near('Cơ năng khi va chạm',s.read()['Cơ năng'],energy-(reverse?4:0),1e-8)
      s.run(4);t.ok('Ngưỡng hoạt hoá '+energy,s.read()['Kết quả']===(pass?'Đã đổi liên kết':'Bật trở lại'))
      t.near('Động năng sau va chạm',s.read()['Động năng'],energy+(pass?(reverse?-4:4):0),1e-8)
    }
  },
  looks:[{screen:0,run:8},{screen:1,inputs:{'v.energy':10},run:.9}]
}
