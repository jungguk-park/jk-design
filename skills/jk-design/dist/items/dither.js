(()=>{var x=Object.create;var n=Object.defineProperty;var h=Object.getOwnPropertyDescriptor;var b=Object.getOwnPropertyNames;var y=Object.getPrototypeOf,w=Object.prototype.hasOwnProperty;var f=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(o){throw e=0,o}};var g=(t,e,o,c)=>{if(e&&typeof e=="object"||typeof e=="function")for(let r of b(e))!w.call(t,r)&&r!==o&&n(t,r,{get:()=>e[r],enumerable:!(c=h(e,r))||c.enumerable});return t};var u=(t,e,o)=>(o=t!=null?x(y(t)):{},g(e||!t||!t.__esModule?n(o,"default",{value:t,enumerable:!0}):o,t));var _=f((E,m)=>{m.exports=window.Gyeol});var a=f((F,p)=>{p.exports=window.Gyeol.lib.gl});var l=u(_(),1),d=u(a(),1);var s=u(a(),1),v=`
vec3 _lab(vec3 c){ c=pow(max(c,0.),vec3(2.2)); return pow(vec3(dot(c,vec3(.4122,.5363,.0515)),dot(c,vec3(.2119,.6807,.1074)),dot(c,vec3(.0883,.2817,.63))),vec3(1./3.)); }
vec3 okm(vec3 a, vec3 b, float t){ vec3 m=mix(_lab(a),_lab(b),clamp(t,0.,1.)); m*=m*m; return pow(max(vec3(dot(m,vec3(4.0767,-3.3077,.231)),dot(m,vec3(-1.2685,2.6098,-.3413)),dot(m,vec3(-.0042,-.7034,1.7076))),0.),vec3(1./2.2)); }
float vn(vec2 p){ vec2 i=floor(p), f=p-i; f*=f*f*(f*(f*6.-15.)+10.); return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y); }
float vf(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s/.9375; }
/* 1 where the effect may show fully, fading out on the left (or at the bottom when narrow) to leave room for text */
float quiet(vec2 uv,float k){ float e=u_res.x>u_res.y?smoothstep(.08,.84,uv.x):smoothstep(.08,.8,uv.y); return mix(1.,e,k); }
vec3 fine(vec3 c){ return c+(hash21(gl_FragCoord.xy)-.5)/200.; }
`;var i={speed:{type:"number",default:.6,min:0,max:3,step:.05,desc:"흐르는 속도 (0이면 정지)"},pattern:{type:"enum",default:"ridge",options:["ridge","cloud","wave"],desc:"ridge 능선, cloud 구름, wave 물결"},size:{type:"number",default:3,min:1,max:10,step:1,desc:"점 하나의 크기(px)"},mist:{type:"number",default:.7,min:0,max:1,step:.05,desc:"안개의 짙기"},height:{type:"number",default:.5,min:.1,max:1,step:.05,desc:"능선이 차지하는 높이"},sun:{type:"bool",default:!0,desc:"해 또는 달"},quiet:{type:"number",default:.6,min:0,max:1,step:.05,desc:"글자 자리를 비우는 정도 (넓으면 왼쪽, 좁으면 아래쪽)"}};l.default.fx("dither",{params:i,setup:(0,d.shader)(i,v+`
float crest(float x,float k){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*(1.-abs(snoise(vec2(x,k*7.3+float(i))))*1.35); x=x*2.03+1.7; a*=.46; } return s; }
vec4 effect(vec2 uv, vec2 p){
  float z=max(1.,floor(u_size*u_dpr+.5)); vec2 cell=floor(gl_FragCoord.xy/z);
  vec2 v=(cell+.5)*z/u_res, q=(v*2.-1.)*vec2(u_res.x/u_res.y,1.); float th=bayer8(cell), tone=0., sun=0., t=u_time;
  if(u_pattern<.5){
    bool wide=u_res.x>u_res.y; vec2 sc=vec2(u_res.x/u_res.y*.46,wide?.42:.06); /* upright: the sun sits on the ridge, below the text */ float sr=wide?.27:.24; float d=length(q-sc);
    sun=u_sun*smoothstep(sr,sr-.015,d)*(1.-.75*smoothstep(sc.y+.12,sc.y-.26,q.y)*u_mist); float free=1.;
    tone=.16*mix(.3,1.,quiet(v,u_quiet))*smoothstep(-.2,1.1,q.y)*(1.-u_sun*.8*smoothstep(1.3,.2,d));
    for(int i=0;i<6;i++){
      float k=float(i), far=k/5.;
      float y=mix(-1.02,-1.+u_height*1.6,pow(far,.8))+mix(.55,.32,far)*crest(q.x*mix(.42,.8,far)+k*13.7+t*.02*(1.3-far),k)*mix(.7,1.,u_height)+u_over*.05*exp(-4.*(q.x-u_ptr.x)*(q.x-u_ptr.x))*(1.-far);
      if(q.y<y){ float dep=(y-q.y); tone=mix(1.,.34,pow(far,.7)); tone*=mix(1.,exp(-dep*mix(2.6,5.5,far)),u_mist*mix(.8,1.,far));
        tone+=.18*(1.-far)*(crest(q.x*3.+q.y*2.4+k*5.,k+9.)-.55)*exp(-dep*2.); sun=0.; free=0.; break; }
    }
  } else if(u_pattern<1.5){
    vec2 w=q*.9+vec2(t*.05,0.); float a=fbm(w*.7), b=fbm(w*.8+a*.9+t*.02); tone=smoothstep(-.45,.75,b+.3*a)*.95*mix(1.,.6,u_mist*smoothstep(1.,-1.,q.y))*mix(.2,1.,quiet(v,u_quiet));
  } else {
    float e=(1.02-q.y)*.5, per=1./(e+.12); vec2 w=vec2(q.x*per*1.4,per*5.+t*.5);
    float s=sin(w.y+1.6*snoise(vec2(w.x*.5,w.y*.22-t*.1)))*.5+.5; tone=mix(.05,.85,pow(s,2.))*smoothstep(-.1,.7,e)+.1*e;
    vec2 sc=vec2(0.,.62); sun=u_sun*smoothstep(.2,.19,length(q-sc)); 
  }
  tone=clamp(tone,0.,1.);
  vec3 a=u_bg, b=mix(okm(u_bg,u_c1,.55),u_c2,u_dark), c=mix(okm(u_c1,u_c2,.35),u_c1,u_dark), d=mix(u_c2,u_c4,u_dark);
  float x=min(tone,mix(.999,.8,u_dark*step(u_pattern,.5)))*3., id=floor(x)+step(th,fract(x));
  vec3 o=id<.5?a:id<1.5?b:id<2.5?c:d;
  o=mix(o,u_c3,step(th,sun*.999));
  return vec4(o,1.);
}`)});})();
