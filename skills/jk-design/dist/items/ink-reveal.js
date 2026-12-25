(()=>{var w=Object.create;var p=Object.defineProperty;var T=Object.getOwnPropertyDescriptor;var R=Object.getOwnPropertyNames;var F=Object.getPrototypeOf,A=Object.prototype.hasOwnProperty;var _=(r,e)=>()=>{try{return e||r((e={exports:{}}).exports,e),e.exports}catch(o){throw e=0,o}};var M=(r,e,o,a)=>{if(e&&typeof e=="object"||typeof e=="function")for(let t of R(e))!A.call(r,t)&&t!==o&&p(r,t,{get:()=>e[t],enumerable:!(a=T(e,t))||a.enumerable});return r};var s=(r,e,o)=>(o=r!=null?w(F(r)):{},M(e||!r||!r.__esModule?p(o,"default",{value:r,enumerable:!0}):o,r));var v=_((P,d)=>{d.exports=window.Gyeol});var x=_((g,l)=>{l.exports=window.Gyeol.lib.gl});var b=s(v());var y=s(v(),1);var O=s(v(),1),u=s(x(),1),h=`
vec3 toOk(vec3 c){ c=pow(max(c,0.),vec3(2.2)); vec3 l=pow(max(mat3(.4122,.2119,.0883,.5363,.6807,.2817,.0515,.1074,.6300)*c,0.),vec3(1./3.)); return mat3(.2105,1.9780,.0259,.7936,-2.4286,.7828,-.0041,.4506,-.8087)*l; }
vec3 fromOk(vec3 o){ vec3 l=mat3(1.,1.,1.,.3963,-.1056,-.0894,.2158,-.0639,-1.2915)*o; l=l*l*l; return pow(clamp(mat3(4.0767,-1.2684,-.0042,-3.3077,2.6098,-.7034,.2310,-.3413,1.7076)*l,0.,1.),vec3(1./2.2)); }
vec3 mixOk(vec3 a,vec3 b,float t){ return fromOk(mix(toOk(a),toOk(b),t)); }
`;var k=(r,e,o)=>a=>{let t=(0,u.filter)(r,e,o)(a),i=a.sources[0],E=t.destroy;if(i.localName!=="video"||a.reduced)return t;let c,f="requestVideoFrameCallback"in i,n=()=>{i.paused||a.redraw(),c=f?i.requestVideoFrameCallback(n):setTimeout(n,40)};return n(),t.destroy=()=>{f?i.cancelVideoFrameCallback(c):clearTimeout(c),E()},t};var m={drops:{type:"number",default:6,min:1,max:12,step:1,desc:"먹물 방울 수"},feather:{type:"number",default:.6,min:0,max:1.5,step:.05,desc:"종이에 스미는 정도"},ink:{type:"color",default:"text",desc:"먹 색"},seed:{type:"number",default:3,min:0,max:50,step:1,desc:"방울 배치"}};y.default.media("ink-reveal",{params:m,reveal:!0,still:!0,setup:k(m,h+`
vec4 effect(vec2 uv){
  if(u_progress>=1.) return src(uv);
  float A=u_res.x/u_res.y; vec2 a=vec2(A,1.), q=uv*a; float P=u_progress; float R=length(a)*1.25;
  vec2 warp=.16*vec2(fbm(q*1.6+u_seed),fbm(q*1.6+u_seed+7.)); float fine=fbm(q*9.+u_seed)*.055*u_feather+snoise(q*38.)*.007*u_feather;
  float m=-9.;
  for(int i=0;i<12;i++){ float f=float(i); if(f>=u_drops) break; vec2 h=hash22(vec2(f*3.7+u_seed,f+1.3)); vec2 c=(u_drops<1.5?vec2(.5):mix(vec2(.10),vec2(.90),vec2(fract(h.x+f*.618),h.y)))*a; float t=clamp((P-f*.055)/(1.-f*.055),0.,1.); float r=R*(.10*smoothstep(0.,.08,t)+.90*pow(t,2.1)); float d=length(q-c+warp*min(1.,r*2.2)); m=max(m,step(1e-4,t)*(r-d*(1.+fine*3.))-1e-3); }
  m+=fine*.6; float px=fwidth(m)+1e-4, al=smoothstep(-px,px*1.5,m); if(al<=0.) return vec4(0.);
  vec3 o=src(uv).rgb; float l=luma(o); float grain=snoise(gl_FragCoord.xy/u_dpr*.55)*.5+.5;
  /* wet rim, pooled wash, then the photograph: first in ink tones, colour last */
  vec3 ink=u_dark>.5?u_ink*.94:u_ink; vec3 pap=mix(u_bg,u_dark>.5?vec3(0.):vec3(1.),.25); float pool=.5+.5*fbm(q*3.+warp*4.);
  vec3 wash=mix(ink,pap,.10+.34*pool+.05*grain); vec3 tone=mix(u_dark>.5?pap:ink,u_dark>.5?ink:pap,smoothstep(.02,.98,l));
  float dry=max(smoothstep(.10,.50,m),smoothstep(.72,.98,P)); float col=max(smoothstep(.34,.95,m),smoothstep(.80,1.,P));
  vec3 c=mix(wash,tone,dry); c=mix(c,mixOk(c,o,1.),col); float rim=exp(-m*42.)+.30*exp(-pow((m-.045)*55.,2.)); c=mix(c,ink,clamp(rim*.85,0.,1.)*(1.-smoothstep(.85,1.,P)));
  return vec4(c,al*mix(.93,1.,dry));
}`)});b.default.css("ink-reveal","gy-media[fx=ink-reveal].is-live>:is(img,video){opacity:0}");})();
