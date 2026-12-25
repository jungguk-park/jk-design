import G from '@gyeol/core';
import { sim } from '../_kit.js';
import { params } from './item.json';
G.fx('ripples', {
  params,
  setup: sim(params, {
    cells: 480, hz: 60, warm: 420,
    step: `
/* x: height, y: height one step ago */
vec4 step_(vec2 uv){
  vec2 a=u_px; vec4 c=S(uv); float s=(S(uv+vec2(a.x,0.)).x+S(uv-vec2(a.x,0.)).x+S(uv+vec2(0.,a.y)).x+S(uv-vec2(0.,a.y)).x)*.2+(S(uv+a).x+S(uv-a).x+S(uv+vec2(a.x,-a.y)).x+S(uv+vec2(-a.x,a.y)).x)*.05-c.x;
  float h=c.x*2.-c.y+s*.62; h=mix(h,c.x,.004); h*=1.-mix(.0012,.014,u_damp); vec2 px=uv*u_res;
  float per=mix(420.,26.,sqrt(u_rain)), id=floor(u_i/per), ph=u_i-id*per; if(u_rain>0.&&ph<9.){ vec2 q=hash22(vec2(id,5.))*u_res; float r=mix(3.,7.,hash21(vec2(id,1.))), l=length(px-q)/r; h-=.06*exp(-l*l)*sin(ph/9.*3.1416); }
  float ml=length(u_mouse.zw*u_res); vec2 m=u_mouse.xy*u_res, d=u_mouse.zw*u_res; float t=clamp(dot(px-m,-d)/max(dot(d,d),1e-6),0.,1.), l=length(px-m+d*t)/6.; h-=u_touch*exp(-l*l)*min(ml*.02,.07)*min(u_press*2.,1.); h-=u_touch*.03*step(.6,u_press)*exp(-l*l);
  vec2 b=smoothstep(vec2(0.),vec2(14.),px)*smoothstep(vec2(0.),vec2(14.),u_res-px); h*=mix(.965,1.,b.x*b.y); return vec4(clamp(h,-2.,2.),c.x,0.,0.);
}`,
    view: `
vec4 effect(vec2 uv, vec2 p){
  vec2 e=u_px*2.; float h=S(uv).x, x1=S(uv+vec2(e.x,0.)).x,x0=S(uv-vec2(e.x,0.)).x,y1=S(uv+vec2(0.,e.y)).x,y0=S(uv-vec2(0.,e.y)).x; vec2 g=vec2(x1-x0,y1-y0)*9.; float lap=(x1+x0+y1+y0-4.*h)*15.;
  g+=.05*vec2(snoise(p*1.3+u_time*.1),snoise(p*1.3+5.-u_time*.1)); vec2 q=p-g*.22*u_depth;
  float bed=vf(q*1.6+3.), deep=smoothstep(-1.2,1.1,q.y+.4*snoise(q*.5+2.));
  vec3 c=mix(okm(okm(u_bg,u_c1,.16+.26*bed),okm(u_bg,u_c2,.38),deep*.6),okm(okm(u_bg,u_c2,.35+.35*bed),okm(u_bg,u_c1,.35),deep*.6),u_dark);
  c*=1.+clamp(-lap*.55*u_depth,-.22,.5)*mix(.42,.9,u_dark);
  vec3 n=normalize(vec3(-g*1.5,1.)), L=normalize(vec3(-.4,.75,.62)); float sp=pow(max(dot(reflect(vec3(0.,0.,-1.),n),L),0.),22.), sky=clamp(dot(g,vec2(-.45,.9)),-1.,1.);
  c=okm(c,mix(vec3(1.),okm(u_c1,u_c4,.25),u_dark),max(sky,0.)*mix(.75,.42,u_dark)); c=okm(c,mix(u_c2,u_bg*.4,u_dark),max(-sky,0.)*mix(.4,.6,u_dark)); c+=sp*u_shine*mix(vec3(.5),okm(u_c4,vec3(1.),.4)*.6,u_dark)*smoothstep(.12,.5,length(g));
  return vec4(fine(c),1.);
}`,
  }),
});
