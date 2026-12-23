#include <metal_stdlib>
using namespace metal;

struct Segment { float2 a,b; float radius,padding; };
struct Scene { float4 transform,clip,dock,zoom,color; float2 screen; };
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
fragment float4 fragmentInk(Varying in [[stage_in]],constant Scene &s [[buffer(1)]]) {
    float2 p=in.point;
    if(!insideBox(p,s.clip)||insideBox(p,s.dock)||insideBox(p,s.zoom)) discard_fragment();
    float2 d=in.b-in.a;
    float t=clamp(dot(p-in.a,d)/max(dot(d,d),1e-8f),0.f,1.f);
    float coverage=saturate(in.radius+.5f-distance(p,in.a+t*d));
    return s.color*coverage;
}
