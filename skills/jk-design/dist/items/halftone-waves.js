(()=>{var h=Object.create;var n=Object.defineProperty;var x=Object.getOwnPropertyDescriptor;var g=Object.getOwnPropertyNames;var y=Object.getPrototypeOf,b=Object.prototype.hasOwnProperty;var m=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(o){throw e=0,o}};var w=(t,e,o,i)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of g(e))!b.call(t,r)&&r!==o&&n(t,r,{get:()=>e[r],enumerable:!(i=x(e,r))||i.enumerable});return t};var u=(t,e,o)=>(o=t!=null?h(y(t)):{},w(e||!t||!t.__esModule?n(o,"default",{value:t,enumerable:!0}):o,t));var v=m((F,l)=>{l.exports=window.Gyeol});var s=m((T,_)=>{_.exports=window.Gyeol.lib.gl});var p=u(v(),1),d=u(s(),1);var a=u(s(),1),f=`
vec3 _lab(vec3 c){ c=pow(max(c,0.),vec3(2.2)); return pow(vec3(dot(c,vec3(.4122,.5363,.0515)),dot(c,vec3(.2119,.6807,.1074)),dot(c,vec3(.0883,.2817,.63))),vec3(1./3.)); }
vec3 okm(vec3 a, vec3 b, float t){ vec3 m=mix(_lab(a),_lab(b),clamp(t,0.,1.)); m*=m*m; return pow(max(vec3(dot(m,vec3(4.0767,-3.3077,.231)),dot(m,vec3(-1.2685,2.6098,-.3413)),dot(m,vec3(-.0042,-.7034,1.7076))),0.),vec3(1./2.2)); }
float vn(vec2 p){ vec2 i=floor(p), f=p-i; f*=f*f*(f*(f*6.-15.)+10.); return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y); }
float vf(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s/.9375; }
/* 1 where the effect may show fully, fading out on the left (or at the bottom when narrow) to leave room for text */
float quiet(vec2 uv,float k){ float e=u_res.x>u_res.y?smoothstep(.08,.84,uv.x):smoothstep(.08,.8,uv.y); return mix(1.,e,k); }
vec3 fine(vec3 c){ return c+(hash21(gl_FragCoord.xy)-.5)/200.; }
`;var c={speed:{type:"number",default:.7,min:0,max:3,step:.05,desc:"흐르는 속도 (0이면 정지)"},cell:{type:"number",default:9,min:4,max:28,step:1,desc:"망점 간격(px)"},scale:{type:"number",default:.8,min:.3,max:3,step:.05,desc:"물결 크기 (클수록 촘촘)"},ink:{type:"number",default:.6,min:.1,max:1,step:.05,desc:"잉크의 양"},second:{type:"number",default:.45,min:0,max:1,step:.05,desc:"두 번째 색 판의 세기"},angle:{type:"number",default:18,min:0,max:90,step:1,desc:"망점 각도(도)"},quiet:{type:"number",default:1,min:0,max:1,step:.05,desc:"글자 자리를 비우는 정도 (넓으면 왼쪽, 좁으면 아래쪽)"}};p.default.fx("halftone-waves",{params:c,setup:(0,d.shader)(c,f+`
float sea(vec2 q){ float t=u_time*.22; vec2 w=q+.35*vec2(snoise(q*.5+t*.4),snoise(q*.5+7.-t*.3)); return sin(w.x*1.1+w.y*2.7+t*2.+1.3*sin(w.x*.8-t))*.6+.4*snoise(w*vec2(.6,1.1)-t*.5); }
vec2 light(vec2 q){ float e=.02,h=sea(q); vec2 g=vec2(sea(q+vec2(e,0.))-h,sea(q+vec2(0.,e))-h)/e; vec3 n=normalize(vec3(-g*.42,1.)); return vec2(dot(n,normalize(vec3(-.45,.75,.55))),h); }
float plate(vec2 px,float ang,float cell,float key,out vec2 lit){
  mat2 r=rot(ang); vec2 g=r*px/cell, c=floor(g)+.5, w=(transpose(r)*c*cell*u_dpr*2./u_res-1.)*vec2(u_res.x/u_res.y,1.);
  lit=light(w*u_scale); float bump=.22*u_over*exp(-7.*dot(w-u_ptr.xy,w-u_ptr.xy));
  float tone=mix(1.-smoothstep(-.35,.95,lit.x),smoothstep(-.1,1.,lit.y),key)+bump; tone=mix(tone,1.-tone,u_dark*(1.-key));
  float rad=sqrt(clamp(tone*quiet(w*vec2(u_res.y/u_res.x,1.)*.5+.5,u_quiet)*u_ink*mix(1.,u_second*1.1,key),0.,1.)/3.1416)*1.22, aa=.75/(cell*u_dpr);
  vec2 d=abs(g-c); float l=mix(length(d),(d.x+d.y)*.78,smoothstep(.42,.6,rad)); return smoothstep(rad+aa,rad-aa,l)*step(.03,rad);
}
vec4 effect(vec2 uv, vec2 p){
  vec2 px=gl_FragCoord.xy/u_dpr, l1,l2; float a=radians(u_angle);
  float A=plate(px,a,u_cell,0.,l1), C=plate(px+vec2(1.5,-1.),a+1.05,u_cell,1.,l2);
  vec3 paper=okm(u_bg,u_c1,.05+.1*smoothstep(-1.,1.,l1.y)*(1.-u_dark*.5));
  vec3 i1=mix(okm(u_c1,u_c2,.25+.35*(1.-uv.y)),okm(u_c2,u_bg,.25),u_dark), i2=mix(okm(u_c3,u_bg,.2),okm(u_bg,u_c1,.8),u_dark); if(u_dark>.5) i2=okm(i2,u_c3,smoothstep(.35,.95,l2.y));
  vec3 c=paper; c=mix(c,i2,C*mix(.85,.8,u_dark)); c=mix(c,mix(i1*mix(vec3(1.),i2*1.15,C*.6),1.-(1.-i1)*(1.-i2*C*.5),u_dark),A*.92);
  return vec4(c,1.);
}`)});})();
