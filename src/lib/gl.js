/* Minimal WebGL2 full-screen pass. Used by every 2D shader and by media filters. */
const VS = `#version 300 es
in vec2 p; out vec2 v_uv; void main(){ v_uv = p*.5+.5; gl_Position = vec4(p,0.,1.); }`;

/* shared GLSL: hash-free of sin(), simplex noise, fbm, palette by the four theme colours */
export const GLSL = `
float hash21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 hash22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
vec3 _perm(vec3 x){ return mod(((x*34.)+1.)*x,289.); }
float snoise(vec2 v){ const vec4 C=vec4(.211324865405187,.366025403784439,-.577350269189626,.024390243902439);
  vec2 i=floor(v+dot(v,C.yy)), x0=v-i+dot(i,C.xx), i1=(x0.x>x0.y)?vec2(1.,0.):vec2(0.,1.); vec4 x12=x0.xyxy+C.xxzz; x12.xy-=i1; i=mod(i,289.);
  vec3 p=_perm(_perm(i.y+vec3(0.,i1.y,1.))+i.x+vec3(0.,i1.x,1.)), m=max(.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.); m*=m; m*=m;
  vec3 x=2.*fract(p*C.www)-1., h=abs(x)-.5, a0=x-floor(x+.5); m*=1.79284291400159-.85373472095314*(a0*a0+h*h);
  vec3 g; g.x=a0.x*x0.x+h.x*x0.y; g.yz=a0.yz*x12.xz+h.yz*x12.yw; return 130.*dot(m,g); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*snoise(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
float bayer8(vec2 p){ ivec2 q=ivec2(mod(p,8.)); int x=q.x, y=q.y, r=0; for(int i=0;i<3;i++){ int b=2-i; int xb=(x>>i)&1, yb=(y>>i)&1; r|=((xb^yb)<<(2*b+1))|(yb<<(2*b)); } return (float(r)+.5)/64.; }
`;

const compile = (gl, type, src) => {
  const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('GLSL: ' + gl.getShaderInfoLog(s) + '\n' + src.split('\n').map((l, i) => i + 1 + ': ' + l).join('\n'));
  return s;
};
/* pass(gl, frag) -> { set(name, value), draw(target?) } ; value: number, array(2-4), {tex, unit} */
export const pass = (gl, frag) => {
  const pr = gl.createProgram();
  gl.attachShader(pr, compile(gl, gl.VERTEX_SHADER, VS)); gl.attachShader(pr, compile(gl, gl.FRAGMENT_SHADER, frag));
  gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('GLSL link: ' + gl.getProgramInfoLog(pr));
  const buf = gl.createBuffer(); const loc = {};
  gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  return {
    program: pr,
    set(n, v) {
      gl.useProgram(pr);
      const l = n in loc ? loc[n] : (loc[n] = gl.getUniformLocation(pr, n)); if (!l) return;
      if (v && v.unit !== undefined) { gl.activeTexture(gl.TEXTURE0 + v.unit); gl.bindTexture(gl.TEXTURE_2D, v.tex || null); gl.uniform1i(l, v.unit); }
      else if (Array.isArray(v) || ArrayBuffer.isView(v)) gl['uniform' + v.length + 'fv'](l, v); else gl.uniform1f(l, +v);
    },
    draw(fbo = null) { gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); },
  };
};
export const context = (canvas, o) => {
  const gl = canvas.getContext('webgl2', Object.assign({ alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }, o));
  if (!gl) throw Object.assign(new Error('WebGL2 is not available'), { name: 'NoWebGL' });
  return gl;
};
export const texture = (gl, src) => {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  if (src) upload(gl, t, src);
  return t;
};
export const upload = (gl, t, src) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); };

const uniName = (k) => 'u_' + k.replace(/-/g, '_');
const decl = (params) => Object.keys(params || {}).filter((k) => params[k].type !== 'string').map((k) => `uniform ${params[k].type === 'color' ? 'vec3' : 'float'} ${uniName(k)};`).join('\n');
const enumIndex = (p, v) => Math.max(0, (p.options || []).indexOf(v));
export const setParams = (ps, params, ctx) => { for (const k in params) { const p = params[k], v = ctx.params[k]; if (p.type === 'string') continue; ps.set(uniName(k), p.type === 'color' ? ctx.color(v).slice(0, 3) : p.type === 'enum' ? enumIndex(p, v) : p.type === 'bool' ? (v ? 1 : 0) : v); } };

/* Header available to every shader body. Write: vec4 effect(vec2 uv, vec2 p) -> premultiplied not needed.
   uv: 0..1 (y up). p: centred, aspect-correct, height = 2. */
const HEAD = `#version 300 es
precision highp float; precision highp int;
in vec2 v_uv; out vec4 o_color;
uniform vec2 u_res; uniform float u_time; uniform float u_dpr; uniform vec4 u_ptr; uniform float u_over;
uniform vec3 u_c1, u_c2, u_c3, u_c4, u_bg; uniform float u_dark;
`;
/* shader(params, body, { frame }): setup function for G.fx. u_ptr = xy in p space, zw velocity; u_over 0..1.
   frame(uniforms, ctx, t) runs before each draw: uniforms.set('u_name', number | [x, y, z]) */
