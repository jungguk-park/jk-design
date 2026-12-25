import G from '@gyeol/core';
import { film } from '../_kit.js';
import { params } from './item.json';
G.media('halftone', {
  params, still: true,
  setup: film(params, `
vec4 effect(vec2 uv){
  vec2 px = uv*u_res/u_dpr; mat2 r = rot(radians(u_angle));
  vec2 g = r*px/u_cell, c = floor(g)+.5; vec2 cuv = (transpose(r)*c*u_cell)*u_dpr/u_res;
  float l = luma(src(clamp(cuv,0.,1.)).rgb);
  /* on dark paper the dots carry the light instead of the shade, so the picture never turns negative */
  float flip = step(luma(u_paper),luma(u_ink)); vec3 ink = mix(u_ink,vec3(1.),.45*flip); float rad = sqrt(mix(1.-clamp(l*1.05,0.,1.),l*l*1.1,flip))*.78;
  float d = length(g-c), aa = 1.2/(u_cell*u_dpr);
  vec3 dots = mix(u_paper, ink, 1.-smoothstep(rad-aa, rad+aa, d));
  float reveal = smoothstep(0.,.25, u_hover*1.6 - distance(uv*vec2(u_res.x/u_res.y,1.), u_ptr.xy*vec2(u_res.x/u_res.y,1.)));
  return vec4(mix(dots, src(uv).rgb, reveal), 1.);
}`),
});
