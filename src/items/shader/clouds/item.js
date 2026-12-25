import G from '@gyeol/core';
import { shader } from '@gyeol/gl';
import { KIT } from '../_kit.js';
import { params } from './item.json';
G.fx('clouds', {
  params, maxPixels: 1.5e6,
  setup: shader(params, KIT + `
float puff(vec2 p){ float t=u_time*.035, s=0.,a=.5,n=0.; for(int i=0;i<4;i++){ float v=vn(p+vec2(t*(1.+float(i)*.45),float(i)*5.1)); v=1.-abs(v*2.-1.); s+=a*v; n+=a; p=mat2(1.65,1.15,-1.15,1.65)*p; a*=mix(.34,.56,u_detail); } return s/n; }
float body(vec2 p){ float b=vn(p*.55+vec2(u_time*.02,3.))*.62+vn(p*1.2+vec2(u_time*.026,9.))*.38; return b+(puff(p*1.35)-.5)*.42; }
vec4 effect(vec2 uv, vec2 p){
  float persp=1.+.55*(.5-uv.y); vec2 q=vec2(p.x,p.y*1.35)*u_scale*persp*1.5+vec2(2.3,0.); q+=.06*u_ptr.xy*u_over;
  float th=mix(.78,.3,u_cover), d=body(q), den=smoothstep(th,th+.2,d);
  vec2 L=normalize(vec2(-.55,.8)); float sh=0.; for(int i=1;i<=4;i++){ float k=float(i); sh+=max(body(q+L*.085*k*k*.55)-th+.02,0.)*(1.1-.18*k); }
  float lit=exp(-sh*2.1), thick=smoothstep(th,th+.42,d);
  float glow=exp(-1.7*length(p-vec2(-.7*u_res.x/u_res.y,1.05)));
  vec3 sky=mix(okm(okm(u_bg,u_c1,.62),okm(u_bg,u_c2,.5),smoothstep(-.4,1.2,p.y)),okm(u_bg,u_c2,mix(.62,.18,uv.y)),u_dark);
  sky=okm(sky,mix(mix(u_bg,vec3(1.),.5),u_c1,u_dark),(1.-uv.y)*mix(.75,.12,u_dark)); sky=mix(sky,u_c4,glow*mix(.35,.12,u_dark)*u_light);
  vec3 dark=mix(okm(okm(u_bg,u_c2,.3),u_c1,.12),okm(u_bg,u_c2,.38),u_dark), hi=mix(okm(vec3(1.),u_c4,.16),okm(u_c2,u_c4,.72),u_dark);
  vec3 c=okm(dark,hi,clamp(lit*(.8+.5*u_light)-.1*thick,0.,1.)*mix(1.,.85,u_dark));
  c+=mix(vec3(.12),u_c4*.3,u_dark)*(1.-thick)*lit*u_light;
  c=okm(c,u_c3,mix(.10,.12,u_dark)*(1.-lit)*smoothstep(.7,-.6,p.y));
  return vec4(fine(okm(sky,c,den*mix(.75,1.,thick))),1.);
}`),
});
