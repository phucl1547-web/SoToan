module.exports={
  models(spec,t,kit,at){
    const a=at(0,{A:80,B:0,T:300,delta:-2,peak:9}),K=Math.exp(2/(.008314*300)),p=K/(1+K)
    t.near('K theo chênh lệch năng lượng',a.read()['Hằng số cân bằng K'],K,1e-10)
    a.run(2)
    t.near('Nghiệm của phương trình động học',a.m.mean,80*p*(1-Math.exp(-24*(Math.exp(-9/2.4942)+Math.exp(-11/2.4942)))),1e-9)
    a.run(18)
    let s=0,q=0,ok=true
    for(let i=0;i<1200;i++){
      a.run(.5);const B=a.m.count();s+=B;q+=B*B
      ok=ok&&B+a.read()['Số hạt A']===80&&a.m.side.every(x=>x===0||x===1)
    }
    t.ok('Bảo toàn số hạt',ok)
    t.near('Trung bình cân bằng',s/1200,80*p,.03)
    t.near('Phương sai nhị thức',q/1200-(s/1200)**2,80*p*(1-p),.22)
    const b=at(0,{A:0,B:80,peak:14}),c=at(0,{A:0,B:80,peak:9})
    b.run(2);c.run(2);t.ok('Nâng đỉnh làm chậm chiều nghịch',b.m.mean>c.m.mean)
    t.near('K không đổi',b.read()['Hằng số cân bằng K'],K,1e-10)
    const d=at(0,{A:0,B:80,peak:9});d.run(2)
    t.ok('Cùng điều kiện cho cùng quỹ đạo',JSON.stringify(c.m.log)===JSON.stringify(d.m.log))
  },
  looks:[{screen:0,inputs:{'v.A':80},run:9},{screen:0,inputs:{'v.B':60,'v.A':0,'v.delta':3},run:5}]
}
