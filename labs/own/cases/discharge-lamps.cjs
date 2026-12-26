// Plan: emission lines of two gases
module.exports={
  models(spec,t,kit,at){
    const has=(m,w,part=.004)=>m.lines.some(l=>Math.abs(l[0]/w-1)<part),h=at(0,{gas:0,U:30,many:12});h.run(45);for(const w of [656.3,486.1,434.0,121.6])t.ok(`hydrogen gives ${w} nm`,has(h.m,w),JSON.stringify(h.m.lines).slice(0,160))
    const s=at(0,{gas:1,U:12,many:12});s.run(45);for(const w of [589.3,568.8,616,819])t.ok(`sodium gives ${w} nm`,has(s.m,w));t.ok('sodium has no line of hydrogen',!has(s.m,656.3,.002)&&!has(s.m,486.1,.002));const q=s.m.lines.filter(l=>l[0]>380&&l[0]<750).sort((a,b)=>b[1]-a[1])[0];t.near('and is yellow most of all',q[0],589.3,.002)
    const hg=at(0,{gas:2,U:25,many:12});hg.run(60);for(const w of [253.7,404.7,435.8,546.1,579])t.ok(`mercury gives ${w} nm`,has(hg.m,w));const ne=at(0,{gas:3,U:30,many:12});ne.run(50);for(const w of [585.2,640.2,614.3])t.ok(`neon gives ${w} nm`,has(ne.m,w))
    const low=at(0,{gas:0,U:10,many:12});low.run(10);t.ok('10 V are too few for hydrogen (10,2 eV)',low.m.hits===0&&!low.m.lines.length)
  },
  looks:[{screen:0,inputs:{'v.gas':0,'v.U':30},run:7},{screen:1,inputs:{'v.gas':1,'v.U':12,'v.many':2},run:4}]
}
