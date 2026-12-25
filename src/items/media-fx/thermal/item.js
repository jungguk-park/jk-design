import G from '@gyeol/core';
import { film, trail, OK } from '../_kit.js';
import { params } from './item.json';
G.media('thermal', {
  params, still: true,
  setup: (ctx) => film(params, OK + `
uniform sampler2D u_trail;
/* cool to warm bends through violet, as far as the theme has colour at all */
vec3 iron(float t){ vec3 a=toOk(u_c2),b=toOk(u_c3); float k=min(length(a.yz),length(b.yz)); return fromOk(mix(a,b,t)+vec3(-.02,k*1.05,-k*.62)*4.*t*(1.-t)); }
vec3 heat(float t){ vec3 k=mix(u_c2*.16,u_bg*.30,.35*u_dark); float s=t*4.; return s<1.?mixOk(k,u_c2,s):s<2.?iron(s-1.):s<3.?mixOk(u_c3,u_c4,s-2.):mixOk(u_c4,vec3(1.,.995,.97),s-3.); }
vec4 effect(vec2 uv){
  vec2 a=vec2(u_res.x/u_res.y,1.); float warm=clamp(texture(u_trail,uv).b*u_warmth*1.5,0.,1.);
  uv += warm*.012*vec2(snoise(uv*a*7.+vec2(0.,-u_time*1.4)),snoise(uv*a*7.+vec2(9.,-u_time*1.4)));
  float l=0.,w=0.; for(int i=0;i<32;i++){ float an=float(i)*2.39996+hash21(gl_FragCoord.xy)*.6,r=sqrt(float(i)/32.)*u_soft*2.2*u_dpr; float k=1.-float(i)/44.; l+=k*luma(src(uv+vec2(cos(an),sin(an))*r/u_res).rgb); w+=k; } l=clamp((l/w-.5)*u_contrast+.5,0.,1.);
  l=clamp(l*.94+warm*.62,0.,1.); vec3 c=heat(l);
  if(u_bands>.5){ float v=l*u_bands, f=max(fwidth(v),1e-4); float ln=1.-smoothstep(.4,1.5,abs(fract(v)-.5)/f); c=mix(c,mix(c*.55,c*1.35,step(l,.45)),ln*.55*smoothstep(1.2,.25,f)); c=mix(c,heat((floor(v+.5))/u_bands),.35); }
  c+=(hash21(gl_FragCoord.xy)-.5)*.022; return vec4(c,1.);
}`, trail({ radius: 0.1, keep: 0.976, drag: 0.25 }))(ctx),
});
