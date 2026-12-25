import G from '@gyeol/core';
import { film, OK, WIPE } from '../_kit.js';
import { params } from './item.json';
G.media('dither-image', {
  params, still: true,
  setup: film(params, OK + WIPE + `
vec4 effect(vec2 uv){
  float s = max(1.,floor(u_pixel*u_dpr+.5)); vec2 q = floor(gl_FragCoord.xy/s), c = (q+.5)*s/u_res; vec3 o = clamp((src(c).rgb-.5)*u_contrast+.5,0.,1.); float l = luma(o);
  float th = u_pattern<.5 ? bayer8(q) : u_pattern<1.5 ? fract(52.9829189*fract(dot(q,vec2(.06711056,.00583715)))) : fract((q.x+q.y)/6.+.08)*.86+bayer8(q)*.14;
  vec3 r;
  if(u_palette<.5){ vec3 ink = u_ink*.62; r = u_dark>.5 ? mix(u_paper, mixOk(u_c4,u_c1,.35), step(th,l*.98)) : mix(ink, u_paper, step(th,pow(l,.9)*1.02)); }
  else if(u_palette<1.5){ vec3 a=mix(u_c2*.34,u_bg,u_dark*.8),b=u_c2,d=u_c3,e=u_dark>.5?u_c4:mix(u_c4,vec3(1.),.35); float k=floor(l*3.+th*.98); r = k<.5?a:k<1.5?b:k<2.5?d:e; }
  else { r = floor(o*3.+th)/3.; }
  /* reveal follows the same threshold, so pixels switch one by one */
  float w = wipe(c,.7); return vec4(w>=.999 ? src(uv).rgb : mix(r, src(c).rgb, step(th,w)*step(.001,w)), 1.);
}`),
});
