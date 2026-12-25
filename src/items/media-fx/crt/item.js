import G from '@gyeol/core';
import { film } from '../_kit.js';
import { params } from './item.json';
G.media('crt', {
  params, 
  setup: film(params, `
vec3 beam(vec2 uv){ vec2 e=vec2(1.1*u_dpr/u_res.x,0.); return vec3(src(uv+e).r,src(uv).g,src(uv-e).b); }
vec4 effect(vec2 uv){
  vec2 p = uv*2.-1.; float as=u_res.x/u_res.y; p *= 1.+u_curve*vec2(.10,.13)*(p.yx*p.yx); p *= 1.+u_curve*.02;
  vec2 q = p*.5+.5; vec2 px = q*u_res/u_dpr;
  float jit = snoise(vec2(floor(px.y/u_line)*.21,u_time*9.))*.0009*u_noise; q.x += jit + .0035*u_noise*smoothstep(.985,1.,sin(q.y*2.1-u_time*.7))*sin(u_time*60.);
  vec3 c = beam(q); c = pow(c,vec3(2.2));
  /* halation: light scattered inside the glass */
  vec3 b = vec3(0.); for(int i=0;i<14;i++){ float a=float(i)*2.39996, r=(4.+float(i)*2.3)*u_dpr; vec3 s=src(q+vec2(cos(a),sin(a))*r/u_res).rgb; b+=pow(s,vec3(3.)); } b/=14.;
  float l = luma(c); float y = px.y/u_line; float w = mix(.22,.42,sqrt(clamp(l,0.,1.))); float d = fract(y)-.5; float beamY = exp(-d*d/(w*w)); c *= mix(1., beamY*1.42, .85);
  float t = mod(floor(gl_FragCoord.x/max(1.,floor(u_dpr+.5))),3.); vec3 m = vec3(t<.5,t>.5&&t<1.5,t>1.5); c *= mix(vec3(1.), m*1.95+.42, u_mask);
  c += b*u_glow*1.15; float roll = fract(q.y*.55+u_time*.085); c *= .94+.16*smoothstep(0.,.5,roll)*smoothstep(1.,.93,roll);
  c += (hash21(gl_FragCoord.xy+fract(u_time)*311.)-.5)*.05*u_noise;
  c = pow(max(c*1.32,0.),vec3(1./2.2));
  vec2 ed = (1.-abs(p))*vec2(as,1.); float cr=.09*u_curve+.004; vec2 k=max(cr-ed,0.); float in_ = 1.-smoothstep(cr-.012,cr+.002,length(k)); c *= smoothstep(0.,.42,min(ed.x,ed.y)+.20);
  /* one soft window reflected in the glass */
  vec2 h=p*vec2(as,1.)-vec2(-as*.55,.62); h=rot(.12)*h; float win=smoothstep(.34,.0,abs(h.x))*smoothstep(.22,.0,abs(h.y)); c += win*.075*u_curve*2.;
  return vec4(mix(vec3(.018), c, in_), 1.);
}`),
});
