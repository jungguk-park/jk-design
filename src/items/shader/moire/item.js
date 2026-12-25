import G from '@gyeol/core';
import { shader } from '@gyeol/gl';
import { KIT } from '../_kit.js';
import { params } from './item.json';
G.fx('moire', {
  params,
  setup: shader(params, KIT + `
float grating(vec2 q,float k,float duty){ float d=u_kind<.5?length(q):q.y; float v=d*k, w=fwidth(v)*.75; float f=abs(fract(v)-.5); return smoothstep(duty*.5+w,duty*.5-w,f); }
vec4 effect(vec2 uv, vec2 p){
  float t=u_time*.12, k=u_res.y/(2.*u_pitch*u_dpr); vec2 a=u_res.x>u_res.y?vec2(.34*u_res.x/u_res.y,.05):vec2(.2,.4), w=u_bend*.1*vec2(snoise(p*.7+t),snoise(p*.7+5.-t));
  vec2 o=u_offset*(vec2(sin(t*1.3),cos(t))*.3+(u_ptr.xy-a)*.25*u_over);
  vec2 q1=p-a+w, q2=u_kind<.5?p-a-o-w*.6:rot(.05+u_offset*.16*sin(t*.8+1.))*(p-a+w*.4-o*.3);
  float duty=.5, A=grating(q1,k,duty), B=grating(q2,k*(1.+.035*u_offset),duty);
  /* the slow beat between the two gratings, used only for colour */
  float beat=u_kind<.5?(length(q2)*k*(1.+.035*u_offset)-length(q1)*k):(q2.y*k*(1.+.035*u_offset)-q1.y*k); float bc=.5+.5*cos(beat*6.2832);
  float fade=mix(1.,smoothstep(2.3,.3,length(p-a)),.55), al=u_contrast*fade*mix(.2,1.,quiet(uv,u_quiet));
  vec3 bg=okm(u_bg,u_c1,.05), i1=mix(okm(u_c1,u_c2,.2+.5*bc),okm(u_c2,u_c1,.2+.8*bc),u_dark), i2=mix(okm(u_c1,u_c3,.7*(1.-bc)),okm(okm(u_c2,u_bg,.3),u_c4,.55*(1.-bc)),u_dark);
  vec3 c=okm(bg,i1,A*al*.85); vec3 both=mix(okm(i1,i2,.5)*.8,1.-(1.-i1)*(1.-i2*.6),u_dark); c=okm(c,mix(i2,both,A),B*al*.85);
  return vec4(c,1.);
}`),
});
