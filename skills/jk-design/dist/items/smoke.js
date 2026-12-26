(()=>{var x=Object.create;var c=Object.defineProperty;var h=Object.getOwnPropertyDescriptor;var b=Object.getOwnPropertyNames;var y=Object.getPrototypeOf,w=Object.prototype.hasOwnProperty;var m=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(o){throw e=0,o}};var g=(t,e,o,n)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of b(e))!w.call(t,r)&&r!==o&&c(t,r,{get:()=>e[r],enumerable:!(n=h(e,r))||n.enumerable});return t};var u=(t,e,o)=>(o=t!=null?x(y(t)):{},g(e||!t||!t.__esModule?c(o,"default",{value:t,enumerable:!0}):o,t));var f=m((F,p)=>{p.exports=window.Gyeol});var i=m((T,v)=>{v.exports=window.Gyeol.lib.gl});var d=u(f(),1),l=u(i(),1);var s=u(i(),1),_=`
vec3 _lab(vec3 c){ c=pow(max(c,0.),vec3(2.2)); return pow(vec3(dot(c,vec3(.4122,.5363,.0515)),dot(c,vec3(.2119,.6807,.1074)),dot(c,vec3(.0883,.2817,.63))),vec3(1./3.)); }
vec3 okm(vec3 a, vec3 b, float t){ vec3 m=mix(_lab(a),_lab(b),clamp(t,0.,1.)); m*=m*m; return pow(max(vec3(dot(m,vec3(4.0767,-3.3077,.231)),dot(m,vec3(-1.2685,2.6098,-.3413)),dot(m,vec3(-.0042,-.7034,1.7076))),0.),vec3(1./2.2)); }
float vn(vec2 p){ vec2 i=floor(p), f=p-i; f*=f*f*(f*(f*6.-15.)+10.); return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y); }
float vf(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s/.9375; }
/* 1 where the effect may show fully, fading out on the left (or at the bottom when narrow) to leave room for text */
float quiet(vec2 uv,float k){ float e=u_res.x>u_res.y?smoothstep(.08,.84,uv.x):smoothstep(.08,.8,uv.y); return mix(1.,e,k); }
vec3 fine(vec3 c){ return c+(hash21(gl_FragCoord.xy)-.5)/200.; }
`;var a={speed:{type:"number",default:.8,min:0,max:3,step:.05,desc:"흐르는 속도 (0이면 정지)"},x:{type:"number",default:.42,min:-1,max:1,step:.02,desc:"줄기의 가로 자리 (-1 왼쪽, 1 오른쪽)"},spread:{type:"number",default:.9,min:.1,max:1.5,step:.05,desc:"위로 갈수록 퍼지는 정도"},curl:{type:"number",default:1,min:0,max:1.5,step:.05,desc:"흐트러짐"},density:{type:"number",default:.75,min:.1,max:1.5,step:.05,desc:"짙기"},ember:{type:"bool",default:!0,desc:"아래쪽 불씨"}};d.default.fx("smoke",{params:a,maxPixels:15e5,setup:(0,l.shader)(a,_+`
vec4 effect(vec2 uv, vec2 p){
  float t=u_time*.32, h=uv.y, a=u_res.x/u_res.y, x0=u_x*a*.92;
  float bend=u_over*.3*exp(-6.*(p.y-u_ptr.y)*(p.y-u_ptr.y))*exp(-3.*abs(u_ptr.x-p.x))*sign(p.x-u_ptr.x);
  float rise=smoothstep(.12,1.,h), up=h*2.6-t; vec3 acc=vec3(0.); float den=0., warm=0.;
  float amp=u_curl*rise; float w1=snoise(vec2(up*.42,3.))*.42, w2=snoise(vec2(up*.85,t*.18+8.))*.2;
  /* one sheet of strands: where neighbours cross, the sheet folds and brightens */
  for(int i=0;i<36;i++){ float v=(float(i)+.5)/36.*2.-1., s=sign(v);
    float ph=v*1.25+.25*sin(up*1.1+v*2.);
    float x=x0+bend+w1*amp+w2*amp*(1.+.4*v)+rise*u_spread*(.36*sin(ph+up*1.5+1.1*sin(up*.8+v*.9))*(.35+.65*rise)+.15*rise*sin(v*3.2-up*2.1+t*.4));
    x+=rise*rise*u_curl*.13*sin(up*4.2+v*4.6+1.3*sin(up*1.9));
    float wd=mix(.0045,.012+.026*u_spread,rise*rise*.6+rise*.4), d=(p.x-x)/wd; den+=mix(1.,.62,rise)/(1.+d*d*.9)*(1.-.35*v*v); warm+=v*exp(-d*d*.2);
  }
  den*=mix(.1,.085,rise)*smoothstep(0.,.05,h)*(1.-.55*smoothstep(.7,1.2,h)); den=1.-exp(-den*u_density*1.5);
  float halo=exp(-pow(abs(p.x-x0-w1*amp)/(.1+.6*rise*u_spread),2.))*.16*u_density*rise;
  vec3 bg=okm(u_bg,mix(u_c2,u_c2*.7,u_dark),mix(.05,.16,u_dark)*smoothstep(1.9,.0,length((p-vec2(x0,0.))*vec2(.7,1.))));
  vec3 ink=mix(okm(u_c2,u_c1,.35*rise),okm(mix(u_c4,vec3(1.),.35),u_c1,.45*rise),u_dark); ink=okm(ink,u_c3,clamp(warm*.05,0.,.3)*rise);
  vec3 c=okm(bg,ink,clamp(den+halo,0.,1.)*mix(.82,.85,u_dark));
  vec2 e=p-vec2(x0,-1.+.03); float g=exp(-dot(e,e)*900.)+.22*exp(-dot(e,e)*42.); c=mix(c,u_c3,u_ember*clamp(g*(.8+.2*sin(u_time*1.3)),0.,1.));
  return vec4(fine(c),1.);
}`)});})();
