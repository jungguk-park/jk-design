(()=>{var x=Object.create;var c=Object.defineProperty;var d=Object.getOwnPropertyDescriptor;var w=Object.getOwnPropertyNames;var b=Object.getPrototypeOf,k=Object.prototype.hasOwnProperty;var m=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(o){throw e=0,o}};var y=(t,e,o,n)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of w(e))!k.call(t,r)&&r!==o&&c(t,r,{get:()=>e[r],enumerable:!(n=d(e,r))||n.enumerable});return t};var s=(t,e,o)=>(o=t!=null?x(b(t)):{},y(e||!t||!t.__esModule?c(o,"default",{value:t,enumerable:!0}):o,t));var l=m((F,f)=>{f.exports=window.Gyeol});var a=m((T,p)=>{p.exports=window.Gyeol.lib.gl});var h=s(l(),1),v=s(a(),1);var i=s(a(),1),_=`
vec3 _lab(vec3 c){ c=pow(max(c,0.),vec3(2.2)); return pow(vec3(dot(c,vec3(.4122,.5363,.0515)),dot(c,vec3(.2119,.6807,.1074)),dot(c,vec3(.0883,.2817,.63))),vec3(1./3.)); }
vec3 okm(vec3 a, vec3 b, float t){ vec3 m=mix(_lab(a),_lab(b),clamp(t,0.,1.)); m*=m*m; return pow(max(vec3(dot(m,vec3(4.0767,-3.3077,.231)),dot(m,vec3(-1.2685,2.6098,-.3413)),dot(m,vec3(-.0042,-.7034,1.7076))),0.),vec3(1./2.2)); }
float vn(vec2 p){ vec2 i=floor(p), f=p-i; f*=f*f*(f*(f*6.-15.)+10.); return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y); }
float vf(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s/.9375; }
/* 1 where the effect may show fully, fading out on the left (or at the bottom when narrow) to leave room for text */
float quiet(vec2 uv,float k){ float e=u_res.x>u_res.y?smoothstep(.08,.84,uv.x):smoothstep(.08,.8,uv.y); return mix(1.,e,k); }
vec3 fine(vec3 c){ return c+(hash21(gl_FragCoord.xy)-.5)/200.; }
`;var u={speed:{type:"number",default:.7,min:0,max:3,step:.05,desc:"흐르는 속도 (0이면 정지)"},lines:{type:"number",default:38,min:12,max:70,step:1,desc:"줄 수"},height:{type:"number",default:.5,min:.05,max:1,step:.05,desc:"솟는 높이"},rough:{type:"number",default:.5,min:0,max:1,step:.05,desc:"거친 정도"},weight:{type:"number",default:1.2,min:.5,max:3,step:.1,desc:"선 굵기"},focus:{type:"number",default:.35,min:0,max:1,step:.05,desc:"솟는 곳이 한쪽으로 모이는 정도"}};h.default.fx("lines-wave",{params:u,maxPixels:2e6,setup:(0,v.shader)(u,_+`
/* how far up the last line lies: lower on upright screens, where the text above needs more rows */
float span(){ return u_res.x>u_res.y?1.46:1.2; }
float yb(float i,float n){ return -1.12+span()*(1.-pow(1.-i/n,1.5)); }
float hill(float x,float i,float n){ float t=u_time*.12, z=i/n, X=x*mix(1.,1.7,z);
  float env=mix(1.,exp(-pow((x-.38*u_res.x/u_res.y)*mix(1.1,1.5,z),2.)),u_focus);
  float h=pow(vn(vec2(X*1.25+t*.6,i*.15-t*1.8)+7.),1.7)+.32*u_rough*vn(vec2(X*4.4-t,i*.32+t*2.))+.14*u_rough*(vn(vec2(X*12.,i*1.1+t*2.6))-.3);
  h+=u_over*.55*exp(-9.*(x-u_ptr.x)*(x-u_ptr.x)-22.*pow(yb(i,n)+.1-u_ptr.y,2.));
  return max(h,0.)*env*u_height*mix(.85,.3,z)*smoothstep(0.,.1,1.02-z); }
vec4 effect(vec2 uv, vec2 p){
  float n=floor(u_lines), px=2./u_res.y*max(u_dpr,1.), w=u_weight*px*.5, top=(1.+.42*u_rough+.55*u_over)*u_height;
  vec3 sky=okm(u_bg,u_c1,mix(.03,.05,u_dark)+.1*smoothstep(1.2,-.4,abs(p.y-.3)*1.6)); vec3 c=sky; float a=1.;
  float i0=0.; /* first line whose tallest peak could reach this pixel; peaks shrink with distance, so narrow it down twice more */
  for(int k=0;k<3;k++){ float lo=clamp((p.y-top*mix(.85,.3,i0/n)-w*3.+1.12)/span(),0.,1.); i0=max(0.,floor(n*(1.-pow(1.-lo,1./1.5)))-1.); }
  for(int k=0;k<34;k++){ float i=i0+float(k); if(i>=n) break; float b=yb(i,n); if(b-w*3.>p.y) break;
    float h=hill(p.x,i,n), y=b+h, z=i/n, d=y-p.y, sl=abs(d)<.06?(hill(p.x+.004,i,n)-h)/.004:0., ww=w*mix(1.25,.7,z);
    d/=sqrt(1.+sl*sl); float ln=smoothstep(ww+px*.6,ww-px*.4,abs(d)), hh=clamp(h/(u_height*.95*mix(.85,.3,z)+.001),0.,1.);
    vec3 ink=mix(okm(u_c1,u_c2,.75-.5*hh),okm(u_c2,u_c1,smoothstep(0.,.45,hh)),u_dark); ink=okm(ink,mix(u_c3,u_c4,u_dark*.4),smoothstep(.5,1.,hh)); ink=okm(ink,sky,smoothstep(.55,1.05,z)*.75);
    vec3 fill=okm(okm(u_bg,u_c1,mix(.05,.02,u_dark)),mix(u_c1,u_c2,u_dark),mix(.16,.22,u_dark)*exp(-max(d,0.)*11.)*hh); fill=okm(fill,sky,z*.8);
    float in_=smoothstep(-px*.5,px*.5,d); vec3 o=mix(fill,ink,ln); float cov=max(ln,in_);
    c=a>.999?mix(sky,o,cov):mix(c,o,a*cov); a*=1.-cov; if(a<.01) break; }
  return vec4(fine(c),1.);
}`)});})();
