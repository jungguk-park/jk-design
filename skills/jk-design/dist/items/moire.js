(()=>{var h=Object.create;var n=Object.defineProperty;var b=Object.getOwnPropertyDescriptor;var x=Object.getOwnPropertyNames;var g=Object.getPrototypeOf,y=Object.prototype.hasOwnProperty;var f=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(o){throw e=0,o}};var w=(t,e,o,c)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of x(e))!y.call(t,r)&&r!==o&&n(t,r,{get:()=>e[r],enumerable:!(c=b(e,r))||c.enumerable});return t};var s=(t,e,o)=>(o=t!=null?h(g(t)):{},w(e||!t||!t.__esModule?n(o,"default",{value:t,enumerable:!0}):o,t));var m=f((q,_)=>{_.exports=window.Gyeol});var a=f((F,v)=>{v.exports=window.Gyeol.lib.gl});var d=s(m(),1),l=s(a(),1);var u=s(a(),1),p=`
vec3 _lab(vec3 c){ c=pow(max(c,0.),vec3(2.2)); return pow(vec3(dot(c,vec3(.4122,.5363,.0515)),dot(c,vec3(.2119,.6807,.1074)),dot(c,vec3(.0883,.2817,.63))),vec3(1./3.)); }
vec3 okm(vec3 a, vec3 b, float t){ vec3 m=mix(_lab(a),_lab(b),clamp(t,0.,1.)); m*=m*m; return pow(max(vec3(dot(m,vec3(4.0767,-3.3077,.231)),dot(m,vec3(-1.2685,2.6098,-.3413)),dot(m,vec3(-.0042,-.7034,1.7076))),0.),vec3(1./2.2)); }
float vn(vec2 p){ vec2 i=floor(p), f=p-i; f*=f*f*(f*(f*6.-15.)+10.); return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y); }
float vf(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s/.9375; }
/* 1 where the effect may show fully, fading out on the left (or at the bottom when narrow) to leave room for text */
float quiet(vec2 uv,float k){ float e=u_res.x>u_res.y?smoothstep(.08,.84,uv.x):smoothstep(.08,.8,uv.y); return mix(1.,e,k); }
vec3 fine(vec3 c){ return c+(hash21(gl_FragCoord.xy)-.5)/200.; }
`;var i={speed:{type:"number",default:.5,min:0,max:3,step:.05,desc:"흐르는 속도 (0이면 정지)"},kind:{type:"enum",default:"rings",options:["rings","lines"],desc:"rings 동심원, lines 나란한 선"},pitch:{type:"number",default:11,min:6,max:30,step:1,desc:"선 간격(px)"},offset:{type:"number",default:.4,min:.05,max:1,step:.05,desc:"두 겹이 어긋난 정도"},bend:{type:"number",default:.4,min:0,max:1,step:.05,desc:"선이 휘는 정도"},contrast:{type:"number",default:.55,min:.1,max:1,step:.05,desc:"선의 진하기"},quiet:{type:"number",default:.6,min:0,max:1,step:.05,desc:"글자 자리를 비우는 정도 (넓으면 왼쪽, 좁으면 아래쪽)"}};d.default.fx("moire",{params:i,setup:(0,l.shader)(i,p+`
float grating(vec2 q,float k,float duty){ float d=u_kind<.5?length(q):q.y; float v=d*k, w=fwidth(v)*.75; float f=abs(fract(v)-.5); return smoothstep(duty*.5+w,duty*.5-w,f); }
vec4 effect(vec2 uv, vec2 p){
  float t=u_time*.12, k=u_res.y/(2.*u_pitch*u_dpr); vec2 a=u_res.x>u_res.y?vec2(.34*u_res.x/u_res.y,.05):vec2(.2,.4), w=u_bend*.1*vec2(snoise(p*.7+t),snoise(p*.7+5.-t));
  vec2 o=u_offset*(vec2(sin(t*1.3),cos(t))*.3+(u_ptr.xy-a)*.25*u_over);
  vec2 q1=p-a+w, q2=u_kind<.5?p-a-o-w*.6:rot(.05+u_offset*.16*sin(t*.8+1.))*(p-a+w*.4-o*.3);
  float duty=.5, A=grating(q1,k,duty), B=grating(q2,k*(1.+.035*u_offset),duty);
  /* the slow beat between the two gratings, used only for colour */
  float beat=u_kind<.5?(length(q2)*k*(1.+.035*u_offset)-length(q1)*k):(q2.y*k*(1.+.035*u_offset)-q1.y*k); float bc=.5+.5*cos(beat*6.2832);
  float fade=mix(1.,smoothstep(2.3,.3,length(p-a)),.55), al=u_contrast*fade*mix(.2,1.,quiet(uv,u_quiet));
  vec3 bg=okm(u_bg,u_c1,.05), i1=mix(okm(u_c1,u_c2,.2+.5*bc),okm(u_c2,u_c1,.2+.8*bc),u_dark), i2=mix(okm(u_c1,u_c3,.7*(1.-bc)),okm(okm(u_c2,u_bg,.3),u_c4,.55*(1.-bc)),u_dark);
  vec3 c=okm(bg,i1,A*al*.85); vec3 both=mix(okm(i1,i2,.5)*.8,1.-(1.-i1)*(1.-i2*.6),u_dark); c=okm(c,mix(i2,both,A),B*al*.85);
  return vec4(c,1.);
}`)});})();
