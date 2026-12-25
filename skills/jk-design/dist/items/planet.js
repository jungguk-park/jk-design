(()=>{var M=Object.create;var z=Object.defineProperty;var Y=Object.getOwnPropertyDescriptor;var D=Object.getOwnPropertyNames;var E=Object.getPrototypeOf,G=Object.prototype.hasOwnProperty;var q=(o,a)=>()=>{try{return a||o((a={exports:{}}).exports,a),a.exports}catch(c){throw a=0,c}};var N=(o,a,c,r)=>{if(a&&typeof a=="object"||typeof a=="function")for(let i of D(a))!G.call(o,i)&&i!==c&&z(o,i,{get:()=>a[i],enumerable:!(r=Y(a,i))||r.enumerable});return o};var p=(o,a,c)=>(c=o!=null?M(E(o)):{},N(a||!o||!o.__esModule?z(c,"default",{value:o,enumerable:!0}):c,o));var x=q((T,L)=>{L.exports=window.Gyeol});var H=q((B,A)=>{A.exports=window.Gyeol.lib.gl});var P=p(x(),1),W=p(H(),1);var h={speed:{type:"number",default:1,min:0,max:5,step:.1,desc:"스스로 도는 속도"},body:{type:"enum",default:"rocky",options:["rocky","ocean","gas","moon","sun"],desc:"바위, 바다, 가스, 달, 태양"},ring:{type:"bool",default:!1,desc:"고리. 태양에는 없다. 고리가 들어가도록 몸은 작아진다"},zoom:{type:"number",default:1,min:.2,max:6,step:.05,desc:"크기. 1이면 자리 안에 다 들어온다"},x:{type:"number",default:0,min:-1.5,max:1.5,step:.05,desc:"가로 위치. 1이면 오른쪽 끝에 중심이 온다. 정사각형에 가깝거나 세로로 긴 자리에서는 옆 대신 위로 비켜나므로 글을 아래쪽에 둔다"},y:{type:"number",default:0,min:-2,max:2,step:.05,desc:"세로 위치. 1이면 위쪽 끝"},light:{type:"number",default:-52,min:-180,max:180,step:1,desc:"빛이 오는 방향(도). 0은 정면, -90은 왼쪽, 160이면 초승달처럼 가늘게 남는다"},turn:{type:"number",default:0,min:-720,max:720,step:1,desc:"보이는 면(도). 스크롤로 돌릴 때"},tilt:{type:"number",default:18,min:-90,max:90,step:1,desc:"축의 기울기(도)"},glow:{type:"number",default:1,min:0,max:2,step:.05,desc:"대기와 태양 빛무리의 세기"},seed:{type:"number",default:2,min:0,max:99,step:1,desc:"지형의 씨앗. 숫자마다 다른 천체"}};var y=p(x(),1);var K=(o,{yaw:a=0,pitch:c=0,lo:r=-.5,hi:i=.6,gain:m=.008,key:n=.25,onMove:b}={})=>{let e={yaw:a,pitch:c,toYaw:a,toPitch:c,v:0,held:!1,moved:0,idle:9},w=new AbortController,l={signal:w.signal},u=o.host;o.canvas.style.touchAction="pan-y",o.canvas.style.cursor="grab";let g=(t,s)=>{e.toYaw+=t,e.toPitch=y.default.clamp(e.toPitch+s,r,i),e.idle=0,y.default.reduced&&(e.yaw=e.toYaw,e.pitch=e.toPitch),b&&b(e),o.redraw()},v=0,f=0,d=null;u.addEventListener("pointerdown",t=>{t.button||(d=t.pointerId,v=t.clientX,f=t.clientY,e.moved=0,e.v=0,e.held=!0,o.canvas.style.cursor="grabbing")},l),addEventListener("pointermove",t=>{if(t.pointerId!==d)return;let s=t.clientX-v,_=t.clientY-f;v=t.clientX,f=t.clientY,e.moved+=Math.abs(s)+Math.abs(_),e.v=s*m*60,g(s*m,t.pointerType==="touch"?0:_*m*.6)},l);let k=t=>{t.pointerId===d&&(d=null,e.held=!1,e.idle=0,o.canvas.style.cursor="grab")};return addEventListener("pointerup",k,l),addEventListener("pointercancel",k,l),u.addEventListener("dragstart",t=>t.preventDefault(),l),u.addEventListener("keydown",t=>{let s={ArrowLeft:[-n,0],ArrowRight:[n,0],ArrowUp:[0,-n*.6],ArrowDown:[0,n*.6]}[t.key];!s||t.target!==u||(t.preventDefault(),g(...s))},l),e.step=t=>{t=Math.max(0,t),e.idle+=t,e.held||(e.toYaw+=e.v*t,e.v*=Math.exp(-t*3.2));let s=1-Math.exp(-t*12);e.yaw+=(e.toYaw-e.yaw)*s,e.pitch+=(e.toPitch-e.pitch)*s},e.dispose=()=>w.abort(),e};var R=`
uniform float u_yaw, u_pitch;
float H(ivec3 p){ uint h=uint(p.x)*73856093u^uint(p.y)*19349663u^uint(p.z)*83492791u; h^=h>>13; h*=1274126177u; h^=h>>16; h*=2654435769u; h^=h>>15; return float(h&65535u)/65535.; }
vec3 H3(ivec3 p){ return vec3(H(p),H(p+ivec3(71,0,13)),H(p+ivec3(0,37,91))); }
vec4 nz(vec3 x){ vec3 b=floor(x),w=x-b,u=w*w*w*(w*(w*6.-15.)+10.),du=30.*w*w*(w*(w-2.)+1.); ivec3 i=ivec3(b); ivec2 e=ivec2(0,1);
  float a=H(i),c=H(i+e.yxx),d=H(i+e.xyx),f=H(i+e.yyx),g=H(i+e.xxy),h=H(i+e.yxy),k=H(i+e.xyy),l=H(i+e.yyy);
  float k1=c-a,k2=d-a,k3=g-a,k4=a-c-d+f,k5=a-d-g+k,k6=a-c-g+h,k7=-a+c+d-f+g-h-k+l;
  return vec4(2.*(a+k1*u.x+k2*u.y+k3*u.z+k4*u.x*u.y+k5*u.y*u.z+k6*u.z*u.x+k7*u.x*u.y*u.z)-1., 2.*du*vec3(k1+k4*u.y+k6*u.z+k7*u.y*u.z,k2+k5*u.z+k4*u.x+k7*u.z*u.x,k3+k6*u.x+k5*u.y+k7*u.x*u.y)); }
const mat3 TW=mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64);
/* value and slope; the slope damps later octaves, which leaves smooth plains between rough highlands */
vec4 land(vec3 x,int n,float wear){ float a=.5,v=0.; vec3 d=vec3(0.); mat3 m=mat3(1.); for(int i=0;i<n;i++){ vec4 q=nz(x); vec3 g=m*q.yzw; float k=a/(1.+wear*dot(d,d)); v+=k*q.x; d+=k*g; x=TW*x*2.03+7.1; m=2.03*m*transpose(TW); a*=.5; } return vec4(v,d); }
float fb(vec3 x,int n){ float a=.5,v=0.; for(int i=0;i<n;i++){ v+=a*nz(x).x; x=TW*x*2.03+3.7; a*=.5; } return v; }
/* bowl, raised rim, thin blanket of thrown-out dust */
vec4 craters(vec3 s,float f,float most,float sd){ vec3 p=s*f+sd,b=floor(p-.5); float v=0.; vec3 g=vec3(0.); for(int i=0;i<8;i++){ ivec3 c=ivec3(b)+ivec3(i&1,(i>>1)&1,(i>>2)&1); vec3 r=H3(c); if(r.x>most) continue; vec3 o=p-(vec3(c)+.5+(r-.5)*.5*vec3(0.,1.,1.)); float R=mix(.13,.38,pow(fract(r.x*7.3+r.y),2.5)),l=length(o)+1e-4,q=l/R; if(q>2.) continue;
    float in1=max(1.-q*q,0.),rim=.42*exp(-pow((q-1.)/.24,2.)),fl=smoothstep(2.,1.4,q); v+=R*(-in1*in1+rim)*fl; g+=(4.*q*in1-rim*2.*(q-1.)/.0576)*fl*o/l*f; } return vec4(v,g); }
vec3 lin(vec3 c){ return pow(c,vec3(2.2)); }
float lum(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); }
float bandsOf(float r){ float d=.55+.3*nz(vec3(r*9.,3.,u_seed)).x+.22*nz(vec3(r*31.,1.,u_seed)).x+.1*nz(vec3(r*83.,2.,u_seed)).x; d*=smoothstep(1.28,1.42,r)*smoothstep(2.3,2.22,r); d*=1.-.93*smoothstep(.05,.03,abs(r-1.93)); d*=mix(.45,1.,smoothstep(1.45,1.6,r)); return clamp(d*1.15,0.,1.); }
vec4 pre(vec3 c,float a){ return vec4(c*a,a); }
vec4 over(vec4 f,vec4 b){ return f+b*(1.-f.a); }
vec4 effect(vec2 uv, vec2 p){
  float asp=u_res.x/u_res.y, tall=smoothstep(1.25,1.,asp); vec2 off=mix(vec2(u_x*asp,u_y),vec2(0.,abs(u_x)*.85+u_y),tall);
  bool sun=u_body>3.5; float S=u_zoom*(u_ring>.5?.44:sun?.52:.7)*min(1.,asp*(u_ring>.5?1.02:1.12)), W=2./(u_res.y*S);
  vec2 q=(p-off)/S; float D=6., F=sqrt(D*D-1.); vec3 ro=vec3(0.,0.,D), rd=normalize(vec3(q,-F)); float tc=-dot(ro,rd), b=length(ro+rd*tc);
  float az=radians(u_light); vec3 L=normalize(vec3(sin(az)*.94,.34,cos(az)*.94));
  /* world to body: lean, nod, spin */
  float ti=radians(u_tilt), no=.3+u_pitch, sp=radians(u_turn)+u_yaw+u_time*.05; mat3 M=mat3(cos(sp),0.,sin(sp),0.,1.,0.,-sin(sp),0.,cos(sp))*mat3(1.,0.,0.,0.,cos(no),-sin(no),0.,sin(no),cos(no))*mat3(cos(ti),-sin(ti),0.,sin(ti),cos(ti),0.,0.,0.,1.);
  vec3 A=transpose(M)*vec3(0.,1.,0.), c1=lin(u_c1), c2=lin(u_c2), c3=lin(u_c3), c4=lin(u_c4), sd=vec3(u_seed*3.7,u_seed*1.3,-u_seed*2.1);
  int oc=int(clamp(log2(S*u_res.y)-3.,4.,8.)); float cover=smoothstep(W*1.1,-W*1.1,b-1.); vec4 o=vec4(0.);
  vec3 air=u_body<.5?mix(c3,c4,.45):u_body<1.5?mix(c1,vec3(.55,.8,1.),.45):mix(c4,c3,.3); float thick=u_body<.5?.35:u_body<1.5?1.:u_body<2.5?.5:0.;
  if(sun){
    vec3 hot=mix(c4,vec3(1.,.97,.86),.45), deep=c3; float r=length(q), an=atan(q.y,q.x);
    vec3 dir=vec3(q/max(r,1e-3),0.); float far=max(b-1.,0.);
    float ray=fb(dir*2.1+vec3(0.,0.,u_time*.05-far*.5)+sd,4)*.9+fb(dir*7.+vec3(0.,0.,u_time*.07-far*1.1)+sd,3)*.6;
    float cor=exp(-far*2.9)*(.62+ray*.75)+exp(-far*15.)*.75; cor*=u_glow*smoothstep(2.6,.6,far); cor=max(cor,0.);
    vec3 cc=mix(deep*1.15,hot,clamp(exp(-far*7.)*1.05,0.,1.)); o=pre(cc,clamp(cor*mix(.8,.95,u_dark),0.,1.));
    if(b<1.+W*2.){ vec3 n=normalize(ro+rd*(tc-sqrt(max(1.-b*b,0.)))), s=M*n; float mu=max(n.z,0.), t=u_time*.12;
      vec3 w=s*3.1+sd; float a=fb(w*1.5+vec3(0.,t*.4,0.),5), c=fb(w*3.1+a*2.2+vec3(t*.3),6); float g=1.-abs(fb(s*30.+c*2.5+t,3))*1.7; float v=smoothstep(-.8,.8,c*.7+a*.5);
      float spot=smoothstep(.3,.46,fb(s*2.3+sd*2.,4))*smoothstep(.75,.4,abs(s.y));
      vec3 k=mix(mix(deep,c4,.1),mix(deep,c4,.62)*1.1,smoothstep(.05,.95,v)); k=mix(k,hot*1.25,smoothstep(.7,1.15,v*.95+g*.2)*.7); k*=.8+.3*g; k*=1.-spot*.72; k*=mix(vec3(.8,.5,.34),vec3(1.12),smoothstep(0.,.8,mu)); k+=mix(deep,c4,.3)*pow(1.-mu,4.)*.5;
      o=over(pre(k,cover),o); }
  } else {
    float up=dot(rd,A), rt=-dot(ro,A)/up; vec3 P=ro+rd*rt; float rr=length(P), rw=fwidth(rr); vec4 rg=vec4(0.);
    if(u_ring>.5&&rr<2.35&&rr>1.2&&rt>0.){ float d=mix(bandsOf(rr),.55,smoothstep(.01,.06,rw)*.7), tl=dot(P,L); float sh=tl<0.?smoothstep(.95,1.06,length(P-L*tl)):1.; vec3 k=mix(c4,vec3(lum(c4)),.35)*mix(.55,1.05,d)*mix(vec3(1.),c3/max(lum(c3),.05)*.35+.65,smoothstep(1.9,1.4,rr)*.5); rg=pre(k*(.1+.95*sh),d*.94); }
    /* thin air past the edge, only on the lit side */
    vec3 e=normalize(ro+rd*tc); float halo=thick*u_glow*exp(-max(b-1.,0.)/(.022+.03*thick))*smoothstep(-.35,.75,dot(e,L)); o=pre(air*1.1,halo*mix(.55,.75,u_dark));
    bool front=rt<=tc&&rt>0.; if(!front) o=over(o,rg);
    if(b<1.+W*2.){ vec3 n=normalize(ro+rd*(tc-sqrt(max(1.-b*b,0.)))), s=M*n, col; vec4 h=vec4(0.); float bump=0., wet=0., wrap=.04, cloud=0.;
      if(u_body<.5){ /* rock and dust */
        vec4 a=land(s*1.55+sd,oc,.35); vec4 k=craters(s,5.,.34,u_seed*5.)+craters(s,12.,.3,u_seed*9.)*.55; float dust=fb(s*3.1+a.x*1.4+sd.zxy,5); h=a+vec4(k.x*.3,k.yzw*.16); bump=.34;
        float v=a.x*.9+dust*.5; vec3 mid=mix(c3,c4,.3); col=mix(mix(c3,c2,.45)*.3,mid*.62,smoothstep(-.42,-.02,v)); col=mix(col,mix(mid,c4,.55),smoothstep(-.02,.52,v)); col*=1.+k.x*.7; float ice=smoothstep(.83,.9,abs(s.y)+a.x*.13+dust*.05); col=mix(col,mix(vec3(.9),c4,.12),ice*.9); }
      else if(u_body<1.5){ /* sea, shelves, land, weather */
        vec4 a=land(s*1.35+sd,oc,.22); float v=a.x-.04; float dry=fb(s*2.2+sd.yzx,4); float isl=smoothstep(-.008,.008,v); vec3 sea=mix(mix(c2,vec3(.01,.05,.12),.5)*.5,mix(c2,c1,.55),smoothstep(-.3,.0,v)); vec3 gr=mix(c1*.42+c4*.05,mix(c4,c3,.22)*.72,smoothstep(-.22,.3,dry+v*.5-(1.-abs(s.y))*.02)); gr*=.72+.9*clamp(v,0.,.5); col=mix(sea,gr,isl); h=a*isl; bump=.3; wet=1.-isl;
        float ice=smoothstep(.8,.88,abs(s.y)+dry*.1+a.x*.06); col=mix(col,vec3(.86,.92,.95),ice); wet*=1.-ice;
        vec3 w=s*vec3(1.6,2.7,1.6)+sd+vec3(u_time*.012,0.,0.); float f1=fb(w,4); w+=vec3(f1,-f1*.5,f1*.7)*1.35; float f2=fb(w*1.5,min(oc,7)); cloud=smoothstep(.02,.44,f2+.16*f1); wrap=.1; }
      else if(u_body<2.5){ /* belts sheared by jets */
        float lat=s.y; vec3 w=vec3(s.x,0.,s.z); float tw=fb(vec3(s.x*2.,lat*9.,s.z*2.)+sd+vec3(u_time*.02,0.,0.),5), t2=fb(vec3(s.x*4.6,lat*21.,s.z*4.6)+tw*2.4+sd.zxy,min(oc,6));
        vec3 sc=normalize(vec3(.62,-.36,.7)); vec3 dv=s-sc; float el=length(dv*vec3(1.,2.1,1.)); float spot=smoothstep(.3,.2,el); lat+=tw*.045+t2*.02+(1.-smoothstep(.2,.52,el))*.05*sign(s.y-sc.y);
        float B=nz(vec3(lat*6.3,u_seed,4.)).x*.62+nz(vec3(lat*15.,u_seed,9.)).x*.38+t2*.28; vec3 pale=mix(c4,vec3(1.),.22)*.92, rust=mix(c3,c4,.25)*.62; col=mix(rust,pale,smoothstep(-.36,.3,B)); col=mix(col,mix(c2,c1,.4)*.6,smoothstep(-.2,-.62,B)*.75); col=mix(col,mix(c1,c2,.55)*.6,smoothstep(.62,.95,abs(s.y))*.6);
        float eye=fb(vec3(el*17.-u_time*.03,atan(dv.y*2.1,dv.x*.75-dv.z*.6)*1.2,1.)+tw,3); col=mix(col,mix(c3*.8,c4,.18+eye*.5),spot*.88); col*=.94+t2*.24; wrap=.16; }
      else { /* airless: seas of old lava under craters of every size */
        vec4 a=land(s*2.3+sd,oc,.1); float sea=smoothstep(.02,.3,fb(s*1.05+sd.yzx,4)+.06); vec4 k=craters(s,3.4,.42,u_seed*3.)*mix(1.,.5,sea)+(craters(s,8.,.5,u_seed*7.)*.62+craters(s,18.,.55,u_seed*11.)*.34)*mix(1.,.4,sea); if(oc>6) k+=craters(s,41.,.6,u_seed*13.)*.17*mix(1.,.5,sea);
        vec3 g=mix(vec3(lum(c4)),c4,.24); col=g*mix(.74,.27,sea)*(1.+a.x*.3+k.x*1.1); h=vec4(a.x,a.yzw*.3+k.yzw*.19); bump=.4; }
      vec3 g=transpose(M)*(h.yzw-s*dot(h.yzw,s)), N=normalize(n-g*bump); float raw=dot(n,L), nl=dot(N,L), V=dot(n,-rd);
      float day=smoothstep(-wrap,wrap+.02,raw), li=max((nl+wrap)/(1.+wrap),0.)*day; if(u_body>2.5) li=pow(li,.72);
      if(u_ring>.5){ float rl=dot(L,A), t=-dot(n,A)/rl; if(t>0.) li*=1.-.8*bandsOf(length(n+L*t)); }
      vec3 night=mix(col,air,.35)*mix(vec3(.13)+lin(u_bg)*.1,vec3(.012),u_dark)+mix(vec3(0.),lin(u_c2)*.018,u_dark); vec3 lit=col*li*1.6;
      if(wet>0.){ vec3 hv=normalize(L-rd); float hh=max(dot(n,hv),0.); lit+=wet*(1.-cloud)*vec3(1.,.95,.86)*(pow(hh,260.)*1.5+pow(hh,34.)*.2)*day; }
      if(cloud>0.){ lit=mix(lit*(1.-cloud*.25),vec3(1.35)*max(raw+.08,0.)*(.72+.28*cloud),cloud*.93); night+=cloud*.004; }
      /* light bends red just before night, and scatters along the limb */
      lit*=mix(vec3(1.),vec3(1.18,.84,.66),thick*smoothstep(.34,.0,raw)*.7); float fr=pow(1.-max(V,0.),2.6); lit+=air*fr*thick*u_glow*1.05*smoothstep(-.18,.6,raw);
      o=over(pre(lit+night,cover),o); }
    if(front) o=over(rg,o);
  }
  vec3 x=max(o.rgb/max(o.a,1e-4),0.); x=x*(1.+x*.12)/(1.+x*.32); x=pow(x,vec3(1./2.2)); return vec4(x+(hash21(gl_FragCoord.xy)-.5)/200.,clamp(o.a,0.,1.));
}`;P.default.fx("planet",{params:h,maxPixels:21e5,setup:o=>{let a=K(o,{lo:-.7,hi:.7,gain:.006}),c=(0,W.shader)(h,R,{frame(r){r.set("u_yaw",a.yaw+(o.pointer.x-.5)*.25),r.set("u_pitch",a.pitch+(o.pointer.y-.5)*.12)}})(o);return{...c,frame(r,i){a.step(i),c.frame(r)},destroy(){a.dispose(),c.destroy()}}}});})();
