(()=>{var x=Object.create;var n=Object.defineProperty;var h=Object.getOwnPropertyDescriptor;var b=Object.getOwnPropertyNames;var k=Object.getPrototypeOf,g=Object.prototype.hasOwnProperty;var m=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(o){throw e=0,o}};var y=(t,e,o,i)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of b(e))!g.call(t,r)&&r!==o&&n(t,r,{get:()=>e[r],enumerable:!(i=h(e,r))||i.enumerable});return t};var s=(t,e,o)=>(o=t!=null?x(k(t)):{},y(e||!t||!t.__esModule?n(o,"default",{value:t,enumerable:!0}):o,t));var f=m((E,p)=>{p.exports=window.Gyeol});var c=m((R,l)=>{l.exports=window.Gyeol.lib.gl});var _=s(f(),1),d=s(c(),1);var a=s(c(),1),v=`
vec3 _lab(vec3 c){ c=pow(max(c,0.),vec3(2.2)); return pow(vec3(dot(c,vec3(.4122,.5363,.0515)),dot(c,vec3(.2119,.6807,.1074)),dot(c,vec3(.0883,.2817,.63))),vec3(1./3.)); }
vec3 okm(vec3 a, vec3 b, float t){ vec3 m=mix(_lab(a),_lab(b),clamp(t,0.,1.)); m*=m*m; return pow(max(vec3(dot(m,vec3(4.0767,-3.3077,.231)),dot(m,vec3(-1.2685,2.6098,-.3413)),dot(m,vec3(-.0042,-.7034,1.7076))),0.),vec3(1./2.2)); }
float vn(vec2 p){ vec2 i=floor(p), f=p-i; f*=f*f*(f*(f*6.-15.)+10.); return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y); }
float vf(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s/.9375; }
/* 1 where the effect may show fully, fading out on the left (or at the bottom when narrow) to leave room for text */
float quiet(vec2 uv,float k){ float e=u_res.x>u_res.y?smoothstep(.08,.84,uv.x):smoothstep(.08,.8,uv.y); return mix(1.,e,k); }
vec3 fine(vec3 c){ return c+(hash21(gl_FragCoord.xy)-.5)/200.; }
`;var u={speed:{type:"number",default:.6,min:0,max:3,step:.05,desc:"흐르는 속도 (0이면 정지)"},density:{type:"number",default:.5,min:.1,max:1,step:.05,desc:"별의 수"},twinkle:{type:"number",default:.5,min:0,max:1,step:.05,desc:"깜빡임"},dust:{type:"number",default:.6,min:0,max:1,step:.05,desc:"은하수 먼지"},parallax:{type:"number",default:.5,min:0,max:1,step:.05,desc:"포인터를 따라 깊이가 어긋나는 정도"},chart:{type:"bool",default:!1,desc:"천문도 (별자리 선과 도수 고리)"},quiet:{type:"number",default:.6,min:0,max:1,step:.05,desc:"글자 자리를 비우는 정도 (넓으면 왼쪽, 좁으면 아래쪽)"}};_.default.fx("starfield",{params:u,setup:(0,d.shader)(u,v+`
vec3 sky(float r){ return r<.55?mix(vec3(1.),u_c4,.3):r<.8?okm(u_c1,vec3(1.),.35):okm(u_c3,u_c4,.5); }
vec2 starAt(vec2 c){ return c+.5+(hash22(c+7.)-.5)*.72; }
float seg(vec2 p,vec2 a,vec2 b,float gap){ vec2 d=b-a; float L=length(d); d/=L; float t=dot(p-a,d); if(t<gap||t>L-gap) return 9.; return abs(dot(p-a,vec2(-d.y,d.x))); }
vec4 effect(vec2 uv, vec2 p){
  float t=u_time*.012, px=2./u_res.y, K=quiet(uv,u_quiet); vec2 par=u_ptr.xy*u_parallax*.09*u_over; vec2 C=u_res.x>u_res.y?vec2(.42*u_res.x/u_res.y,.05):vec2(.3,.5), q=rot(t*1.2)*(p-C)+C;
  vec2 b=rot(.55)*(p-par*.3); float w=.24*snoise(b*vec2(.8,1.1)+3.)+.1*snoise(b*2.3), band=exp(-pow((b.y+w*.7+.05)*1.75,2.)); float cl=vf(b*vec2(2.1,3.2)+vec2(t*2.,5.)), lane=smoothstep(.48,.72,vf(b*vec2(2.6,5.)+vec2(9.,t)))*exp(-pow((b.y+w*.7)*3.6,2.));
  float milk=band*smoothstep(.2,.85,cl)*(1.-lane*.85)*u_dust;
  vec3 bg=mix(okm(u_bg,u_c4,.08),mix(u_bg*.7,okm(u_bg,u_c2,.35),smoothstep(1.4,-1.1,p.y)*.7),u_dark), c=bg;
  c=okm(c,mix(okm(u_c2,u_c1,.5),okm(u_c2,u_c1,.45),u_dark),milk*mix(.34,.62,u_dark)); c=okm(c,mix(u_c3,u_c4,u_dark*.4),pow(milk,2.)*mix(.25,.4,u_dark));
  vec3 ink=okm(u_c2,vec3(0.),.35);
  for(int L=0;L<4;L++){ float k=float(L), n=mix(26.,5.2,k/3.); vec2 g=(q-par*(.3+k))*n+k*17.3, id=floor(g); vec2 r=hash22(id+k*3.); float s=hash21(id+k*11.);
    float th=u_density*mix(.42,.3,k/3.)*(1.+1.5*band*u_dust*(k<1.5?1.:0.)); if(s>th) continue; vec2 d=(g-starAt(id))/n; float m=pow(r.x,3.), tw=1.-u_twinkle*.6*(.5+.5*sin(u_time*(.7+2.*r.y)+s*300.));
    float rad=px*mix(.55,1.25,k/3.)*(1.+1.3*m)*max(u_dpr,1.)*.8, l=length(d), core=smoothstep(rad+px*.7,rad-px*.5,l), halo=exp(-l*l/(rad*rad*14.))*.24*m*(k/3.); float sp=exp(-abs(d.x)/(rad*3.2))*exp(-abs(d.y)/(rad*.4))+exp(-abs(d.y)/(rad*3.2))*exp(-abs(d.x)/(rad*.4)); sp*=step(.72,r.x)*step(2.5,k)*.55;
    float I=clamp(core*(.45+.55*m)+halo+sp,0.,1.)*tw*mix(.6,1.,k/3.)*mix(.25,1.,K); c=mix(c,mix(okm(ink,u_c3,step(.82,r.y)*.8),sky(r.y),u_dark),I*mix(.8,1.,u_dark)); }
  if(u_chart>.5){ vec2 v=q-C; float r=length(v), a=atan(v.y,v.x); vec3 lc=mix(okm(u_c2,u_bg,.15),okm(u_c1,u_c4,.4),u_dark); float ln=0.;
    float rr=min(min(abs(r-.34),abs(r-.78)),abs(length(v-vec2(.12,.06))-.7)); ln=max(ln,smoothstep(px*1.1,px*.2,rr)*.75); ln=max(ln,smoothstep(px*1.1,px*.2,min(abs(r-1.),abs(r-1.045)))*.9);
    float hr=a/6.28318*28., fh=abs(fract(hr)-.5)-.5; ln=max(ln,smoothstep(px*1.,px*.1,abs(fh)*6.28318/28.*r)*step(.34,r)*step(r,1.)*.42); float tk=abs(fract(a/6.28318*336.)-.5)-.5; ln=max(ln,smoothstep(px*1.,px*.1,abs(tk)*6.28318/336.*r)*step(1.,r)*step(r,1.045)*.7);
    float n=5.4; vec2 g=v*n+31., id=floor(g); float co=9., st=0.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 o=id+vec2(i,j); vec2 A=starAt(o); float h=hash21(o+2.); if(h<.62) co=min(co,seg(g,A,starAt(o+vec2(1.,h<.3?1.:0.)),.13)); if(h>.45&&h<.85) co=min(co,seg(g,A,starAt(o+vec2(0.,1.)),.13)); float R=.035+.05*pow(hash21(o+5.),2.), d=length(g-A); st=max(st,smoothstep(R+px*n,R-px*n,d)-.75*smoothstep(R*.55+px*n,R*.55-px*n,d)*step(.6,h)); }
    float in_=smoothstep(1.,.985,r); ln=max(ln,smoothstep(px*n*1.1,px*n*.3,co)*in_*.8); c=okm(c,lc,ln*mix(.6,.55,u_dark)*mix(.3,1.,K)); c=mix(c,mix(okm(ink,u_c3,.55),okm(u_c4,vec3(1.),.4),u_dark),st*in_*mix(.2,1.,K)); }
  return vec4(fine(c),1.);
}`)});})();
