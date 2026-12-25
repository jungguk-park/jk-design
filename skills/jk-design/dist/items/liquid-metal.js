(()=>{var h=Object.create;var m=Object.defineProperty;var x=Object.getOwnPropertyDescriptor;var y=Object.getOwnPropertyNames;var b=Object.getPrototypeOf,g=Object.prototype.hasOwnProperty;var n=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(o){throw e=0,o}};var w=(t,e,o,i)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of y(e))!g.call(t,r)&&r!==o&&m(t,r,{get:()=>e[r],enumerable:!(i=x(e,r))||i.enumerable});return t};var u=(t,e,o)=>(o=t!=null?h(b(t)):{},w(e||!t||!t.__esModule?m(o,"default",{value:t,enumerable:!0}):o,t));var _=n((E,f)=>{f.exports=window.Gyeol});var c=n((F,v)=>{v.exports=window.Gyeol.lib.gl});var l=u(_(),1),d=u(c(),1);var s=u(c(),1),p=`
vec3 _lab(vec3 c){ c=pow(max(c,0.),vec3(2.2)); return pow(vec3(dot(c,vec3(.4122,.5363,.0515)),dot(c,vec3(.2119,.6807,.1074)),dot(c,vec3(.0883,.2817,.63))),vec3(1./3.)); }
vec3 okm(vec3 a, vec3 b, float t){ vec3 m=mix(_lab(a),_lab(b),clamp(t,0.,1.)); m*=m*m; return pow(max(vec3(dot(m,vec3(4.0767,-3.3077,.231)),dot(m,vec3(-1.2685,2.6098,-.3413)),dot(m,vec3(-.0042,-.7034,1.7076))),0.),vec3(1./2.2)); }
float vn(vec2 p){ vec2 i=floor(p), f=p-i; f*=f*f*(f*(f*6.-15.)+10.); return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y); }
float vf(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s/.9375; }
/* 1 where the effect may show fully, fading out on the left (or at the bottom when narrow) to leave room for text */
float quiet(vec2 uv,float k){ float e=u_res.x>u_res.y?smoothstep(.08,.84,uv.x):smoothstep(.08,.8,uv.y); return mix(1.,e,k); }
vec3 fine(vec3 c){ return c+(hash21(gl_FragCoord.xy)-.5)/200.; }
`;var a={speed:{type:"number",default:.6,min:0,max:3,step:.05,desc:"흐르는 속도 (0이면 정지)"},scale:{type:"number",default:.8,min:.3,max:2.5,step:.05,desc:"물결 크기 (클수록 촘촘)"},flow:{type:"number",default:.7,min:0,max:1.5,step:.05,desc:"표면이 휘는 정도"},contrast:{type:"number",default:.55,min:.1,max:1.2,step:.05,desc:"밝고 어두운 차이"},tint:{type:"number",default:.5,min:0,max:1,step:.05,desc:"테마 색이 물드는 정도"},chroma:{type:"number",default:.4,min:0,max:1,step:.05,desc:"반사 경계의 색 갈라짐"},quiet:{type:"number",default:.5,min:0,max:1,step:.05,desc:"글자 자리를 비우는 정도 (넓으면 왼쪽, 좁으면 아래쪽)"}};l.default.fx("liquid-metal",{params:a,setup:(0,d.shader)(a,p+`
float surf(vec2 q){ float t=u_time*.16; for(int i=0;i<4;i++){ float k=float(i); q+=u_flow*vec2(.42*sin(q.y*(1.25+k*.42)+t*(1.+k*.23)+k*1.9),.38*cos(q.x*(1.1+k*.5)-t*(1.2-k*.17)+k*2.7)); }
  return sin(q.x*.95+t)*.5+cos(q.y*1.15-t*.7)*.5+.22*sin((q.x+q.y)*1.9+t)+.1*sin(q.x*3.1-q.y*2.3-t*1.4); }
/* studio: a dark floor, a bright cove, two strip lights */
float env(vec3 r){ float y=r.y+.22*r.x; float s=.62-.5*smoothstep(.0,.05,-y)+.62*smoothstep(-.02,-.62,y)-.5*smoothstep(-.62,-1.,y);
  s-=.34*smoothstep(.04,.36,y); s+=.75*smoothstep(.36,.43,y)*(1.-.75*smoothstep(.43,.95,y)); s+=.42*smoothstep(.16,.02,abs(r.x-.55+.15*y))*smoothstep(-.8,.4,y); s-=.3*smoothstep(.1,.02,abs(r.x+.62))*step(0.,y+.4); return clamp(s,.02,1.1); }
vec4 effect(vec2 uv, vec2 p){
  vec2 q=p*u_scale*1.7+vec2(2.,1.)+u_over*.25*(p-u_ptr.xy)*exp(-3.*dot(p-u_ptr.xy,p-u_ptr.xy)); float e=.004,h=surf(q); vec2 g=vec2(surf(q+vec2(e,0.))-h,surf(q+vec2(0.,e))-h)/e;
  vec3 n=normalize(vec3(-g*1.15,1.)); vec3 V=normalize(vec3(p*.16,1.)), r=reflect(-V,n); float fr=pow(1.-max(dot(n,V),0.),3.), c0=.05*u_chroma;
  float a=env(r), b=env(normalize(r+vec3(0.,c0+.06*fr*u_chroma,0.))), d=env(normalize(r-vec3(0.,c0+.06*fr*u_chroma,0.)));
  float s=mix(.52,a,u_contrast*1.25*mix(.25,1.,quiet(uv,u_quiet))); s=mix(s,1.,fr*.35);
  vec3 lo=mix(okm(u_c2,u_bg,.38),u_bg*.3,u_dark), md=mix(okm(u_bg,mix(u_c1,u_c2,.25),.28*u_tint+.06),okm(u_bg,mix(u_c2,u_c1,.45),.35+.4*u_tint),u_dark), hi=mix(vec3(1.),okm(vec3(.93),u_c1,.35*u_tint),u_dark);
  vec3 c=s<.45?okm(lo,md,smoothstep(.05,.45,s)):okm(md,hi,smoothstep(.45,1.05,s)*mix(1.,.8,u_dark));
  c=mix(c,u_c3,clamp((b-a)*1.1,0.,.5)*u_chroma); c=mix(c,u_c1,clamp((d-a)*1.1,0.,.5)*u_chroma); c=mix(c,u_c4,fr*.12*u_tint);
  return vec4(fine(c),1.);
}`)});})();
