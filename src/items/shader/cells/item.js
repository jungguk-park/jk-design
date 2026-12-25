import G from '@gyeol/core';
import { sim } from '../_kit.js';
import { params } from './item.json';
G.fx('cells', {
  params,
  setup: sim(params, {
    cells: (ctx) => Math.round(400 / ctx.params.size * Math.max(1, Math.min(1.6, Math.max(ctx.width, ctx.height) / 1100))), hz: 480, warm: 3600, max: 12,
    step: `
/* x: how much of the food is used up, y: the growing substance */
vec4 step_(vec2 uv){
  vec2 a=u_px, p=uv*u_res/90.; if(u_i<1.){ float n=vn(uv*u_res/7.)*.6+vn(uv*u_res/19.+9.)*.4; float s=smoothstep(.52,.6,n); return vec4(s*.5,s*.28,0.,0.); }
  vec2 c=S(uv).xy, l=(S(uv+vec2(a.x,0.)).xy+S(uv-vec2(a.x,0.)).xy+S(uv+vec2(0.,a.y)).xy+S(uv-vec2(0.,a.y)).xy)*.2+(S(uv+a).xy+S(uv-a).xy+S(uv+vec2(a.x,-a.y)).xy+S(uv+vec2(-a.x,a.y)).xy)*.05-c;
  float n=snoise(p*.45+u_time*.004)*u_drift; vec2 fk=u_pattern<.5?vec2(.0295,.0572):u_pattern<1.5?vec2(.0545,.0622):vec2(.0325,.0628); fk+=u_pattern<.5?vec2(.004,.0008)*n:u_pattern<1.5?vec2(.004,-.0004)*n:vec2(.004,.0006)*n;
  float U=1.-c.x, r=U*c.y*c.y; vec2 o=vec2(c.x+l.x+r-fk.x*c.x, c.y+l.y*.5+r-(fk.x+fk.y)*c.y);
  float d=length((uv-u_mouse.xy)*u_res)/9.; float g=exp(-d*d)*min(u_press*2.,1.)*min(length(u_mouse.zw*u_res)*4.,1.); o.y+=g*.09*(1.-2.*step(.35,vn(uv*u_res/4.))); 
  return vec4(clamp(o,0.,1.),0.,0.);
}`,
    view: `
float H(vec2 uv){ return smoothstep(.06,.34,S(uv).y); }
vec4 effect(vec2 uv, vec2 p){
  vec2 e=u_px*.9; float h=(H(uv)*2.+H(uv+e)+H(uv-e)+H(uv+vec2(e.x,-e.y))+H(uv+vec2(-e.x,e.y)))/6.; vec2 g=vec2(H(uv+vec2(e.x,0.))-H(uv-vec2(e.x,0.)),H(uv+vec2(0.,e.y))-H(uv-vec2(0.,e.y)));
  float K=quiet(uv,u_quiet), dif=dot(g,vec2(.62,-.78)), sh=H(uv+vec2(-1.6,2.2)*u_px); float C=u_contrast*mix(.3,1.,K);
  float big=smoothstep(-.6,.7,snoise(p*.55+3.)), used=S(uv).x;
  vec3 low=mix(okm(u_bg,u_c1,.1+.14*used),okm(u_bg,u_c2,.16+.3*used),u_dark), hi=mix(okm(okm(u_c1,u_c2,.55*big),u_c3,.4*smoothstep(.5,1.,big)),okm(okm(u_c2,u_c1,.35+.65*big),u_c3,.55*smoothstep(.5,1.,big)),u_dark);
  low=mix(low,mix(okm(low,u_c2,.35),low*.45,u_dark),sh*(1.-h)*u_relief*.55*mix(.4,1.,K)); hi=okm(hi,u_bg,1.-C); 
  vec3 c=okm(low,hi,smoothstep(.3,.6,h)); float k=smoothstep(.1,.5,h)*u_relief*mix(.4,1.,K); c+=max(dif,0.)*k*mix(.42,.3,u_dark); c*=1.-max(-dif,0.)*k*mix(.34,.55,u_dark);
  c+=pow(max(1.-abs(dif-.42)*3.,0.),4.)*k*.12; return vec4(fine(c),1.);
}`,
  }),
});
