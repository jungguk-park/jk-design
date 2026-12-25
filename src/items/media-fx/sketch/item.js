import G from '@gyeol/core';
import { baked, WIPE } from '../_kit.js';
import { params } from './item.json';
G.media('sketch', {
  params, still: true,
  setup: baked(params, [
    /* gradient: strength of the edge, soft tone */
    `float L(vec2 p){ return luma(src(p).rgb); }
vec4 bake(vec2 uv){ vec2 e=1.2*u_dpr/u_res; float a=L(uv+e*vec2(-1,-1)),b=L(uv+e*vec2(0,-1)),c=L(uv+e*vec2(1,-1)),d=L(uv+e*vec2(-1,0)),f=L(uv+e*vec2(1,0)),g=L(uv+e*vec2(-1,1)),h=L(uv+e*vec2(0,1)),i=L(uv+e*vec2(1,1)); vec2 s=vec2(c+2.*f+i-a-2.*d-g,g+2.*h+i-a-2.*b-c); float t=0.; for(int k=0;k<12;k++){ float n=float(k)*2.39996; t+=L(uv+vec2(cos(n),sin(n))*sqrt(float(k)/12.)*7.*u_dpr/u_res); } return vec4(s,length(s),t/12.); }`,
    /* each of 8 pencil directions keeps the edges that run its way, then drags them out */
    `vec4 bake(vec2 uv){ float best=0.; vec2 px=uv*u_res/u_dpr; vec2 wob=vec2(snoise(px*.018),snoise(px*.018+40.))*1.1; for(int k=0;k<8;k++){ float a=float(k)*.3927+.09*snoise(px*.006+float(k)); vec2 d=vec2(cos(a),sin(a)); float s=0.,w=0.; for(int j=-6;j<=6;j++){ float f=float(j)/6.; vec4 g=prev(uv+(d*f*u_stroke+wob)*u_dpr/u_res); float al=abs(dot(normalize(g.xy+1e-5),vec2(-d.y,d.x))); float q=1.-f*f*.75; s+=g.z*pow(al,6.)*q; w+=q; } best=max(best,s/w); }
  return vec4(best,prev(uv).w,0.,1.); }`,
  ], WIPE + `
float strokes(vec2 q,float a,float gap){ q=rot(a)*q; q.y+=1.6*snoise(q*vec2(.012,.03)); float row=floor(q.y/gap); q.x+=hash21(vec2(row,a))*90.; float len=snoise(vec2(q.x*.016,row*3.1)); float y=abs(fract(q.y/gap)-.5)*gap; float w=.55+.35*snoise(vec2(q.x*.03,row)); return smoothstep(w+.75,w-.35,y)*smoothstep(-.75,-.25,len); }
vec4 effect(vec2 uv){
  vec2 q=gl_FragCoord.xy/u_dpr; vec2 b=texture(u_bake,uv).rg; float l=b.g; float dark=u_dark; float tone=mix(1.-l,l,dark);
  float tooth=.5+.5*snoise(q*.62)*.55+.45*(hash21(floor(q*1.1))-.5);
  float edge=smoothstep(.06,.62,b.r*u_line*1.25+.05*(tooth-.5));
  float h=0.; h=max(h,strokes(q,.72,4.4)*smoothstep(.34,.52,tone)*.62); h=max(h,strokes(q+31.,.98,3.8)*smoothstep(.52,.70,tone)*.80); h=max(h,strokes(q+77.,-.55,4.1)*smoothstep(.68,.84,tone)*.92); h=max(h,strokes(q+7.,.2,3.)*smoothstep(.82,.95,tone)); h+=smoothstep(.30,1.,tone)*.20;
  float ink=clamp(edge*.95+h*u_hatch,0.,1.); ink*=mix(.62,1.12,tooth); ink=clamp(ink,0.,1.);
  vec3 pic=src(uv).rgb; vec3 pc=u_paper*(1.+.035*(tooth-.5)); float g=luma(pic); vec3 col=clamp(mix(vec3(g),pic,1.35),0.,1.); vec3 wash=mix(pc,mix(pc*col*1.18,mix(pc,col,.55),dark),u_tint*(.45+.55*smoothstep(.25,.75,tooth)));
  vec3 lead=mix(u_ink,col*mix(.5,1.25,dark),u_tint*.75); vec3 o=mix(wash,lead,ink*.9);
  float r=wipe(uv+.03*snoise(q*.02),.45); return vec4(mix(o,pic,r),1.);
}`),
});
