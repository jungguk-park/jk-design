import G from '@gyeol/core';
import { shader } from '@gyeol/gl';
import { KIT } from '../_kit.js';
import { params } from './item.json';
G.fx('ribbon', {
  params,
  setup: shader(params, KIT + `
vec4 effect(vec2 uv, vec2 p){
  vec2 q=rot(radians(u_angle))*(p-vec2(0.,u_y)); float t=u_time*.22, px=2./u_res.y;
  vec3 c=u_bg; c=okm(c,u_c1,.10*smoothstep(1.4,0.,abs(q.y)));
  vec3 L=normalize(vec3(-.35+u_ptr.x*.2*u_over,.75,.7)), H=normalize(L+vec3(0.,0.,1.));
  int N=int(u_count+.5);
  for(int i=N-1;i>=0;i--){
    float k=float(i), s=q.x*(1.-.06*k), o=k*1.9;
    float C=.34*sin(s*.85+t+o)+.14*sin(s*1.9-t*1.3+o*2.)+(k-float(N-1)*.5)*.16;
    float dC=.289*cos(s*.85+t+o)+.266*cos(s*1.9-t*1.3+o*2.);
    float a=u_twist*(1.15*sin(s*.8-t*.9+o*1.3)+.75*sin(s*1.55+t*.6+o))+.35;
    float da=u_twist*(.92*cos(s*.8-t*.9+o*1.3)+1.16*cos(s*1.55+t*.6+o));
    float w=u_width*(1.-.14*k)*(1.+.25*sin(s*.6+o)), ca=cos(a), sa=sin(a), hw=w*abs(ca)+.004;
    float dy=q.y-C, v=clamp(dy/(w*(abs(ca)<.02?.02:ca)),-1.,1.);
    float sd=abs(dy+.07)-hw; c*=1.-mix(.16,.5,u_dark)*(1.-smoothstep(-.08,.2,sd));
    float slope=sqrt(1.+dC*dC), cov=smoothstep(px,-px,(abs(dy)-hw)/slope);
    if(cov<=0.) continue;
    vec3 n=vec3(dC*sa-v*w*da,-sa,ca); float back=step(n.z,0.); n=normalize(n*(1.-2.*back));
    float dif=clamp(dot(n,L)*.62+.38,0.,1.), sp=pow(max(dot(normalize(n.yz),normalize(H.yz)),0.),70.)*(.35+.65*pow(max(dot(n,H),0.),6.)), fr=pow(1.-n.z,3.);
    float g=v*.5+.5; if(back>.5) g=1.-g;
    vec3 front=okm(u_c1,okm(u_c2,u_c1,.25*(1.-u_dark)),smoothstep(.1,1.,g)), rear=okm(u_c3,u_c4,g*.7);
    vec3 m=mix(front,rear,back);
    float fib=v*62.; m*=1.+.05*sin(fib*3.14)*(1.-smoothstep(.4,1.4,fwidth(fib)));
    m=mix(okm(m,u_c2,.55)*mix(.8,.42,u_dark), mix(m,vec3(1.),mix(.28,.06,u_dark)), dif);
    m=mix(m,mix(vec3(1.),u_c4,.25),sp*mix(.5,.34,u_dark)+fr*.22);
    m=mix(m,vec3(1.),smoothstep(.965,1.,abs(v))*.28);
    c=mix(c,m,cov);
  }
  return vec4(fine(c),1.);
}`),
});
