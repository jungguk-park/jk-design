import G from '@gyeol/core';
import { shader } from '@gyeol/gl';
import { KIT } from '../_kit.js';
import { params } from './item.json';
G.fx('dots-grid', {
  params,
  setup: shader(params, KIT + `
vec4 effect(vec2 uv, vec2 p){
  float gp=u_gap*u_dpr, un=2./u_res.y; vec2 px=gl_FragCoord.xy-.5*u_res, g=px/gp, id=floor(g); float m=0., hot=0., tone=0., t=u_time*.35;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 c=id+vec2(i,j)+.5, w=c*gp*un; vec2 d=w-u_ptr.xy; float r=length(d)+1e-4, k=u_over*exp(-r*r/(u_reach*u_reach*.4));
    float n=snoise(w*.75+vec2(t*.4,-t*.25)), wv=sin(w.x*1.6+w.y*2.1+n*2.6-t*2.)*.5+.5; wv=pow(wv,3.)*u_wave;
    vec2 off=d/r*k*u_push*.95*smoothstep(0.,.25,r)+u_wave*.16*vec2(n,snoise(w*.75+vec2(9.,t*.3)));
    vec2 q=(g-c)-off; float s=u_size/u_gap*.5*(1.05+1.1*wv+1.9*k), aa=.7/gp, l;
    if(u_shape<.5) l=length(q)-s; else if(u_shape<1.5){ vec2 a=abs(q); l=max(min(a.x,a.y)-s*.36,max(a.x,a.y)-s*1.9); } else { float an=n*2.2+k*atan(d.y,d.x); q=rot(-an)*q; q.x-=clamp(q.x,-s*2.6-k*.1,s*2.6+k*.1); l=length(q)-s*.55; }
    float cov=smoothstep(aa,-aa,l)*mix(.72,1.,clamp(wv*1.3+k,0.,1.)); if(cov>m){ m=cov; hot=k; tone=wv; } }
  float gl=u_over*exp(-dot(p-u_ptr.xy,p-u_ptr.xy)/(u_reach*u_reach*.7));
  vec3 bg=okm(u_bg,u_c1,mix(.06,.1,u_dark)*gl+.03), ink=mix(okm(okm(u_c1,u_c2,.45),u_bg,.12),okm(u_c2,u_c1,.7+.3*tone),u_dark); ink=okm(ink,mix(u_c3,u_c4,u_dark*.35),smoothstep(.12,.8,hot));
  return vec4(okm(bg,ink,m*mix(.2,1.,max(quiet(uv,u_quiet),hot))),1.);
}`),
});
