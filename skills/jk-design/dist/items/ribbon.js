(()=>{var h=Object.create;var n=Object.defineProperty;var x=Object.getOwnPropertyDescriptor;var b=Object.getOwnPropertyNames;var w=Object.getPrototypeOf,y=Object.prototype.hasOwnProperty;var m=(t,e)=>()=>{try{return e||t((e={exports:{}}).exports,e),e.exports}catch(o){throw e=0,o}};var g=(t,e,o,u)=>{if(e&&typeof e=="object"||typeof e=="function")for(let s of b(e))!y.call(t,s)&&s!==o&&n(t,s,{get:()=>e[s],enumerable:!(u=x(e,s))||u.enumerable});return t};var a=(t,e,o)=>(o=t!=null?h(w(t)):{},g(e||!t||!t.__esModule?n(o,"default",{value:t,enumerable:!0}):o,t));var v=m((F,f)=>{f.exports=window.Gyeol});var c=m((T,_)=>{_.exports=window.Gyeol.lib.gl});var d=a(v(),1),l=a(c(),1);var r=a(c(),1),p=`
vec3 _lab(vec3 c){ c=pow(max(c,0.),vec3(2.2)); return pow(vec3(dot(c,vec3(.4122,.5363,.0515)),dot(c,vec3(.2119,.6807,.1074)),dot(c,vec3(.0883,.2817,.63))),vec3(1./3.)); }
vec3 okm(vec3 a, vec3 b, float t){ vec3 m=mix(_lab(a),_lab(b),clamp(t,0.,1.)); m*=m*m; return pow(max(vec3(dot(m,vec3(4.0767,-3.3077,.231)),dot(m,vec3(-1.2685,2.6098,-.3413)),dot(m,vec3(-.0042,-.7034,1.7076))),0.),vec3(1./2.2)); }
float vn(vec2 p){ vec2 i=floor(p), f=p-i; f*=f*f*(f*(f*6.-15.)+10.); return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y); }
float vf(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s/.9375; }
/* 1 where the effect may show fully, fading out on the left (or at the bottom when narrow) to leave room for text */
float quiet(vec2 uv,float k){ float e=u_res.x>u_res.y?smoothstep(.08,.84,uv.x):smoothstep(.08,.8,uv.y); return mix(1.,e,k); }
vec3 fine(vec3 c){ return c+(hash21(gl_FragCoord.xy)-.5)/200.; }
`;var i={speed:{type:"number",default:.7,min:0,max:3,step:.05,desc:"흐르는 속도 (0이면 정지)"},count:{type:"number",default:3,min:1,max:5,step:1,desc:"띠의 수"},width:{type:"number",default:.34,min:.08,max:.8,step:.02,desc:"띠의 폭"},twist:{type:"number",default:1,min:0,max:3,step:.05,desc:"꼬임의 정도"},angle:{type:"number",default:-16,min:-60,max:60,step:1,desc:"흐르는 방향(도)"},y:{type:"number",default:.25,min:-1,max:1,step:.05,desc:"세로 위치 (위가 1)"}};d.default.fx("ribbon",{params:i,setup:(0,l.shader)(i,p+`
vec4 effect(vec2 uv, vec2 p){
  vec2 q=rot(radians(u_angle))*(p-vec2(0.,u_y)); float t=u_time*.22, px=2./u_res.y;
  vec3 c=u_bg; c=okm(c,u_c1,.10*smoothstep(1.4,0.,abs(q.y)));
  vec3 L=normalize(vec3(-.35+u_ptr.x*.2*u_over,.75,.7)), H=normalize(L+vec3(0.,0.,1.));
  int N=int(u_count+.5);
  for(int i=N-1;i>=0;i--){
    float k=float(i), s=q.x*(1.-.06*k), o=k*1.9;
    float C=.34*sin(s*.85+t+o)+.14*sin(s*1.9-t*1.3+o*2.)+(k-float(N-1)*.5)*.16;
    float dC=.289*cos(s*.85+t+o)+.266*cos(s*1.9-t*1.3+o*2.);
    float a=u_twist*(1.15*sin(s*.8-t*.9+o*1.3)+.75*sin(s*1.55+t*.6+o))+.35;
    float da=u_twist*(.92*cos(s*.8-t*.9+o*1.3)+1.16*cos(s*1.55+t*.6+o));
    float w=u_width*(1.-.14*k)*(1.+.25*sin(s*.6+o)), ca=cos(a), sa=sin(a), hw=w*abs(ca)+.004;
    float dy=q.y-C, v=clamp(dy/(w*(abs(ca)<.02?.02:ca)),-1.,1.);
    float sd=abs(dy+.07)-hw; c*=1.-mix(.16,.5,u_dark)*(1.-smoothstep(-.08,.2,sd));
    float slope=sqrt(1.+dC*dC), cov=smoothstep(px,-px,(abs(dy)-hw)/slope);
    if(cov<=0.) continue;
    vec3 n=vec3(dC*sa-v*w*da,-sa,ca); float back=step(n.z,0.); n=normalize(n*(1.-2.*back));
    float dif=clamp(dot(n,L)*.62+.38,0.,1.), sp=pow(max(dot(normalize(n.yz),normalize(H.yz)),0.),70.)*(.35+.65*pow(max(dot(n,H),0.),6.)), fr=pow(1.-n.z,3.);
    float g=v*.5+.5; if(back>.5) g=1.-g;
    vec3 front=okm(u_c1,okm(u_c2,u_c1,.25*(1.-u_dark)),smoothstep(.1,1.,g)), rear=okm(u_c3,u_c4,g*.7);
    vec3 m=mix(front,rear,back);
    float fib=v*62.; m*=1.+.05*sin(fib*3.14)*(1.-smoothstep(.4,1.4,fwidth(fib)));
    m=mix(okm(m,u_c2,.55)*mix(.8,.42,u_dark), mix(m,vec3(1.),mix(.28,.06,u_dark)), dif);
    m=mix(m,mix(vec3(1.),u_c4,.25),sp*mix(.5,.34,u_dark)+fr*.22);
    m=mix(m,vec3(1.),smoothstep(.965,1.,abs(v))*.28);
    c=mix(c,m,cov);
  }
  return vec4(fine(c),1.);
}`)});})();
