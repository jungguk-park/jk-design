import G from '@gyeol/core';
import { film, trail } from '../_kit.js';
import { params } from './item.json';
G.media('liquid-hover', {
  params, still: true,
  setup: (ctx) => film(params, `
uniform sampler2D u_trail;
vec4 effect(vec2 uv){
  vec4 t=texture(u_trail,uv); vec2 e=vec2(.010,0.); float hx=texture(u_trail,uv+e).b-texture(u_trail,uv-e).b, hy=texture(u_trail,uv+e.yx).b-texture(u_trail,uv-e.yx).b; vec2 n=vec2(hx,hy);
  vec2 v=t.xy; v=v/(1.+length(v)*.8); vec2 d=v*.17*u_strength+n*.05*u_strength; float k=u_chroma*.45;
  vec3 c=vec3(0.),w=vec3(0.); for(int i=0;i<7;i++){ float f=float(i)/6.; vec3 m=vec3(max(0.,1.-f*2.),1.-abs(f*2.-1.),max(0.,f*2.-1.)); c+=m*src(uv-d*(1.+k*(f*2.-1.))).rgb; w+=m; } c/=w;
  vec3 N=normalize(vec3(-n*2.2,.42)); float sp=pow(max(dot(N,normalize(vec3(-.5,.62,.75))),0.),36.)-pow(normalize(vec3(-.5,.62,.75)).z,36.); c+=max(sp,0.)*u_gloss*.55*smoothstep(.0,.25,length(n)*2.); c*=1.-.25*u_gloss*smoothstep(.0,.9,length(n))*step(0.,n.x+n.y);
  return vec4(c,1.);
}`, trail({ radius: 0.13, keep: 0.955, drag: 1.4 }))(ctx),
});
