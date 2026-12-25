import G from '@gyeol/core';
import { film, OK } from '../_kit.js';
import { params } from './item.json';
G.media('ink-reveal', {
  params, reveal: true, still: true,
  setup: film(params, OK + `
vec4 effect(vec2 uv){
  if(u_progress>=1.) return src(uv);
  float A=u_res.x/u_res.y; vec2 a=vec2(A,1.), q=uv*a; float P=u_progress; float R=length(a)*1.25;
  vec2 warp=.16*vec2(fbm(q*1.6+u_seed),fbm(q*1.6+u_seed+7.)); float fine=fbm(q*9.+u_seed)*.055*u_feather+snoise(q*38.)*.007*u_feather;
  float m=-9.;
  for(int i=0;i<12;i++){ float f=float(i); if(f>=u_drops) break; vec2 h=hash22(vec2(f*3.7+u_seed,f+1.3)); vec2 c=(u_drops<1.5?vec2(.5):mix(vec2(.10),vec2(.90),vec2(fract(h.x+f*.618),h.y)))*a; float t=clamp((P-f*.055)/(1.-f*.055),0.,1.); float r=R*(.10*smoothstep(0.,.08,t)+.90*pow(t,2.1)); float d=length(q-c+warp*min(1.,r*2.2)); m=max(m,step(1e-4,t)*(r-d*(1.+fine*3.))-1e-3); }
  m+=fine*.6; float px=fwidth(m)+1e-4, al=smoothstep(-px,px*1.5,m); if(al<=0.) return vec4(0.);
  vec3 o=src(uv).rgb; float l=luma(o); float grain=snoise(gl_FragCoord.xy/u_dpr*.55)*.5+.5;
  /* wet rim, pooled wash, then the photograph: first in ink tones, colour last */
  vec3 ink=u_dark>.5?u_ink*.94:u_ink; vec3 pap=mix(u_bg,u_dark>.5?vec3(0.):vec3(1.),.25); float pool=.5+.5*fbm(q*3.+warp*4.);
  vec3 wash=mix(ink,pap,.10+.34*pool+.05*grain); vec3 tone=mix(u_dark>.5?pap:ink,u_dark>.5?ink:pap,smoothstep(.02,.98,l));
  float dry=max(smoothstep(.10,.50,m),smoothstep(.72,.98,P)); float col=max(smoothstep(.34,.95,m),smoothstep(.80,1.,P));
  vec3 c=mix(wash,tone,dry); c=mix(c,mixOk(c,o,1.),col); float rim=exp(-m*42.)+.30*exp(-pow((m-.045)*55.,2.)); c=mix(c,ink,clamp(rim*.85,0.,1.)*(1.-smoothstep(.85,1.,P)));
  return vec4(c,al*mix(.93,1.,dry));
}`),
});
