(()=>{var T=Object.create;var d=Object.defineProperty;var b=Object.getOwnPropertyDescriptor;var y=Object.getOwnPropertyNames;var w=Object.getPrototypeOf,R=Object.prototype.hasOwnProperty;var f=(r,e)=>()=>{try{return e||r((e={exports:{}}).exports,e),e.exports}catch(o){throw e=0,o}};var F=(r,e,o,a)=>{if(e&&typeof e=="object"||typeof e=="function")for(let t of y(e))!R.call(r,t)&&t!==o&&d(r,t,{get:()=>e[t],enumerable:!(a=b(e,t))||a.enumerable});return r};var c=(r,e,o)=>(o=r!=null?T(w(r)):{},F(e||!r||!r.__esModule?d(o,"default",{value:r,enumerable:!0}):o,r));var n=f((U,m)=>{m.exports=window.Gyeol});var x=f((L,l)=>{l.exports=window.Gyeol.lib.gl});var E=c(n(),1);var M=c(n(),1),i=c(x(),1);var h=(r,e,o)=>a=>{let t=(0,i.filter)(r,e,o)(a),u=a.sources[0],k=t.destroy;if(u.localName!=="video"||a.reduced)return t;let v,p="requestVideoFrameCallback"in u,s=()=>{u.paused||a.redraw(),v=p?u.requestVideoFrameCallback(s):setTimeout(s,40)};return s(),t.destroy=()=>{p?u.cancelVideoFrameCallback(v):clearTimeout(v),k()},t};var _={cell:{type:"number",default:7,min:3,max:30,step:1,desc:"망점 간격(px)"},angle:{type:"number",default:28,min:0,max:90,step:1,desc:"망점 각도"},ink:{type:"color",default:"fx-2",desc:"잉크 색"},paper:{type:"color",default:"fx-bg",desc:"종이 색. 잉크보다 어두우면 망점이 밝은 곳을 그린다"}};E.default.media("halftone",{params:_,still:!0,setup:h(_,`
vec4 effect(vec2 uv){
  vec2 px = uv*u_res/u_dpr; mat2 r = rot(radians(u_angle));
  vec2 g = r*px/u_cell, c = floor(g)+.5; vec2 cuv = (transpose(r)*c*u_cell)*u_dpr/u_res;
  float l = luma(src(clamp(cuv,0.,1.)).rgb);
  /* on dark paper the dots carry the light instead of the shade, so the picture never turns negative */
  float flip = step(luma(u_paper),luma(u_ink)); vec3 ink = mix(u_ink,vec3(1.),.45*flip); float rad = sqrt(mix(1.-clamp(l*1.05,0.,1.),l*l*1.1,flip))*.78;
  float d = length(g-c), aa = 1.2/(u_cell*u_dpr);
  vec3 dots = mix(u_paper, ink, 1.-smoothstep(rad-aa, rad+aa, d));
  float reveal = smoothstep(0.,.25, u_hover*1.6 - distance(uv*vec2(u_res.x/u_res.y,1.), u_ptr.xy*vec2(u_res.x/u_res.y,1.)));
  return vec4(mix(dots, src(uv).rgb, reveal), 1.);
}`)});})();
