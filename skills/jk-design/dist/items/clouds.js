(()=>{var h=Object.create;var m=Object.defineProperty;var x=Object.getOwnPropertyDescriptor;var k=Object.getOwnPropertyNames;var b=Object.getPrototypeOf,y=Object.prototype.hasOwnProperty;var n=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(o){throw e=0,o}};var g=(t,e,o,c)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of k(e))!y.call(t,r)&&r!==o&&m(t,r,{get:()=>e[r],enumerable:!(c=x(e,r))||c.enumerable});return t};var a=(t,e,o)=>(o=t!=null?h(b(t)):{},g(e||!t||!t.__esModule?m(o,"default",{value:t,enumerable:!0}):o,t));var v=n((F,_)=>{_.exports=window.Gyeol});var s=n((T,f)=>{f.exports=window.Gyeol.lib.gl});var l=a(v(),1),d=a(s(),1);var u=a(s(),1),p=`
vec3 _lab(vec3 c){ c=pow(max(c,0.),vec3(2.2)); return pow(vec3(dot(c,vec3(.4122,.5363,.0515)),dot(c,vec3(.2119,.6807,.1074)),dot(c,vec3(.0883,.2817,.63))),vec3(1./3.)); }
vec3 okm(vec3 a, vec3 b, float t){ vec3 m=mix(_lab(a),_lab(b),clamp(t,0.,1.)); m*=m*m; return pow(max(vec3(dot(m,vec3(4.0767,-3.3077,.231)),dot(m,vec3(-1.2685,2.6098,-.3413)),dot(m,vec3(-.0042,-.7034,1.7076))),0.),vec3(1./2.2)); }
float vn(vec2 p){ vec2 i=floor(p), f=p-i; f*=f*f*(f*(f*6.-15.)+10.); return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y); }
float vf(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s/.9375; }
/* 1 where the effect may show fully, fading out on the left (or at the bottom when narrow) to leave room for text */
float quiet(vec2 uv,float k){ float e=u_res.x>u_res.y?smoothstep(.08,.84,uv.x):smoothstep(.08,.8,uv.y); return mix(1.,e,k); }
vec3 fine(vec3 c){ return c+(hash21(gl_FragCoord.xy)-.5)/200.; }
`;var i={speed:{type:"number",default:.7,min:0,max:3,step:.05,desc:"흐르는 속도 (0이면 정지)"},cover:{type:"number",default:.48,min:0,max:1,step:.02,desc:"하늘을 덮은 정도"},scale:{type:"number",default:.8,min:.3,max:3,step:.05,desc:"구름 크기 (클수록 잘게)"},detail:{type:"number",default:.6,min:0,max:1,step:.05,desc:"가장자리의 잔 뭉치"},light:{type:"number",default:.7,min:0,max:1.5,step:.05,desc:"햇빛의 세기"}};l.default.fx("clouds",{params:i,maxPixels:15e5,setup:(0,d.shader)(i,p+`
float puff(vec2 p){ float t=u_time*.035, s=0.,a=.5,n=0.; for(int i=0;i<4;i++){ float v=vn(p+vec2(t*(1.+float(i)*.45),float(i)*5.1)); v=1.-abs(v*2.-1.); s+=a*v; n+=a; p=mat2(1.65,1.15,-1.15,1.65)*p; a*=mix(.34,.56,u_detail); } return s/n; }
float body(vec2 p){ float b=vn(p*.55+vec2(u_time*.02,3.))*.62+vn(p*1.2+vec2(u_time*.026,9.))*.38; return b+(puff(p*1.35)-.5)*.42; }
vec4 effect(vec2 uv, vec2 p){
  float persp=1.+.55*(.5-uv.y); vec2 q=vec2(p.x,p.y*1.35)*u_scale*persp*1.5+vec2(2.3,0.); q+=.06*u_ptr.xy*u_over;
  float th=mix(.78,.3,u_cover), d=body(q), den=smoothstep(th,th+.2,d);
  vec2 L=normalize(vec2(-.55,.8)); float sh=0.; for(int i=1;i<=4;i++){ float k=float(i); sh+=max(body(q+L*.085*k*k*.55)-th+.02,0.)*(1.1-.18*k); }
  float lit=exp(-sh*2.1), thick=smoothstep(th,th+.42,d);
  float glow=exp(-1.7*length(p-vec2(-.7*u_res.x/u_res.y,1.05)));
  vec3 sky=mix(okm(okm(u_bg,u_c1,.62),okm(u_bg,u_c2,.5),smoothstep(-.4,1.2,p.y)),okm(u_bg,u_c2,mix(.62,.18,uv.y)),u_dark);
  sky=okm(sky,mix(mix(u_bg,vec3(1.),.5),u_c1,u_dark),(1.-uv.y)*mix(.75,.12,u_dark)); sky=mix(sky,u_c4,glow*mix(.35,.12,u_dark)*u_light);
  vec3 dark=mix(okm(okm(u_bg,u_c2,.3),u_c1,.12),okm(u_bg,u_c2,.38),u_dark), hi=mix(okm(vec3(1.),u_c4,.16),okm(u_c2,u_c4,.72),u_dark);
  vec3 c=okm(dark,hi,clamp(lit*(.8+.5*u_light)-.1*thick,0.,1.)*mix(1.,.85,u_dark));
  c+=mix(vec3(.12),u_c4*.3,u_dark)*(1.-thick)*lit*u_light;
  c=okm(c,u_c3,mix(.10,.12,u_dark)*(1.-lit)*smoothstep(.7,-.6,p.y));
  return vec4(fine(okm(sky,c,den*mix(.75,1.,thick))),1.);
}`)});})();
