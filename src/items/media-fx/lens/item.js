import G from '@gyeol/core';
import { film } from '../_kit.js';
import { params } from './item.json';
G.media('lens', {
  params, still: true,
  setup: film(params, `
uniform vec4 u_at;
vec4 effect(vec2 uv){
  float R=min(u_radius*u_dpr,.34*min(u_res.x,u_res.y))*(.7+.3*u_at.z); vec2 c=u_at.xy*u_res, d=gl_FragCoord.xy-c; float r=length(d)/R; vec3 o=src(uv).rgb; if(u_at.z<.004) return vec4(o,1.);
  vec2 sd=d+vec2(-.05,.12)*R; float sh=smoothstep(1.32,.72,length(sd)/R)*.42; vec3 base=o*(1.-sh*u_at.z);
  /* thick biconvex glass: even magnification inside, hard bend at the rim */
  float h=sqrt(max(0.,1.-r*r)); float z=1./mix(1.,u_zoom,u_at.z); float bend=pow(clamp(r,0.,1.),7.); vec2 dir=d/u_res; vec3 g; for(int i=0;i<3;i++){ float k=(float(i)-1.)*u_chroma*.045*r*r; float m=z*(1.+k)+bend*(.95-z)*1.35; g[i]=src(u_at.xy+dir*m)[i]; }
  vec2 n=d/R; float rim=smoothstep(.86,1.,r); vec2 L=normalize(vec2(-.55,.83)); float hi=pow(max(dot(normalize(n+1e-5),L),0.),5.)*rim, lo=pow(max(dot(normalize(n+1e-5),-L),0.),4.)*rim; g=g*(1.-.30*rim)+hi*.85+lo*.36; float gl=smoothstep(.62,.0,length((n-vec2(-.30,.52))*vec2(.85,1.75)))*.13; g+=gl; g+=smoothstep(.965,.985,r)*.12;
  float in_=smoothstep(1.+1.2/R,1.-1.2/R,r); return vec4(mix(base,g,in_*smoothstep(0.,.25,u_at.z)),1.);
}`, { frame(ps, c) { const q = c.pointer, rest = c.params.rest || matchMedia('(hover: none)').matches, o = rest ? c.hover : 1, k = rest ? 1 : c.hover; ps.set('u_at', [0.5 + (q.x - 0.5) * o, 0.5 + (0.5 - q.y) * o, k, 0]); } }),
});
