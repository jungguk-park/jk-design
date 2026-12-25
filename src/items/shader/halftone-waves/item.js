import G from '@gyeol/core';
import { shader } from '@gyeol/gl';
import { KIT } from '../_kit.js';
import { params } from './item.json';
G.fx('halftone-waves', {
  params,
  setup: shader(params, KIT + `
float sea(vec2 q){ float t=u_time*.22; vec2 w=q+.35*vec2(snoise(q*.5+t*.4),snoise(q*.5+7.-t*.3)); return sin(w.x*1.1+w.y*2.7+t*2.+1.3*sin(w.x*.8-t))*.6+.4*snoise(w*vec2(.6,1.1)-t*.5); }
vec2 light(vec2 q){ float e=.02,h=sea(q); vec2 g=vec2(sea(q+vec2(e,0.))-h,sea(q+vec2(0.,e))-h)/e; vec3 n=normalize(vec3(-g*.42,1.)); return vec2(dot(n,normalize(vec3(-.45,.75,.55))),h); }
float plate(vec2 px,float ang,float cell,float key,out vec2 lit){
  mat2 r=rot(ang); vec2 g=r*px/cell, c=floor(g)+.5, w=(transpose(r)*c*cell*u_dpr*2./u_res-1.)*vec2(u_res.x/u_res.y,1.);
  lit=light(w*u_scale); float bump=.22*u_over*exp(-7.*dot(w-u_ptr.xy,w-u_ptr.xy));
  float tone=mix(1.-smoothstep(-.35,.95,lit.x),smoothstep(-.1,1.,lit.y),key)+bump; tone=mix(tone,1.-tone,u_dark*(1.-key));
  float rad=sqrt(clamp(tone*quiet(w*vec2(u_res.y/u_res.x,1.)*.5+.5,u_quiet)*u_ink*mix(1.,u_second*1.1,key),0.,1.)/3.1416)*1.22, aa=.75/(cell*u_dpr);
  vec2 d=abs(g-c); float l=mix(length(d),(d.x+d.y)*.78,smoothstep(.42,.6,rad)); return smoothstep(rad+aa,rad-aa,l)*step(.03,rad);
}
vec4 effect(vec2 uv, vec2 p){
  vec2 px=gl_FragCoord.xy/u_dpr, l1,l2; float a=radians(u_angle);
  float A=plate(px,a,u_cell,0.,l1), C=plate(px+vec2(1.5,-1.),a+1.05,u_cell,1.,l2);
  vec3 paper=okm(u_bg,u_c1,.05+.1*smoothstep(-1.,1.,l1.y)*(1.-u_dark*.5));
  vec3 i1=mix(okm(u_c1,u_c2,.25+.35*(1.-uv.y)),okm(u_c2,u_bg,.25),u_dark), i2=mix(okm(u_c3,u_bg,.2),okm(u_bg,u_c1,.8),u_dark); if(u_dark>.5) i2=okm(i2,u_c3,smoothstep(.35,.95,l2.y));
  vec3 c=paper; c=mix(c,i2,C*mix(.85,.8,u_dark)); c=mix(c,mix(i1*mix(vec3(1.),i2*1.15,C*.6),1.-(1.-i1)*(1.-i2*C*.5),u_dark),A*.92);
  return vec4(c,1.);
}`),
});
