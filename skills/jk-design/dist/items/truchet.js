(()=>{var h=Object.create;var c=Object.defineProperty;var x=Object.getOwnPropertyDescriptor;var b=Object.getOwnPropertyNames;var w=Object.getPrototypeOf,y=Object.prototype.hasOwnProperty;var m=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(o){throw e=0,o}};var g=(t,e,o,n)=>{if(e&&typeof e=="object"||typeof e=="function")for(let a of b(e))!y.call(t,a)&&a!==o&&c(t,a,{get:()=>e[a],enumerable:!(n=x(e,a))||n.enumerable});return t};var s=(t,e,o)=>(o=t!=null?h(w(t)):{},g(e||!t||!t.__esModule?c(o,"default",{value:t,enumerable:!0}):o,t));var _=m((F,f)=>{f.exports=window.Gyeol});var u=m((T,d)=>{d.exports=window.Gyeol.lib.gl});var p=s(_(),1),l=s(u(),1);var r=s(u(),1),v=`
vec3 _lab(vec3 c){ c=pow(max(c,0.),vec3(2.2)); return pow(vec3(dot(c,vec3(.4122,.5363,.0515)),dot(c,vec3(.2119,.6807,.1074)),dot(c,vec3(.0883,.2817,.63))),vec3(1./3.)); }
vec3 okm(vec3 a, vec3 b, float t){ vec3 m=mix(_lab(a),_lab(b),clamp(t,0.,1.)); m*=m*m; return pow(max(vec3(dot(m,vec3(4.0767,-3.3077,.231)),dot(m,vec3(-1.2685,2.6098,-.3413)),dot(m,vec3(-.0042,-.7034,1.7076))),0.),vec3(1./2.2)); }
float vn(vec2 p){ vec2 i=floor(p), f=p-i; f*=f*f*(f*(f*6.-15.)+10.); return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y); }
float vf(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s/.9375; }
/* 1 where the effect may show fully, fading out on the left (or at the bottom when narrow) to leave room for text */
float quiet(vec2 uv,float k){ float e=u_res.x>u_res.y?smoothstep(.08,.84,uv.x):smoothstep(.08,.8,uv.y); return mix(1.,e,k); }
vec3 fine(vec3 c){ return c+(hash21(gl_FragCoord.xy)-.5)/200.; }
`;var i={speed:{type:"number",default:.7,min:0,max:3,step:.05,desc:"흐르는 속도 (0이면 정지)"},scale:{type:"number",default:3,min:1,max:9,step:.5,desc:"조각의 촘촘함"},strands:{type:"number",default:4,min:1,max:7,step:1,desc:"띠 하나의 가닥 수"},width:{type:"number",default:.62,min:.2,max:.95,step:.05,desc:"띠의 폭"},contrast:{type:"number",default:.55,min:.1,max:1,step:.05,desc:"무늬의 진하기"},pulse:{type:"number",default:.6,min:0,max:1,step:.05,desc:"띠를 따라 흐르는 빛"},quiet:{type:"number",default:.6,min:0,max:1,step:.05,desc:"글자 자리를 비우는 정도 (넓으면 왼쪽, 좁으면 아래쪽)"}};p.default.fx("truchet",{params:i,setup:(0,l.shader)(i,v+`
/* one strand bundle. d: distance from the centre line, s: position along it */
vec2 bundle(float d,float hw,float aa,float th){ float in_=smoothstep(hw+aa,hw-aa,abs(d)); float k=(d/hw*.5+.5)*u_strands, f=abs(fract(k)-.5), w=aa*u_strands/hw*.5; return vec2(in_*smoothstep(th*.5+w,th*.5-w,f),in_); }
vec4 effect(vec2 uv, vec2 p){
  vec2 q=rot(.785)*p*u_scale*.5+20., id=floor(q), f=q-id-.5; float aa=u_scale*1.*1.1/u_res.y, hw=u_width*.25;
  float big=vf(id*.21+u_time*.04), h=hash21(id), th=mix(.28,.86,smoothstep(.25,.75,vn(q*.34+u_time*.09)));
  float ptr=u_over*exp(-1.4*dot(p-u_ptr.xy,p-u_ptr.xy)*3.); th=min(th+ptr*.4,.95);
  vec2 r; float d,s,sh=1.; float par=mod(id.x+id.y,2.)<.5?1.:-1.;
  if(h<.24){ bool v=par>0.; vec2 a=v?f:f.yx; vec2 up=bundle(a.x,hw,aa,th), dn=bundle(a.y,hw,aa,th); sh=mix(1.,smoothstep(0.,hw*.9,abs(a.x)-hw),step(hw,abs(a.x))); r=up.y>.5?up:dn*vec2(1.-up.y,1.); if(up.y>.5) sh=1.; d=up.y>.5?a.x:a.y; s=up.y>.5?a.y:a.x; }
  else { vec2 g=h>.62?f:vec2(-f.x,f.y); vec2 c=(g.x+g.y>0.?1.:-1.)*vec2(.5); vec2 e=g-c; d=length(e)-.5; s=atan(e.y,e.x)/1.5708*par; r=bundle(d,hw,aa,th); }
  float along=sin((s+vn(id*.4)*5.)*3.14-u_time*1.6), glow=smoothstep(.35,1.,along)*smoothstep(.48,.72,vn(id*.45+vec2(u_time*.13,3.)));
  float C=u_contrast*mix(.25,1.,quiet(uv,u_quiet)); float round_=sqrt(max(1.-pow(d/hw,2.),0.)), lit=.55+.45*round_;
  vec3 base=okm(u_bg,u_c1,mix(.05,.04,u_dark)+.06*big), band=okm(base,mix(u_c1,u_c2,u_dark),mix(.16,.32,u_dark)*(.6+.8*big));
  vec3 ink=mix(okm(u_c1,u_c2,smoothstep(.3,.75,big)),okm(u_c2,u_c1,smoothstep(.25,.7,big)),u_dark); ink=okm(ink,u_c3,max(glow*u_pulse,ptr*.8));
  vec3 c=mix(base,band*mix(.94,.7,u_dark)+(band*.12)*round_,r.y*C); c=okm(c,ink,r.x*C*mix(.95,1.,glow)*mix(.8,1.,lit)); c*=mix(mix(.86,.55,u_dark),1.,mix(1.,sh,C));
  return vec4(c,1.);
}`)});})();
