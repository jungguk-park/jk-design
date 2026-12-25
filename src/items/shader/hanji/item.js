import G from '@gyeol/core';
import { shader } from '@gyeol/gl';
import { KIT } from '../_kit.js';
import { params } from './item.json';
G.fx('hanji', {
  params, maxPixels: 1.8e6,
  setup: shader(params, KIT + `
/* curved bast fibres laid in random directions: returns height and tint */
float strands(vec2 p,float n,float seed,float thin){ vec2 q=p*n, id=floor(q); float m=0.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 c=id+vec2(i,j), r=hash22(c+seed); vec2 d=rot(r.x*6.283)*(q-c-hash22(c+seed+17.)); float len=.45+.5*r.y; float y=d.y+(r.y-.5)*.9*d.x*d.x+.06*sin(d.x*5.+r.x*9.); m=max(m,smoothstep(thin,0.,abs(y))*smoothstep(len,len*.55,abs(d.x))*(.4+.6*r.y)); }
  return m; }
float twig(vec2 p){ float s=1.; 
  for(int i=0;i<3;i++){ float k=float(i), sw=.02*sin(u_time*.7+k*1.7); vec2 q=rot(-.42+k*.33+sw)*(p-vec2(1.45-k*.35,.95-k*.2)); float b=.016+.022*k; float bow=q.y+.12*q.x*q.x+.03*sin(q.x*4.+k); s*=1.-smoothstep(b,-.01,abs(bow)-.012)*.75*smoothstep(-2.6+k*.3,-2.,q.x)*smoothstep(.6,.2,q.x);
    float u=q.x*3.4, ci=floor(u); for(int j=-1;j<=1;j++){ float c=ci+float(j), r=hash21(vec2(c,k)); vec2 a=vec2((c+.5)/3.4,0.); a.y=-.12*a.x*a.x-.03*sin(a.x*4.+k); if(a.x>.4||a.x<-2.3) continue; vec2 d=rot((r>.5?1.:-1.)*(.75+r*.4)+.12*sin(u_time*.9+c+k))*(q-a); d.x+=.21; float hw=.075*(1.-pow(d.x/.21,2.)); s*=1.-smoothstep(-b,b,min(hw-abs(d.y),.21-abs(d.x)))*.8; } }
  return s; }
float paperH(vec2 q){ return vf(q*3.2)*.42+vn(q*46.)*.07+vn(q*92.)*.06; }
vec4 effect(vec2 uv, vec2 p){
  vec2 q=p; float e=.0035, h=paperH(q), hx=paperH(q+vec2(e,0.)), hy=paperH(q+vec2(0.,e));
  vec3 n=normalize(vec3((h-hx)/e*.028*u_relief,(h-hy)/e*.028*u_relief,1.)); vec2 l=mix(vec2(-.62,.6),normalize(u_ptr.xy-p+.001)*.8,u_over*.35); float dif=dot(n,normalize(vec3(l,.62)))/.6-1.;
  float floc=vf(p*1.7+3.)-.5, lay=sin(p.y*150.+.6*sin(p.x*3.))*(1.-smoothstep(.6,2.2,fwidth(p.y*150.)));
  vec3 paper=mix(okm(mix(u_bg,vec3(1.),.5),u_c4,.13),okm(u_bg,okm(okm(u_c4,u_c3,.3),vec3(.55),.5),.34),u_dark);
  vec3 c=paper*(1.+dif*mix(.32,.5,u_dark)+floc*.05*(.4+u_relief)+lay*.006);
  float f1=strands(p,2.6,3.,.013), f2=strands(p,5.2,41.,.022), f3=strands(p*1.02+3.,9.,77.,.045); float fb=max(f1,max(f2*.7,f3*.4));
  c*=1.+clamp((dFdx(fb)-dFdy(fb))*.5,-.3,.3)*u_relief*.4; c=okm(c,mix(okm(u_c4,u_c2,.55),okm(u_c4,vec3(.85),.5),u_dark),fb*u_fiber*mix(.55,.5,u_dark)); 
  vec2 g=p*1.7, gi=floor(g), gr=hash22(gi+5.); vec2 d=rot(gr.x*6.3)*(g-gi-.25-.5*gr); float rad=.03+.035*gr.y; float pet=smoothstep(rad,rad*.6,length(d*vec2(1.,1.7+gr.x))+.02*vn(g*22.))*step(1.-u_fleck*.75,hash21(gi+2.)); c=okm(c,gr.y>.5?u_c3:u_c1,pet*mix(.5,.42,u_dark)*(.7+.5*vn(p*60.)));
  float s=1.; if(u_shadow<.5) s=twig(p*vec2(1.,1.)-vec2(.55*u_res.x/u_res.y-.7,.05)); else if(u_shadow<1.5){ vec2 w=vec2(p.x+p.y*.42+.02*sin(u_time*.2),p.y-p.x*.1); vec2 a=abs(fract(w*vec2(1.9,2.6))-.5)/vec2(1.9,2.6); float b=.018; s=smoothstep(-b,b,.263-a.x-.028)*smoothstep(-b,b,.192-a.y-.02); s=mix(1.,.42+.58*s,smoothstep(-1.9,.6,p.x)); }
  vec3 shc=mix(okm(c,u_c2,.5)*.9,c*.3,u_dark); c=mix(c,shc,(1.-s)*u_shade*1.3);
  c+=mix(.03,.018,u_dark)*smoothstep(1.6,-.4,length(p-vec2(-.6,.7)));
  return vec4(fine(c),1.);
}`),
});
