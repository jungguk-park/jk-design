/* small SDF path tracer: directional sun with a real disc, open sky fill, diffuse + clear glaze.
   A scene provides: float map(vec3), Mat mat(vec3 p, vec3 n), vec3 env(vec3 d), float gobo(vec3 p, vec3 l), SUN, SUNC. */
struct Mat{ vec3 a; float gloss; float r; float trans; };
vec3 SUN,SUNC; float SUNR=.02;
float map(vec3 p); Mat mat(vec3 p,vec3 n); vec3 env(vec3 d); float gobo(vec3 p,vec3 l);
vec3 nor(vec3 p,float e){ vec2 k=vec2(1,-1); return normalize(k.xyy*map(p+k.xyy*e)+k.yyx*map(p+k.yyx*e)+k.yxy*map(p+k.yxy*e)+k.xxx*map(p+k.xxx*e)); }
float tracer(vec3 o,vec3 d,float tm,int n){ float t=0.; for(int i=0;i<n;i++){ float h=abs(map(o+d*t)); if(h<.0004+.0003*t) return t; t+=h; if(t>tm) return -1.; } return t; }
float vis(vec3 o,vec3 d,float tm){ float t=.0; for(int i=0;i<150;i++){ float h=map(o+d*t); if(h<.0003) return 0.; t+=max(h,.002); if(t>tm) return 1.; } return 0.; }
vec3 trace(vec3 o,vec3 d,float tm,int depth){ vec3 c=vec3(0),w=vec3(1); bool spec=true;
  for(int b=0;b<depth;b++){ float t=tracer(o,d,tm,b==0?420:170); if(t<0.){ c+=w*env(d); break; }
    vec3 p=o+d*t, n=nor(p,.0008+.0004*t); if(dot(n,d)>0.) n=-n; Mat m=mat(p,n);
    vec3 l=normalize(SUN+(vec3(rnd(),rnd(),rnd())-.5)*2.*SUNR);
    float f=m.gloss*(.04+.96*pow(1.-max(dot(n,-d),0.),5.));
    if(m.gloss>0.&&rnd()<f/(f+.5)*1.){ float pr=f/(f+.5); w*=f/pr; vec3 nn=normalize(n+m.r*(cosDir(n)-n)*rnd()); d=reflect(d,nn); if(dot(d,n)<0.) d=reflect(d,n); o=p+n*(.004+.0008*t); float gb=gobo(o,SUN); float s=max(dot(d,SUN),0.); if(gb>0.){ float k=mix(6000.,60.,sqrt(m.r)); c+=w*min(SUNC*gb*pow(s,k)*k*.04,vec3(8.))*(s>.8?vis(o,SUN,tm):0.); } continue; }
    else if(m.gloss>0.) w*=(1.-f)/(1.-f/(f+.5));
    float nl=dot(n,l); bool th=m.trans>0.&&rnd()<m.trans; vec3 ns=th?-n:n; vec3 a=th?m.a*m.a*1.15+m.a*.12:m.a; w*=a; o=p+ns*(.004+.0008*t); nl=dot(ns,l);
    if(nl>0.){ float g=gobo(o,l); if(g>0.) c+=w*SUNC*nl*g*vis(o,l,tm); }
    d=cosDir(ns); if(b>1){ float q=max(w.x,max(w.y,w.z)); if(rnd()>q) break; w/=q; } }
  return min(c,vec3(12.)); }
