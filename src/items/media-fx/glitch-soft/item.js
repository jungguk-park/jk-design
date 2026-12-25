import G from '@gyeol/core';
import { film } from '../_kit.js';
import { params } from './item.json';
G.media('glitch-soft', {
  params, start: 0.35,
  setup: film(params, `
uniform float u_calm;
vec4 effect(vec2 uv){
  float beat=u_time*.42, n=floor(beat), f=fract(beat); float on=(u_trigger<.5?smoothstep(.0,.04,f)*smoothstep(.36,.16,f)*step(.25,hash21(vec2(n,3.))):0.); on=max(on,u_hover*(.55+.45*sin(u_time*5.)*sin(u_time*3.1)))*(1.-u_calm);
  float tick=floor(u_time*11.); float A=u_amount*on;
  /* rows of uneven height, a few of them slip */
  float y=uv.y*u_blocks, r=floor(y+.7*snoise(vec2(tick*.7,floor(y*.5)))); float h=hash21(vec2(r,tick)); float slip=step(.70,h)*(hash21(vec2(r,tick+7.))-.5); vec2 q=uv; q.x+=slip*.16*A; q.x+=.006*A*sin(uv.y*140.+u_time*30.)*step(.5,hash21(vec2(floor(y*.25),tick)));
  /* small blocks repeat a neighbour */
  vec2 g=vec2(9.,u_blocks*1.5), id=floor(uv*g); float bl=step(.965,hash21(id+tick*1.7))*step(.12,A); q+=bl*(hash22(id+tick)-.5)*vec2(.22,.05);
  float ch=(.0014+.030*abs(slip)+.010*bl)*A*2.; vec3 c=vec3(src(q+vec2(ch,0.)).r,src(q).g,src(q-vec2(ch,.0)).b);
  vec3 tint=mix(u_c1,u_c3,step(0.,slip)); c=mix(c,mix(c,luma(c)*tint*1.7,.55),step(.02,abs(slip))*min(A*1.3,1.)*step(.87,h));
  float sc=.5+.5*sin(gl_FragCoord.y/u_dpr*2.1); c*=1.-.10*A*sc; return vec4(c,1.);
}`, { frame(ps, c) { ps.set('u_calm', c.reduced ? 1 : 0); } }),
});
