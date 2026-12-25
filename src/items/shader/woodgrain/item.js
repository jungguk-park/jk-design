import G from '@gyeol/core';
import { shader } from '@gyeol/gl';
import { KIT } from '../_kit.js';
import { params } from './item.json';
G.fx('woodgrain', {
  params,
  setup: shader(params, KIT + `
vec4 effect(vec2 uv, vec2 p){
  float t=u_time*.03; vec3 w; vec2 f;
  if(u_cut<.5){ float z=p.x*.16; w=vec3(p.y*1.05+.18+.1*snoise(vec2(z*2.4,1.)),.2+z*.85+.2*sin(z*2.3+t)+.12*snoise(vec2(z*3.,p.y*.5+t)),p.x*.32); f=vec2(p.x*2.2,p.y*95.); }
  else { vec2 c=p-vec2(.42*u_res.x/u_res.y,.08); w=vec3(c,0.); float a=atan(c.y,c.x); f=c*70.; }
  float r0=length(w.xy), lob=.0; vec2 dir=w.xy/max(r0,.001);
  lob=.075*snoise(dir*1.1+vec2(w.z*.8,t))+.035*snoise(dir*2.6+vec2(3.,w.z*1.5+r0))+.014*snoise(w.xy*4.+w.z*2.);
  if(u_cut>.5) lob=.05*snoise(w.xy*.75+t)+.012*snoise(w.xy*1.9+7.)+.004*snoise(w.xy*7.);
  float r=r0*(1.+lob*1.5)+lob*.4, k=r*mix(10.,13.,u_cut)*u_scale; k+=.55*snoise(vec2(k*.17,2.)); 
  float id=floor(k), x=fract(k), wd=fwidth(k), yr=hash21(vec2(id,4.));
  float late=pow(x,mix(2.4,5.,yr)), aa=clamp(wd*1.6,.03,.6); late*=1.-smoothstep(1.-aa,1.,x); late=mix(late,.28,smoothstep(.5,1.4,wd));
  late*=.62+.5*yr; float broad=vn(vec2(k*.23,7.));
  float fib=vn(vec2(f.x,f.y))*.6+vn(vec2(f.x*2.3,f.y*2.7))*.4; float pores=0.;
  if(u_cut<.5){ vec2 g=vec2(p.x*5.+hash21(vec2(floor(p.y*130.),1.))*9.,p.y*130.); vec2 gi=floor(g), gf=fract(g); float hr=hash21(gi); pores=step(.72,hr)*smoothstep(.5,.2,abs(gf.y-.5))*smoothstep(0.,.12,gf.x)*smoothstep(.35+.6*hr,.2,gf.x)*(.35+.65*late); }
  else { float a=atan(p.y-.08,p.x-.42*u_res.x/u_res.y); float ray=vn(vec2(cos(a),sin(a))*52.+r*.35); pores=smoothstep(.7,.95,ray)*.14; }
  vec3 pale=mix(okm(mix(u_bg,vec3(1.),.3),okm(u_c4,u_c3,.24),.5),okm(u_bg,okm(u_c3,u_c4,.4),.3),u_dark), deep=mix(okm(okm(u_c4,u_c3,.62),u_c2,.22),okm(u_bg,okm(u_c3,u_c4,.3),.62),u_dark);
  if(u_dark>.5){ pale=okm(u_bg,okm(u_c3,u_c4,.4),.27); }
  vec3 c=okm(pale,deep,(late*.85+broad*.22+(fib-.5)*.34*u_pore)*u_contrast);
  c=okm(c,mix(deep*.62,u_bg*.6,u_dark),pores*u_pore*mix(.7,.8,u_dark));
  float ch=sin((u_cut<.5?p.x*1.7+3.*vn(vec2(p.x*.9,p.y*2.2)):r*2.+1.5*vn(p*.7))+u_ptr.x*2.2*u_over+u_time*.12)*.5+.5; c*=1.+(ch-.5)*.13*u_sheen*(.4+fib);
  c+=pow(ch,5.)*.055*u_sheen*(1.-late)*mix(1.,.6,u_dark);
  if(u_cut>.5) c*=1.-.1*smoothstep(.2,2.4,r0);
  return vec4(fine(c),1.);
}`),
});
