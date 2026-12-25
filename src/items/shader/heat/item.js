import G from '@gyeol/core';
import { sim } from '../_kit.js';
import { params } from './item.json';
G.fx('heat', {
  params,
  setup: sim(params, {
    cells: 320, hz: 60, warm: 420,
    step: `
/* x: temperature */
vec4 step_(vec2 uv){
  float T=S(uv).x, a=u_res.x/u_res.y; vec2 p=(uv*2.-1.)*vec2(a,1.); float e=.02,t=u_time*.16; vec2 k=p*vec2(1.5,1.1)+vec2(0.,-t*1.3);
  float n0=snoise(k),nx=snoise(k+vec2(e,0.)),ny=snoise(k+vec2(0.,e)); vec2 v=vec2(ny-n0,n0-nx)/e*.0021; k=p*3.7+vec2(5.,-t*2.1); n0=snoise(k);nx=snoise(k+vec2(e,0.));ny=snoise(k+vec2(0.,e)); v+=vec2(ny-n0,n0-nx)/e*.0008; v.y+=.0065*u_rise*smoothstep(.02,.8,T);
  vec2 q=uv-v*vec2(1./a,1.); vec2 d=u_px*1.4; float n=S(q).x*.6+(S(q+vec2(d.x,0.)).x+S(q-vec2(d.x,0.)).x+S(q+vec2(0.,d.y)).x+S(q-vec2(0.,d.y)).x)*.1;
  n*=1.-mix(.002,.013,u_cool);
  for(int i=0;i<4;i++){ float f=float(i); vec2 c=vec2(a*(.08+.3*f-.12*step(2.5,f))+.16*sin(t*1.1+f*2.1),-.78+.38*sin(t*.8+f*2.7)+.13*f); if(a<1.) c.x=a*(.55*sin(f*2.2+t)); float r=.2+.09*sin(f*3.+t*1.7); vec2 o=(p-c)*vec2(1.,1.25); n+=.034*u_heat*exp(-dot(o,o)/(r*r))*(.7+.5*sin(t*2.3+f*1.7)); }
  vec2 m=(u_mouse.xy*2.-1.)*vec2(a,1.), md=u_mouse.zw*2.*vec2(a,1.); float s=clamp(dot(p-m,-md)/max(dot(md,md),1e-7),0.,1.); float l=length(p-m+md*s); n+=u_touch*.075*exp(-l*l*70.)*u_press; return vec4(min(n,1.6),0.,0.,0.);
}`,
    view: `
vec3 ramp(float x){ vec3 a=u_bg, b=mix(okm(u_bg,u_c1,.62),u_c2,u_dark), c=mix(okm(u_c1,u_c4,.55),okm(u_c1,u_c2,.25),u_dark), d=mix(u_c4,u_c3,u_dark), e=mix(u_c3,u_c4,u_dark); return x<.25?okm(a,b,x*4.):x<.5?okm(b,c,x*4.-1.):x<.75?okm(c,d,x*4.-2.):okm(d,e,x*4.-3.); }
vec4 effect(vec2 uv, vec2 p){
  float T=S(uv).x, x=(1.-exp(-T*1.25))*mix(.25,1.,quiet(uv,u_quiet)); x+=(hash21(gl_FragCoord.xy)-.5)*.02; vec3 c=ramp(clamp(x*1.12+.02,0.,1.));
  float y=S(uv).x*7., w=fwidth(y)+1e-4, ln=smoothstep(w*1.3,w*.3,abs(fract(y-.5)-.5))*smoothstep(.06,.2,T); c=mix(c,mix(okm(c,u_c2,.7),okm(c,vec3(1.),.45),u_dark),ln*u_lines*mix(.35,1.,quiet(uv,u_quiet)));
  return vec4(fine(c),1.);
}`,
  }),
});
