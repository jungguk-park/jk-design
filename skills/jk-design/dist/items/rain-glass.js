(()=>{var h=Object.create;var n=Object.defineProperty;var x=Object.getOwnPropertyDescriptor;var y=Object.getOwnPropertyNames;var b=Object.getPrototypeOf,g=Object.prototype.hasOwnProperty;var f=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(o){throw e=0,o}};var w=(t,e,o,u)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of y(e))!g.call(t,r)&&r!==o&&n(t,r,{get:()=>e[r],enumerable:!(u=x(e,r))||u.enumerable});return t};var s=(t,e,o)=>(o=t!=null?h(b(t)):{},w(e||!t||!t.__esModule?n(o,"default",{value:t,enumerable:!0}):o,t));var m=f((E,l)=>{l.exports=window.Gyeol});var c=f((F,d)=>{d.exports=window.Gyeol.lib.gl});var p=s(m(),1),_=s(c(),1);var a=s(c(),1),v=`
vec3 _lab(vec3 c){ c=pow(max(c,0.),vec3(2.2)); return pow(vec3(dot(c,vec3(.4122,.5363,.0515)),dot(c,vec3(.2119,.6807,.1074)),dot(c,vec3(.0883,.2817,.63))),vec3(1./3.)); }
vec3 okm(vec3 a, vec3 b, float t){ vec3 m=mix(_lab(a),_lab(b),clamp(t,0.,1.)); m*=m*m; return pow(max(vec3(dot(m,vec3(4.0767,-3.3077,.231)),dot(m,vec3(-1.2685,2.6098,-.3413)),dot(m,vec3(-.0042,-.7034,1.7076))),0.),vec3(1./2.2)); }
float vn(vec2 p){ vec2 i=floor(p), f=p-i; f*=f*f*(f*(f*6.-15.)+10.); return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y); }
float vf(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s/.9375; }
/* 1 where the effect may show fully, fading out on the left (or at the bottom when narrow) to leave room for text */
float quiet(vec2 uv,float k){ float e=u_res.x>u_res.y?smoothstep(.08,.84,uv.x):smoothstep(.08,.8,uv.y); return mix(1.,e,k); }
vec3 fine(vec3 c){ return c+(hash21(gl_FragCoord.xy)-.5)/200.; }
`;var i={speed:{type:"number",default:.9,min:0,max:3,step:.05,desc:"흐르는 속도 (0이면 정지)"},rain:{type:"number",default:.55,min:0,max:1,step:.05,desc:"비의 양"},size:{type:"number",default:1,min:.5,max:2,step:.05,desc:"방울의 크기"},fog:{type:"number",default:.6,min:0,max:1,step:.05,desc:"유리에 낀 김"},lights:{type:"number",default:.7,min:0,max:1.5,step:.05,desc:"창밖 불빛의 세기"}};p.default.fx("rain-glass",{params:i,maxPixels:18e5,setup:(0,_.shader)(i,v+`
/* the blurred world outside; b = blur */
vec3 world(vec2 p,float b){
  float y=clamp(p.y*.5+.5,0.,1.);
  vec3 c=mix(okm(okm(u_bg,u_c2,.42),okm(u_bg,u_c1,.3),smoothstep(0.,.9,y)),okm(okm(u_bg,u_c2,.75),u_bg,smoothstep(.1,1.,y)),u_dark);
  for(int L=0;L<2;L++){ float n=L==0?1.7:2.7; vec2 q=p*n+float(L)*7.7, id=floor(q);
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=id+vec2(i,j), r=hash22(g+3.1); float k=hash21(g+9.7); if(k<.42) continue; float rad=.2+.26*r.x; float dd=length(q-g-r); 
      float a=smoothstep(rad+b,rad-b*.8,dd)*(.62+.38*smoothstep(rad*.5,rad,dd)); a*=smoothstep(1.25,-.5,p.y+r.y*.4)*(.8+.2*sin(u_time*.5+k*40.));
      vec3 lc=k<.62?u_c3:k<.8?u_c4:u_c1; c=mix(c,mix(lc,vec3(1.),.12),a*u_lights*mix(.52,.85,u_dark)); } }
  return c;
}
/* xy = lens offset, z = coverage, w = wiped trail */
vec4 beads(vec2 p,float n,float amt){ vec2 q=p*n, id=floor(q), r=hash22(id+n); float life=fract(u_time*.05*(.5+r.x)+r.y), k=hash21(id+floor(u_time*.05*(.5+r.x)+r.y)); vec2 c=.5+(r-.5)*.55, d=q-id-c; d.x*=1.+.25*r.y; d+=.03*sin(d.yx*17.+r*6.); float rad=.27*sqrt(k)*smoothstep(0.,.12,life)*smoothstep(1.,.8,life); if(k>amt||rad<.02) return vec4(0.); float l=length(d)/rad; return vec4(d/rad*step(l,1.),smoothstep(1.,.86,l),0.); }
vec4 runner(vec2 p,float n,float amt){
  vec2 q=vec2(p.x*n,p.y); float col=floor(q.x), r=hash21(vec2(col,n)); if(r>amt) return vec4(0.);
  float r2=hash21(vec2(col+31.,n)), cyc=u_time*(.07+.08*r2)+r2*9., f=fract(cyc), per=2.9;
  float fall=f+.055*sin(f*18.85)+.02*sin(f*44.); float y=1.45-fall*per;
  float wob=(vn(vec2(p.y*2.6+r*40.,col))-.5)*.5; vec2 d=vec2(q.x-col-.5-wob-(r2-.5)*.2,(p.y-y)*n);
  float rad=.2+.07*r2; vec2 e=d; e.y*=e.y>0.?.62:1.05; float l=length(e)/rad;
  vec4 o=vec4(e/rad*step(l,1.),smoothstep(1.,.88,l),0.);
  float up=step(0.,d.y)*smoothstep(1.9*n*.5,0.,d.y); o.w=up*smoothstep(rad*.95,rad*.6,abs(d.x));
  float cy=p.y*n*1.7, ci=floor(cy); vec2 td=vec2((d.x-(hash21(vec2(ci,col))-.5)*.14)*1.7,fract(cy)-.5); float tr=.24*hash21(vec2(ci,col+5.))*smoothstep(0.,.3,up); float tl=length(td)/max(tr,.001);
  if(d.y>rad&&tl<1.){ o.xy=td/tr; o.z=smoothstep(1.,.8,tl); }
  return o;
}
vec4 effect(vec2 uv, vec2 p){
  vec2 q=p/u_size; vec4 a=beads(q+3.,13.,.25+.4*u_rain), b=beads(q*1.1+8.,6.5,.1+.45*u_rain), r=runner(q,4.2,.25+.75*u_rain), s=runner(q*1.35+5.,5.6,u_rain*.8);
  vec4 d=a*(1.-b.z); if(b.z>.01) d=b; float wipe=max(r.w,s.w); d.xyz*=1.-wipe*(1.-step(.01,max(r.z,s.z))); if(s.z>.01) d=s; if(r.z>.01) d=r;
  vec3 out_=world(p,.3), clear=world(p,.09);
  float mist=u_fog*(1.-wipe*.85)*(.82+.18*vf(p*2.5));
  vec3 veil=mix(mix(u_bg,vec3(1.),.45),okm(u_bg,u_c2,.35),u_dark);
  vec3 c=mix(mix(clear,out_,mist),veil,mist*mix(.55,.26,u_dark)); 
  float m=d.z, l2=min(dot(d.xy,d.xy),1.); vec3 nn=vec3(d.xy,sqrt(1.-l2));
  vec3 lens=world(p*.55-d.xy*(.55+.75*l2)*vec2(1.,1.15),.05);
  lens*=mix(1.,.52,pow(l2,2.6)*smoothstep(-.6,.9,d.y)); lens+=mix(vec3(.18),okm(u_c1,u_c4,.5)*.34,u_dark)*smoothstep(.3,-.95,d.y)*l2;
  lens+=pow(max(dot(nn,normalize(vec3(-.5,.62,.62))),0.),42.)*mix(.75,.55,u_dark);
  c*=1.-.2*smoothstep(0.,.6,m)*(1.-m); c=mix(c,lens,m);
  return vec4(fine(c),1.);
}`)});})();
