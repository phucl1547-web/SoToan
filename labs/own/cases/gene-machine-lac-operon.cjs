// Plan: the regulation scheme and the labels of its states
module.exports={
  models(spec,t,kit,at){
    const go=(o,n,sec=40,i=0)=>{const a=at(i,o);a.run(4);if(n)a.m.add(n);a.run(sec);return a};let a=go({},0);t.ok('no lactose: locked, no enzyme',a.m.made<=1&&a.m.rep===1&&a.read()['Trạng thái của các gen']==='đang bị khóa',[a.m.made,a.m.rep].join());a=at(0,{});a.run(6);a.m.add(30);a.run(14);t.ok('lactose: guard off, enzyme made',a.m.made>=2,a.m.made);a.run(90);t.ok('lactose is used up and the genes lock again',a.m.lac.length===0&&a.m.rep===1,[a.m.lac.length,a.m.rep].join())
    t.ok('without lacI always on',go({i:false},0).m.made>8);t.ok('without operator always on',go({o:false},0).m.made>8);t.ok('without promoter never',go({p:false},20).m.made===0);const z=go({z:false},20);t.ok('without lacZ lactose stays',z.m.lac.length===20&&z.m.made===0)
    const w=at(1,{});w.run(3);w.m.add(40,true);w.run(90);const n=at(1,{y:false});n.run(3);n.m.add(40,true);n.run(90);t.ok('channels bring far more in',w.m.split>n.m.split+10,[w.m.split,n.m.split].join())
  },
  async pages(d,t){await d.setup(0,{});await d.rest(2500);const s=async()=>(await d.ask('read')).find(x=>x.name==='Trạng thái của các gen').value;t.ok('label says locked',await s()==='đang bị khóa',await s());for(let i=0;i<4;i++)await d.press('Thêm 10 lactozơ');await d.rest(2600);t.ok('label says open or copying after lactose',/phiên mã|mở/.test(await s()),await s())},
  looks:[{screen:0,inputs:{'m.lac.0':'[[0.1,0.3,1],[0.3,0.2,2],[0.5,0.3,3],[0.7,0.2,4],[0.8,0.5,5],[0.9,0.3,1],[0.2,0.6,2],[0.6,0.5,1]]'},run:6},{screen:1,inputs:{'m.out.0':'[[0.1,0.05,1],[0.3,0.06,2],[0.5,0.04,3],[0.7,0.07,4],[0.8,0.05,5],[0.9,0.03,1],[0.2,0.08,2]]','m.lac.0':'[[0.4,0.4,1],[0.6,0.3,2]]'},run:7}]
}
