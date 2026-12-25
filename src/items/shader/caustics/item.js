import G from '@gyeol/core';
import { shader } from '@gyeol/gl';
import { KIT } from '../_kit.js';
import { params } from './item.json';
G.fx('caustics', {
  params, maxPixels: 1.8e6,
  setup: shader(params, KIT + `
/* gradient and Hessian of the water surface: a sum of travelling waves */
void surf(vec2 x, out vec2 g, out vec3 h){ g=vec2(0.); h=vec3(0.); float k=1.35, a=.0;
  for(int i=0;i<9;i++){ vec2 d=vec2(cos(a),sin(a)); float f=dot(x,d)*k+u_time*.62*sqrt(k)+a*3.1, A=.36/(k*sqrt(k)), s=sin(f), c=cos(f); g+=A*k*c*d; h-=A*k*k*s*vec3(d.x*d.x,d.y*d.y,d.x*d.y); a+=2.39996; k*=1.24; }
  vec2 m=x-u_ptr.xy*u_scale; float r=length(m)+.001, e=.22*u_bump*u_over*exp(-r*1.4), ph=r*9.-u_time*5.; g+=e*cos(ph)*m/r; h-=e*7.*sin(ph)*vec3(m.x*m.x,m.y*m.y,m.x*m.y)/(r*r);
}
float focus(vec3 h,float D){ float det=(1.+D*h.x)*(1.+D*h.y)-D*D*h.z*h.z; return 1./(abs(det)+.055); }
vec4 effect(vec2 uv, vec2 p){
  vec2 q=p*u_scale; q+=.22*vec2(snoise(q*.45+u_time*.05),snoise(q*.45+9.-u_time*.05));
  vec2 g; vec3 h; vec2 x=q; float D=u_depth*.85;
  surf(x,g,h); x=q-D*g*.7; surf(x,g,h); x=q-D*g; surf(x,g,h);
  vec3 I=vec3(focus(h,D*(1.-.16*u_split)),focus(h,D),focus(h,D*(1.+.16*u_split)));
  I=1.-exp(-pow(I*.34,vec3(1.35)));
  float swell=dot(g,vec2(.5,.8)), big=smoothstep(-.6,.8,snoise(q*.3+3.));
  vec3 floor_=mix(okm(u_bg,u_c1,.26+.16*big),okm(u_bg,u_c2,.55+.35*big),u_dark);
  floor_=okm(floor_,mix(u_c2,u_bg,u_dark),mix(.13,.4,u_dark)*smoothstep(.0,.9,swell+.35));
  vec3 lt=mix(vec3(1.),okm(u_c1,u_c4,.45),u_dark);
  vec3 c=floor_+(lt-floor_*mix(1.,.2,u_dark))*I.y*u_light*mix(.95,.62,u_dark);
  c=mix(c,u_c4,max(I.x-I.z,0.)*u_split*u_light*.9); c=mix(c,u_c3,max(I.z-I.x,0.)*u_split*u_light*.35);
  return vec4(fine(c),1.);
}`),
});
