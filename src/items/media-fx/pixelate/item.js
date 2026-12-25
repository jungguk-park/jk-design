import G from '@gyeol/core';
import { film } from '../_kit.js';
import { params } from './item.json';
G.media('pixelate', {
  params, reveal: true, still: true,
  setup: film(params, `float order(vec2 uv){ vec2 a=vec2(u_res.x/u_res.y,1.); return u_from<.5?uv.x:u_from<1.5?1.-uv.y:u_from<2.5?length((uv-.5)*a)/length(a*.5):hash21(floor(uv*a*5.)); }
vec4 effect(vec2 uv){
  if(u_progress>=1.) return src(uv);
  vec2 px=uv*u_res/u_dpr; float P=u_progress*1.75; vec2 id,c; float t=0.,s=u_block,L=0.;
  /* walk down the quadtree until this cell has not had time to split again */
  for(int i=0;i<6;i++){ s=u_block/exp2(float(i)); id=floor(px/s); c=(id+.5)*s*u_dpr/u_res; t=clamp(P-order(clamp(c,0.,1.))*.55-hash21(id+float(i)*17.)*.2,0.,1.); L=float(i); if(t<(L+1.)/6.) break; }
  if(t<=0.) return vec4(0.); if(t>=.999) return src(uv);
  vec2 e=s*u_dpr/u_res*.25; vec3 a=(src(c).rgb*2.+src(c+e).rgb+src(c-e).rgb+src(c+vec2(e.x,-e.y)).rgb+src(c+vec2(-e.x,e.y)).rgb)/6.;
  float k=clamp(t*6.-L,0.,1.); vec2 f=abs(px-(id+.5)*s)/s; float in_=max(f.x,f.y), g=u_gap*mix(.09,.0,k)*(1.-L/6.);
  float grow=L<.5?smoothstep(0.,.45,k)*.5:.5; float al=smoothstep(grow-g+.6/s,grow-g-.6/s,in_);
  a*=1.+.30*(1.-smoothstep(0.,.35,k)); return vec4(a,L<.5?al:mix(1.,al,.55));
}`),
});
