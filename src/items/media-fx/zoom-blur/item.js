import G from '@gyeol/core';
import { film, scrolled } from '../_kit.js';
import { params } from './item.json';
G.media('zoom-blur', {
  params, still: true,
  setup: scrolled(film(params, `
vec4 effect(vec2 uv){
  float v=min(abs(u_vel)*.9,1.4); float k=u_trigger<.5?u_hover:v; vec2 c=u_trigger<.5?u_ptr.xy:vec2(.5); vec2 as=vec2(u_res.x/u_res.y,1.); vec2 d=uv-c; float r=length(d*as); float s=k*u_strength*.42*smoothstep(.06,.95,r);
  uv=c+d*(1.-u_zoom*k); d=uv-c; float j=hash21(gl_FragCoord.xy); vec3 o=vec3(0.),w=vec3(0.); for(int i=0;i<22;i++){ float f=(float(i)+j)/22.; float g=1.-f*.72; vec3 m=g*mix(vec3(1.),vec3(1.5-f*1.4,1.1-abs(f-.5),.3+f*1.5),u_chroma); vec3 t=src(c+d*(1.-s*f)).rgb; t*=1.+.55*pow(luma(t),3.)*k; o+=t*m; w+=m; }
  o/=w; o*=1.-.30*k*smoothstep(.5,1.5,r); return vec4(o,1.);
}`)),
});
