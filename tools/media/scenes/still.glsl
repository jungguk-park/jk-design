/* celadon jar, a bowl and persimmons in window light */
vec2 WC;
float ell(vec3 p,vec3 r){ float k=length(p/r); return k*(k-1.)/length(p/(r*r)); }
const float PR[13]=float[13](.335,.345,.40,.49,.60,.72,.83,.905,.92,.84,.60,.335,.30); /* maebyeong radius by height */
float prof(float y){ float t=clamp(y/2.2,0.,1.)*12.; int i=int(min(floor(t),11.)); float f=t-float(i); float a=PR[max(i-1,0)],b=PR[i],c=PR[i+1],d=PR[min(i+2,12)]; return .5*((2.*b)+(-a+c)*f+(2.*a-5.*b+4.*c-d)*f*f+(-a+3.*b-3.*c+d)*f*f*f); }
vec3 J=vec3(-.42,0,.1);
float jar(vec3 p){ p-=J; float r=length(p.xz); float d=(r-prof(p.y))*mix(.72,.34,smoothstep(1.3,1.75,p.y)); d=max(d,max(-p.y-.0,p.y-2.2)); float lip=length(vec2(r-.315,p.y-2.26))-.062; float neck=max(abs(r-.29)-.035,abs(p.y-2.2)-.08); d=smin(d,min(lip,neck),.07); return max(d,-max(r-.24,1.9-p.y)); }
float bowl(vec3 p){ p-=vec3(1.18,.0,-.62); float r=length(p.xz); vec2 q=vec2(r,p.y); float s=abs(length(q-vec2(0,.72))-.62)-.018; s=max(s,p.y-.50); s=smin(s,max(abs(r-.21)-.03,abs(p.y-.05)-.055),.03); return s*.9; }
float pers(vec3 p,vec3 c,float s,float a){ p=(p-c)/s; p.xz*=rt(a); float an=atan(p.z,p.x); float sq=1.+.035*cos(4.*an); vec3 q=p; q.xz/=sq; float d=ell(q,vec3(.36,.27,.36)); d+=.07*exp(-dot(p.xz,p.xz)*28.)*step(0.,p.y); return d*s*.55; }
float calyx(vec3 p,vec3 c,float s,float a){ p=(p-c)/s; p.xz*=rt(a); float r=length(p.xz),an=atan(p.z,p.x); float w=.19*(.62+.38*pow(abs(cos(2.*an)),.6)); float y=.245-.5*r*r-.05*exp(-r*r*28.)+.05*smoothstep(.1,.2,r); float d=max(abs(p.y-y)-.008,r-w); d=min(d,max(length(p.xz)-.022,abs(p.y-.27)-.05)); return d*s*.55; }
vec3 P1=vec3(1.0,.262,.36),P2=vec3(1.66,.25,.02),P3=vec3(1.20,.60,-.60);
float persA(vec3 p){ return min(min(pers(p,P1,1.,.3),pers(p,P2,.95,1.1)),pers(p,P3,.92,.7)); }
float calA(vec3 p){ return min(min(calyx(p,P1,1.,.3),calyx(p,P2,.95,1.1)),calyx(p,P3,.92,.7)); }
float map(vec3 p){ float d=min(p.y,2.3-p.z); vec3 b=abs(p-vec3(.35,1.3,-.1))-vec3(1.85,1.3,1.2); float o=max(b.x,max(b.y,b.z)); if(o>.15) return min(d,o); d=min(d,jar(p)); if(p.x>.3) d=min(d,min(bowl(p),min(persA(p),calA(p)))); return d; }
Mat mat(vec3 p,vec3 n){ float a=jar(p),b=bowl(p),c=persA(p),e=calA(p),t=p.y,w=2.3-p.z; float m=min(min(a,b),min(c,min(e,min(t,w))));
  if(m==a){ vec3 q=p-J; float an=atan(q.z,q.x)*.9; float g=fb(vec2(an*5.,q.y*4.),4); vec3 col=mix(vec3(.30,.47,.385),vec3(.44,.60,.50),g*.5+.35*smoothstep(.2,1.9,q.y)); col=mix(col,vec3(.62,.70,.58),smoothstep(2.27,2.33,q.y)*.6);
    /* white-slip cranes reduced to thin inlaid rings and a willow spray */
    float ring=smoothstep(.012,.006,abs(q.y-1.93))+smoothstep(.012,.006,abs(q.y-.30))+smoothstep(.009,.004,abs(q.y-.36)); float ph=an*1.3+2.0; float wl=0.; for(int i=0;i<7;i++){ float f=float(i); float cx=(f-3.)*.13; float yy=q.y; float x=ph-cx-.05*sin(yy*3.+f)*1.; float on=step(.62+.09*abs(f-3.)+.05*sin(f*4.),yy)*step(yy,1.72-.03*(f-3.)*(f-3.)); wl=max(wl,on*smoothstep(.009,.004,abs(x))); float lf=fract(yy*13.+f*.37)-.5; float side=mod(floor(yy*13.+f*.37),2.)*2.-1.; vec2 lq=vec2(x-side*(.024+.03*(.5+lf)),lf*.077); wl=max(wl,on*smoothstep(1.,.75,length(lq/vec2(.012,.03)))); }
    col=mix(col,vec3(.80,.83,.72),clamp(ring*.75+wl*.85,0.,1.)); return Mat(col,1.,.012,0.); }
  if(m==b) return Mat(mix(vec3(.80,.78,.72),vec3(.70,.66,.58),fb(p.xz*9.,3)*.6),.9,.05,0.);
  if(m==c){ float g=fb(p.xz*7.+p.y*5.,4); return Mat(mix(vec3(.86,.17,.012),vec3(.93,.29,.03),g),.75,.12,0.); }
  if(m==e) return Mat(mix(vec3(.17,.19,.07),vec3(.32,.28,.13),fb(p.xz*30.,2)),0.,1.,0.);
  if(m==t){ vec2 q=p.xz*vec2(1.,1.); float pl=q.y/.92+.33; float id=floor(pl); q.x+=id*7.3; float ed=min(fract(pl),1.-fract(pl))*.92; float gr=fb(vec2(q.x*.9+3.*fb(q*vec2(.35,2.),2),q.y*17.),5); float fine=fb(vec2(q.x*5.,q.y*130.),3); vec3 c1=mix(vec3(.20,.115,.062),vec3(.42,.265,.155),smoothstep(.25,.75,gr)); c1*=.8+.35*fine; c1*=.86+.2*h1(id+4.); c1*=smoothstep(0.,.010,ed)*.75+.25; return Mat(c1,.45,.35,0.); }
  float pl=fb(p.xy*2.2,5)*.6+fb(p.xy*26.,3)*.25; return Mat(mix(vec3(.60,.555,.49),vec3(.70,.66,.60),pl),0.,1.,0.); }
