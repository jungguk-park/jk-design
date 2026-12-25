import G from '@gyeol/core';
import { shader } from '@gyeol/gl';
import { KIT } from '../_kit.js';
import { params } from './item.json';
G.fx('prism', {
  params,
  setup: shader(params, KIT + `
/* what stands behind the glass: a sun and two slow beams */
float back(vec2 p){ float t=u_time*.16, a=u_res.x/u_res.y; vec2 c=vec2(a*.42+.16*sin(t),.12+.12*cos(t*1.3))+u_ptr.xy*.12*u_over; float d=length(p-c); float s=smoothstep(.56,.5,d)*(.72+.28*smoothstep(-.5,.5,p.y-c.y)); s+=.3*exp(-d*1.5);
  vec2 q=rot(-.5+.12*sin(t*.7))*p; s+=.5*smoothstep(.1,.055,abs(q.y+.42+.12*sin(t*.9)))*smoothstep(-a*1.2,a*.6,q.x); s+=.3*smoothstep(.3,.04,abs(q.y-.72))*smoothstep(-a,a,q.x); return s; }
vec3 hue(float x){ return x<.333?mix(u_c3,u_c4,x*3.):x<.667?mix(u_c4,u_c1,x*3.-1.):mix(u_c1,u_c2,x*3.-2.); }
vec4 effect(vec2 uv, vec2 p){
  mat2 r=rot(radians(u_angle)); vec2 q=r*p; float u=q.x*u_rods*.5+.3+u_time*.008, id=floor(u), x=u-id, w=fwidth(u);
  float rk=hash21(vec2(id,3.)), cut=mix(.36,.64,rk), L=step(x,cut), fx=L>.5?x/cut:(x-cut)/(1.-cut);
  float sl=(L>.5?-1.:1.)*mix(.75,1.25,rk); vec2 dir=transpose(r)*vec2(1.,.16*sl); float curve=(fx-.5)*.5;
  vec3 col=vec3(0.),ws=vec3(0.); float av=0., jit=hash21(gl_FragCoord.xy)-.5;
  for(int i=0;i<9;i++){ float k=(float(i)+.5+jit*.9)/9.; vec3 hc=hue(k); hc*=hc; float o=u_bend*(.34*sl+curve*.35)*(1.+(k-.5)*.62*u_split); float b=back(p+dir*o); col+=b*hc; ws+=hc; av+=b; }
  col=col/ws*u_light; av*=u_light/9.; vec3 df=col-av;
  float face=L>.5?mix(.35,.75,fx):mix(1.,.55,fx);
  vec3 dk=mix(okm(okm(u_bg,u_c1,.18),u_c2,.16*(1.-face)),okm(u_bg*.8,u_c2,.34*face),u_dark), lt=mix(vec3(1.),okm(u_c4,vec3(1.),.35)*.92,u_dark);
  vec3 c=mix(dk,lt,clamp(av,0.,1.)*mix(.92,.74,u_dark)); c+=df*mix(1.05,1.0,u_dark); 
  float sat=length(df); vec3 hx=normalize(max(col,0.)+1e-3)*1.25; c=mix(c,hx,clamp(sat*1.1,0.,.5)*mix(.75,.4,u_dark));
  float e1=smoothstep(w*1.6,0.,abs(x-cut)), e0=smoothstep(w*1.4,0.,min(x,1.-x)); c+=e1*mix(.3,.2,u_dark)*(.35+av); c*=1.-e0*mix(.16,.5,u_dark); c+=mix(.035,.022,u_dark)*(face-.5)*2.;
  return vec4(fine(c),1.);
}`),
});
