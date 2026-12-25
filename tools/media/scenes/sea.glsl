/* southern sea just after sunrise: long swell, islands dissolving in haze */
const vec3 SUN=normalize(vec3(.34,.115,1.));
float wave(vec2 p,int n){ float h=0.,a=1.,f=.085,w=0.,ang=.35; vec2 d; for(int i=0;i<n;i++){ d=vec2(sin(ang),cos(ang)); float x=dot(p,d)*f+float(i)*2.4+1.6*fb(p*f*.45+float(i)*3.,2); float s=.5+.5*sin(x*2.); s=1.-pow(1.-s,.62); h+=a*(1.-s); w+=a; p+=d*cos(x*2.)*a*.16/f; a*=.655; f*=1.46; ang=mod(float(i+1)*2.39996,2.9)-1.45; } return h/w; }
const float A=2.3;
float cloud(vec3 d){ vec2 q=d.xz/(d.y+.055)*.55; float c=fb(q*vec2(.55,1.5)+vec2(2.3,.8),6); float b=fb(q*vec2(1.6,4.)+5.,5); return smoothstep(.47,.80,c*.72+b*.33)*smoothstep(.0,.07,d.y); }
vec3 sky(vec3 d,bool cl){ d.y=abs(d.y); float y=d.y,s=max(dot(d,SUN),0.); vec3 c=mix(vec3(1.05,.70,.47),vec3(.60,.66,.68),smoothstep(0.,.17,y)); c=mix(c,vec3(.18,.37,.50),smoothstep(.06,.62,y)); c+=vec3(1.,.52,.22)*(.55*pow(s,8.)+.6*pow(s,90.)); c+=vec3(1.,.8,.55)*14.*smoothstep(.99972,.99985,s);
  if(cl){ float k=cloud(d); vec3 lit=mix(vec3(.38,.41,.48),vec3(1.25,.72,.48),clamp(.25+.9*pow(s,4.)+.3*(1.-y*3.),0.,1.)); float k2=cloud(normalize(d+(SUN-d)*.06)); c=mix(c,lit*(1.15-.5*k2),k*.82); } return c; }
vec3 render(vec2 uv,vec2 p){
  vec3 ro=vec3(0,5.2,0), rd=look(ro,vec3(0.,4.72,10.),p,1.75); vec3 c; float hz=rd.y;
  if(rd.y<-.0008){
    float t0=(ro.y-A)/-rd.y, t1=ro.y/-rd.y, t=t0, pt=t0; float st=(t1-t0)/90.;
    for(int i=0;i<90;i++){ vec3 q=ro+rd*t; if(q.y<A*wave(q.xz,9)) break; pt=t; t+=st; } for(int k=0;k<6;k++){ float m=(pt+t)*.5; vec3 q=ro+rd*m; if(q.y<A*wave(q.xz,9)) t=m; else pt=m; }
    vec3 q=ro+rd*t; float e=max(.012,t*.0011); int L=t<60.?17:t<220.?13:10; float h=wave(q.xz,L); vec3 n=normalize(vec3(A*(wave(q.xz-vec2(e,0),L)-wave(q.xz+vec2(e,0),L)),2.*e,A*(wave(q.xz-vec2(0,e),L)-wave(q.xz+vec2(0,e),L)))); n=normalize(mix(n,vec3(0,1,0),clamp(t/1500.,0.,.8)));
    float f=.02+.98*pow(1.-max(dot(n,-rd),0.),5.); f=min(f,.85); vec3 r=reflect(rd,n); vec3 ref=sky(normalize(vec3(r.x,abs(r.y)+.015,r.z)),true); ref=min(ref,vec3(3.)); vec3 nj=normalize(n+(vec3(rnd(),.5,rnd())-.5)*.10*vec3(1,0,1)); float sg=max(dot(reflect(rd,nj),SUN),0.); ref+=vec3(1.,.72,.42)*(26.*smoothstep(.9965,.9995,sg)+.8*pow(sg,24.));
    float th=smoothstep(.28,.85,h); vec3 body=mix(vec3(.006,.06,.075),vec3(.03,.23,.22),th*.8); body+=vec3(.04,.25,.21)*pow(th,3.)*(.5+.6*pow(max(dot(rd,SUN),0.),3.));
    c=mix(body,ref,f); float foam=smoothstep(.70,.86,h+.18*(fb(q.xz*1.3,4)-.5))*smoothstep(.42,.72,fb(q.xz*vec2(2.8,1.5),4)); c=mix(c,vec3(.86,.74,.66),foam*.55*exp(-t*.006));
    float fg=1.-exp(-t*.0017); c=mix(c,sky(normalize(vec3(rd.x,.012,rd.z)),false)*.93,fg*.9);
  } else { c=sky(rd,true);
    /* four layers of islands */
    float x=rd.x/rd.z; for(int i=0;i<4;i++){ float fi=float(i), k=mix(.85,.16,fi/3.); float ce=i==0?-.05:i==1?.33:i==2?-.42:-.66, wd=i==0?.5:i==1?.17:i==2?.2:.24, ht=i==0?.030:i==1?.044:i==2?.066:.092; float u=(x-ce)/wd; float e=max(0.,1.-u*u); float y=ht*pow(e,.9)*(.55+.34*fb(vec2(x*9.+fi*9.,fi),6)+.2*rg(vec2(x*5.+fi*9.,fi),4))+.003*fb(vec2(x*160.,fi),3)*step(.01,e)*(4.-k*4.);
      float m=smoothstep(y+.0012,y-.0012,rd.y)*step(.001,e); vec3 ic=mix(vec3(.05,.105,.115),sky(normalize(vec3(rd.x,.02,rd.z)),false)*.93,k*.9+.1*(1.-smoothstep(0.,.03,rd.y))); c=mix(c,ic,m); } }
  c*=1.-.07*dot(p*vec2(.6,.8),p*vec2(.6,.8)); return film(c*.95);
}