float nightK,leafT;
/* the window: four panes on a plane to the left, with leaves outside */
float gobo(vec3 p,vec3 l){ if(l.x>-.05) return 0.; float t=(-6.-p.x)/l.x; if(t<0.) return 0.; vec3 q=p+l*t; vec2 w=vec2(q.z-WC.x,q.y-WC.y); vec2 a=abs(w); if(a.x>2.1||a.y>1.95) return 0.; float bar=min(min(min(a.x,abs(a.x-1.05)),abs(w.y-.65)),abs(w.y+.65)); if(bar<.05) return 0.;
  vec2 v=w*1.15+vec2(4.); float s=0.; for(int k=0;k<2;k++){ vec2 g=v*(1.5+.5*float(k))+float(k)*3.7; g+=.10*vec2(sin(leafT+g.y*1.3),cos(leafT*2.+g.x)); vec2 id=floor(g); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 c=id+vec2(x,y); float r=h2(c+float(k)*31.); if(r>.62*smoothstep(-1.2,2.2,w.y+.7*w.x)) continue; vec2 d=g-c-.5-.5*(vec2(h2(c+3.),h2(c+9.))-.5); d=rt(r*31.+.12*sin(leafT+r*20.))*d; float e=abs(d.y)-.17*(1.-pow(abs(d.x)/.46,1.6)); if(abs(d.x)<.46&&e<0.) s=1.; } } return 1.-.93*s; }
vec3 SKYC; vec3 env(vec3 d){ return SKYC*(.55+.9*max(-d.x,0.)+.25*d.y); }
vec3 render(vec2 uv,vec2 p){
  leafT=0.; SUN=normalize(vec3(-1.,.44,-.62)); SUNC=vec3(1.,.70,.42)*5.6; SKYC=vec3(.31,.36,.42)*1.0; WC=vec2(-2.75,3.72); SUNR=.0085;
#ifdef LOOP
  /* one day passes the window; frame 0 is mid-morning and joins itself */
  float a=T*2.*PI; leafT=a; float ph=fract(T+.22); float day=smoothstep(.02,.14,ph)*smoothstep(.80,.66,ph); float k=clamp((ph-.02)/.78,0.,1.); float el=mix(.17,.60,sin(k*PI)); SUN=normalize(vec3(-1.,el,mix(-1.02,.06,k)));
  SUNC=mix(vec3(1.,.50,.22),vec3(1.,.80,.58),sin(k*PI))*4.5*day; SKYC=mix(vec3(.085,.14,.27),mix(vec3(.36,.36,.42),vec3(.32,.40,.50),sin(k*PI)),day)*.62;
  /* moon crosses the same window at night */
  float nk=fract(ph+.22); if(day<=0.){ float q=clamp((fract(ph+.2))/.22,0.,1.); SUN=normalize(vec3(-1.,.42,mix(-.62,-.48,q))); SUNC=vec3(.42,.58,.95)*.55*sin(q*PI); }
  WC=vec2(6.*SUN.z*1.+.10,6.*SUN.y+1.05); WC=mix(vec2(-3.4,3.4),WC,.72);
#endif
  vec3 ro=vec3(.30,2.05,-6.2), ta=vec3(.30,1.18,0.);
  vec3 rd=look(ro,ta,p*vec2(-1.,1.),3.45); vec2 le=vec2(rnd(),rnd()); float an=le.x*2.*PI; vec3 f=ro+rd*(6.15/dot(rd,normalize(ta-ro))); ro+=vec3(cos(an),sin(an),0.)*sqrt(le.y)*.035; rd=normalize(f-ro);
  vec3 c=trace(ro,rd,14.,4); c*=1.-.10*dot(p*.6,p*.6);
#ifdef LOOP
  return film(c*1.5);
#endif
  return film(c*1.42);
}
