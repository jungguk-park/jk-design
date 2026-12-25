import G from '@gyeol/core';
import { film } from '../_kit.js';
import { params } from './item.json';
G.media('mosaic-slides', {
  params, slides: true, still: true,
  setup: film(params, `
vec4 effect(vec2 uv){
  float P=u_progress; if(P<=0.) return vec4(src(uv).rgb,1.); if(P>=1.) return vec4(src2(uv).rgb,1.);
  vec2 n=max(vec2(1.),floor(u_res/u_dpr/u_tile+.5)), g=uv*n, id=floor(g), f=g-id-.5, c=(id+.5)/n; vec2 as=vec2(u_res.x/u_res.y,1.);
  float o=u_order<.5?(c.x*.62+(1.-c.y)*.38+.07*sin(c.y*9.)):u_order<1.5?length((c-.5)*as)/length(as*.5):u_order<2.5?hash21(id+3.):((1.-c.y)*.55+(mod(id.y,2.)<.5?c.x:1.-c.x)*.45);
  float t=clamp((P-clamp(o,0.,1.)*u_spread*.75)/(1.-u_spread*.75),0.,1.); t=t*t*(3.-2.*t); float an=t*3.14159265, cs=cos(an), sn=sin(an); bool back=cs<0.; float s=1.+.10*sn; f*=s;
  float D=3.4; float x=f.x*D/(D*abs(cs)-f.x*sn*(back?-1.:1.)+1e-4); float z=x*sn*(back?-1.:1.); float y=f.y*(D+z)/D; vec2 l=vec2(x,y); vec2 w=fwidth(l)*.9+1e-4; vec2 e=smoothstep(.5+w,.5-w,abs(l)); float k=abs(cs)<.02?0.:e.x*e.y; if(t<=0.||t>=1.) k=1.;
  vec3 col=back?src2((id+.5+l)/n).rgb:src((id+.5+l)/n).rgb; float lit=mix(.42,1.,pow(abs(cs),.8)); col*=back?mix(lit,1.,.2):lit; col+=exp(-pow((an-1.05-l.x*.8)*3.4,2.))*.22+exp(-pow((an-2.3+l.x*.5)*4.,2.))*.12;
  col+=.20*sn*smoothstep(.5-3./u_tile,.5-1./u_tile,max(abs(l.x),abs(l.y))); vec3 hole=u_gap*(.42+.30*(1.-sn)); return vec4(mix(hole,col,k),1.);
}`),
});
