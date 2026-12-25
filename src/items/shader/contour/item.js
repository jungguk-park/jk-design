import G from '@gyeol/core';
import { shader } from '@gyeol/gl';
import { params } from './item.json';
G.fx('contour', {
  params,
  setup: shader(params, `
vec4 effect(vec2 uv, vec2 p){
  vec2 q = p*u_scale;
  float h = snoise(q*vec2(.55,.9) + vec2(u_time*.05, u_time*.03));
  h += .45*snoise(q*1.3 + h*.6 - u_time*.04);
  h += u_bump*u_over*exp(-3.5*dot(p-u_ptr.xy, p-u_ptr.xy));
  float v = h*u_lines*.5, w = fwidth(v)*u_weight*.75*max(u_dpr,1.);
  float line = 1.-smoothstep(w*.5, w*1.3, abs(fract(v)-.5));
  float major = step(.5, fract(floor(v)/4.+.01)*4.<.5 ? 1. : 0.);
  float m = smoothstep(-1.1, 1.2, h);
  vec3 ink = mix(u_c2, u_c1, m); ink = mix(ink, u_c3, smoothstep(.72,1.05,h)*.9);
  vec3 bg = mix(u_bg, mix(u_bg,u_c1,.16), m);
  return vec4(mix(bg, ink, line*mix(mix(.5,.6,u_dark),1.,major)), 1.);
}`),
});
