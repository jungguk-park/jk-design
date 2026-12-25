import G from '@gyeol/core';
import { film } from '../_kit.js';
import { params } from './item.json';
G.media('fluted', {
  params, still: true,
  setup: film(params, `
vec4 effect(vec2 uv){
  float a=radians(u_angle); vec2 ax=vec2(cos(a),sin(a)), px=gl_FragCoord.xy/u_dpr; float open=1.-.92*smoothstep(0.,1.,u_hover); float s=dot(px-.5*u_res/u_dpr,ax)/u_rib; float x=(fract(s)-.5)*2.; 
  /* half-cylinder: slope grows toward the seam, light bends across the axis */
  float th=asin(clamp(x*.985,-1.,1.)); float bend=tan(th-asin(sin(th)/1.5)); float off=-bend*u_rib*1.55*u_strength*open; vec2 st=ax*u_dpr/u_res; vec3 c=vec3(0.); float w=0.; float b=u_blur*open*u_rib*.42*(.45+.55*abs(x)); float j=hash21(gl_FragCoord.xy)-.5;
  for(int i=0;i<12;i++){ float f=(float(i)+.5+j)/12.*2.-1.; float g=exp(-f*f*2.); vec2 q=uv+st*(off+f*b)+vec2(-ax.y,ax.x)*u_dpr/u_res*f*b*.35; vec3 k=vec3(src(q+st*off*.045).r,src(q).g,src(q-st*off*.045).b); c+=k*g; w+=g; } c/=w;
  float sd=u_shade*open; c*=1.-sd*.34*pow(abs(x),5.); c*=1.+sd*.13*(-x); float hi=exp(-pow((x+.52)*6.5,2.)); c+=hi*.10*sd; float seam=smoothstep(1.-2.4/u_rib,1.,abs(x)); c=mix(c,c*.62,seam*sd); c+=smoothstep(1.-4./u_rib,1.-2./u_rib,x)*(1.-seam)*.12*sd;
  return vec4(c,1.);
}`),
});
