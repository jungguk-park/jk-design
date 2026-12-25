(()=>{var k=Object.create;var d=Object.defineProperty;var w=Object.getOwnPropertyDescriptor;var E=Object.getOwnPropertyNames;var T=Object.getPrototypeOf,A=Object.prototype.hasOwnProperty;var l=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(o){throw e=0,o}};var R=(t,e,o,a)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of E(e))!A.call(t,r)&&r!==o&&d(t,r,{get:()=>e[r],enumerable:!(a=w(e,r))||a.enumerable});return t};var v=(t,e,o)=>(o=t!=null?k(T(t)):{},R(e||!t||!t.__esModule?d(o,"default",{value:t,enumerable:!0}):o,t));var n=l((B,m)=>{m.exports=window.Gyeol});var x=l((M,_)=>{_.exports=window.Gyeol.lib.gl});var b=v(n(),1);var F=v(n(),1),s=v(x(),1);var h=(t,e,o)=>a=>{let r=(0,s.filter)(t,e,o)(a),u=a.sources[0],y=r.destroy;if(u.localName!=="video"||a.reduced)return r;let i,f="requestVideoFrameCallback"in u,c=()=>{u.paused||a.redraw(),i=f?u.requestVideoFrameCallback(c):setTimeout(c,40)};return c(),r.destroy=()=>{f?u.cancelVideoFrameCallback(i):clearTimeout(i),y()},r};var p={mode:{type:"enum",default:"flow",options:["flow","melt","ripple","prism"],desc:"전환 방식"},strength:{type:"number",default:.6,min:.1,max:1.5,step:.05,desc:"일그러지는 정도"},angle:{type:"number",default:20,min:-180,max:180,step:5,desc:"움직이는 방향(flow, prism)"}};b.default.media("displace-slides",{params:p,slides:!0,still:!0,setup:h(p,`
vec3 A(vec2 p){ return src(p).rgb; } vec3 B(vec2 p){ return src2(p).rgb; }
vec4 effect(vec2 uv){
  float P=u_progress; if(P<=0.) return vec4(A(uv),1.); if(P>=1.) return vec4(B(uv),1.);
  vec2 as=vec2(u_res.x/u_res.y,1.), q=uv*as; float a=radians(u_angle); vec2 dir=vec2(cos(a),sin(a)); vec3 c;
  if(u_mode<.5){
    vec2 w=vec2(fbm(q*1.1+3.),fbm(q*1.1+11.)); float n=clamp(.5+.55*fbm(q*1.5+w*1.2),0.,1.); float t=smoothstep(0.,1.,clamp(P*1.7-n*.7,0.,1.)); vec2 d=(dir*(.35+n)+w*.9)*u_strength*.42; float k=t*(1.-t)*4.*.05*u_strength;
    vec2 pa=uv+d*t, pb=uv-d*(1.-t); vec3 x=vec3(A(pa+d*k).r,A(pa).g,A(pa-d*k).b), y=vec3(B(pb+d*k).r,B(pb).g,B(pb-d*k).b); c=mix(x,y,smoothstep(.25,.75,t)); c*=1.+.22*k*20.*(n-.5);
  } else if(u_mode<1.5){
    /* thick paint runs down; the picture above the lip stretches with it */
    float n=.55*snoise(vec2(q.x*2.3,1.))+.30*snoise(vec2(q.x*5.7,4.))+.15*snoise(vec2(q.x*13.,8.)); float e=P*P*(3.-2.*P); float run=1.+.42*u_strength; float y=1.+.06-e*(run+.10)+n*.30*u_strength*sin(P*3.14159)*(.4+.6*e); float d=uv.y-y; /* >0 new picture */
    float lip=.085*u_strength*sin(P*3.14159)+.0005; vec2 pa=uv; float near=exp(min(d,0.)*5.); pa.y+=near*(1.-y)*.55*u_strength; pa.x+=.012*snoise(vec2(q.x*4.,uv.y*2.))*near; vec3 x=A(pa); float r=clamp(-d/lip,0.,1.); float rl=1.-r; float nx=-dFdx(y)*u_res.x/u_res.x; x=mix(x,x*(1.-.38*rl*rl),step(d,0.)); x+=exp(-pow((r-.42)*5.5,2.))*.30*step(d,0.)*step(.001,lip-.0006);
    vec2 pb=uv+vec2(0.,.04*(1.-e)); vec3 z=B(pb); z*=1.-.42*exp(-max(d,0.)*16.)*sin(P*3.14159); float px=1.5/u_res.y; c=mix(x,z,smoothstep(-px,px,d));
  } else if(u_mode<2.5){
    vec2 o=(uv-.5)*as; float r=length(o), R=length(as)*.5; float f=(P*P*(3.-2.*P))*(R+.5)-.12; float x=r-f; float w=exp(-x*x*26.); float amp=.085*u_strength*sin(min(P*1.3,1.)*3.14159); float s=sin(x*34.); vec2 n=o/max(r,1e-4); vec2 d=n/as*s*w*amp; float t=smoothstep(.10,-.10,x);
    vec3 p1=vec3(A(uv+d*1.25).r,A(uv+d).g,A(uv+d*.75).b), p2=vec3(B(uv+d*1.25).r,B(uv+d).g,B(uv+d*.75).b); c=mix(p1,p2,t); float sl=cos(x*34.)*w; c+=pow(max(sl*dot(n,normalize(vec2(-.5,.85))),0.),3.)*.55*amp*11.; c*=1.-.22*max(-sl,0.)*amp*11.;
  } else {
    float s=dot((uv-.5)*as,dir)/length(as)+.5; float cnt=9.; float i=floor(s*cnt), f=fract(s*cnt); float t=clamp(P*1.9-(i/cnt)*.9,0.,1.); t=t*t*(3.-2.*t); float k=sin(t*3.14159)*u_strength; vec2 off=dir*(f-.5)*k*.34/as; vec2 cr=dir*k*.030/as; vec2 sh=dir*.22*u_strength/as;
    vec2 pa=uv-off+sh*t, pb=uv-off-sh*(1.-t); vec3 x=vec3(A(pa+cr).r,A(pa).g,A(pa-cr).b), y=vec3(B(pb+cr).r,B(pb).g,B(pb-cr).b); c=mix(x,y,smoothstep(.35,.65,t+(f-.5)*.4*k)); c*=1.+k*(.20*(f-.5)); c+=k*.22*smoothstep(.94,1.,f); c*=1.-k*.28*smoothstep(.06,0.,f);
  }
  return vec4(c,1.);
}`)});})();
