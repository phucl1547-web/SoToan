// The sound of a pencil on paper: a light, dry rustle that is louder when pressed and a little brighter when fast.
// It is made here, so there is no recording to load.
let ctx=null,out,tint,rest
function start(){
  ctx=new AudioContext({latencyHint:'interactive'})
  const n=ctx.sampleRate*3,buffer=ctx.createBuffer(1,n,ctx.sampleRate),d=buffer.getChannelData(0)
  // Pink noise, which has as much low as high in it, swelling gently as the lead runs over the paper
  let a=0,b=0,e=0,swell=1,want=1,left=0
  for(let i=0;i<n;i++){
    const w=Math.random()*2-1;a=.99765*a+w*.099046;b=.963*b+w*.2965164;e=.57*e+w*1.0526913
    if(!left--){left=160+Math.random()*700|0;want=.55+Math.random()*.75}
    swell+=(want-swell)*.008;d[i]=(a+b+e+w*.1848)*.16*swell
  }
  // The end runs into the beginning, without a click
  const over=4000;for(let i=0;i<over;i++){const k=i/over;d[i]=d[i]*Math.sqrt(k)+d[n-over+i]*Math.sqrt(1-k)}
  const src=ctx.createBufferSource();src.buffer=buffer;src.loop=true;src.loopEnd=(n-over)/ctx.sampleRate
  const filter=(type,f,q)=>{const v=ctx.createBiquadFilter();v.type=type;v.frequency.value=f;v.Q.value=q;return v}
  const low=filter('highpass',750,.6),soft=filter('lowpass',5200,.5);tint=filter('lowpass',2400,.5)
  out=ctx.createGain();out.gain.value=0
  src.connect(low).connect(tint).connect(soft).connect(out).connect(ctx.destination);src.start()
}
// speed in pixels a millisecond, force and volume from 0 to 1
export const loudness=(speed,force,volume)=>volume**1.5*1.25*(.05+.95*force**1.3)*(1-Math.exp(-speed/.7))
export function rub(speed,force,volume){
  if(!volume)return
  try{
    if(!ctx)start()
    clearTimeout(rest);if(ctx.state==='suspended')ctx.resume()
    const t=ctx.currentTime,g=out.gain
    g.cancelScheduledValues(t);g.setTargetAtTime(loudness(speed,force,volume),t,.018)
    // With no further samples the pencil has stopped
    g.setTargetAtTime(0,t+.08,.05)
    tint.frequency.setTargetAtTime(2300+Math.min(speed,4)*330+force*350,t,.05)
  }catch(e){console.warn(e)}
}
export function hush(){
  if(!ctx)return
  const t=ctx.currentTime;out.gain.cancelScheduledValues(t);out.gain.setTargetAtTime(0,t,.035)
  clearTimeout(rest);rest=setTimeout(()=>ctx.suspend(),1500)
}
