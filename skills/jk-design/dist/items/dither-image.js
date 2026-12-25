(()=>{var T=Object.create;var f=Object.defineProperty;var w=Object.getOwnPropertyDescriptor;var R=Object.getOwnPropertyNames;var F=Object.getPrototypeOf,M=Object.prototype.hasOwnProperty;var d=(r,e)=>()=>{try{return e||r((e={exports:{}}).exports,e),e.exports}catch(o){throw e=0,o}};var O=(r,e,o,u)=>{if(e&&typeof e=="object"||typeof e=="function")for(let t of R(e))!M.call(r,t)&&t!==o&&f(r,t,{get:()=>e[t],enumerable:!(u=w(e,t))||u.enumerable});return r};var n=(r,e,o)=>(o=r!=null?T(F(r)):{},O(e||!r||!r.__esModule?f(o,"default",{value:r,enumerable:!0}):o,r));var v=d((q,m)=>{m.exports=window.Gyeol});var x=d((D,l)=>{l.exports=window.Gyeol.lib.gl});var E=n(v(),1);var A=n(v(),1),i=n(x(),1),h=`
vec3 toOk(vec3 c){ c=pow(max(c,0.),vec3(2.2)); vec3 l=pow(max(mat3(.4122,.2119,.0883,.5363,.6807,.2817,.0515,.1074,.6300)*c,0.),vec3(1./3.)); return mat3(.2105,1.9780,.0259,.7936,-2.4286,.7828,-.0041,.4506,-.8087)*l; }
vec3 fromOk(vec3 o){ vec3 l=mat3(1.,1.,1.,.3963,-.1056,-.0894,.2158,-.0639,-1.2915)*o; l=l*l*l; return pow(clamp(mat3(4.0767,-1.2684,-.0042,-3.3077,2.6098,-.7034,.2310,-.3413,1.7076)*l,0.,1.),vec3(1./2.2)); }
vec3 mixOk(vec3 a,vec3 b,float t){ return fromOk(mix(toOk(a),toOk(b),t)); }
`,b=`
float wipe(vec2 uv,float soft){ vec2 a=vec2(u_res.x/u_res.y,1.); return smoothstep(0.,soft,u_hover*(1.2+length(a))-distance(uv*a,u_ptr.xy*a)); }
`,k=(r,e,o)=>u=>{let t=(0,i.filter)(r,e,o)(u),a=u.sources[0],y=t.destroy;if(a.localName!=="video"||u.reduced)return t;let c,p="requestVideoFrameCallback"in a,s=()=>{a.paused||u.redraw(),c=p?a.requestVideoFrameCallback(s):setTimeout(s,40)};return s(),t.destroy=()=>{p?a.cancelVideoFrameCallback(c):clearTimeout(c),y()},t};var _={pixel:{type:"number",default:3,min:1,max:12,step:1,desc:"픽셀 크기(px)"},pattern:{type:"enum",default:"bayer",options:["bayer","noise","line"],desc:"무늬"},palette:{type:"enum",default:"duo",options:["duo","theme","source"],desc:"두 색, 테마 네 색, 사진 색"},ink:{type:"color",default:"fx-2",desc:"어두운 색(라이트)"},paper:{type:"color",default:"fx-bg",desc:"종이 색"},contrast:{type:"number",default:1.2,min:.6,max:2.4,step:.05,desc:"명암 대비"}};E.default.media("dither-image",{params:_,still:!0,setup:k(_,h+b+`
vec4 effect(vec2 uv){
  float s = max(1.,floor(u_pixel*u_dpr+.5)); vec2 q = floor(gl_FragCoord.xy/s), c = (q+.5)*s/u_res; vec3 o = clamp((src(c).rgb-.5)*u_contrast+.5,0.,1.); float l = luma(o);
  float th = u_pattern<.5 ? bayer8(q) : u_pattern<1.5 ? fract(52.9829189*fract(dot(q,vec2(.06711056,.00583715)))) : fract((q.x+q.y)/6.+.08)*.86+bayer8(q)*.14;
  vec3 r;
  if(u_palette<.5){ vec3 ink = u_ink*.62; r = u_dark>.5 ? mix(u_paper, mixOk(u_c4,u_c1,.35), step(th,l*.98)) : mix(ink, u_paper, step(th,pow(l,.9)*1.02)); }
  else if(u_palette<1.5){ vec3 a=mix(u_c2*.34,u_bg,u_dark*.8),b=u_c2,d=u_c3,e=u_dark>.5?u_c4:mix(u_c4,vec3(1.),.35); float k=floor(l*3.+th*.98); r = k<.5?a:k<1.5?b:k<2.5?d:e; }
  else { r = floor(o*3.+th)/3.; }
  /* reveal follows the same threshold, so pixels switch one by one */
  float w = wipe(c,.7); return vec4(w>=.999 ? src(uv).rgb : mix(r, src(c).rgb, step(th,w)*step(.001,w)), 1.);
}`)});})();
