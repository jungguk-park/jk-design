/* low sun over a dune field: one S-shaped crest leads the eye, two walkers give the scale */
const vec3 SUN=normalize(vec3(-.86,.25,.34));
float barchan(vec2 p,float H,float lw,float c){ float d=p.x-c; float w=H*(1.+d/lw), l=H-d*.6; return min(w,l); }
float crest(float z){ return 15.*sin(z*.052-.35)*smoothstep(-20.,40.,z)*(1.-.35*smoothstep(60.,120.,z))+2.2*sin(z*.13+1.)-2.; }
float field(vec2 p,float L,float A,float s){ p=rt(s)*p; float ph=p.y/L+1.15*fb(p*vec2(.35,.22)/L+s*7.,3); float i=floor(ph),t=ph-i; float a=A*(.35+.9*vn(vec2(i*3.7,p.x/L*.9)+s*5.)); float u=t/.74; float w=u*u*(1.35-.35*u); return a*(t<.74?w:max(0.,1.-(t-.74)/.26)); }
float H(vec2 p){
  float far=field(p+vec2(0,40),120.,26.,.32)*smoothstep(60.,190.,p.y);
  float mid=field(p,58.,7.5,-.5)*smoothstep(10.,80.,p.y)*.8;
  float hm=15.5*(.62+.38*sin(p.y*.024+.1))*smoothstep(-30.,18.,p.y)*(1.-.75*smoothstep(95.,190.,p.y));
  float m=barchan(p,hm,46.,crest(p.y));
  float h=smax(far+mid,m,1.1);
  float n=field(p+vec2(31,-9),24.,1.5,.9)*(1.-smoothstep(30.,70.,p.y));
  return smax(h,n,.8)+.25*fb(p*.12,2);
}
float walker(vec3 q){ float l=length(q.xz); float b=length(vec3(q.x,q.y-clamp(q.y,.25,1.3),q.z))-mix(.3,.16,clamp(q.y/1.4,0.,1.)); return min(b,length(q-vec3(0,1.62,0))-.15); }
vec3 W1,W2;
float obj(vec3 p){ return min(walker(p-W1),walker(p-W2)); }
bool march(vec3 ro,vec3 rd,float tm,out float t,out bool ob){ t=.05; ob=false; float pt=t; for(int i=0;i<420;i++){ vec3 p=ro+rd*t; float d=p.y-H(p.xz), o=obj(p); if(o<.02){ ob=true; return true; } if(d<.0006*t){ float a=pt,b=t; for(int k=0;k<7;k++){ float m=(a+b)*.5; vec3 q=ro+rd*m; if(q.y<H(q.xz)) b=m; else a=m; } t=b; return true; } if(t>tm||p.y>60.) return false; pt=t; t+=min(max(d*.42,.0012*t),o); } return t<tm; }
vec3 sky(vec3 d){ float y=max(d.y,0.); vec3 c=mix(vec3(1.,.66,.42),vec3(.56,.60,.62),smoothstep(0.,.22,y)); c=mix(c,vec3(.17,.31,.43),smoothstep(.1,.62,y)); float s=max(dot(d,SUN),0.); c+=vec3(1.,.5,.2)*(.5*pow(s,5.)+.35*pow(s,40.)); float cl=fb(vec2(d.x/(d.y+.12)*1.4+3.,3.2/(d.y+.12)),5); return c+vec3(.42,.25,.16)*smoothstep(.55,.82,cl)*smoothstep(.02,.12,y)*.8; }
vec3 render(vec2 uv,vec2 p){
  W1=vec3(0,0,47.); W1.x=crest(W1.z)-.25; W1.y=H(W1.xz)-.05; W2=vec3(0,0,44.4); W2.x=crest(W2.z)-.3; W2.y=H(W2.xz)-.05;
  vec3 ro=vec3(-13.,29.,-27.); vec3 rd=look(ro,vec3(3.,11.5,45.),p,1.75); float t; bool ob;
  bool hit=march(ro,rd,1600.,t,ob);
#ifdef DEPTH
  float z=hit?t:1600.; float d=(1./z-1./1600.)/(1./34.-1./1600.); return vec3(pow(clamp(d,0.,1.),.5));
#endif
  vec3 bg=sky(rd); if(!hit) return film(bg*.95);
  vec3 q=ro+rd*t; float e=max(.02,t*.0009); vec3 n;
  if(ob){ n=normalize(vec3(obj(q+vec3(.02,0,0)),obj(q+vec3(0,.02,0)),obj(q+vec3(0,0,.02)))-obj(q)); }
  else { n=normalize(vec3(H(q.xz-vec2(e,0))-H(q.xz+vec2(e,0)),2.*e,H(q.xz-vec2(0,e))-H(q.xz+vec2(0,e))));
    /* wind ripples, faded by pixel footprint; none on the slip face */
    float face=.75*smoothstep(.93,.84,n.y); vec2 w=q.xz+1.4*vec2(fb(q.xz*.35,3),fb(q.xz*.35+9.,3)); float ph=dot(w,vec2(.93,.36))*11.; float am=.34*(1.-face)*exp(-t*.013)*(.5+.8*vn(q.xz*.3)); n=normalize(n+vec3(.93,0,.36)*cos(ph+.6*sin(ph))*am);
    n=normalize(n+(vec3(h3(q*90.),h3(q*90.+7.),h3(q*90.+13.))-.5)*.22*exp(-t*.03)); }
  vec3 sd=normalize(SUN+(vec3(rnd(),rnd(),rnd())-.5)*.022); float st; bool so; float sh=1.; if(dot(n,SUN)>0.){ vec3 o=q+vec3(0,.03+.0012*t,0)+n*.03; if(march(o,sd,260.,st,so)) sh=0.; } else sh=0.;
  vec3 alb=ob?vec3(.05,.045,.05):mix(vec3(.70,.41,.215),vec3(.80,.53,.31),fb(q.xz*.09,3)); alb*=ob?1.:.93+.14*h3(q*70.);
  float dif=max(dot(n,SUN),0.); vec3 c=alb*(vec3(1.,.70,.42)*3.5*dif*sh + vec3(.22,.29,.44)*(.55+.45*n.y)+vec3(.55,.28,.14)*.42*max(dot(n,normalize(vec3(.8,.15,-.2))),0.));
  float gl=pow(max(dot(reflect(rd,n),SUN),0.),14.); c+=vec3(1.,.7,.45)*.22*gl*sh;
  float fog=1.-exp(-max(t-40.,0.)*.0021); vec3 fc=mix(vec3(.93,.63,.44),vec3(1.2,.72,.42),pow(max(dot(rd,SUN),0.),3.)); c=mix(c,fc,fog*.92);
  return film(c*1.02);
}
