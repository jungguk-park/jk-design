import G from '@gyeol/core';
import { shader } from '@gyeol/gl';
import { KIT } from '../_kit.js';
import { params } from './item.json';
G.fx('smoke', {
  params, maxPixels: 1.5e6,
  setup: shader(params, KIT + `
vec4 effect(vec2 uv, vec2 p){
  float t=u_time*.32, h=uv.y, a=u_res.x/u_res.y, x0=u_x*a*.92;
  float bend=u_over*.3*exp(-6.*(p.y-u_ptr.y)*(p.y-u_ptr.y))*exp(-3.*abs(u_ptr.x-p.x))*sign(p.x-u_ptr.x);
  float rise=smoothstep(.12,1.,h), up=h*2.6-t; vec3 acc=vec3(0.); float den=0., warm=0.;
  float amp=u_curl*rise; float w1=snoise(vec2(up*.42,3.))*.42, w2=snoise(vec2(up*.85,t*.18+8.))*.2;
  /* one sheet of strands: where neighbours cross, the sheet folds and brightens */
  for(int i=0;i<36;i++){ float v=(float(i)+.5)/36.*2.-1., s=sign(v);
    float ph=v*1.25+.25*sin(up*1.1+v*2.);
    float x=x0+bend+w1*amp+w2*amp*(1.+.4*v)+rise*u_spread*(.36*sin(ph+up*1.5+1.1*sin(up*.8+v*.9))*(.35+.65*rise)+.15*rise*sin(v*3.2-up*2.1+t*.4));
    x+=rise*rise*u_curl*.13*sin(up*4.2+v*4.6+1.3*sin(up*1.9));
    float wd=mix(.0045,.012+.026*u_spread,rise*rise*.6+rise*.4), d=(p.x-x)/wd; den+=mix(1.,.62,rise)/(1.+d*d*.9)*(1.-.35*v*v); warm+=v*exp(-d*d*.2);
  }
  den*=mix(.1,.085,rise)*smoothstep(0.,.05,h)*(1.-.55*smoothstep(.7,1.2,h)); den=1.-exp(-den*u_density*1.5);
  float halo=exp(-pow(abs(p.x-x0-w1*amp)/(.1+.6*rise*u_spread),2.))*.16*u_density*rise;
  vec3 bg=okm(u_bg,mix(u_c2,u_c2*.7,u_dark),mix(.05,.16,u_dark)*smoothstep(1.9,.0,length((p-vec2(x0,0.))*vec2(.7,1.))));
  vec3 ink=mix(okm(u_c2,u_c1,.35*rise),okm(mix(u_c4,vec3(1.),.35),u_c1,.45*rise),u_dark); ink=okm(ink,u_c3,clamp(warm*.05,0.,.3)*rise);
  vec3 c=okm(bg,ink,clamp(den+halo,0.,1.)*mix(.82,.85,u_dark));
  vec2 e=p-vec2(x0,-1.+.03); float g=exp(-dot(e,e)*900.)+.22*exp(-dot(e,e)*42.); c=mix(c,u_c3,u_ember*clamp(g*(.8+.2*sin(u_time*1.3)),0.,1.));
  return vec4(fine(c),1.);
}`),
});
