import G from '@gyeol/core';
import { sim } from '../_kit.js';
import { params } from './item.json';
G.fx('ink', {
  params,
  setup: sim(params, {
    cells: 640, hz: 60, warm: 860,
    step: `
/* xy: water velocity in texels per step, z: ink, w: pressure */
float seg(vec2 p,vec2 a,vec2 b){ vec2 d=b-a; float t=clamp(dot(p-a,d)/max(dot(d,d),1e-9),0.,1.); return length(p-a-d*t); }
vec4 step_(vec2 uv){
  vec4 c=S(uv), E=S(uv+vec2(u_px.x,0.)), W=S(uv-vec2(u_px.x,0.)), N=S(uv+vec2(0.,u_px.y)), B=S(uv-vec2(0.,u_px.y));
  vec2 v=c.xy; vec2 gp=vec2(E.w-W.w,N.w-B.w)*.5; float div=(E.x-W.x+N.y-B.y)*.5;
  vec4 a=S(uv-v*u_px); vec4 lap=E+W+N+B-4.*c; vec4 o; o.xy=a.xy+lap.xy*.06-gp*.42; o.w=(a.w-div*.62)*.985+lap.w*.1;
  vec2 p=uv*vec2(u_res.x/u_res.y,1.); float e=.02, t=u_time*.11; vec2 k=p*3.1;
  float n0=snoise(k+t),nx=snoise(k+vec2(e,0.)+t),ny=snoise(k+vec2(0.,e)+t); vec2 curl=vec2(ny-n0,n0-nx)/e;
  k=p*8.+7.; n0=snoise(k-t*1.7);nx=snoise(k+vec2(e,0.)-t*1.7);ny=snoise(k+vec2(0.,e)-t*1.7); curl+=.55*vec2(ny-n0,n0-nx)/e;
  k=p*19.+3.; n0=snoise(k+t*2.3);nx=snoise(k+vec2(e,0.)*.4+t*2.3);ny=snoise(k+vec2(0.,e)*.4+t*2.3); curl+=.09*vec2(ny-n0,n0-nx)/(e*.4);
  o.xy+=curl*.0062*u_swirl; o.xy*=.985; o.y-=min(c.z,1.)*.0035;
  float ink=a.z+(S(uv-v*u_px+vec2(u_px.x,0.)).z+S(uv-v*u_px-vec2(u_px.x,0.)).z+S(uv-v*u_px+vec2(0.,u_px.y)).z+S(uv-v*u_px-vec2(0.,u_px.y)).z-4.*a.z)*.004; ink*=1.-mix(.0002,.0022,u_fade);
  /* falling drops: each lasts a few steps, spreading a ring of ink and pushing the water outwards */
  float per=u_i<720.?90.:mix(1500.,170.,u_drops), id=floor(u_i/per)+(u_i<720.?0.:50.), ph=mod(u_i,per); if(u_drops>0.&&ph<10.){ vec2 h=hash22(vec2(id,3.)); vec2 q=vec2(mix(.32,.98,h.x)*u_res.x/u_res.y,mix(.25,.95,h.y)); if(u_res.x<u_res.y) q.x=h.x*u_res.x/u_res.y; float r=.035+.15*pow(hash21(vec2(id,8.)),1.6); vec2 d=p-q; float l=length(d)/r; float wob=1.+.3*snoise(normalize(d+1e-5)*1.6+id); ink+=exp(-l*l*1.6*wob)*.15; o.xy+=normalize(d+1e-5)*l*exp(-l*l*.9)*.16; }
  float ml=length(u_mouse.zw*u_res), D=seg(p,u_mouse.xy*vec2(u_res.x/u_res.y,1.),(u_mouse.xy-u_mouse.zw)*vec2(u_res.x/u_res.y,1.))/(.045*u_brush); float g=exp(-D*D)*step(.02,ml+u_press-.5)*min(u_press*2.,1.);
  o.xy+=g*clamp(u_mouse.zw*u_res*.35,-2.5,2.5); ink+=g*(min(ml*.03,.09)+.06*step(.7,u_press));
  o.xy=clamp(o.xy,-4.,4.); vec2 b=smoothstep(vec2(0.),u_px*4.,uv)*smoothstep(vec2(0.),u_px*4.,1.-uv); o.xy*=b.x*b.y; return vec4(o.xy,clamp(ink,0.,2.2),clamp(o.w,-3.,3.));
}`,
    view: `
vec4 effect(vec2 uv, vec2 p){
  vec2 w=uv+vec2(snoise(p*7.),snoise(p*7.+9.))*.0016+vec2(snoise(p*21.),snoise(p*21.+4.))*.0006;
  float d=S(w).z, dx=S(w+vec2(u_px.x*1.5,0.)).z-S(w-vec2(u_px.x*1.5,0.)).z, dy=S(w+vec2(0.,u_px.y*1.5)).z-S(w-vec2(0.,u_px.y*1.5)).z; float ed=length(vec2(dx,dy));
  float grain=vf(p*vec2(38.,44.))-.5, a=1.-exp(-(d*2.6+ed*2.2)*u_amount*(1.+grain*.35));
  vec3 paper=okm(u_bg,mix(u_c4,u_c2,u_dark),mix(.07,.12,u_dark))*(1.+grain*.025), thin=mix(okm(u_c1,u_c2,.45),u_c2*1.1,u_dark), thick=mix(okm(u_c2,vec3(.02),.62),okm(u_c1,u_c4,.4),u_dark);
  vec3 ink=okm(thin,thick,smoothstep(.12,.85,a)); vec3 c=okm(paper,ink,a*mix(.9,.88,u_dark)); c+=clamp(dy*.6-dx*.3,-.06,.06)*a*mix(.5,1.1,u_dark);
  return vec4(fine(c),1.);
}`,
  }),
});
