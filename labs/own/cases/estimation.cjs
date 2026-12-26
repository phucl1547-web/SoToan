module.exports={
  models(spec,t,kit,at){
    const keys=['','length','area','volume']
    for(const [sides,guess,want] of [[[8],10,8],[[6,9],48,54],[[3,5,7],105,105],[[8,8,8],1,512]]){
      const d=sides.length,u=at(0,{mode:d,[keys[d]]:guess});u.m.sides=sides
      const press=name=>u.q.controls.find(c=>c.name===name).do(u.m,u.v)
      t.ok('Không lộ đáp án',!('Đáp án' in u.read()))
      press('Trả lời');const r=u.read()
      t.near('Kích thước '+sides.join(' × '),r['Đáp án'],want)
      t.near('Sai số tuyệt đối',r['Sai số tuyệt đối'],Math.abs(guess-want))
      t.near('Sai lệch có dấu',r['Sai lệch tương đối'],100*(guess/want-1),1e-9)
      t.near('Điểm',r['Tổng điểm'],Math.max(0,Math.round(100-100*Math.abs(guess-want)/want)))
      press('Trả lời');t.near('Không cộng hai lần',u.m.round,1)
      press('Câu tiếp theo');t.ok('Ẩn đáp án mới',!u.m.answer&&u.m.sides.length===d)
    }
    const a=at(0),b=at(0)
    for(let i=0;i<6;i++){
      const d=i%3+1
      t.ok('Luân phiên và lặp lại đúng',a.m.sides.length===d&&String(a.m.sides)===String(b.m.sides))
      for(const u of [a,b]){
        u.v[keys[d]]=u.m.count(u.m.sides)
        for(const c of u.q.controls)if(c.name==='Trả lời'||(i<5&&c.name==='Câu tiếp theo'))c.do(u.m,u.v)
      }
    }
    t.near('Sáu câu đúng',a.m.score,600)
  },
  looks:[{screen:0},{screen:0,inputs:{'v.mode':2,'m.sides.0':'[6,8]','m.round.0':'2','m.answer.0':'42','m.score.0':'150'}},
    {screen:0,inputs:{'v.mode':3,'m.sides.0':'[4,5,3]','m.round.0':'3','m.answer.0':'70','m.score.0':'240'}}]
}
