import G from '@gyeol/core';
import { shader } from '@gyeol/gl';
import { KIT } from '../_kit.js';
import { params } from './item.json';
G.fx('silk', {
  params, maxPixels: 1.8e6,
  setup: shader(params, KIT + `
float cloth(vec2 q){
  float t=u_time*.1;
  q+=.42*vec2(snoise(q*.38+vec2(0.,t)), snoise(q*.38+vec2(7.3,-t)));
  float u=q.x*u_folds+.9*sin(q.y*.8+t*2.);
  float a=sin(u+.75*sin(u+.5*q.y+t)), b=snoise(vec2(u*.55,q.y*.35-t)+4.);
  return a*.46+b*.3+.13*sin(u*2.6+q.y*1.6+b*3.5)*(.6-.4*a);
}
vec4 effect(vec2 uv, vec2 p){
  mat2 r=rot(radians(u_angle)); vec2 q=r*p; float e=.006, h=cloth(q);
  vec2 g=vec2(cloth(q+vec2(e,0.))-h, cloth(q+vec2(0.,e))-h)/e*.42*u_depth;
  vec3 n=normalize(vec3(-g,1.));
  vec3 L=normalize(vec3(r*(vec2(-.55,.75)+u_ptr.xy*.35*u_over),.8)), H=normalize(L+vec3(0.,0.,1.));
  float dif=dot(n,L)*.5+.5; dif*=dif;
  vec3 T=normalize(vec3(0.,1.,g.y)); float th=dot(T,H), an=sqrt(max(1.-th*th,0.));
  float sh=pow(an,24.)*pow(max(dot(n,H),0.),9.), rim=pow(1.-n.z,2.);
  float occ=smoothstep(-.75,.35,h);
  vec3 lo=mix(okm(u_bg,u_c2,.62), u_bg*.45, u_dark), mid=mix(okm(u_bg,u_c1,.42), okm(u_bg,u_c2,.75), u_dark), hi=mix(mix(u_bg,vec3(1.),.75), okm(u_c2,u_c1,.55), u_dark);
  vec3 c=okm(lo,mid,smoothstep(.12,.62,dif*mix(.75,1.,occ))); c=okm(c,hi,smoothstep(.52,1.05,dif)*.85);
  c=okm(c,mix(u_c3,u_c3*.8,u_dark),rim*.32);
  c+=sh*u_sheen*mix(vec3(.3),okm(u_c1,u_c4,.55)*.62,u_dark);
  vec2 w=q*u_res.y/u_dpr*.5/1.5; float thr=(sin(w.x*3.14)*sin(w.y*3.14+3.14*floor(w.x)));
  c*=1.+thr*.05*u_weave*(.4+dif);
  return vec4(fine(c),1.);
}`),
});
