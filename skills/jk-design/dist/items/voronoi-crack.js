(()=>{var h=Object.create;var n=Object.defineProperty;var x=Object.getOwnPropertyDescriptor;var b=Object.getOwnPropertyNames;var g=Object.getPrototypeOf,k=Object.prototype.hasOwnProperty;var m=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(o){throw e=0,o}};var w=(t,e,o,u)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of b(e))!k.call(t,r)&&r!==o&&n(t,r,{get:()=>e[r],enumerable:!(u=x(e,r))||u.enumerable});return t};var a=(t,e,o)=>(o=t!=null?h(g(t)):{},w(e||!t||!t.__esModule?n(o,"default",{value:t,enumerable:!0}):o,t));var l=m((E,f)=>{f.exports=window.Gyeol});var c=m((F,v)=>{v.exports=window.Gyeol.lib.gl});var _=a(l(),1),p=a(c(),1);var s=a(c(),1),d=`
vec3 _lab(vec3 c){ c=pow(max(c,0.),vec3(2.2)); return pow(vec3(dot(c,vec3(.4122,.5363,.0515)),dot(c,vec3(.2119,.6807,.1074)),dot(c,vec3(.0883,.2817,.63))),vec3(1./3.)); }
vec3 okm(vec3 a, vec3 b, float t){ vec3 m=mix(_lab(a),_lab(b),clamp(t,0.,1.)); m*=m*m; return pow(max(vec3(dot(m,vec3(4.0767,-3.3077,.231)),dot(m,vec3(-1.2685,2.6098,-.3413)),dot(m,vec3(-.0042,-.7034,1.7076))),0.),vec3(1./2.2)); }
float vn(vec2 p){ vec2 i=floor(p), f=p-i; f*=f*f*(f*(f*6.-15.)+10.); return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y); }
float vf(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s/.9375; }
/* 1 where the effect may show fully, fading out on the left (or at the bottom when narrow) to leave room for text */
float quiet(vec2 uv,float k){ float e=u_res.x>u_res.y?smoothstep(.08,.84,uv.x):smoothstep(.08,.8,uv.y); return mix(1.,e,k); }
vec3 fine(vec3 c){ return c+(hash21(gl_FragCoord.xy)-.5)/200.; }
`;var i={speed:{type:"number",default:.6,min:0,max:3,step:.05,desc:"흐르는 속도 (0이면 정지)"},scale:{type:"number",default:1.5,min:.5,max:5,step:.1,desc:"금 간 조각의 크기 (클수록 잘게)"},crack:{type:"number",default:.65,min:0,max:1.2,step:.05,desc:"금의 진하기"},fine:{type:"number",default:.6,min:0,max:1,step:.05,desc:"잔금의 양"},gloss:{type:"number",default:.6,min:0,max:1.5,step:.05,desc:"유약의 광택"},pool:{type:"number",default:.6,min:0,max:1,step:.05,desc:"유약이 고인 농담"},quiet:{type:"number",default:.65,min:0,max:1,step:.05,desc:"글자 자리를 비우는 정도 (넓으면 왼쪽, 좁으면 아래쪽)"}};_.default.fx("voronoi-crack",{params:i,maxPixels:2e6,setup:(0,p.shader)(i,d+`
/* distance to the nearest cell border; id = cell */
float crackle(vec2 x,out vec2 id,out vec2 off){
  vec2 n=floor(x), f=x-n, mr=vec2(0.); float md=8.; vec2 mg=vec2(0.);
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j), r=g+.1+.8*hash22(n+g)-f; float d=dot(r,r); if(d<md){ md=d; mr=r; mg=g; } }
  float e=8.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=mg+vec2(i,j), r=g+.1+.8*hash22(n+g)-f, v=r-mr; if(dot(v,v)>1e-4) e=min(e,dot(.5*(mr+r),normalize(v))); }
  id=n+mg; off=mr; return e;
}
vec4 effect(vec2 uv, vec2 p){
  vec2 q=p*u_scale+4.; q+=.16*vec2(snoise(q*.6),snoise(q*.6+5.))+.028*vec2(snoise(q*3.1),snoise(q*3.1+7.));
  vec2 id,o,id2,o2; float e1=crackle(q,id,o); float r=hash21(id);
  vec2 q2=rot(r*6.3)*q*mix(2.1,3.,hash21(id+3.))+r*37.; float e2=crackle(q2,id2,o2)/2.6;
  float px=2.*u_scale/u_res.y, t=u_time*.05, grow=smoothstep(-.25,.35,snoise(q*.45+vec2(t,-t))+u_fine*1.7-1.);
  float w1=(.0045+.0085*vn(q*2.3))*(.7+.5*u_crack), k1=smoothstep(w1+px,w1*.35-px*.3,e1), soak=exp(-e1*26.)*.42;
  float has=step(hash21(id+8.),.35+.65*u_fine); float w2=.0032+.004*vn(q*4.), k2=smoothstep(w2+px,w2*.2-px*.4,e2)*has*grow*.72;
  float line=max(k1,k2)*u_crack*mix(.3,1.,quiet(uv,u_quiet)); soak=max(soak,exp(-e2*46.)*.2*has*grow)*u_crack;
  /* the glaze: thick where it pooled, each shard bends light a little differently */
  float body=vf(p*1.15+7.), pooled=smoothstep(.25,.85,body)*u_pool; vec2 tilt=(hash22(id)-.5)*.5+(hash22(id2+id)-.5)*.22*has*grow;
  vec3 pale=mix(okm(u_bg,u_c1,.2),okm(u_bg,u_c1,.24),u_dark), thick=mix(okm(okm(u_bg,u_c1,.52),u_c2,.1),okm(okm(u_bg,u_c1,.42),u_c2,.35),u_dark);
  vec3 c=okm(pale,thick,pooled); c*=1.+(tilt.x+tilt.y)*mix(.085,.24,u_dark);
  vec2 lp=mix(vec2(.55*sin(t*2.2)+.35,.55),u_ptr.xy,u_over*.85); vec2 dl=p-lp; float bend=.09*snoise(p*1.7+3.);
  vec3 n=normalize(vec3(dl*.55+tilt*.32+bend,1.)); float sp=pow(max(n.z,0.),46.)*.34+smoothstep(.62,.5,length(dl*vec2(.75,1.)+tilt*.55))*.1;
  c+=sp*u_gloss*mix(vec3(1.),okm(u_c1,u_c4,.6),u_dark)*mix(.55,.62,u_dark);
  vec2 bq=p*u_scale*15., bi=floor(bq); float br=hash21(bi); vec2 bd=bq-bi-.5-(hash22(bi)-.5)*.6; float bub=smoothstep(.13,.03,abs(length(bd)-.12*br))*step(.86,br); c+=bub*.05*u_pool;
  vec3 stain=mix(okm(u_c2,u_c3,.28)*.72,okm(u_c1,u_c4,.55),u_dark);
  c=okm(c,stain,soak*mix(.42,.3,u_dark)); c=okm(c,stain,clamp(line,0.,1.)*mix(.86,.78,u_dark));
  float hl=smoothstep(w1*3.4,w1*1.4,e1)*(1.-k1)*smoothstep(-.2,.6,dot(normalize(o),vec2(-.6,.8))); c+=hl*.05*u_gloss;
  return vec4(fine(c),1.);
}`)});})();
