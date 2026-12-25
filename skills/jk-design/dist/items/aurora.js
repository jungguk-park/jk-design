(()=>{var d=Object.create;var n=Object.defineProperty;var x=Object.getOwnPropertyDescriptor;var b=Object.getOwnPropertyNames;var g=Object.getPrototypeOf,y=Object.prototype.hasOwnProperty;var m=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(o){throw e=0,o}};var k=(t,e,o,i)=>{if(e&&typeof e=="object"||typeof e=="function")for(let s of b(e))!y.call(t,s)&&s!==o&&n(t,s,{get:()=>e[s],enumerable:!(i=x(e,s))||i.enumerable});return t};var a=(t,e,o)=>(o=t!=null?d(g(t)):{},k(e||!t||!t.__esModule?n(o,"default",{value:t,enumerable:!0}):o,t));var v=m((F,f)=>{f.exports=window.Gyeol});var c=m((T,l)=>{l.exports=window.Gyeol.lib.gl});var p=a(v(),1),h=a(c(),1);var r=a(c(),1),_=`
vec3 _lab(vec3 c){ c=pow(max(c,0.),vec3(2.2)); return pow(vec3(dot(c,vec3(.4122,.5363,.0515)),dot(c,vec3(.2119,.6807,.1074)),dot(c,vec3(.0883,.2817,.63))),vec3(1./3.)); }
vec3 okm(vec3 a, vec3 b, float t){ vec3 m=mix(_lab(a),_lab(b),clamp(t,0.,1.)); m*=m*m; return pow(max(vec3(dot(m,vec3(4.0767,-3.3077,.231)),dot(m,vec3(-1.2685,2.6098,-.3413)),dot(m,vec3(-.0042,-.7034,1.7076))),0.),vec3(1./2.2)); }
float vn(vec2 p){ vec2 i=floor(p), f=p-i; f*=f*f*(f*(f*6.-15.)+10.); return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y); }
float vf(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s/.9375; }
/* 1 where the effect may show fully, fading out on the left (or at the bottom when narrow) to leave room for text */
float quiet(vec2 uv,float k){ float e=u_res.x>u_res.y?smoothstep(.08,.84,uv.x):smoothstep(.08,.8,uv.y); return mix(1.,e,k); }
vec3 fine(vec3 c){ return c+(hash21(gl_FragCoord.xy)-.5)/200.; }
`;var u={speed:{type:"number",default:.7,min:0,max:3,step:.05,desc:"흐르는 속도 (0이면 정지)"},height:{type:"number",default:1.05,min:.2,max:1.5,step:.05,desc:"커튼의 높이"},fold:{type:"number",default:.6,min:0,max:1.5,step:.05,desc:"접히는 정도"},rays:{type:"number",default:.6,min:0,max:1,step:.05,desc:"세로 빛살"},light:{type:"number",default:.9,min:.1,max:1.5,step:.05,desc:"빛의 세기"},y:{type:"number",default:-.2,min:-1,max:.8,step:.05,desc:"커튼 아랫단의 자리"}};p.default.fx("aurora",{params:u,maxPixels:15e5,setup:(0,h.shader)(u,_+`
vec4 effect(vec2 uv, vec2 p){
  float t=u_time*.1; vec3 acc=vec3(0.); float al=0.;
  vec3 sky=mix(okm(okm(u_bg,u_c4,.1),okm(u_bg,u_c2,.2),smoothstep(-.6,1.1,p.y)),okm(u_bg*.8,u_c2,.30*smoothstep(1.2,-1.,p.y)),u_dark);
  for(int i=0;i<4;i++){ float k=float(i), z=1.+k*.32, X=p.x*z*.8+k*3.7+u_ptr.x*.05*u_over/z;
    float f=snoise(vec2(X*.55+t*.5,k*5.+t*.6)), x=X+u_fold*(.55*f+.2*snoise(vec2(X*1.7-t,k*9.+t*1.3)));
    float base=u_y+.1*k-.12+.24*snoise(vec2(X*.42-t*.4,k*3.+t*.5))+.05*sin(x*5.+t*3.); float h=p.y-base; if(h<-.12) continue;
    /* where the sheet turns edge-on we look through more of it */
    float dx=abs(dFdx(x))/max(abs(dFdx(p.x*z*.8)),1e-5), pile=clamp(.55/(dx+.28),.35,1.9);
    float ray=mix(.8,(.35+.9*vn(vec2(x*15.,t*2.5+k*4.)))*(.55+.75*vn(vec2(x*44.,k*7.+t*4.))),u_rays), Hh=u_height*(.55+.7*vn(vec2(x*2.4+9.,t+k)));
    float v=smoothstep(-.035,.05,h)*exp(-max(h,0.)/(Hh*.62)), hem=smoothstep(-.05,.02,h)*exp(-max(h,0.)*17.);
    float I=(v*.8+hem*.14)*ray*pile*(.35+.65*smoothstep(-.7,.5,snoise(vec2(X*.5+4.,t*.7+k*2.))))/(1.+k*.3);
    vec3 col=okm(okm(u_c4,u_c1,.8),u_c1,smoothstep(0.,.12,h)); col=okm(col,u_c2,smoothstep(.1,.75,h/Hh)*mix(.6,.35,u_dark)); col=okm(col,u_c3,smoothstep(.45,1.3,h/Hh)*.65);
    acc+=col*I; al+=I; }
  vec3 c; if(u_dark>.5){ vec2 g=p*22.; vec2 id=floor(g); float s=hash21(id); vec2 o=g-id-.5-(hash22(id)-.5)*.7; float st=step(.93,s)*smoothstep(.075,.0,length(o))*(.5+.5*sin(u_time*.8+s*90.)); c=sky+st*.5*exp(-al*2.)*smoothstep(-.9,.3,p.y); vec3 L=acc*u_light*1.15; c=1.-(1.-c)*exp(-L*1.15); c=mix(c,L/(1.+L)*1.25,.18); }
  else { float a=1.-exp(-al*u_light*1.05); c=okm(sky,acc/max(al,.001),a*.95); c=mix(c,c*c*1.04,a*.35); }
  return vec4(fine(c),1.);
}`)});})();
