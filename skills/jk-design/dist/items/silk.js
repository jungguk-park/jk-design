(()=>{var h=Object.create;var n=Object.defineProperty;var x=Object.getOwnPropertyDescriptor;var b=Object.getOwnPropertyNames;var g=Object.getPrototypeOf,y=Object.prototype.hasOwnProperty;var m=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(o){throw e=0,o}};var w=(t,e,o,i)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of b(e))!y.call(t,r)&&r!==o&&n(t,r,{get:()=>e[r],enumerable:!(i=x(e,r))||i.enumerable});return t};var c=(t,e,o)=>(o=t!=null?h(g(t)):{},w(e||!t||!t.__esModule?n(o,"default",{value:t,enumerable:!0}):o,t));var v=m((q,f)=>{f.exports=window.Gyeol});var u=m((T,_)=>{_.exports=window.Gyeol.lib.gl});var d=c(v(),1),p=c(u(),1);var s=c(u(),1),l=`
vec3 _lab(vec3 c){ c=pow(max(c,0.),vec3(2.2)); return pow(vec3(dot(c,vec3(.4122,.5363,.0515)),dot(c,vec3(.2119,.6807,.1074)),dot(c,vec3(.0883,.2817,.63))),vec3(1./3.)); }
vec3 okm(vec3 a, vec3 b, float t){ vec3 m=mix(_lab(a),_lab(b),clamp(t,0.,1.)); m*=m*m; return pow(max(vec3(dot(m,vec3(4.0767,-3.3077,.231)),dot(m,vec3(-1.2685,2.6098,-.3413)),dot(m,vec3(-.0042,-.7034,1.7076))),0.),vec3(1./2.2)); }
float vn(vec2 p){ vec2 i=floor(p), f=p-i; f*=f*f*(f*(f*6.-15.)+10.); return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y); }
float vf(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s/.9375; }
/* 1 where the effect may show fully, fading out on the left (or at the bottom when narrow) to leave room for text */
float quiet(vec2 uv,float k){ float e=u_res.x>u_res.y?smoothstep(.08,.84,uv.x):smoothstep(.08,.8,uv.y); return mix(1.,e,k); }
vec3 fine(vec3 c){ return c+(hash21(gl_FragCoord.xy)-.5)/200.; }
`;var a={speed:{type:"number",default:.8,min:0,max:3,step:.05,desc:"흐르는 속도 (0이면 정지)"},folds:{type:"number",default:3.4,min:1,max:8,step:.1,desc:"주름의 수"},depth:{type:"number",default:.8,min:.2,max:2,step:.05,desc:"주름의 깊이"},sheen:{type:"number",default:.6,min:0,max:2,step:.05,desc:"광택의 세기"},angle:{type:"number",default:28,min:-90,max:90,step:1,desc:"주름 방향(도)"},weave:{type:"number",default:.35,min:0,max:1,step:.05,desc:"직물 짜임이 보이는 정도"}};d.default.fx("silk",{params:a,maxPixels:18e5,setup:(0,p.shader)(a,l+`
float cloth(vec2 q){
  float t=u_time*.1;
  q+=.42*vec2(snoise(q*.38+vec2(0.,t)), snoise(q*.38+vec2(7.3,-t)));
  float u=q.x*u_folds+.9*sin(q.y*.8+t*2.);
  float a=sin(u+.75*sin(u+.5*q.y+t)), b=snoise(vec2(u*.55,q.y*.35-t)+4.);
  return a*.46+b*.3+.13*sin(u*2.6+q.y*1.6+b*3.5)*(.6-.4*a);
}
vec4 effect(vec2 uv, vec2 p){
  mat2 r=rot(radians(u_angle)); vec2 q=r*p; float e=.006, h=cloth(q);
  vec2 g=vec2(cloth(q+vec2(e,0.))-h, cloth(q+vec2(0.,e))-h)/e*.42*u_depth;
  vec3 n=normalize(vec3(-g,1.));
  vec3 L=normalize(vec3(r*(vec2(-.55,.75)+u_ptr.xy*.35*u_over),.8)), H=normalize(L+vec3(0.,0.,1.));
  float dif=dot(n,L)*.5+.5; dif*=dif;
  vec3 T=normalize(vec3(0.,1.,g.y)); float th=dot(T,H), an=sqrt(max(1.-th*th,0.));
  float sh=pow(an,24.)*pow(max(dot(n,H),0.),9.), rim=pow(1.-n.z,2.);
  float occ=smoothstep(-.75,.35,h);
  vec3 lo=mix(okm(u_bg,u_c2,.62), u_bg*.45, u_dark), mid=mix(okm(u_bg,u_c1,.42), okm(u_bg,u_c2,.75), u_dark), hi=mix(mix(u_bg,vec3(1.),.75), okm(u_c2,u_c1,.55), u_dark);
  vec3 c=okm(lo,mid,smoothstep(.12,.62,dif*mix(.75,1.,occ))); c=okm(c,hi,smoothstep(.52,1.05,dif)*.85);
  c=okm(c,mix(u_c3,u_c3*.8,u_dark),rim*.32);
  c+=sh*u_sheen*mix(vec3(.3),okm(u_c1,u_c4,.55)*.62,u_dark);
  vec2 w=q*u_res.y/u_dpr*.5/1.5; float thr=(sin(w.x*3.14)*sin(w.y*3.14+3.14*floor(w.x)));
  c*=1.+thr*.05*u_weave*(.4+dif);
  return vec4(fine(c),1.);
}`)});})();
