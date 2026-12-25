/* pleated hanji rosettes, raking light */
const int N=8;
const vec4 RS[N]=vec4[N](vec4(-1.05,.30,.12,1.38),vec4(1.18,.62,-.12,1.06),vec4(.42,-.86,.44,.98),vec4(-2.35,-.95,.40,1.02),vec4(2.35,-.70,.12,1.16),vec4(-.35,1.42,-.30,.74),vec4(-2.75,1.05,-.08,.80),vec4(-.86,-1.42,.42,.52));
const float NP[N]=float[N](22.,18.,16.,20.,24.,14.,15.,11.);
float ros(vec3 p,int i){ vec4 s=RS[i]; vec3 q=p-s.xyz*vec3(1,1,1); q.xy=rt(float(i)*1.3)*q.xy; float r=length(q.xy); if(r>s.w+.25&&abs(q.z)<.4) return (r-s.w)*.9; float a=atan(q.y,q.x)/(2.*PI)*NP[i]; float t=abs(fract(a)-.5)*2.; float amp=PI*r/NP[i]*.62*smoothstep(.0,.35*s.w,r)+.004; float h=(t-.5)*2.*amp+.10*s.w*(1.-r/s.w)+.025*sin(q.x*2.+float(i)); float sc=s.w*(1.-.045*(1.-t)*(1.-t)*2.); float d=abs(q.z-h)*.62-.0055; d=max(d,(r-sc)*.8); float hub=length(vec3(q.xy,(q.z-.13*s.w)*2.2))-.115*s.w; return min(d,hub*.5); }
float map(vec3 p){ float d=p.z+.55; for(int i=0;i<N;i++) d=min(d,ros(p,i)); return d; }
Mat mat(vec3 p,vec3 n){ float d=p.z+.55,m=d; int id=-1; for(int i=0;i<N;i++){ float e=ros(p,i); if(e<m){ m=e; id=i; } } float fi=fb(p.xy*vec2(9.,60.)+p.z*30.,4)*.5+fb(p.xy*vec2(70.,8.),3)*.5; vec3 a; 
  if(id<0) a=vec3(.60,.52,.43); else if(id==0) a=vec3(.95,.90,.81); else if(id==1) a=vec3(.80,.235,.13); else if(id==2) a=vec3(.055,.285,.265); else if(id==3) a=vec3(.86,.545,.20); else if(id==4) a=vec3(.94,.88,.78); else if(id==5) a=vec3(.075,.33,.31); else if(id==6) a=vec3(.77,.27,.16); else a=vec3(.90,.66,.32);
  if(id>=0){ vec3 q=p-RS[id].xyz; q.xy=rt(float(id)*1.3)*q.xy; float r=length(q.xy)/RS[id].w; if(id==0||id==4) a=mix(a,vec3(.80,.36,.22),smoothstep(.915,.92,r)*step(r,1.)*(id==0?1.:0.)); if(id==4) a=mix(a,vec3(.10,.32,.30),smoothstep(.90,.905,r)); if(r<.125) a=mix(a,id==0?vec3(.86,.545,.20):vec3(.87,.82,.73),.95); }
  a*=.88+.22*fi; return Mat(a,0.,1.,id>=0?.24:0.); }
float gobo(vec3 p,vec3 l){ return 1.; }
vec3 env(vec3 d){ return mix(vec3(.30,.36,.42),vec3(.52,.50,.47),d.y*.5+.5)*1.15; }
vec3 render(vec2 uv,vec2 p){ SUN=normalize(vec3(-.74,.60,.70)); SUNC=vec3(1.,.85,.68)*2.7; SUNR=.05;
  vec3 ro=vec3(.0,-.9,7.4), ta=vec3(0,-.02,0.); vec3 rd=look(ro,ta,p,4.0); vec3 c=trace(ro,rd,14.,4); return film(c*1.12); }
