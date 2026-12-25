uniform vec2 R; uniform float T; uniform int F; out vec4 O;
const float PI=3.14159265;
uint S_;
uint mixu(uint x){ x^=x>>16; x*=0x7feb352du; x^=x>>15; x*=0x846ca68bu; x^=x>>16; return x; }
void seed(uvec2 p, uint f){ S_=mixu(p.x+mixu(p.y+mixu(f+77u))); }
float rnd(){ S_+=0x9e3779b9u; return float(mixu(S_)>>8)/16777216.; }
float h1(float n){ return float(mixu(uint(int(floor(n))+100000))>>8)/16777216.; }
float h2(vec2 p){ ivec2 q=ivec2(floor(p))+50000; return float(mixu(uint(q.x)+mixu(uint(q.y)))>>8)/16777216.; }
float h3(vec3 p){ ivec3 q=ivec3(floor(p))+50000; return float(mixu(uint(q.x)+mixu(uint(q.y)+mixu(uint(q.z))))>>8)/16777216.; }
float vn(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float vn3(vec3 p){ vec3 i=floor(p),f=p-i; f=f*f*(3.-2.*f); vec2 e=vec2(0,1);
  return mix(mix(mix(h3(i),h3(i+e.yxx),f.x),mix(h3(i+e.xyx),h3(i+e.yyx),f.x),f.y),mix(mix(h3(i+e.xxy),h3(i+e.yxy),f.x),mix(h3(i+e.xyy),h3(i+e.yyy),f.x),f.y),f.z); }
const mat2 M2=mat2(1.6,1.2,-1.2,1.6);
float fb(vec2 p,int n){ float a=.5,s=0.,w=0.; for(int i=0;i<n;i++){ s+=a*vn(p); w+=a; p=M2*p+17.3; a*=.5; } return s/w; }
float rg(vec2 p,int n){ float a=.5,s=0.,w=0.,k=1.; for(int i=0;i<n;i++){ float v=1.-abs(vn(p)*2.-1.); v*=v; s+=a*v*k; w+=a; k=clamp(v*1.6,0.,1.); p=M2*p+9.1; a*=.5; } return s/w; }
mat2 rt(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
float smax(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return max(a,b)+h*h*k*.25; }
float smin(float a,float b,float k){ return -smax(-a,-b,k); }
vec3 cosDir(vec3 n){ float a=2.*PI*rnd(),z=rnd()*2.-1.,r=sqrt(max(0.,1.-z*z)); return normalize(n+vec3(r*cos(a),r*sin(a),z)*.999); }
vec3 look(vec3 ro,vec3 ta,vec2 p,float f){ vec3 w=normalize(ta-ro),u=normalize(cross(w,vec3(0,1,0))),v=cross(u,w); return normalize(p.x*u+p.y*v+f*w); }
/* soft shoulder film curve, then sRGB */
vec3 film(vec3 c){ c=max(c,0.); c=1.-exp(-c*(1.+.35*c)); c=mix(c,c*c*(3.-2.*c),.35); return pow(c,vec3(1./2.2)); }
