(()=>{var y=Object.create;var d=Object.defineProperty;var R=Object.getOwnPropertyDescriptor;var E=Object.getOwnPropertyNames;var w=Object.getPrototypeOf,T=Object.prototype.hasOwnProperty;var _=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(o){throw e=0,o}};var F=(t,e,o,a)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of E(e))!T.call(t,r)&&r!==o&&d(t,r,{get:()=>e[r],enumerable:!(a=R(e,r))||a.enumerable});return t};var v=(t,e,o)=>(o=t!=null?y(w(t)):{},F(e||!t||!t.__esModule?d(o,"default",{value:t,enumerable:!0}):o,t));var n=_((O,m)=>{m.exports=window.Gyeol});var x=_((g,l)=>{l.exports=window.Gyeol.lib.gl});var b=v(n(),1);var P=v(n(),1),i=v(x(),1);var h=(t,e,o)=>a=>{let r=(0,i.filter)(t,e,o)(a),u=a.sources[0],k=r.destroy;if(u.localName!=="video"||a.reduced)return r;let s,p="requestVideoFrameCallback"in u,c=()=>{u.paused||a.redraw(),s=p?u.requestVideoFrameCallback(c):setTimeout(c,40)};return c(),r.destroy=()=>{p?u.cancelVideoFrameCallback(s):clearTimeout(s),k()},r};var f={radius:{type:"number",default:.16,min:.05,max:.4,step:.01,desc:"말리는 반지름(높이 대비)"},angle:{type:"number",default:24,min:-60,max:60,step:2,desc:"넘기는 각도"},paper:{type:"color",default:"surface",desc:"종이 뒷면 색"}};b.default.media("page-curl",{params:f,slides:!0,still:!0,setup:h(f,`
float in_(vec2 p){ vec2 w=fwidth(p)+1e-5; vec2 e=smoothstep(-w,w,p)*smoothstep(-w,w,1.-p); return e.x*e.y; }
vec4 effect(vec2 uv){
  float P=u_progress; if(P<=0.) return vec4(src(uv).rgb,1.); if(P>=1.) return vec4(src2(uv).rgb,1.);
  vec2 as=vec2(u_res.x/u_res.y,1.), q=uv*as; float a=-radians(u_angle)*(1.-.75*P); vec2 d=vec2(cos(a),sin(a)); /* toward the lifted corner */
  float hi=max(max(0.,d.x*as.x),max(d.y,d.x*as.x+d.y)), lo=min(min(0.,d.x*as.x),min(d.y,d.x*as.x+d.y)); float R=u_radius*(.45+.55*smoothstep(0.,.35,P)); float e=P*P*(3.-2.*P); float f=mix(hi+.001,lo-R*1.1,e);
  float u=dot(q,d); vec3 next=src2(uv).rgb, cur=src(uv).rgb, c; float PI=3.14159265;
  /* the page underneath, darkened close to the roll */
  float gap=max(u-f-R*.55,0.); next*=1.-.50*exp(-gap/(R*.95)); c=u<f?cur:next;
  if(u>=f&&u<f+R){ float th=asin((u-f)/R); vec2 p=(q+d*(f+R*th-u))/as; float k=in_(p); vec3 s=src(p).rgb*(1.-.42*pow(sin(th),2.)); c=mix(next,s,k); }
  /* contact shadow of the turned-over sheet on the flat page */
  float ob=2.*f+PI*R-u; if(u<f){ vec2 sp=(q+d*(ob-u)*1.)/as; vec2 b=abs(sp-.5)-.5; float far=max(b.x*as.x,b.y); c*=1.-.40*exp(-max(far,0.)/(R*.38))*step(0.,far)*smoothstep(0.,.1,P); }
  float v=-1., th=0.; if(u<f) v=ob; else if(u<f+R){ th=PI-asin((u-f)/R); v=f+R*th; }
  if(v>-.5){ vec2 p=(q+d*(v-u))/as; float k=in_(p); if(k>0.){ vec3 g=src(clamp(p,0.,1.)).rgb; vec3 back=mix(u_paper,mix(u_paper,g,.55),.24); float lit; if(u<f) lit=.97-.10*exp(-(f-u)/(R*.7)); else { float s=(u-f)/R; lit=mix(.87,.50,pow(s,2.2))+.16*exp(-pow((s-.36)*5.,2.)); } back*=lit; back*=.985+.03*hash21(floor(gl_FragCoord.xy/u_dpr)); c=mix(c,back,k); } }
  return vec4(c,1.);
}`)});})();
