(()=>{var h=Object.create;var n=Object.defineProperty;var x=Object.getOwnPropertyDescriptor;var b=Object.getOwnPropertyNames;var g=Object.getPrototypeOf,w=Object.prototype.hasOwnProperty;var m=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(o){throw e=0,o}};var y=(t,e,o,i)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of b(e))!w.call(t,r)&&r!==o&&n(t,r,{get:()=>e[r],enumerable:!(i=x(e,r))||i.enumerable});return t};var a=(t,e,o)=>(o=t!=null?h(g(t)):{},y(e||!t||!t.__esModule?n(o,"default",{value:t,enumerable:!0}):o,t));var v=m((F,f)=>{f.exports=window.Gyeol});var c=m((T,_)=>{_.exports=window.Gyeol.lib.gl});var d=a(v(),1),p=a(c(),1);var s=a(c(),1),l=`
vec3 _lab(vec3 c){ c=pow(max(c,0.),vec3(2.2)); return pow(vec3(dot(c,vec3(.4122,.5363,.0515)),dot(c,vec3(.2119,.6807,.1074)),dot(c,vec3(.0883,.2817,.63))),vec3(1./3.)); }
vec3 okm(vec3 a, vec3 b, float t){ vec3 m=mix(_lab(a),_lab(b),clamp(t,0.,1.)); m*=m*m; return pow(max(vec3(dot(m,vec3(4.0767,-3.3077,.231)),dot(m,vec3(-1.2685,2.6098,-.3413)),dot(m,vec3(-.0042,-.7034,1.7076))),0.),vec3(1./2.2)); }
float vn(vec2 p){ vec2 i=floor(p), f=p-i; f*=f*f*(f*(f*6.-15.)+10.); return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y); }
float vf(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s/.9375; }
/* 1 where the effect may show fully, fading out on the left (or at the bottom when narrow) to leave room for text */
float quiet(vec2 uv,float k){ float e=u_res.x>u_res.y?smoothstep(.08,.84,uv.x):smoothstep(.08,.8,uv.y); return mix(1.,e,k); }
vec3 fine(vec3 c){ return c+(hash21(gl_FragCoord.xy)-.5)/200.; }
`;var u={speed:{type:"number",default:.7,min:0,max:3,step:.05,desc:"흐르는 속도 (0이면 정지)"},rods:{type:"number",default:5,min:2,max:14,step:.5,desc:"유리 막대의 촘촘함"},bend:{type:"number",default:.6,min:.1,max:1.5,step:.05,desc:"빛이 꺾이는 정도"},split:{type:"number",default:.9,min:0,max:1.5,step:.05,desc:"색이 갈라지는 폭"},angle:{type:"number",default:24,min:-90,max:90,step:1,desc:"막대가 기운 각도(도)"},light:{type:"number",default:.8,min:.2,max:1.5,step:.05,desc:"뒤에서 오는 빛의 세기"}};d.default.fx("prism",{params:u,setup:(0,p.shader)(u,l+`
/* what stands behind the glass: a sun and two slow beams */
float back(vec2 p){ float t=u_time*.16, a=u_res.x/u_res.y; vec2 c=vec2(a*.42+.16*sin(t),.12+.12*cos(t*1.3))+u_ptr.xy*.12*u_over; float d=length(p-c); float s=smoothstep(.56,.5,d)*(.72+.28*smoothstep(-.5,.5,p.y-c.y)); s+=.3*exp(-d*1.5);
  vec2 q=rot(-.5+.12*sin(t*.7))*p; s+=.5*smoothstep(.1,.055,abs(q.y+.42+.12*sin(t*.9)))*smoothstep(-a*1.2,a*.6,q.x); s+=.3*smoothstep(.3,.04,abs(q.y-.72))*smoothstep(-a,a,q.x); return s; }
vec3 hue(float x){ return x<.333?mix(u_c3,u_c4,x*3.):x<.667?mix(u_c4,u_c1,x*3.-1.):mix(u_c1,u_c2,x*3.-2.); }
vec4 effect(vec2 uv, vec2 p){
  mat2 r=rot(radians(u_angle)); vec2 q=r*p; float u=q.x*u_rods*.5+.3+u_time*.008, id=floor(u), x=u-id, w=fwidth(u);
  float rk=hash21(vec2(id,3.)), cut=mix(.36,.64,rk), L=step(x,cut), fx=L>.5?x/cut:(x-cut)/(1.-cut);
  float sl=(L>.5?-1.:1.)*mix(.75,1.25,rk); vec2 dir=transpose(r)*vec2(1.,.16*sl); float curve=(fx-.5)*.5;
  vec3 col=vec3(0.),ws=vec3(0.); float av=0., jit=hash21(gl_FragCoord.xy)-.5;
  for(int i=0;i<9;i++){ float k=(float(i)+.5+jit*.9)/9.; vec3 hc=hue(k); hc*=hc; float o=u_bend*(.34*sl+curve*.35)*(1.+(k-.5)*.62*u_split); float b=back(p+dir*o); col+=b*hc; ws+=hc; av+=b; }
  col=col/ws*u_light; av*=u_light/9.; vec3 df=col-av;
  float face=L>.5?mix(.35,.75,fx):mix(1.,.55,fx);
  vec3 dk=mix(okm(okm(u_bg,u_c1,.18),u_c2,.16*(1.-face)),okm(u_bg*.8,u_c2,.34*face),u_dark), lt=mix(vec3(1.),okm(u_c4,vec3(1.),.35)*.92,u_dark);
  vec3 c=mix(dk,lt,clamp(av,0.,1.)*mix(.92,.74,u_dark)); c+=df*mix(1.05,1.0,u_dark); 
  float sat=length(df); vec3 hx=normalize(max(col,0.)+1e-3)*1.25; c=mix(c,hx,clamp(sat*1.1,0.,.5)*mix(.75,.4,u_dark));
  float e1=smoothstep(w*1.6,0.,abs(x-cut)), e0=smoothstep(w*1.4,0.,min(x,1.-x)); c+=e1*mix(.3,.2,u_dark)*(.35+av); c*=1.-e0*mix(.16,.5,u_dark); c+=mix(.035,.022,u_dark)*(face-.5)*2.;
  return vec4(fine(c),1.);
}`)});})();
