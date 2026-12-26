(()=>{var x=Object.create;var m=Object.defineProperty;var h=Object.getOwnPropertyDescriptor;var k=Object.getOwnPropertyNames;var g=Object.getPrototypeOf,b=Object.prototype.hasOwnProperty;var n=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(o){throw e=0,o}};var w=(t,e,o,i)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of k(e))!b.call(t,r)&&r!==o&&m(t,r,{get:()=>e[r],enumerable:!(i=h(e,r))||i.enumerable});return t};var u=(t,e,o)=>(o=t!=null?x(g(t)):{},w(e||!t||!t.__esModule?m(o,"default",{value:t,enumerable:!0}):o,t));var v=n((R,f)=>{f.exports=window.Gyeol});var a=n((E,l)=>{l.exports=window.Gyeol.lib.gl});var p=u(v(),1),d=u(a(),1);var s=u(a(),1),_=`
vec3 _lab(vec3 c){ c=pow(max(c,0.),vec3(2.2)); return pow(vec3(dot(c,vec3(.4122,.5363,.0515)),dot(c,vec3(.2119,.6807,.1074)),dot(c,vec3(.0883,.2817,.63))),vec3(1./3.)); }
vec3 okm(vec3 a, vec3 b, float t){ vec3 m=mix(_lab(a),_lab(b),clamp(t,0.,1.)); m*=m*m; return pow(max(vec3(dot(m,vec3(4.0767,-3.3077,.231)),dot(m,vec3(-1.2685,2.6098,-.3413)),dot(m,vec3(-.0042,-.7034,1.7076))),0.),vec3(1./2.2)); }
float vn(vec2 p){ vec2 i=floor(p), f=p-i; f*=f*f*(f*(f*6.-15.)+10.); return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y); }
float vf(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s/.9375; }
/* 1 where the effect may show fully, fading out on the left (or at the bottom when narrow) to leave room for text */
float quiet(vec2 uv,float k){ float e=u_res.x>u_res.y?smoothstep(.08,.84,uv.x):smoothstep(.08,.8,uv.y); return mix(1.,e,k); }
vec3 fine(vec3 c){ return c+(hash21(gl_FragCoord.xy)-.5)/200.; }
`;var c={speed:{type:"number",default:.8,min:0,max:3,step:.05,desc:"흐르는 속도 (0이면 정지)"},count:{type:"number",default:7,min:2,max:10,step:1,desc:"덩어리 수"},size:{type:"number",default:1,min:.4,max:2,step:.05,desc:"덩어리 크기"},spread:{type:"number",default:.75,min:.2,max:1.2,step:.05,desc:"퍼지는 범위"},x:{type:"number",default:.4,min:-1,max:1,step:.05,desc:"무리의 가로 자리 (세로로 긴 화면에서는 늘 위쪽 가운데)"},gloss:{type:"number",default:.7,min:0,max:1.5,step:.05,desc:"표면 광택"},follow:{type:"number",default:.6,min:0,max:1,step:.05,desc:"포인터에 붙는 덩어리의 크기"}};p.default.fx("metaballs",{params:c,setup:(0,d.shader)(c,_+`
vec2 at(int i){ float k=float(i), t=u_time*.23; vec2 s=vec2(min(u_res.x/u_res.y,1.9),1.); return (u_res.x>u_res.y?vec2(u_x*u_res.x/u_res.y,0.):vec2(0.,.42))+u_spread*vec2(.62*s.x*sin(t*(.7+.13*k)+k*2.4)*(.45+.55*hash21(vec2(k,2.))),.82*cos(t*(.9-.07*k)+k*3.9)*(.4+.6*hash21(vec2(k,5.)))); }
float rad(int i){ return u_size*(.17+.2*hash21(vec2(float(i),9.))); }
float field(vec2 p,out vec2 g,out vec3 col,out float R){ float F=0.; g=vec2(0.); vec3 cs=vec3(0.); float ws=0.; R=0.; int N=int(u_count+.5);
  for(int i=0;i<=N;i++){ vec2 c=i<N?at(i):u_ptr.xy; float r=i<N?rad(i):.24*u_follow*u_over*u_size; if(r<.01) continue; vec2 d=p-c; float q=dot(d,d)+1e-4, f=r*r/q; f*=f*.5+.5*min(f,1.); F+=f; g-=f*3.*d/q; float w=1./pow(q/(r*r)+.7,2.); int m=i%4; vec3 k=m==0?u_c1:m==1?u_c3:m==2?okm(u_c1,u_c2,.55):u_c4; cs+=w*k*k; ws+=w; R+=w*r; }
  col=sqrt(cs/ws); R/=ws; return F; }
vec4 effect(vec2 uv, vec2 p){
  vec2 g,g2; vec3 k,k2; float R,R2, px=2./u_res.y, F=field(p,g,k,R); vec2 L=normalize(vec2(-.5,.8));
  float Fs=field(p+L*.13,g2,k2,R2); vec3 bg=okm(u_bg,u_c1,.05+.07*uv.y);
  float sh=smoothstep(.15,1.5,Fs); vec3 c=mix(bg,mix(okm(bg,k2,.5)*.86,bg*.45,u_dark),sh*mix(.6,.8,u_dark)); c=okm(c,k2,.16*smoothstep(.05,1.,Fs)*(1.-sh*.4));
  float iF=pow(F,-2./3.), z=sqrt(max(1.-iF,0.)); vec2 nx=-(2./3.)*iF/F*g*R*.5*1.0; vec3 n=normalize(vec3(nx,z+.02)); vec3 V=vec3(0.,0.,1.), l=normalize(vec3(L,.75));
  float dif=dot(n,l)*.5+.5, fr=pow(1.-max(n.z,0.),2.6), thru=pow(max(dot(n.xy,-L),0.),1.6)*(1.-z*.55);
  vec3 deep=mix(k*k*.8,k*.3,u_dark), m=okm(deep,k,smoothstep(.05,.75,dif)); m=mix(m,mix(k,vec3(1.),.45),thru*mix(.75,.6,u_dark)); m=mix(m,mix(k,vec3(1.),mix(.5,.25,u_dark)),pow(dif,5.)*.5);
  vec3 r=reflect(-V,n); float win=smoothstep(.2,.32,r.y)*smoothstep(.95,.8,r.y)*smoothstep(.42,.28,abs(r.x+.38))*step(0.,r.z+.4); 
  m+=(pow(max(dot(r,l),0.),60.)*.9+win*.2)*u_gloss*mix(1.,.65,u_dark); m=mix(m,mix(vec3(1.),k,mix(.35,.55,u_dark)),fr*mix(.5,.42,u_dark));
  float cov=smoothstep(-px,px,(F-1.)/max(length(g),.5)); c=mix(c,m,cov);
  return vec4(fine(c),1.);
}`)});})();
