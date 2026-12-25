import G from '@gyeol/core';
import { shader } from '@gyeol/gl';
import { KIT } from '../_kit.js';
import { params } from './item.json';
G.fx('topo-relief', {
  params, maxPixels: 1.8e6,
  setup: shader(params, KIT + `
/* value noise with its slope */
vec3 nd(vec2 p){ vec2 i=floor(p), f=p-i, u=f*f*f*(f*(f*6.-15.)+10.), du=30.*f*f*(f*(f-2.)+1.); float a=hash21(i),b=hash21(i+vec2(1.,0.)),c=hash21(i+vec2(0.,1.)),d=hash21(i+1.); return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+d)*u.x*u.y,du*(vec2(b-a,c-a)+(a-b-c+d)*u.yx)); }
/* steep places receive less detail, which carves valleys the way water does */
vec3 land(vec2 p,int oct){ float s=0.,a=.5; vec2 d=vec2(0.),g=vec2(0.); mat2 m=mat2(1.); for(int i=0;i<oct;i++){ vec3 n=nd(p); vec2 dn=n.yz*m; d+=dn*.5; float k=1./(1.+dot(d,d)*.9); s+=a*n.x*k; g+=a*dn*k; p=mat2(1.6,1.2,-1.2,1.6)*p+vec2(3.1,1.7); m=mat2(1.6,1.2,-1.2,1.6)*m; a*=.42; } return vec3(s,g); }
vec4 effect(vec2 uv, vec2 p){
  vec2 q=p*u_scale*1.25+vec2(u_time*.03,u_time*.012)+vec2(11.3,4.2); float a=radians(u_sun); vec2 L=vec2(cos(a),sin(a));
  vec3 t=land(q,6); float h=t.x*1.5, lv=u_water; h+=u_over*.05*exp(-9.*dot(p-u_ptr.xy,p-u_ptr.xy)); float wet=smoothstep(lv+.004,lv-.004,h); vec2 g=t.yz*u_relief*1.6*(1.-wet);
  vec3 n=normalize(vec3(-g,1.)), l=normalize(vec3(L,.85)); float dif=max(dot(n,l),0.)/.65;
  float sh=0., H=max(h,lv); for(int i=1;i<=7;i++){ float k=float(i)*.036; sh=max(sh,(max(land(q+L*k,3).x*1.5,lv)-H-k*.55/u_relief*.62)/k); } sh=smoothstep(.0,.6,sh)*.8;
  float e=clamp((h-lv)/(.92-lv),0.,1.), slope=1.-n.z;
  vec3 low=mix(okm(u_bg,u_c1,.38),okm(u_bg,okm(u_c1,u_c2,.5),.5),u_dark), mid=mix(okm(u_bg,okm(u_c4,u_c1,.3),.42),okm(u_bg,u_c1,.45),u_dark), top=mix(okm(vec3(1.),u_c3,.14),okm(u_c4,u_bg,.35),u_dark);
  vec3 flat_=mix(okm(u_bg,u_c1,.12),okm(u_bg,u_c2,.4),u_dark); vec3 gr=okm(okm(low,mid,smoothstep(0.,.4,e)),top,smoothstep(.42,.85,e)); gr=okm(flat_,gr,u_tint); gr=okm(gr,mix(u_c2,u_bg,u_dark),smoothstep(.1,.55,slope)*.2);
  float li=dif*(1.-.62*sh); vec3 c=mix(okm(gr,mix(u_c2,u_bg*.5,u_dark),mix(.5,.7,u_dark)),gr,clamp(li*1.05,0.,1.)); c+=max(li-1.,0.)*mix(.16,.22,u_dark)*mix(vec3(1.),u_c4,.5);
  float v=h*18., w=fwidth(v), ln=smoothstep(w*1.1,w*.25,abs(fract(v-.5)-.5)), mj=step(abs(mod(floor(v+.5),5.)),.5); c=okm(c,mix(okm(u_c2,u_c3,.15),okm(u_c4,u_c1,.4),u_dark),ln*u_lines*mix(.32,.85,mj)*(1.-wet)*smoothstep(1.6,.4,w));
  float dep=clamp((lv-h)*5.5,0.,1.); vec3 wa=mix(okm(okm(u_bg,u_c1,.55),u_c2,.15+.5*dep),okm(u_c2,u_bg,.35+.5*dep),u_dark); float shore=smoothstep(.035,.0,lv-h); wa+=shore*mix(.12,.1,u_dark); wa*=1.-.22*sh; 
  c=mix(c,wa,wet); c=okm(mix(okm(u_bg,u_c1,.2),okm(u_bg,u_c2,.25),u_dark),c,quiet(uv,u_quiet)); return vec4(fine(c),1.);
}`),
});