export const shader = (params, body, opt = {}) => (ctx) => {
  const gl = context(ctx.canvas);
  const ps = pass(gl, HEAD + decl(params) + GLSL + body + `
void main(){ vec2 p=(v_uv*2.-1.)*vec2(u_res.x/u_res.y,1.); vec4 c=effect(v_uv,p); o_color=vec4(c.rgb*c.a,c.a); }`);
  const paint = () => {
    const c = ctx.colors();
    ps.set('u_c1', c[0]); ps.set('u_c2', c[1]); ps.set('u_c3', c[2]); ps.set('u_c4', c[3]); ps.set('u_bg', c.bg); ps.set('u_dark', ctx.dark ? 1 : 0);
    setParams(ps, params, ctx);
  };
  paint();
  return {
    resize() { gl.viewport(0, 0, ctx.canvas.width, ctx.canvas.height); ps.set('u_res', [ctx.canvas.width, ctx.canvas.height]); ps.set('u_dpr', ctx.dpr); },
    update: paint,
    frame(t) {
      const q = ctx.pointer, a = ctx.width / ctx.height;
      ps.set('u_time', t); ps.set('u_ptr', [(q.x * 2 - 1) * a, 1 - q.y * 2, q.vx, q.vy]); ps.set('u_over', q.over);
      opt.frame && opt.frame(ps, ctx, t);
      ps.draw();
    },
    destroy() { const e = gl.getExtension('WEBGL_lose_context'); e && !gl.isContextLost() && e.loseContext(); },
  };
};

/* filter(params, body, opt): setup for G.media. Body: vec4 effect(vec2 uv) using src(uv) and src2(uv).
   u_hover eased 0..1, u_progress 0..1 (enter reveal or slide transition), u_scroll 0..1, u_vel scroll velocity. */
export const filter = (params, body, opt = {}) => (ctx) => {
  const gl = context(ctx.canvas);
  const ps = pass(gl, HEAD + `uniform sampler2D u_tex, u_tex2; uniform vec2 u_size, u_size2; uniform float u_hover, u_progress, u_scroll, u_vel;
vec2 cover(vec2 uv, vec2 s){ float r=u_res.x/u_res.y, i=s.x/s.y; vec2 k=r<i?vec2(r/i,1.):vec2(1.,i/r); return (uv-.5)*k+.5; }
vec4 src(vec2 uv){ return texture(u_tex, cover(uv,u_size)); }
vec4 src2(vec2 uv){ return texture(u_tex2, cover(uv,u_size2)); }
float luma(vec3 c){ return dot(c, vec3(.299,.587,.114)); }
` + decl(params) + GLSL + body + `
void main(){ vec4 c=effect(v_uv); o_color=vec4(c.rgb*c.a,c.a); }`);
  const tex = [], size = [];
  const put = (i, el) => {
    const w = el.videoWidth || el.naturalWidth || el.width, h = el.videoHeight || el.naturalHeight || el.height; if (!w) return;
    tex[i] ? upload(gl, tex[i], el) : (tex[i] = texture(gl, el)); size[i] = [w, h];
  };
  const paint = () => { const c = ctx.colors(); ps.set('u_c1', c[0]); ps.set('u_c2', c[1]); ps.set('u_c3', c[2]); ps.set('u_c4', c[3]); ps.set('u_bg', c.bg); ps.set('u_dark', ctx.dark ? 1 : 0); setParams(ps, params, ctx); };
  put(0, ctx.sources[0]); if (ctx.sources[1]) put(1, ctx.sources[1]);
  paint();
  const api = {
    gl, ps, put,
    resize() { gl.viewport(0, 0, ctx.canvas.width, ctx.canvas.height); ps.set('u_res', [ctx.canvas.width, ctx.canvas.height]); ps.set('u_dpr', ctx.dpr); },
    update: paint,
    frame(t) {
      const q = ctx.pointer;
      if (ctx.sources[0].localName === 'video' && ctx.sources[0].readyState > 1) put(0, ctx.sources[0]);
      ps.set('u_tex', { tex: tex[0], unit: 0 }); ps.set('u_size', size[0] || [1, 1]);
      ps.set('u_tex2', { tex: tex[1] || tex[0], unit: 1 }); ps.set('u_size2', size[1] || size[0] || [1, 1]);
      ps.set('u_time', t); ps.set('u_ptr', [q.x, 1 - q.y, q.vx, q.vy]); ps.set('u_over', q.over); ps.set('u_hover', ctx.hover); ps.set('u_progress', ctx.progress); ps.set('u_scroll', ctx.scroll); ps.set('u_vel', ctx.velocity);
      opt.frame && opt.frame(ps, ctx, t, api);
      ps.draw();
    },
    destroy() { const e = gl.getExtension('WEBGL_lose_context'); e && !gl.isContextLost() && e.loseContext(); },
  };
  return api;
};
