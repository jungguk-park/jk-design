(()=>{var y=Object.create;var d=Object.defineProperty;var w=Object.getOwnPropertyDescriptor;var R=Object.getOwnPropertyNames;var F=Object.getPrototypeOf,O=Object.prototype.hasOwnProperty;var p=(r,e)=>()=>{try{return e||r((e={exports:{}}).exports,e),e.exports}catch(o){throw e=0,o}};var M=(r,e,o,u)=>{if(e&&typeof e=="object"||typeof e=="function")for(let t of R(e))!O.call(r,t)&&t!==o&&d(r,t,{get:()=>e[t],enumerable:!(u=w(e,t))||u.enumerable});return r};var c=(r,e,o)=>(o=r!=null?y(F(r)):{},M(e||!r||!r.__esModule?d(o,"default",{value:r,enumerable:!0}):o,r));var n=p((D,f)=>{f.exports=window.Gyeol});var x=p((X,l)=>{l.exports=window.Gyeol.lib.gl});var b=c(n(),1);var A=c(n(),1),i=c(x(),1),h=`
vec3 toOk(vec3 c){ c=pow(max(c,0.),vec3(2.2)); vec3 l=pow(max(mat3(.4122,.2119,.0883,.5363,.6807,.2817,.0515,.1074,.6300)*c,0.),vec3(1./3.)); return mat3(.2105,1.9780,.0259,.7936,-2.4286,.7828,-.0041,.4506,-.8087)*l; }
vec3 fromOk(vec3 o){ vec3 l=mat3(1.,1.,1.,.3963,-.1056,-.0894,.2158,-.0639,-1.2915)*o; l=l*l*l; return pow(clamp(mat3(4.0767,-1.2684,-.0042,-3.3077,2.6098,-.7034,.2310,-.3413,1.7076)*l,0.,1.),vec3(1./2.2)); }
vec3 mixOk(vec3 a,vec3 b,float t){ return fromOk(mix(toOk(a),toOk(b),t)); }
`,E=`
float wipe(vec2 uv,float soft){ vec2 a=vec2(u_res.x/u_res.y,1.); return smoothstep(0.,soft,u_hover*(1.2+length(a))-distance(uv*a,u_ptr.xy*a)); }
`,T=(r,e,o)=>u=>{let t=(0,i.filter)(r,e,o)(u),a=u.sources[0],k=t.destroy;if(a.localName!=="video"||u.reduced)return t;let v,m="requestVideoFrameCallback"in a,s=()=>{a.paused||u.redraw(),v=m?a.requestVideoFrameCallback(s):setTimeout(s,40)};return s(),t.destroy=()=>{m?a.cancelVideoFrameCallback(v):clearTimeout(v),k()},t};var _={shadow:{type:"color",default:"fx-2",desc:"어두운 쪽 색"},light:{type:"color",default:"fx-4",desc:"밝은 쪽 색"},contrast:{type:"number",default:1.15,min:.6,max:2,step:.05,desc:"명암 대비"},grain:{type:"number",default:.35,min:0,max:1,step:.05,desc:"인쇄 입자"},shift:{type:"number",default:0,min:-.4,max:.4,step:.02,desc:"두 색의 경계 위치"}};b.default.media("duotone",{params:_,still:!0,setup:T(_,h+E+`
vec4 effect(vec2 uv){
  vec3 o = src(uv).rgb; float l = clamp((pow(luma(o),.92)-.5)*u_contrast+.5+u_shift, 0., 1.);
  vec2 px = gl_FragCoord.xy/u_dpr; float g = hash21(floor(px*1.4))-.5 + .6*(hash21(floor(px*.7)+9.)-.5);
  l = clamp(l + g*u_grain*.26*(1.-abs(l*2.-1.)*.6), 0., 1.);
  vec3 deep = toOk(u_shadow); deep = vec3(min(deep.x*.42,.26), deep.yz*.62); vec3 mid = toOk(u_shadow); mid.x = min(mid.x,.62); vec3 hi = toOk(u_light); hi.x = max(hi.x,.86);
  vec3 c = fromOk(l<.42 ? mix(deep,mid,smoothstep(0.,1.,l/.42)) : mix(mid,hi,smoothstep(0.,1.,(l-.42)/.5)));
  /* the true colour soaks in through the paper grain */
  float n = fbm(uv*vec2(u_res.x/u_res.y,1.)*3.)*.10; float r = wipe(uv+n,.5);
  return vec4(mix(c, o, r), 1.);
}`)});})();
