// A quick wave: to and fro along one direction, at least `turns` times within `within` ms, each swing `swing` px or more
export function waving({swing=80,turns=3,within=600,pause=200}={}){
  let axes,last=0
  const forget=()=>{axes=null}
  function seen(x,y,t){
    if(!axes||t-last>pause)axes=[x,y].map(v=>({far:v,way:0,at:[]}))
    last=t
    return axes.some((a,i)=>{
      const v=i?y:x,d=v-a.far
      if(d*a.way>0)a.far=v
      else if(Math.abs(d)>=swing){if(a.way){a.at.push(t);a.at=a.at.filter(q=>t-q<=within)}a.way=Math.sign(d);a.far=v}
      return a.at.length>=turns
    })
  }
  return {seen,forget}
}
