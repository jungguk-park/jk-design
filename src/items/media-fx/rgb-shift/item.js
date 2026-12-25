import G from '@gyeol/core';
import { film, scrolled } from '../_kit.js';
import { params } from './item.json';
G.media('rgb-shift', {
  params, still: true,
  setup: scrolled(film(params, `
vec4 effect(vec2 uv){
  float v=u_vel/(1.+abs(u_vel)*.45); float mid=sin(uv.x*3.14159); vec2 d=vec2(0.,v*.060*u_amount*mix(1.,mid,u_bend)); d+=vec2(u_ptr.z,u_ptr.w)*u_over*.004*u_amount; d+=vec2(.010,.004)*u_rest*(.35+length(uv-.5)*1.6);
  uv.y-=v*.030*u_bend*mid*u_amount; vec3 c=vec3(0.),w=vec3(0.); for(int i=0;i<11;i++){ float f=float(i)/10.; vec3 m=vec3(max(0.,1.-f*2.2),max(0.,1.-abs(f*2.-1.)*1.3),max(0.,f*2.2-1.2)); c+=m*src(uv+d*(f*2.-1.)).rgb; w+=m; } return vec4(c/w,1.);
}`)),
});
