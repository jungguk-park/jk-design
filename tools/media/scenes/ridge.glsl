/* Baekdudaegan at first light: ink-wash ridges, mist pooling in the valleys, pines on the near spur */
float line(float x,int i){ float f=float(i), z=f/8.; float s=mix(2.6,1.15,z); float b=mix(.40,-.74,pow(z,.86)); float a=mix(.22,.62,z); float r=rg(vec2(x*s*.62+f*13.7,f*3.1),7); float g=fb(vec2(x*s*.35+f*5.3,f),3); float tilt=(i==8?.42*smoothstep(.1,1.7,x)-.16:i==7?-.30*smoothstep(-1.7,.6,x)+.2:i==4?.20*exp(-pow((x+.42)*1.5,2.)):0.); return b+a*(.62*r+.55*g-.52)+tilt; }
float pine(vec2 q,float s,float r){ /* one pine: q from its foot, height 1 */ if(q.y<0.||q.y>1.) return 0.; float t=q.y; float tier=fract(t*(7.+r*3.)); float w=(1.-t)*.24*(.62+.55*(1.-tier))+.012; w*=.8+.45*vn(vec2(q.y*26.+r*50.,sign(q.x)*3.+r*9.)); return smoothstep(.03,-.01,abs(q.x+.02*sin(t*5.+r*6.))-w); }
float trees(vec2 p,int i,float base,float size){ float m=0.; for(int k=0;k<3;k++){ float sz=size*(1.-.22*float(k)), c=sz*.36; float id=floor(p.x/c); for(int j=-1;j<=1;j++){ float n=id+float(j); float r=h2(vec2(n,float(k)*7.+float(i)*31.)); if(r<.18) continue; float x=(n+.5+(h2(vec2(n,3.+float(k)))-.5)*.8)*c; float hh=sz*(.55+.75*h2(vec2(n,9.+float(k)))); vec2 q=(p-vec2(x,line(x,i)-.02*size))/hh; m=max(m,pine(q,1.,r)); } } return m; }
vec3 render(vec2 uv,vec2 p){
  float gr=fb(p*3.,4); vec3 c=mix(vec3(.985,.80,.655),vec3(.70,.785,.79),smoothstep(-.1,.75,p.y+.12*(gr-.5))); c=mix(c,vec3(.44,.60,.65),smoothstep(.45,1.35,p.y));
  vec2 sp=p-vec2(.62,.53); float sd=length(sp); c+=vec3(.30,.17,.06)*exp(-sd*2.4); c=mix(c,vec3(1.,.93,.80),smoothstep(.121,.117,sd)*.93);
  float w=fb(vec2(p.x*1.1+2.,p.y*5.),6); c=mix(c,vec3(1.,.90,.81),smoothstep(.5,.8,w)*smoothstep(-.05,.5,p.y)*.55);
  for(int i=0;i<9;i++){ float z=float(i)/8.; float y=line(p.x,i); float fine=(.007+.012*z)*(fb(vec2(p.x*mix(60.,34.,z),float(i)*3.),4)-.5)*(i<6?1.6:.4); y+=fine; float aa=.0022; float m=smoothstep(y+aa,y-aa,p.y);
    float sz=i==8?.33:i==7?.155:i==6?.075:0.; if(sz>0.) m=max(m,trees(p,i,y,sz));
    float dp=y-p.y; vec3 far=vec3(.60,.715,.735), mid=vec3(.20,.375,.405), near=vec3(.028,.098,.104); vec3 ink=z<.55?mix(far,mid,z/.55):mix(mid,near,(z-.55)/.45);
    /* brush: ravines run down from the crest, east faces catch the sun */
    float e=.006; float sl=(line(p.x+e,i)-line(p.x-e,i))/(2.*e); float ds=line(p.x,i)-p.y, sm=(line(p.x-.16,i)+line(p.x-.08,i)+line(p.x,i)+line(p.x+.08,i)+line(p.x+.16,i))*.2-p.y+.02; vec2 rv=vec2(p.x*mix(6.,3.2,z)+float(i)*4.+.35*fb(p*7.,3),p.y*mix(4.,2.2,z)); rv=rt(.55*sin(float(i)*2.3))*rv; float rav=rg(rv,6); ink*=mix(1.,.72+.5*rav,mix(.45,.8,z)*exp(-max(ds,0.)*2.2)); ink+=vec3(.36,.18,.09)*smoothstep(.10,.0,dp)*clamp(-sl*.5+.3,0.,.8)*(1.-z)*.55; ink=mix(ink,ink*vec3(.9,1.06,.98),fb(p*9.,3));
    /* mist lifts from the foot of every layer */
    float mh=mix(.17,.42,z); float mist=smoothstep(.02,mh,sm+.24*(fb(vec2(p.x*1.7+float(i)*8.,p.y*3.6),6)-.42)); vec3 mc=mix(vec3(.965,.865,.79),vec3(.80,.865,.865),z); float k=i==8?.42:i==7?.85:.96; ink=mix(ink,mc,mist*k);
    c=mix(c,ink,m); }
  vec2 b=(p-vec2(-.62,.56))*vec2(1.,1.); for(int i=0;i<7;i++){ float f=float(i); vec2 q=b-vec2(.085*f+.03*h1(f),.035*sin(f*1.9)+.028*f); q/=.022*(.75+.5*h1(f+9.)); float k=abs(q.x); float wing=.55*sin(min(k,1.)*2.6)*(.6+.6*h1(f+3.))-.25*k; c=mix(c,vec3(.12,.2,.22),smoothstep(.16,.02,abs(q.y-wing)+.10*k)*step(k,1.)*.85); }
  c*=.985+.03*fb(uv*R/2.2,2); return c;
}
