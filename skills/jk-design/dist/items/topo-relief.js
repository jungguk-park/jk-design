(()=>{var h=Object.create;var m=Object.defineProperty;var x=Object.getOwnPropertyDescriptor;var b=Object.getOwnPropertyNames;var k=Object.getPrototypeOf,g=Object.prototype.hasOwnProperty;var n=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(o){throw e=0,o}};var w=(t,e,o,i)=>{if(e&&typeof e=="object"||typeof e=="function")for(let a of b(e))!g.call(t,a)&&a!==o&&m(t,a,{get:()=>e[a],enumerable:!(i=x(e,a))||i.enumerable});return t};var r=(t,e,o)=>(o=t!=null?h(k(t)):{},w(e||!t||!t.__esModule?m(o,"default",{value:t,enumerable:!0}):o,t));var f=n((F,_)=>{_.exports=window.Gyeol});var c=n((T,v)=>{v.exports=window.Gyeol.lib.gl});var d=r(f(),1),p=r(c(),1);var u=r(c(),1),l=`
vec3 _lab(vec3 c){ c=pow(max(c,0.),vec3(2.2)); return pow(vec3(dot(c,vec3(.4122,.5363,.0515)),dot(c,vec3(.2119,.6807,.1074)),dot(c,vec3(.0883,.2817,.63))),vec3(1./3.)); }
vec3 okm(vec3 a, vec3 b, float t){ vec3 m=mix(_lab(a),_lab(b),clamp(t,0.,1.)); m*=m*m; return pow(max(vec3(dot(m,vec3(4.0767,-3.3077,.231)),dot(m,vec3(-1.2685,2.6098,-.3413)),dot(m,vec3(-.0042,-.7034,1.7076))),0.),vec3(1./2.2)); }
float vn(vec2 p){ vec2 i=floor(p), f=p-i; f*=f*f*(f*(f*6.-15.)+10.); return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y); }
float vf(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s/.9375; }
/* 1 where the effect may show fully, fading out on the left (or at the bottom when narrow) to leave room for text */
float quiet(vec2 uv,float k){ float e=u_res.x>u_res.y?smoothstep(.08,.84,uv.x):smoothstep(.08,.8,uv.y); return mix(1.,e,k); }
vec3 fine(vec3 c){ return c+(hash21(gl_FragCoord.xy)-.5)/200.; }
`;var s={speed:{type:"number",default:.4,min:0,max:3,step:.05,desc:"흐르는 속도 (0이면 정지)"},scale:{type:"number",default:.75,min:.3,max:3,step:.05,desc:"지형 크기 (클수록 넓게 본다)"},relief:{type:"number",default:.7,min:.1,max:1.5,step:.05,desc:"산의 높낮이"},sun:{type:"number",default:135,min:0,max:360,step:5,desc:"해가 드는 방향(도)"},lines:{type:"number",default:.45,min:0,max:1,step:.05,desc:"등고선의 진하기"},water:{type:"number",default:.36,min:0,max:.8,step:.02,desc:"물이 차오른 높이"},tint:{type:"number",default:.6,min:0,max:1,step:.05,desc:"높이에 따른 색"},quiet:{type:"number",default:.4,min:0,max:1,step:.05,desc:"글자 자리를 비우는 정도 (넓으면 왼쪽, 좁으면 아래쪽)"}};d.default.fx("topo-relief",{params:s,maxPixels:18e5,setup:(0,p.shader)(s,l+`
/* value noise with its slope */
vec3 nd(vec2 p){ vec2 i=floor(p), f=p-i, u=f*f*f*(f*(f*6.-15.)+10.), du=30.*f*f*(f*(f-2.)+1.); float a=hash21(i),b=hash21(i+vec2(1.,0.)),c=hash21(i+vec2(0.,1.)),d=hash21(i+1.); return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+d)*u.x*u.y,du*(vec2(b-a,c-a)+(a-b-c+d)*u.yx)); }
/* steep places receive less detail, which carves valleys the way water does */
vec3 land(vec2 p,int oct){ float s=0.,a=.5; vec2 d=vec2(0.),g=vec2(0.); mat2 m=mat2(1.); for(int i=0;i<oct;i++){ vec3 n=nd(p); vec2 dn=n.yz*m; d+=dn*.5; float k=1./(1.+dot(d,d)*.9); s+=a*n.x*k; g+=a*dn*k; p=mat2(1.6,1.2,-1.2,1.6)*p+vec2(3.1,1.7); m=mat2(1.6,1.2,-1.2,1.6)*m; a*=.42; } return vec3(s,g); }
vec4 effect(vec2 uv, vec2 p){
  vec2 q=p*u_scale*1.25+vec2(u_time*.03,u_time*.012)+vec2(11.3,4.2); float a=radians(u_sun); vec2 L=vec2(cos(a),sin(a));
  vec3 t=land(q,6); float h=t.x*1.5, lv=u_water; h+=u_over*.05*exp(-9.*dot(p-u_ptr.xy,p-u_ptr.xy)); float wet=smoothstep(lv+.004,lv-.004,h); vec2 g=t.yz*u_relief*1.6*(1.-wet);
  vec3 n=normalize(vec3(-g,1.)), l=normalize(vec3(L,.85)); float dif=max(dot(n,l),0.)/.65;
  float sh=0., H=max(h,lv); for(int i=1;i<=7;i++){ float k=float(i)*.036; sh=max(sh,(max(land(q+L*k,3).x*1.5,lv)-H-k*.55/u_relief*.62)/k); } sh=smoothstep(.0,.6,sh)*.8;
  float e=clamp((h-lv)/(.92-lv),0.,1.), slope=1.-n.z;
  vec3 low=mix(okm(u_bg,u_c1,.38),okm(u_bg,okm(u_c1,u_c2,.5),.5),u_dark), mid=mix(okm(u_bg,okm(u_c4,u_c1,.3),.42),okm(u_bg,u_c1,.45),u_dark), top=mix(okm(vec3(1.),u_c3,.14),okm(u_c4,u_bg,.35),u_dark);
  vec3 flat_=mix(okm(u_bg,u_c1,.12),okm(u_bg,u_c2,.4),u_dark); vec3 gr=okm(okm(low,mid,smoothstep(0.,.4,e)),top,smoothstep(.42,.85,e)); gr=okm(flat_,gr,u_tint); gr=okm(gr,mix(u_c2,u_bg,u_dark),smoothstep(.1,.55,slope)*.2);
  float li=dif*(1.-.62*sh); vec3 c=mix(okm(gr,mix(u_c2,u_bg*.5,u_dark),mix(.5,.7,u_dark)),gr,clamp(li*1.05,0.,1.)); c+=max(li-1.,0.)*mix(.16,.22,u_dark)*mix(vec3(1.),u_c4,.5);
  float v=h*18., w=fwidth(v), ln=smoothstep(w*1.1,w*.25,abs(fract(v-.5)-.5)), mj=step(abs(mod(floor(v+.5),5.)),.5); c=okm(c,mix(okm(u_c2,u_c3,.15),okm(u_c4,u_c1,.4),u_dark),ln*u_lines*mix(.32,.85,mj)*(1.-wet)*smoothstep(1.6,.4,w));
  float dep=clamp((lv-h)*5.5,0.,1.); vec3 wa=mix(okm(okm(u_bg,u_c1,.55),u_c2,.15+.5*dep),okm(u_c2,u_bg,.35+.5*dep),u_dark); float shore=smoothstep(.035,.0,lv-h); wa+=shore*mix(.12,.1,u_dark); wa*=1.-.22*sh; 
  c=mix(c,wa,wet); c=okm(mix(okm(u_bg,u_c1,.2),okm(u_bg,u_c2,.25),u_dark),c,quiet(uv,u_quiet)); return vec4(fine(c),1.);
}`)});})();
