#include <metal_stdlib>
using namespace metal;

struct Segment { float2 a,b; float radius,padding; };
struct Hole { float4 box; float4 radius; };
struct Scene { float4 transform,clip,color; float2 screen; uint count,padding; Hole holes[16]; };
struct Varying {
    float4 position [[position]];
    float2 point;
    float2 a [[flat]];
    float2 b [[flat]];
    float radius [[flat]];
};
// Each instance covers one round-ended part of a flattened cubic.
vertex Varying vertexInk(uint v [[vertex_id]], uint n [[instance_id]],
                         device const Segment *pieces [[buffer(0)]],
                         constant Scene &s [[buffer(1)]]) {
    Segment seg=pieces[n];
    float2 a=seg.a*s.transform.xy+s.transform.zw;
    float2 b=seg.b*s.transform.xy+s.transform.zw;
    float r=seg.radius*s.transform.x;
    float2 d=b-a;
    float2 u=length_squared(d)>1e-8f?normalize(d):float2(1,0);
    float2 p=(v&1?b:a)+(r+1)*((v&1?1.f:-1.f)*u+(v&2?1.f:-1.f)*float2(-u.y,u.x));
    return {float4(p/s.screen*float2(2,-2)+float2(-1,1),0,1),p,a,b,r};
}
bool insideBox(float2 p,float4 rect){return all(p>=rect.xy)&&all(p<rect.zw);}
// A toolbar, popup or plate that lies over the paper, with its round corners
bool insideHole(float2 p,Hole h){
    float2 middle=(h.box.xy+h.box.zw)/2;float r=p.y<middle.y?h.radius.x:h.radius.y;
    float2 q=abs(p-middle)-(h.box.zw-h.box.xy)/2+r;
    return length(max(q,0.f))+min(max(q.x,q.y),0.f)<r;
}
fragment float4 fragmentInk(Varying in [[stage_in]],constant Scene &s [[buffer(1)]]) {
    float2 p=in.point;
    if(!insideBox(p,s.clip)) discard_fragment();
    for(uint i=0;i<s.count;i++) if(insideHole(p,s.holes[i])) discard_fragment();
    float2 d=in.b-in.a;
    float t=clamp(dot(p-in.a,d)/max(dot(d,d),1e-8f),0.f,1.f);
    float coverage=saturate(in.radius+.5f-distance(p,in.a+t*d));
    return s.color*coverage;
}
