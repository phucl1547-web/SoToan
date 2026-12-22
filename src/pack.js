// Strokes on an endless board rest in packed form: 16-bit numbers inside the stroke's own frame, 6 bytes
// a point instead of about 50. Moving one only changes its frame, and saving copies far less.
// Strokes too large for 16 bits to look exact use 32-bit floats.
export function pack(o){
  const {pts,...rest}=o;let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity
  for(const [x,y] of pts){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
  const w=Math.max(r-l,1),h=Math.max(b-t,1),small=Math.max(w,h)<=2600,q=new (small?Uint16Array:Float32Array)(pts.length*3)
  pts.forEach(([x,y,p],i)=>{
    const v=[(x-l)/w,(y-t)/h,p/2]
    for(let k=0;k<3;k++)q[i*3+k]=small?Math.round(Math.min(1,Math.max(0,v[k]))*65535):v[k]
  })
  return {...rest,x:l,y:t,w,h,q}
}
export function points(o){
  if(!o.q)return o.pts
  const {q,x,y,w,h}=o,k=q instanceof Uint16Array?1/65535:1,p=Array(q.length/3)
  for(let i=0,j=0;i<p.length;i++,j+=3)p[i]=[x+q[j]*k*w,y+q[j+1]*k*h,q[j+2]*k*2]
  return p
}
// Back to the plain form used in notebooks and .sotoan files
export function unpack(o){
  if(!o.q)return o
  const {q,x,y,w,h,...rest}=o
  return {...rest,pts:points(o).map(p=>p.map(v=>Math.round(v*1e3)/1e3))}
}
