(()=>{var x=Object.create;var a=Object.defineProperty;var _=Object.getOwnPropertyDescriptor;var g=Object.getOwnPropertyNames;var b=Object.getPrototypeOf,v=Object.prototype.hasOwnProperty;var s=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(m){throw e=0,m}};var y=(t,e,m,r)=>{if(e&&typeof e=="object"||typeof e=="function")for(let i of g(e))!v.call(t,i)&&i!==m&&a(t,i,{get:()=>e[i],enumerable:!(r=_(e,i))||r.enumerable});return t};var u=(t,e,m)=>(m=t!=null?x(b(t)):{},y(e||!t||!t.__esModule?a(m,"default",{value:t,enumerable:!0}):m,t));var c=s((k,p)=>{p.exports=window.Gyeol});var l=s((j,n)=>{n.exports=window.Gyeol.lib.gl});var d=u(c(),1),f=u(l(),1);var o={speed:{type:"number",default:.5,min:0,max:2,step:.05,desc:"흐르는 속도"},scale:{type:"number",default:.7,min:.2,max:3,step:.05,desc:"무늬 크기 (클수록 촘촘)"},lines:{type:"number",default:9,min:2,max:30,step:1,desc:"선의 수"},weight:{type:"number",default:1.1,min:.4,max:4,step:.1,desc:"선 굵기"},bump:{type:"number",default:.35,min:0,max:1.5,step:.05,desc:"포인터 주변이 솟는 정도"}};d.default.fx("contour",{params:o,setup:(0,f.shader)(o,`
vec4 effect(vec2 uv, vec2 p){
  vec2 q = p*u_scale;
  float h = snoise(q*vec2(.55,.9) + vec2(u_time*.05, u_time*.03));
  h += .45*snoise(q*1.3 + h*.6 - u_time*.04);
  h += u_bump*u_over*exp(-3.5*dot(p-u_ptr.xy, p-u_ptr.xy));
  float v = h*u_lines*.5, w = fwidth(v)*u_weight*.75*max(u_dpr,1.);
  float line = 1.-smoothstep(w*.5, w*1.3, abs(fract(v)-.5));
  float major = step(.5, fract(floor(v)/4.+.01)*4.<.5 ? 1. : 0.);
  float m = smoothstep(-1.1, 1.2, h);
  vec3 ink = mix(u_c2, u_c1, m); ink = mix(ink, u_c3, smoothstep(.72,1.05,h)*.9);
  vec3 bg = mix(u_bg, mix(u_bg,u_c1,.16), m);
  return vec4(mix(bg, ink, line*mix(mix(.5,.6,u_dark),1.,major)), 1.);
}`)});})();
