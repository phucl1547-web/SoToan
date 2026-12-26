module.exports={
  models(spec,t,kit,at){
    const a=at(0,{volume:500,salt:10})
    for(const view of [0,1,2]){
      a.v.view=view;a.run(1)
      const r=a.read()
      t.near('Nồng độ đường',r['Nồng độ đường'],.02)
      t.near('Bảo toàn điện tích',r['Nồng độ Na⁺']-r['Nồng độ Cl⁻'],0)
      t.near('Hai ion cho mỗi đơn vị muối',r['Ion trong cốc muối'],2*r['Phân tử đường'])
      t.near('Số hạt đường',r['Số phân tử đường'],6.02214076e21,1e-9)
      t.near('Độ dẫn của NaCl',r['Độ dẫn điện của cốc muối'],2.528,1e-9)
      t.near('Đường không phân li',r['Độ dẫn điện của cốc đường'],0)
    }
    a.v.volume=1000
    t.near('Pha loãng gấp đôi',a.read()['Độ dẫn điện của cốc muối'],1.264)
    t.near('Bảo toàn số hạt',a.read()['Số ion Na⁺'],6.02214076e21,1e-9)
    const b=at(0,{equal:false,sugar:12,salt:0,volume:250})
    t.near('Chỉ thêm đường',b.read()['Nồng độ đường'],.048)
    t.near('Nước tinh khiết trong mô hình',b.read()['Độ dẫn điện của cốc muối'],0)
    b.q.controls.find(c=>c.do).do(b.m,b.v)
    t.near('Lấy hết chất tan',b.read()['Số phân tử đường'],0)
  },
  looks:[0,1,2].map(view=>({screen:0,inputs:{'v.view':view,'v.volume':500},run:.5}))
}
