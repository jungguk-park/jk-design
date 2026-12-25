import G from '@gyeol/core';
import { shader } from '@gyeol/gl';
import { KIT } from '../_kit.js';
import { params } from './item.json';
G.fx('grain-gradient', {
  params, maxPixels: 1.8e6,
  setup: shader(params, KIT + `
vec4 effect(vec2 uv, vec2 p){
  vec2 q=p*u_scale+u_seed*4.17; float t=u_time*.06;
  vec2 a=vec2(snoise(q*.8+t), snoise(q*.8+vec2(5.2,1.3)-t));
  vec2 b=q+u_warp*.55*a; b+=u_warp*.3*vec2(snoise(b*1.1+vec2(1.7,9.2)+t*1.4), snoise(b*1.1+vec2(8.3,2.8)-t));
  float f=snoise(b*.75), g=snoise(b*.6+vec2(11.,-t)), h=snoise(b*1.05+vec2(-t,21.));
  float n=hash21(gl_FragCoord.xy)+hash21(gl_FragCoord.xy+91.7)-1.;
  float j=n*.16*u_grain;
  vec3 deep=mix(okm(u_c2,u_bg,.3),u_c2,u_dark);
  vec3 c=okm(u_bg,u_c1,smoothstep(-.55,.75,f+j)*u_amount);
  c=okm(c,deep,smoothstep(.0,.95,g+j)*u_amount*.95);
  c=okm(c,u_c3,smoothstep(.3,1.05,h+f*.25+j)*u_amount);
  c=okm(c,u_c4,smoothstep(.2,.95,dot(a,vec2(.6,-.6))+f*.3+j)*u_amount*mix(.9,.55,u_dark));
  c+=n*mix(.05,.075,u_dark)*u_grain;
  return vec4(c,1.);
}`),
});
