import G from '@gyeol/core';
import { film, scrolled } from '../_kit.js';
import { params } from './item.json';
G.media('wave-scroll', {
  params, still: true,
  setup: scrolled(film(params, `
vec4 effect(vec2 uv){
  float v=u_vel/(1.+abs(u_vel)*.55); float B=v*.20*u_bend, a=abs(v); if(a<.0008) return src(uv);
  vec2 q=(uv-.5)*vec2(1.+a*.05,1.+abs(B)*.95)+.5; q.y-=B*(cos((uv.x-.5)*3.14159)-.5);
  float ph=uv.x*u_waves*6.28318+uv.y*2.2+v*1.6; float f=sin(ph)+.35*sin(ph*1.9+1.3); float A=min(a,1.)*u_fold; q.x+=f*.010*A; q.y+=f*.006*A*sign(v);
  vec2 px=fwidth(q)*1.2; vec2 e=smoothstep(-px,px,q)*smoothstep(-px,px,1.-q); float al=e.x*e.y; float slope=cos(ph)+.66*cos(ph*1.9+1.3); vec3 c=src(clamp(q,0.,1.)).rgb; c*=1.+slope*.20*A; c+=pow(max(slope*.6,0.),4.)*.16*A; return vec4(c,al);
}`)),
});
