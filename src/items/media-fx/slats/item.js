import G from '@gyeol/core';
import { film } from '../_kit.js';
import { params } from './item.json';
G.media('slats', {
  params, reveal: true, still: true,
  setup: film(params, `
vec4 effect(vec2 uv){
  if(u_progress>=1.) return src(uv);
  bool v=u_axis<.5; float s=v?uv.x:1.-uv.y, o=v?uv.y-.5:uv.x-.5; float i=floor(s*u_count), f=fract(s*u_count)-.5; float asp=(v?u_res.y/u_res.x:u_res.x/u_res.y)*u_count;
  float t=clamp((u_progress-(i/max(1.,u_count-1.))*u_stagger*.72)/(1.-u_stagger*.72),0.,1.); t=1.-pow(1.-t,3.); float an=(1.-t)*1.62; float c=cos(an), sn=sin(an);
  /* ray against a turned slat: depth in units of slat width */
  float D=4.2; float x=f*D/(D*c-f*sn+1e-5); float z=x*sn; float w=D/(D+z); if(abs(x)>.5||c<=.003) return vec4(0.);
  float y=o/w; if(abs(y)>.5) return vec4(0.); float g=(i+.5+x)/u_count; vec2 q=v?vec2(g,y+.5):vec2(y+.5,1.-g);
  float px=fwidth(x)*1.2; float al=t>=.999?1.:smoothstep(.5,.5-px,abs(x)); vec3 col=src(q).rgb;
  float sh=mix(.30,1.,pow(c,1.3)); col*=sh; float gl=exp(-pow((an-.72-x*.5)*3.6,2.)); col+=gl*.34; col=mix(col,u_back*mix(.55,1.,c),smoothstep(.30,.0,c)*.85); col=mix(col,vec3(1.),.35*(1.-t)*smoothstep(.5-px*2.5,.5-px,abs(x)));
  return vec4(col,al*smoothstep(.0,.05,t));
}`),
});
