import G from '@gyeol/core';
import { shader } from '@gyeol/gl';
import { KIT } from '../_kit.js';
import { params } from './item.json';
G.fx('truchet', {
  params,
  setup: shader(params, KIT + `
/* one strand bundle. d: distance from the centre line, s: position along it */
vec2 bundle(float d,float hw,float aa,float th){ float in_=smoothstep(hw+aa,hw-aa,abs(d)); float k=(d/hw*.5+.5)*u_strands, f=abs(fract(k)-.5), w=aa*u_strands/hw*.5; return vec2(in_*smoothstep(th*.5+w,th*.5-w,f),in_); }
vec4 effect(vec2 uv, vec2 p){
  vec2 q=rot(.785)*p*u_scale*.5+20., id=floor(q), f=q-id-.5; float aa=u_scale*1.*1.1/u_res.y, hw=u_width*.25;
  float big=vf(id*.21+u_time*.04), h=hash21(id), th=mix(.28,.86,smoothstep(.25,.75,vn(q*.34+u_time*.09)));
  float ptr=u_over*exp(-1.4*dot(p-u_ptr.xy,p-u_ptr.xy)*3.); th=min(th+ptr*.4,.95);
  vec2 r; float d,s,sh=1.; float par=mod(id.x+id.y,2.)<.5?1.:-1.;
  if(h<.24){ bool v=par>0.; vec2 a=v?f:f.yx; vec2 up=bundle(a.x,hw,aa,th), dn=bundle(a.y,hw,aa,th); sh=mix(1.,smoothstep(0.,hw*.9,abs(a.x)-hw),step(hw,abs(a.x))); r=up.y>.5?up:dn*vec2(1.-up.y,1.); if(up.y>.5) sh=1.; d=up.y>.5?a.x:a.y; s=up.y>.5?a.y:a.x; }
  else { vec2 g=h>.62?f:vec2(-f.x,f.y); vec2 c=(g.x+g.y>0.?1.:-1.)*vec2(.5); vec2 e=g-c; d=length(e)-.5; s=atan(e.y,e.x)/1.5708*par; r=bundle(d,hw,aa,th); }
  float along=sin((s+vn(id*.4)*5.)*3.14-u_time*1.6), glow=smoothstep(.35,1.,along)*smoothstep(.48,.72,vn(id*.45+vec2(u_time*.13,3.)));
  float C=u_contrast*mix(.25,1.,quiet(uv,u_quiet)); float round_=sqrt(max(1.-pow(d/hw,2.),0.)), lit=.55+.45*round_;
  vec3 base=okm(u_bg,u_c1,mix(.05,.04,u_dark)+.06*big), band=okm(base,mix(u_c1,u_c2,u_dark),mix(.16,.32,u_dark)*(.6+.8*big));
  vec3 ink=mix(okm(u_c1,u_c2,smoothstep(.3,.75,big)),okm(u_c2,u_c1,smoothstep(.25,.7,big)),u_dark); ink=okm(ink,u_c3,max(glow*u_pulse,ptr*.8));
  vec3 c=mix(base,band*mix(.94,.7,u_dark)+(band*.12)*round_,r.y*C); c=okm(c,ink,r.x*C*mix(.95,1.,glow)*mix(.8,1.,lit)); c*=mix(mix(.86,.55,u_dark),1.,mix(1.,sh,C));
  return vec4(c,1.);
}`),
});
