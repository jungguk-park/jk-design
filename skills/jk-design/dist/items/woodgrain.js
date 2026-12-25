(()=>{var h=Object.create;var n=Object.defineProperty;var x=Object.getOwnPropertyDescriptor;var y=Object.getOwnPropertyNames;var b=Object.getPrototypeOf,w=Object.prototype.hasOwnProperty;var f=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(o){throw e=0,o}};var g=(t,e,o,i)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of y(e))!w.call(t,r)&&r!==o&&n(t,r,{get:()=>e[r],enumerable:!(i=x(e,r))||i.enumerable});return t};var a=(t,e,o)=>(o=t!=null?h(b(t)):{},g(e||!t||!t.__esModule?n(o,"default",{value:t,enumerable:!0}):o,t));var _=f((F,m)=>{m.exports=window.Gyeol});var u=f((T,v)=>{v.exports=window.Gyeol.lib.gl});var l=a(_(),1),d=a(u(),1);var s=a(u(),1),p=`
vec3 _lab(vec3 c){ c=pow(max(c,0.),vec3(2.2)); return pow(vec3(dot(c,vec3(.4122,.5363,.0515)),dot(c,vec3(.2119,.6807,.1074)),dot(c,vec3(.0883,.2817,.63))),vec3(1./3.)); }
vec3 okm(vec3 a, vec3 b, float t){ vec3 m=mix(_lab(a),_lab(b),clamp(t,0.,1.)); m*=m*m; return pow(max(vec3(dot(m,vec3(4.0767,-3.3077,.231)),dot(m,vec3(-1.2685,2.6098,-.3413)),dot(m,vec3(-.0042,-.7034,1.7076))),0.),vec3(1./2.2)); }
float vn(vec2 p){ vec2 i=floor(p), f=p-i; f*=f*f*(f*(f*6.-15.)+10.); return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y); }
float vf(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s/.9375; }
/* 1 where the effect may show fully, fading out on the left (or at the bottom when narrow) to leave room for text */
float quiet(vec2 uv,float k){ float e=u_res.x>u_res.y?smoothstep(.08,.84,uv.x):smoothstep(.08,.8,uv.y); return mix(1.,e,k); }
vec3 fine(vec3 c){ return c+(hash21(gl_FragCoord.xy)-.5)/200.; }
`;var c={speed:{type:"number",default:.5,min:0,max:3,step:.05,desc:"흐르는 속도 (0이면 정지)"},cut:{type:"enum",default:"plank",options:["plank","ring"],desc:"plank 켠 판, ring 나이테 단면"},scale:{type:"number",default:1,min:.4,max:3,step:.05,desc:"결의 촘촘함"},contrast:{type:"number",default:.6,min:.1,max:1.2,step:.05,desc:"결의 진하기"},pore:{type:"number",default:.5,min:0,max:1,step:.05,desc:"가는 물관과 섬유"},sheen:{type:"number",default:.5,min:0,max:1.5,step:.05,desc:"보는 각도에 따라 움직이는 광택"}};l.default.fx("woodgrain",{params:c,setup:(0,d.shader)(c,p+`
vec4 effect(vec2 uv, vec2 p){
  float t=u_time*.03; vec3 w; vec2 f;
  if(u_cut<.5){ float z=p.x*.16; w=vec3(p.y*1.05+.18+.1*snoise(vec2(z*2.4,1.)),.2+z*.85+.2*sin(z*2.3+t)+.12*snoise(vec2(z*3.,p.y*.5+t)),p.x*.32); f=vec2(p.x*2.2,p.y*95.); }
  else { vec2 c=p-vec2(.42*u_res.x/u_res.y,.08); w=vec3(c,0.); float a=atan(c.y,c.x); f=c*70.; }
  float r0=length(w.xy), lob=.0; vec2 dir=w.xy/max(r0,.001);
  lob=.075*snoise(dir*1.1+vec2(w.z*.8,t))+.035*snoise(dir*2.6+vec2(3.,w.z*1.5+r0))+.014*snoise(w.xy*4.+w.z*2.);
  if(u_cut>.5) lob=.05*snoise(w.xy*.75+t)+.012*snoise(w.xy*1.9+7.)+.004*snoise(w.xy*7.);
  float r=r0*(1.+lob*1.5)+lob*.4, k=r*mix(10.,13.,u_cut)*u_scale; k+=.55*snoise(vec2(k*.17,2.)); 
  float id=floor(k), x=fract(k), wd=fwidth(k), yr=hash21(vec2(id,4.));
  float late=pow(x,mix(2.4,5.,yr)), aa=clamp(wd*1.6,.03,.6); late*=1.-smoothstep(1.-aa,1.,x); late=mix(late,.28,smoothstep(.5,1.4,wd));
  late*=.62+.5*yr; float broad=vn(vec2(k*.23,7.));
  float fib=vn(vec2(f.x,f.y))*.6+vn(vec2(f.x*2.3,f.y*2.7))*.4; float pores=0.;
  if(u_cut<.5){ vec2 g=vec2(p.x*5.+hash21(vec2(floor(p.y*130.),1.))*9.,p.y*130.); vec2 gi=floor(g), gf=fract(g); float hr=hash21(gi); pores=step(.72,hr)*smoothstep(.5,.2,abs(gf.y-.5))*smoothstep(0.,.12,gf.x)*smoothstep(.35+.6*hr,.2,gf.x)*(.35+.65*late); }
  else { float a=atan(p.y-.08,p.x-.42*u_res.x/u_res.y); float ray=vn(vec2(cos(a),sin(a))*52.+r*.35); pores=smoothstep(.7,.95,ray)*.14; }
  vec3 pale=mix(okm(mix(u_bg,vec3(1.),.3),okm(u_c4,u_c3,.24),.5),okm(u_bg,okm(u_c3,u_c4,.4),.3),u_dark), deep=mix(okm(okm(u_c4,u_c3,.62),u_c2,.22),okm(u_bg,okm(u_c3,u_c4,.3),.62),u_dark);
  if(u_dark>.5){ pale=okm(u_bg,okm(u_c3,u_c4,.4),.27); }
  vec3 c=okm(pale,deep,(late*.85+broad*.22+(fib-.5)*.34*u_pore)*u_contrast);
  c=okm(c,mix(deep*.62,u_bg*.6,u_dark),pores*u_pore*mix(.7,.8,u_dark));
  float ch=sin((u_cut<.5?p.x*1.7+3.*vn(vec2(p.x*.9,p.y*2.2)):r*2.+1.5*vn(p*.7))+u_ptr.x*2.2*u_over+u_time*.12)*.5+.5; c*=1.+(ch-.5)*.13*u_sheen*(.4+fib);
  c+=pow(ch,5.)*.055*u_sheen*(1.-late)*mix(1.,.6,u_dark);
  if(u_cut>.5) c*=1.-.1*smoothstep(.2,2.4,r0);
  return vec4(fine(c),1.);
}`)});})();
