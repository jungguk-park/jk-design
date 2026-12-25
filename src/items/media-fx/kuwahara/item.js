import G from '@gyeol/core';
import { baked, WIPE } from '../_kit.js';
import { params } from './item.json';
G.media('kuwahara', {
  params, still: true,
  setup: baked(params, [
    /* structure tensor, then smoothed: tells the brush which way the shape runs */
    `vec4 bake(vec2 uv){ vec2 e=1.5*u_dpr/u_res; vec3 x=src(uv+vec2(e.x,0.)).rgb-src(uv-vec2(e.x,0.)).rgb, y=src(uv+vec2(0.,e.y)).rgb-src(uv-vec2(0.,e.y)).rgb; return vec4(dot(x,x),dot(y,y),dot(x,y),1.); }`,
    `vec4 bake(vec2 uv){ vec4 s=vec4(0.); float w=0.; for(int i=-6;i<=6;i++){ float k=exp(-float(i*i)/14.); s+=k*prev(uv+vec2(float(i)*1.6*u_dpr/u_res.x,0.)); w+=k; } return s/w; }`,
    `vec4 bake(vec2 uv){ vec4 s=vec4(0.); float w=0.; for(int i=-6;i<=6;i++){ float k=exp(-float(i*i)/14.); s+=k*prev(uv+vec2(0.,float(i)*1.6*u_dpr/u_res.y)); w+=k; } return s/w; }`,
    /* eight wedges of an ellipse laid along the stroke; the calmest wedge wins */
    `vec4 bake(vec2 uv){
  vec3 g=prev(uv).xyz; float df=g.x-g.y, r=sqrt(df*df+4.*g.z*g.z), an=(g.x+g.y)>1e-6?r/(g.x+g.y):0.; float th=.5*atan(2.*g.z,df)+1.5708; if(r<2e-5) th=.6+1.4*snoise(uv*2.2);
  float el=1.+1.4*an; mat2 M=mat2(cos(th),sin(th),-sin(th),cos(th)); vec2 sc=vec2(el,1./el)*u_brush*u_dpr;
  vec3 mu=vec3(0.); float W=0.; vec3 c0=src(uv).rgb;
  for(int k=0;k<8;k++){ vec3 m=c0,q=c0*c0; float n=1.; for(int j=1;j<=4;j++) for(int a=-1;a<=1;a++){ float f=(float(k)+float(a)*.36)*.7854, rr=float(j)*.25; vec3 s=src(uv+M*(vec2(cos(f),sin(f))*rr*sc)/u_res).rgb; float w=1.-.55*rr; m+=s*w; q+=s*s*w; n+=w; } m/=n; q=abs(q/n-m*m); float v=q.x+q.y+q.z; float w=1./(1.+pow(v*900.,3.5)); w=max(w,1e-7); mu+=m*w; W+=w; }
  /* bristles: noise dragged along the stroke */
  vec2 px=uv*u_res/u_dpr, d=vec2(cos(th),sin(th)); float b=0.; for(int i=-7;i<=7;i++) b+=snoise((px+d*float(i)*u_brush*.30)*.30); return vec4(mu/W,b/15.);
}`,
  ], WIPE + `
float hgt(vec2 uv){ vec4 b=texture(u_bake,uv); return b.a*.85+luma(b.rgb)*.55; }
vec4 effect(vec2 uv){
  vec4 b=texture(u_bake,uv); vec3 c=b.rgb; c=mix(vec3(luma(c)),c,u_vivid); vec2 e=1.3*u_dpr/u_res; vec2 px=gl_FragCoord.xy/u_dpr;
  vec2 n=vec2(hgt(uv+vec2(e.x,0.))-hgt(uv-vec2(e.x,0.)),hgt(uv+vec2(0.,e.y))-hgt(uv-vec2(0.,e.y)))*u_relief;
  vec2 w=sin(px*2.3); float weave=(w.x*step(0.,w.x*w.y)+w.y*step(w.x*w.y,0.))*.5; n+=.10*u_canvas*vec2(cos(px.x*2.3),cos(px.y*2.3))*(1.-.5*luma(c));
  vec3 N=normalize(vec3(-n*2.4,1.)), Lg=normalize(vec3(-.55,.62,.72)); float df=dot(N,Lg)/Lg.z; float sp=pow(max(dot(reflect(-Lg,N),vec3(0.,0.,1.)),0.),22.);
  c*=mix(1.,df,.62); c+=sp*.10*u_relief; c*=1.+.05*u_canvas*weave; float r=wipe(uv,.6); return vec4(mix(c,src(uv).rgb,r),1.);
}`),
});
