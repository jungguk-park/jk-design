(()=>{var h=Object.create;var c=Object.defineProperty;var x=Object.getOwnPropertyDescriptor;var g=Object.getOwnPropertyNames;var w=Object.getPrototypeOf,y=Object.prototype.hasOwnProperty;var m=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(o){throw e=0,o}};var b=(t,e,o,n)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of g(e))!y.call(t,r)&&r!==o&&c(t,r,{get:()=>e[r],enumerable:!(n=x(e,r))||n.enumerable});return t};var u=(t,e,o)=>(o=t!=null?h(w(t)):{},b(e||!t||!t.__esModule?c(o,"default",{value:t,enumerable:!0}):o,t));var p=m((F,f)=>{f.exports=window.Gyeol});var s=m((T,v)=>{v.exports=window.Gyeol.lib.gl});var l=u(p(),1),d=u(s(),1);var a=u(s(),1),_=`
vec3 _lab(vec3 c){ c=pow(max(c,0.),vec3(2.2)); return pow(vec3(dot(c,vec3(.4122,.5363,.0515)),dot(c,vec3(.2119,.6807,.1074)),dot(c,vec3(.0883,.2817,.63))),vec3(1./3.)); }
vec3 okm(vec3 a, vec3 b, float t){ vec3 m=mix(_lab(a),_lab(b),clamp(t,0.,1.)); m*=m*m; return pow(max(vec3(dot(m,vec3(4.0767,-3.3077,.231)),dot(m,vec3(-1.2685,2.6098,-.3413)),dot(m,vec3(-.0042,-.7034,1.7076))),0.),vec3(1./2.2)); }
float vn(vec2 p){ vec2 i=floor(p), f=p-i; f*=f*f*(f*(f*6.-15.)+10.); return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y); }
float vf(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s/.9375; }
/* 1 where the effect may show fully, fading out on the left (or at the bottom when narrow) to leave room for text */
float quiet(vec2 uv,float k){ float e=u_res.x>u_res.y?smoothstep(.08,.84,uv.x):smoothstep(.08,.8,uv.y); return mix(1.,e,k); }
vec3 fine(vec3 c){ return c+(hash21(gl_FragCoord.xy)-.5)/200.; }
`;var i={speed:{type:"number",default:.8,min:0,max:3,step:.05,desc:"흐르는 속도 (0이면 정지)"},gap:{type:"number",default:24,min:12,max:60,step:1,desc:"점 간격(px)"},size:{type:"number",default:3.6,min:1,max:8,step:.2,desc:"점 크기(px)"},shape:{type:"enum",default:"dot",options:["dot","plus","dash"],desc:"dot 점, plus 십자, dash 흐름을 따르는 짧은 선"},reach:{type:"number",default:.55,min:.1,max:1.2,step:.05,desc:"포인터가 미치는 넓이"},push:{type:"number",default:.6,min:-1,max:1.5,step:.05,desc:"밀어내는 세기 (음수면 끌어당긴다)"},wave:{type:"number",default:.5,min:0,max:1,step:.05,desc:"평소 물결의 세기"},quiet:{type:"number",default:.4,min:0,max:1,step:.05,desc:"글자 자리를 비우는 정도 (넓으면 왼쪽, 좁으면 아래쪽)"}};l.default.fx("dots-grid",{params:i,setup:(0,d.shader)(i,_+`
vec4 effect(vec2 uv, vec2 p){
  float gp=u_gap*u_dpr, un=2./u_res.y; vec2 px=gl_FragCoord.xy-.5*u_res, g=px/gp, id=floor(g); float m=0., hot=0., tone=0., t=u_time*.35;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 c=id+vec2(i,j)+.5, w=c*gp*un; vec2 d=w-u_ptr.xy; float r=length(d)+1e-4, k=u_over*exp(-r*r/(u_reach*u_reach*.4));
    float n=snoise(w*.75+vec2(t*.4,-t*.25)), wv=sin(w.x*1.6+w.y*2.1+n*2.6-t*2.)*.5+.5; wv=pow(wv,3.)*u_wave;
    vec2 off=d/r*k*u_push*.95*smoothstep(0.,.25,r)+u_wave*.16*vec2(n,snoise(w*.75+vec2(9.,t*.3)));
    vec2 q=(g-c)-off; float s=u_size/u_gap*.5*(1.05+1.1*wv+1.9*k), aa=.7/gp, l;
    if(u_shape<.5) l=length(q)-s; else if(u_shape<1.5){ vec2 a=abs(q); l=max(min(a.x,a.y)-s*.36,max(a.x,a.y)-s*1.9); } else { float an=n*2.2+k*atan(d.y,d.x); q=rot(-an)*q; q.x-=clamp(q.x,-s*2.6-k*.1,s*2.6+k*.1); l=length(q)-s*.55; }
    float cov=smoothstep(aa,-aa,l)*mix(.72,1.,clamp(wv*1.3+k,0.,1.)); if(cov>m){ m=cov; hot=k; tone=wv; } }
  float gl=u_over*exp(-dot(p-u_ptr.xy,p-u_ptr.xy)/(u_reach*u_reach*.7));
  vec3 bg=okm(u_bg,u_c1,mix(.06,.1,u_dark)*gl+.03), ink=mix(okm(okm(u_c1,u_c2,.45),u_bg,.12),okm(u_c2,u_c1,.7+.3*tone),u_dark); ink=okm(ink,mix(u_c3,u_c4,u_dark*.35),smoothstep(.12,.8,hot));
  return vec4(okm(bg,ink,m*mix(.2,1.,max(quiet(uv,u_quiet),hot))),1.);
}`)});})();
