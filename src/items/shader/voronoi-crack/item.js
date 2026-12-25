import G from '@gyeol/core';
import { shader } from '@gyeol/gl';
import { KIT } from '../_kit.js';
import { params } from './item.json';
G.fx('voronoi-crack', {
  params, maxPixels: 2e6,
  setup: shader(params, KIT + `
/* distance to the nearest cell border; id = cell */
float crackle(vec2 x,out vec2 id,out vec2 off){
  vec2 n=floor(x), f=x-n, mr=vec2(0.); float md=8.; vec2 mg=vec2(0.);
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j), r=g+.1+.8*hash22(n+g)-f; float d=dot(r,r); if(d<md){ md=d; mr=r; mg=g; } }
  float e=8.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=mg+vec2(i,j), r=g+.1+.8*hash22(n+g)-f, v=r-mr; if(dot(v,v)>1e-4) e=min(e,dot(.5*(mr+r),normalize(v))); }
  id=n+mg; off=mr; return e;
}
vec4 effect(vec2 uv, vec2 p){
  vec2 q=p*u_scale+4.; q+=.16*vec2(snoise(q*.6),snoise(q*.6+5.))+.028*vec2(snoise(q*3.1),snoise(q*3.1+7.));
  vec2 id,o,id2,o2; float e1=crackle(q,id,o); float r=hash21(id);
  vec2 q2=rot(r*6.3)*q*mix(2.1,3.,hash21(id+3.))+r*37.; float e2=crackle(q2,id2,o2)/2.6;
  float px=2.*u_scale/u_res.y, t=u_time*.05, grow=smoothstep(-.25,.35,snoise(q*.45+vec2(t,-t))+u_fine*1.7-1.);
  float w1=(.0045+.0085*vn(q*2.3))*(.7+.5*u_crack), k1=smoothstep(w1+px,w1*.35-px*.3,e1), soak=exp(-e1*26.)*.42;
  float has=step(hash21(id+8.),.35+.65*u_fine); float w2=.0032+.004*vn(q*4.), k2=smoothstep(w2+px,w2*.2-px*.4,e2)*has*grow*.72;
  float line=max(k1,k2)*u_crack*mix(.3,1.,quiet(uv,u_quiet)); soak=max(soak,exp(-e2*46.)*.2*has*grow)*u_crack;
  /* the glaze: thick where it pooled, each shard bends light a little differently */
  float body=vf(p*1.15+7.), pooled=smoothstep(.25,.85,body)*u_pool; vec2 tilt=(hash22(id)-.5)*.5+(hash22(id2+id)-.5)*.22*has*grow;
  vec3 pale=mix(okm(u_bg,u_c1,.2),okm(u_bg,u_c1,.24),u_dark), thick=mix(okm(okm(u_bg,u_c1,.52),u_c2,.1),okm(okm(u_bg,u_c1,.42),u_c2,.35),u_dark);
  vec3 c=okm(pale,thick,pooled); c*=1.+(tilt.x+tilt.y)*mix(.085,.24,u_dark);
  vec2 lp=mix(vec2(.55*sin(t*2.2)+.35,.55),u_ptr.xy,u_over*.85); vec2 dl=p-lp; float bend=.09*snoise(p*1.7+3.);
  vec3 n=normalize(vec3(dl*.55+tilt*.32+bend,1.)); float sp=pow(max(n.z,0.),46.)*.34+smoothstep(.62,.5,length(dl*vec2(.75,1.)+tilt*.55))*.1;
  c+=sp*u_gloss*mix(vec3(1.),okm(u_c1,u_c4,.6),u_dark)*mix(.55,.62,u_dark);
  vec2 bq=p*u_scale*15., bi=floor(bq); float br=hash21(bi); vec2 bd=bq-bi-.5-(hash22(bi)-.5)*.6; float bub=smoothstep(.13,.03,abs(length(bd)-.12*br))*step(.86,br); c+=bub*.05*u_pool;
  vec3 stain=mix(okm(u_c2,u_c3,.28)*.72,okm(u_c1,u_c4,.55),u_dark);
  c=okm(c,stain,soak*mix(.42,.3,u_dark)); c=okm(c,stain,clamp(line,0.,1.)*mix(.86,.78,u_dark));
  float hl=smoothstep(w1*3.4,w1*1.4,e1)*(1.-k1)*smoothstep(-.2,.6,dot(normalize(o),vec2(-.6,.8))); c+=hl*.05*u_gloss;
  return vec4(fine(c),1.);
}`),
});
