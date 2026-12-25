(()=>{var x=Object.create;var n=Object.defineProperty;var h=Object.getOwnPropertyDescriptor;var b=Object.getOwnPropertyNames;var w=Object.getPrototypeOf,g=Object.prototype.hasOwnProperty;var f=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(o){throw e=0,o}};var y=(t,e,o,c)=>{if(e&&typeof e=="object"||typeof e=="function")for(let a of b(e))!g.call(t,a)&&a!==o&&n(t,a,{get:()=>e[a],enumerable:!(c=h(e,a))||c.enumerable});return t};var r=(t,e,o)=>(o=t!=null?x(w(t)):{},y(e||!t||!t.__esModule?n(o,"default",{value:t,enumerable:!0}):o,t));var l=f((F,m)=>{m.exports=window.Gyeol});var i=f((T,v)=>{v.exports=window.Gyeol.lib.gl});var d=r(l(),1),p=r(i(),1);var s=r(i(),1),_=`
vec3 _lab(vec3 c){ c=pow(max(c,0.),vec3(2.2)); return pow(vec3(dot(c,vec3(.4122,.5363,.0515)),dot(c,vec3(.2119,.6807,.1074)),dot(c,vec3(.0883,.2817,.63))),vec3(1./3.)); }
vec3 okm(vec3 a, vec3 b, float t){ vec3 m=mix(_lab(a),_lab(b),clamp(t,0.,1.)); m*=m*m; return pow(max(vec3(dot(m,vec3(4.0767,-3.3077,.231)),dot(m,vec3(-1.2685,2.6098,-.3413)),dot(m,vec3(-.0042,-.7034,1.7076))),0.),vec3(1./2.2)); }
float vn(vec2 p){ vec2 i=floor(p), f=p-i; f*=f*f*(f*(f*6.-15.)+10.); return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y); }
float vf(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s/.9375; }
/* 1 where the effect may show fully, fading out on the left (or at the bottom when narrow) to leave room for text */
float quiet(vec2 uv,float k){ float e=u_res.x>u_res.y?smoothstep(.08,.84,uv.x):smoothstep(.08,.8,uv.y); return mix(1.,e,k); }
vec3 fine(vec3 c){ return c+(hash21(gl_FragCoord.xy)-.5)/200.; }
`;var u={speed:{type:"number",default:.8,min:0,max:3,step:.05,desc:"흐르는 속도 (0이면 정지)"},mask:{type:"enum",default:"lattice",options:["lattice","leaves","window"],desc:"lattice 창살과 잎, leaves 잎만, window 큰 창"},light:{type:"number",default:.8,min:0,max:1.5,step:.05,desc:"벽에 닿은 빛의 세기"},beam:{type:"number",default:.45,min:0,max:1.5,step:.05,desc:"공기 속 빛줄기"},slant:{type:"number",default:.55,min:-1.2,max:1.2,step:.05,desc:"빛이 기운 정도"},soft:{type:"number",default:.5,min:0,max:1,step:.05,desc:"그림자 번짐"},sway:{type:"number",default:.5,min:0,max:1.5,step:.05,desc:"잎이 흔들리는 정도"}};d.default.fx("rays",{params:u,maxPixels:16e5,setup:(0,p.shader)(u,_+`
vec2 wall(vec2 p){ return vec2(p.x+(p.y-.1)*u_slant,p.y*1.08-p.x*.13*sign(u_slant)); }
float edge(float d,float s){ return smoothstep(-s,s,d); }
float bars(float x,float n,float w,float s){ float f=abs(fract(x*n)-.5)/n; return edge(.5/n-f-w,s)*1.; }
float frame(vec2 q,float s){
  if(u_mask>.5&&u_mask<1.5) return 1.;
  vec2 o=q-vec2(.35,.02); float big=step(1.5,u_mask); vec2 hw=mix(vec2(1.18,.88),vec2(1.35,.95),big);
  float a=edge(hw.x-abs(o.x),s)*edge(hw.y-abs(o.y),s);
  float nx=mix(2.118,.74,big), ny=mix(2.84,1.053,big), w=mix(.017,.03,big);
  a*=bars(o.x+.5/nx*(1.-big),nx,w,s)*bars(o.y+.0,ny,w,s);
  return a*mix(edge(abs(o.x)-.035,s),1.,big);
}
float leaf(vec2 q,float n,float s,float seed){
  vec2 g=q*n, id=floor(g); float a=1.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 c=id+vec2(i,j), r=hash22(c+seed); float den=smoothstep(.1,.75,vn(c*.33+seed*3.)); if(r.x>den*1.1) continue;
    float w=u_time*(.6+r.y*.5)+r.x*6.3+c.x*.5; vec2 d=g-c-.5-(r-.5)*.8-u_sway*vec2(.12*sin(w),.07*sin(w*1.3)); d=rot(1.1+(r.y-.5)*2.6+u_sway*.22*sin(w*.9+1.))*d;
    float hw=.2*(1.-d.x*d.x*3.4); a*=1.-edge(min(hw-abs(d.y),.54-abs(d.x)),s*n)*.92; }
  return a;
}
vec4 effect(vec2 uv, vec2 p){
  vec2 q=wall(p-u_ptr.xy*.03*u_over); float s=mix(.004,.05,u_soft)*(1.+.7*smoothstep(.6,-1.,p.y));
  float g=frame(q,s), f=g;
  float lv=u_mask>1.5?1.:leaf(q+vec2(.3,0.),2.3,s*1.5,3.)*leaf(q*1.04-vec2(.4,.2),3.4,s*2.6,11.);
  f*=mix(lv,1.,.08); f*=.62+.38*smoothstep(-1.3,1.,p.y+p.x*.2*sign(-u_slant));
  vec2 dir=normalize(vec2(-u_slant*.8,1.)); float vol=0.;
  for(int i=1;i<=12;i++){ float k=(float(i)-hash21(gl_FragCoord.xy))/12.; vec2 a=p+dir*k*1.5; vol+=frame(wall(a),.05+.1*k)*(1.-k*.6)*(.75+.5*vn(a*vec2(5.,2.)+u_time*.1)); }
  vol/=12.; vol*=smoothstep(-1.4,1.,p.y); if(u_mask>.5&&u_mask<1.5) vol=.6*smoothstep(-1.6,1.2,p.y)*vf(vec2(dot(p,vec2(-dir.y,dir.x))*2.6,u_time*.08));
  float pl=vf(p*vec2(7.,8.))*.6+vf(p*31.)*.4-.5;
  vec3 base=mix(okm(u_bg,u_c2,.12),okm(u_bg,u_c2,.2),u_dark); base*=1.-.1*smoothstep(.2,1.8,length(p-vec2(.4,.2)));
  vec3 lit=mix(okm(mix(u_bg,vec3(1.),.85),u_c4,.42),okm(u_c3,u_c4,.6)*.78,u_dark);
  vec3 c=okm(base,lit,f*u_light*mix(1.,.72,u_dark));
  c=mix(c,okm(c,u_c3,.5),4.*f*(1.-f)*.16*u_light);
  c+=(mix(vec3(1.),okm(u_c3,u_c4,.6),u_dark)-c*.6)*vol*u_beam*mix(.9,.5,u_dark);
  c*=1.+pl*.05;
  return vec4(fine(c),1.);
}`)});})();
