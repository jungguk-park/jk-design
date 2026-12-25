import G from '@gyeol/core';
import { film, OK, WIPE } from '../_kit.js';
import { params } from './item.json';
G.media('duotone', {
  params, still: true,
  setup: film(params, OK + WIPE + `
vec4 effect(vec2 uv){
  vec3 o = src(uv).rgb; float l = clamp((pow(luma(o),.92)-.5)*u_contrast+.5+u_shift, 0., 1.);
  vec2 px = gl_FragCoord.xy/u_dpr; float g = hash21(floor(px*1.4))-.5 + .6*(hash21(floor(px*.7)+9.)-.5);
  l = clamp(l + g*u_grain*.26*(1.-abs(l*2.-1.)*.6), 0., 1.);
  vec3 deep = toOk(u_shadow); deep = vec3(min(deep.x*.42,.26), deep.yz*.62); vec3 mid = toOk(u_shadow); mid.x = min(mid.x,.62); vec3 hi = toOk(u_light); hi.x = max(hi.x,.86);
  vec3 c = fromOk(l<.42 ? mix(deep,mid,smoothstep(0.,1.,l/.42)) : mix(mid,hi,smoothstep(0.,1.,(l-.42)/.5)));
  /* the true colour soaks in through the paper grain */
  float n = fbm(uv*vec2(u_res.x/u_res.y,1.)*3.)*.10; float r = wipe(uv+n,.5);
  return vec4(mix(c, o, r), 1.);
}`),
});
