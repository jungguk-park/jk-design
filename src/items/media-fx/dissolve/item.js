import G from '@gyeol/core';
import { film } from '../_kit.js';
import { params } from './item.json';
G.media('dissolve', {
  params, reveal: true, still: true,
  setup: film(params, `float order(vec2 uv){ vec2 a=vec2(u_res.x/u_res.y,1.); return u_from<.5?uv.x:u_from<1.5?1.-uv.y:u_from<2.5?length((uv-.5)*a)/length(a*.5):hash21(floor(uv*a*5.)); }
vec4 effect(vec2 uv){
  if(u_progress>=1.) return src(uv);
  vec2 a=vec2(u_res.x/u_res.y,1.), q=uv*a*u_scale; float n=fbm(q+.35*vec2(fbm(q*1.7),fbm(q*1.7+9.)))*.5+.5; n+=.05*snoise(q*14.);
  float f=(u_from>2.5?0.:order(uv)*.62)+clamp(n,0.,1.)*(u_from>2.5?1.:.38); float w=.085*u_edge+.004; float d=mix(-w*.6,1.+w*2.2,u_progress)-f; /* >0 revealed */
  float px=fwidth(d)+1e-4; float al=smoothstep(-px,px,d); float k=clamp(d/w,0.,1.);
  vec3 c=src(uv+.02*(1.-k)*vec2(snoise(q*3.),snoise(q*3.+5.))).rgb;
  float fl=.75+.25*snoise(q*5.+u_time*2.); vec3 char_=c*vec3(.16,.10,.08); c=mix(char_,c,smoothstep(.22,1.,k+.18*snoise(q*7.)));
  float em=exp(-k*mix(9.,5.,fl))*step(.01,u_edge); c+=u_glow*em*1.5+u_hot*pow(em,4.)*1.4;
  /* sparks run ahead of the edge */
  vec2 g=q*13.; vec2 id=floor(g); vec2 o=g-id-.2-.6*hash22(id); float sp=smoothstep(.13,.03,length(o))*step(.80,hash21(id+3.))*smoothstep(-.10*u_edge-.001,-.01,d)*step(d,0.)*fl*step(.01,u_edge);
  c=mix(mix(u_glow,u_hot,.5)*1.25,c,al); return vec4(c,max(al,sp));
}`),
});
