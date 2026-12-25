import G from '@gyeol/core';
import { shader } from '@gyeol/gl';
import { KIT } from '../_kit.js';
import { params } from './item.json';
G.fx('aurora', {
  params, maxPixels: 1.5e6,
  setup: shader(params, KIT + `
vec4 effect(vec2 uv, vec2 p){
  float t=u_time*.1; vec3 acc=vec3(0.); float al=0.;
  vec3 sky=mix(okm(okm(u_bg,u_c4,.1),okm(u_bg,u_c2,.2),smoothstep(-.6,1.1,p.y)),okm(u_bg*.8,u_c2,.30*smoothstep(1.2,-1.,p.y)),u_dark);
  for(int i=0;i<4;i++){ float k=float(i), z=1.+k*.32, X=p.x*z*.8+k*3.7+u_ptr.x*.05*u_over/z;
    float f=snoise(vec2(X*.55+t*.5,k*5.+t*.6)), x=X+u_fold*(.55*f+.2*snoise(vec2(X*1.7-t,k*9.+t*1.3)));
    float base=u_y+.1*k-.12+.24*snoise(vec2(X*.42-t*.4,k*3.+t*.5))+.05*sin(x*5.+t*3.); float h=p.y-base; if(h<-.12) continue;
    /* where the sheet turns edge-on we look through more of it */
    float dx=abs(dFdx(x))/max(abs(dFdx(p.x*z*.8)),1e-5), pile=clamp(.55/(dx+.28),.35,1.9);
    float ray=mix(.8,(.35+.9*vn(vec2(x*15.,t*2.5+k*4.)))*(.55+.75*vn(vec2(x*44.,k*7.+t*4.))),u_rays), Hh=u_height*(.55+.7*vn(vec2(x*2.4+9.,t+k)));
    float v=smoothstep(-.035,.05,h)*exp(-max(h,0.)/(Hh*.62)), hem=smoothstep(-.05,.02,h)*exp(-max(h,0.)*17.);
    float I=(v*.8+hem*.14)*ray*pile*(.35+.65*smoothstep(-.7,.5,snoise(vec2(X*.5+4.,t*.7+k*2.))))/(1.+k*.3);
    vec3 col=okm(okm(u_c4,u_c1,.8),u_c1,smoothstep(0.,.12,h)); col=okm(col,u_c2,smoothstep(.1,.75,h/Hh)*mix(.6,.35,u_dark)); col=okm(col,u_c3,smoothstep(.45,1.3,h/Hh)*.65);
    acc+=col*I; al+=I; }
  vec3 c; if(u_dark>.5){ vec2 g=p*22.; vec2 id=floor(g); float s=hash21(id); vec2 o=g-id-.5-(hash22(id)-.5)*.7; float st=step(.93,s)*smoothstep(.075,.0,length(o))*(.5+.5*sin(u_time*.8+s*90.)); c=sky+st*.5*exp(-al*2.)*smoothstep(-.9,.3,p.y); vec3 L=acc*u_light*1.15; c=1.-(1.-c)*exp(-L*1.15); c=mix(c,L/(1.+L)*1.25,.18); }
  else { float a=1.-exp(-al*u_light*1.05); c=okm(sky,acc/max(al,.001),a*.95); c=mix(c,c*c*1.04,a*.35); }
  return vec4(fine(c),1.);
}`),
});
