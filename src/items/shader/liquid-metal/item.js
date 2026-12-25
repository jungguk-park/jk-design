import G from '@gyeol/core';
import { shader } from '@gyeol/gl';
import { KIT } from '../_kit.js';
import { params } from './item.json';
G.fx('liquid-metal', {
  params,
  setup: shader(params, KIT + `
float surf(vec2 q){ float t=u_time*.16; for(int i=0;i<4;i++){ float k=float(i); q+=u_flow*vec2(.42*sin(q.y*(1.25+k*.42)+t*(1.+k*.23)+k*1.9),.38*cos(q.x*(1.1+k*.5)-t*(1.2-k*.17)+k*2.7)); }
  return sin(q.x*.95+t)*.5+cos(q.y*1.15-t*.7)*.5+.22*sin((q.x+q.y)*1.9+t)+.1*sin(q.x*3.1-q.y*2.3-t*1.4); }
/* studio: a dark floor, a bright cove, two strip lights */
float env(vec3 r){ float y=r.y+.22*r.x; float s=.62-.5*smoothstep(.0,.05,-y)+.62*smoothstep(-.02,-.62,y)-.5*smoothstep(-.62,-1.,y);
  s-=.34*smoothstep(.04,.36,y); s+=.75*smoothstep(.36,.43,y)*(1.-.75*smoothstep(.43,.95,y)); s+=.42*smoothstep(.16,.02,abs(r.x-.55+.15*y))*smoothstep(-.8,.4,y); s-=.3*smoothstep(.1,.02,abs(r.x+.62))*step(0.,y+.4); return clamp(s,.02,1.1); }
vec4 effect(vec2 uv, vec2 p){
  vec2 q=p*u_scale*1.7+vec2(2.,1.)+u_over*.25*(p-u_ptr.xy)*exp(-3.*dot(p-u_ptr.xy,p-u_ptr.xy)); float e=.004,h=surf(q); vec2 g=vec2(surf(q+vec2(e,0.))-h,surf(q+vec2(0.,e))-h)/e;
  vec3 n=normalize(vec3(-g*1.15,1.)); vec3 V=normalize(vec3(p*.16,1.)), r=reflect(-V,n); float fr=pow(1.-max(dot(n,V),0.),3.), c0=.05*u_chroma;
  float a=env(r), b=env(normalize(r+vec3(0.,c0+.06*fr*u_chroma,0.))), d=env(normalize(r-vec3(0.,c0+.06*fr*u_chroma,0.)));
  float s=mix(.52,a,u_contrast*1.25*mix(.25,1.,quiet(uv,u_quiet))); s=mix(s,1.,fr*.35);
  vec3 lo=mix(okm(u_c2,u_bg,.38),u_bg*.3,u_dark), md=mix(okm(u_bg,mix(u_c1,u_c2,.25),.28*u_tint+.06),okm(u_bg,mix(u_c2,u_c1,.45),.35+.4*u_tint),u_dark), hi=mix(vec3(1.),okm(vec3(.93),u_c1,.35*u_tint),u_dark);
  vec3 c=s<.45?okm(lo,md,smoothstep(.05,.45,s)):okm(md,hi,smoothstep(.45,1.05,s)*mix(1.,.8,u_dark));
  c=mix(c,u_c3,clamp((b-a)*1.1,0.,.5)*u_chroma); c=mix(c,u_c1,clamp((d-a)*1.1,0.,.5)*u_chroma); c=mix(c,u_c4,fr*.12*u_tint);
  return vec4(fine(c),1.);
}`),
});
