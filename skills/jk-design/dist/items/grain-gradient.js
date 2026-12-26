(()=>{var h=Object.create;var i=Object.defineProperty;var x=Object.getOwnPropertyDescriptor;var b=Object.getOwnPropertyNames;var g=Object.getPrototypeOf,y=Object.prototype.hasOwnProperty;var m=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(o){throw e=0,o}};var w=(t,e,o,n)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of b(e))!y.call(t,r)&&r!==o&&i(t,r,{get:()=>e[r],enumerable:!(n=x(e,r))||n.enumerable});return t};var a=(t,e,o)=>(o=t!=null?h(g(t)):{},w(e||!t||!t.__esModule?i(o,"default",{value:t,enumerable:!0}):o,t));var _=m((F,f)=>{f.exports=window.Gyeol});var u=m((T,v)=>{v.exports=window.Gyeol.lib.gl});var d=a(_(),1),l=a(u(),1);var s=a(u(),1),p=`
vec3 _lab(vec3 c){ c=pow(max(c,0.),vec3(2.2)); return pow(vec3(dot(c,vec3(.4122,.5363,.0515)),dot(c,vec3(.2119,.6807,.1074)),dot(c,vec3(.0883,.2817,.63))),vec3(1./3.)); }
vec3 okm(vec3 a, vec3 b, float t){ vec3 m=mix(_lab(a),_lab(b),clamp(t,0.,1.)); m*=m*m; return pow(max(vec3(dot(m,vec3(4.0767,-3.3077,.231)),dot(m,vec3(-1.2685,2.6098,-.3413)),dot(m,vec3(-.0042,-.7034,1.7076))),0.),vec3(1./2.2)); }
float vn(vec2 p){ vec2 i=floor(p), f=p-i; f*=f*f*(f*(f*6.-15.)+10.); return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y); }
float vf(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s/.9375; }
/* 1 where the effect may show fully, fading out on the left (or at the bottom when narrow) to leave room for text */
float quiet(vec2 uv,float k){ float e=u_res.x>u_res.y?smoothstep(.08,.84,uv.x):smoothstep(.08,.8,uv.y); return mix(1.,e,k); }
vec3 fine(vec3 c){ return c+(hash21(gl_FragCoord.xy)-.5)/200.; }
`;var c={speed:{type:"number",default:.8,min:0,max:3,step:.05,desc:"흐르는 속도 (0이면 정지)"},scale:{type:"number",default:.4,min:.2,max:2,step:.05,desc:"무늬 크기 (클수록 촘촘)"},warp:{type:"number",default:.75,min:0,max:2,step:.05,desc:"색이 휘어 섞이는 정도"},amount:{type:"number",default:.7,min:0,max:1,step:.05,desc:"색의 양 (낮을수록 바탕색에 가깝다)"},grain:{type:"number",default:.45,min:0,max:1,step:.05,desc:"입자의 세기"},seed:{type:"number",default:3,min:0,max:50,step:1,desc:"다른 배치"}};d.default.fx("grain-gradient",{params:c,maxPixels:18e5,setup:(0,l.shader)(c,p+`
vec4 effect(vec2 uv, vec2 p){
  vec2 q=p*u_scale+u_seed*4.17; float t=u_time*.06;
  vec2 a=vec2(snoise(q*.8+t), snoise(q*.8+vec2(5.2,1.3)-t));
  vec2 b=q+u_warp*.55*a; b+=u_warp*.3*vec2(snoise(b*1.1+vec2(1.7,9.2)+t*1.4), snoise(b*1.1+vec2(8.3,2.8)-t));
  float f=snoise(b*.75), g=snoise(b*.6+vec2(11.,-t)), h=snoise(b*1.05+vec2(-t,21.));
  float n=hash21(gl_FragCoord.xy)+hash21(gl_FragCoord.xy+91.7)-1.;
  float j=n*.16*u_grain;
  vec3 deep=mix(okm(u_c2,u_bg,.3),u_c2,u_dark);
  vec3 c=okm(u_bg,u_c1,smoothstep(-.55,.75,f+j)*u_amount);
  c=okm(c,deep,smoothstep(.0,.95,g+j)*u_amount*.95);
  c=okm(c,u_c3,smoothstep(.3,1.05,h+f*.25+j)*u_amount);
  c=okm(c,u_c4,smoothstep(.2,.95,dot(a,vec2(.6,-.6))+f*.3+j)*u_amount*mix(.9,.55,u_dark));
  c+=n*mix(.05,.075,u_dark)*u_grain;
  return vec4(c,1.);
}`)});})();
