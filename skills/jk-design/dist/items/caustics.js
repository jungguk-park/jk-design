(()=>{var h=Object.create;var m=Object.defineProperty;var x=Object.getOwnPropertyDescriptor;var g=Object.getOwnPropertyNames;var b=Object.getPrototypeOf,y=Object.prototype.hasOwnProperty;var f=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(o){throw e=0,o}};var w=(t,e,o,i)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of g(e))!y.call(t,r)&&r!==o&&m(t,r,{get:()=>e[r],enumerable:!(i=x(e,r))||i.enumerable});return t};var u=(t,e,o)=>(o=t!=null?h(b(t)):{},w(e||!t||!t.__esModule?m(o,"default",{value:t,enumerable:!0}):o,t));var _=f((D,n)=>{n.exports=window.Gyeol});var c=f((F,v)=>{v.exports=window.Gyeol.lib.gl});var p=u(_(),1),d=u(c(),1);var s=u(c(),1),l=`
vec3 _lab(vec3 c){ c=pow(max(c,0.),vec3(2.2)); return pow(vec3(dot(c,vec3(.4122,.5363,.0515)),dot(c,vec3(.2119,.6807,.1074)),dot(c,vec3(.0883,.2817,.63))),vec3(1./3.)); }
vec3 okm(vec3 a, vec3 b, float t){ vec3 m=mix(_lab(a),_lab(b),clamp(t,0.,1.)); m*=m*m; return pow(max(vec3(dot(m,vec3(4.0767,-3.3077,.231)),dot(m,vec3(-1.2685,2.6098,-.3413)),dot(m,vec3(-.0042,-.7034,1.7076))),0.),vec3(1./2.2)); }
float vn(vec2 p){ vec2 i=floor(p), f=p-i; f*=f*f*(f*(f*6.-15.)+10.); return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y); }
float vf(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s/.9375; }
/* 1 where the effect may show fully, fading out on the left (or at the bottom when narrow) to leave room for text */
float quiet(vec2 uv,float k){ float e=u_res.x>u_res.y?smoothstep(.08,.84,uv.x):smoothstep(.08,.8,uv.y); return mix(1.,e,k); }
vec3 fine(vec3 c){ return c+(hash21(gl_FragCoord.xy)-.5)/200.; }
`;var a={speed:{type:"number",default:.8,min:0,max:3,step:.05,desc:"흐르는 속도 (0이면 정지)"},scale:{type:"number",default:2.1,min:.5,max:4,step:.05,desc:"물결 크기 (클수록 촘촘)"},depth:{type:"number",default:.6,min:.1,max:1.5,step:.05,desc:"물의 깊이 (빛줄이 가늘고 또렷해진다)"},light:{type:"number",default:.6,min:0,max:1.5,step:.05,desc:"빛의 세기"},split:{type:"number",default:.4,min:0,max:1,step:.05,desc:"빛줄 가장자리의 색 번짐"},bump:{type:"number",default:.4,min:0,max:1,step:.05,desc:"포인터가 만드는 물결"}};p.default.fx("caustics",{params:a,maxPixels:18e5,setup:(0,d.shader)(a,l+`
/* gradient and Hessian of the water surface: a sum of travelling waves */
void surf(vec2 x, out vec2 g, out vec3 h){ g=vec2(0.); h=vec3(0.); float k=1.35, a=.0;
  for(int i=0;i<9;i++){ vec2 d=vec2(cos(a),sin(a)); float f=dot(x,d)*k+u_time*.62*sqrt(k)+a*3.1, A=.36/(k*sqrt(k)), s=sin(f), c=cos(f); g+=A*k*c*d; h-=A*k*k*s*vec3(d.x*d.x,d.y*d.y,d.x*d.y); a+=2.39996; k*=1.24; }
  vec2 m=x-u_ptr.xy*u_scale; float r=length(m)+.001, e=.22*u_bump*u_over*exp(-r*1.4), ph=r*9.-u_time*5.; g+=e*cos(ph)*m/r; h-=e*7.*sin(ph)*vec3(m.x*m.x,m.y*m.y,m.x*m.y)/(r*r);
}
float focus(vec3 h,float D){ float det=(1.+D*h.x)*(1.+D*h.y)-D*D*h.z*h.z; return 1./(abs(det)+.055); }
vec4 effect(vec2 uv, vec2 p){
  vec2 q=p*u_scale; q+=.22*vec2(snoise(q*.45+u_time*.05),snoise(q*.45+9.-u_time*.05));
  vec2 g; vec3 h; vec2 x=q; float D=u_depth*.85;
  surf(x,g,h); x=q-D*g*.7; surf(x,g,h); x=q-D*g; surf(x,g,h);
  vec3 I=vec3(focus(h,D*(1.-.16*u_split)),focus(h,D),focus(h,D*(1.+.16*u_split)));
  I=1.-exp(-pow(I*.34,vec3(1.35)));
  float swell=dot(g,vec2(.5,.8)), big=smoothstep(-.6,.8,snoise(q*.3+3.));
  vec3 floor_=mix(okm(u_bg,u_c1,.26+.16*big),okm(u_bg,u_c2,.55+.35*big),u_dark);
  floor_=okm(floor_,mix(u_c2,u_bg,u_dark),mix(.13,.4,u_dark)*smoothstep(.0,.9,swell+.35));
  vec3 lt=mix(vec3(1.),okm(u_c1,u_c4,.45),u_dark);
  vec3 c=floor_+(lt-floor_*mix(1.,.2,u_dark))*I.y*u_light*mix(.95,.62,u_dark);
  c=mix(c,u_c4,max(I.x-I.z,0.)*u_split*u_light*.9); c=mix(c,u_c3,max(I.z-I.x,0.)*u_split*u_light*.35);
  return vec4(fine(c),1.);
}`)});})();
