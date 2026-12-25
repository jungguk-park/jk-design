/* Shared by media-fx items: video-aware filter, baked passes, pointer trail, colour helpers. */
import G from '@gyeol/core';
import { filter, pass, setParams, GLSL } from '@gyeol/gl';

/* OKLab mixing keeps two-colour ramps clean instead of grey in the middle */
export const OK = `
vec3 toOk(vec3 c){ c=pow(max(c,0.),vec3(2.2)); vec3 l=pow(max(mat3(.4122,.2119,.0883,.5363,.6807,.2817,.0515,.1074,.6300)*c,0.),vec3(1./3.)); return mat3(.2105,1.9780,.0259,.7936,-2.4286,.7828,-.0041,.4506,-.8087)*l; }
vec3 fromOk(vec3 o){ vec3 l=mat3(1.,1.,1.,.3963,-.1056,-.0894,.2158,-.0639,-1.2915)*o; l=l*l*l; return pow(clamp(mat3(4.0767,-1.2684,-.0042,-3.3077,2.6098,-.7034,.2310,-.3413,1.7076)*l,0.,1.),vec3(1./2.2)); }
vec3 mixOk(vec3 a,vec3 b,float t){ return fromOk(mix(toOk(a),toOk(b),t)); }
`;
/* 0..1 disc growing from the pointer while hovered */
export const WIPE = `
float wipe(vec2 uv,float soft){ vec2 a=vec2(u_res.x/u_res.y,1.); return smoothstep(0.,soft,u_hover*(1.2+length(a))-distance(uv*a,u_ptr.xy*a)); }
`;

/* filter() plus a redraw on every new video frame, so still effects follow a playing video */
export const film = (params, body, opt) => (ctx) => {
  const api = filter(params, body, opt)(ctx), v = ctx.sources[0], kill = api.destroy;
  if (v.localName !== 'video' || ctx.reduced) return api;
  let id; const rv = 'requestVideoFrameCallback' in v;
  const tick = () => { if (!v.paused) ctx.redraw(); id = rv ? v.requestVideoFrameCallback(tick) : setTimeout(tick, 40); };
  tick();
  api.destroy = () => { rv ? v.cancelVideoFrameCallback(id) : clearTimeout(id); kill(); };
  return api;
};
/* ask for one more frame once the current one is finished */
export const again = (ctx) => queueMicrotask(ctx.redraw);

const target = (gl, w, h) => {
  gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  const tex = gl.createTexture(), fbo = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { tex, fbo, w, h, free() { gl.deleteTexture(tex); gl.deleteFramebuffer(fbo); } };
};
const head = (params) => `#version 300 es
precision highp float; in vec2 v_uv; out vec4 o_color; uniform vec2 u_res,u_size; uniform float u_dpr,u_dark; uniform sampler2D u_tex,u_prev; uniform vec3 u_bg;
vec2 cover(vec2 uv,vec2 s){ float r=u_res.x/u_res.y,i=s.x/s.y; vec2 k=r<i?vec2(r/i,1.):vec2(1.,i/r); return (uv-.5)*k+.5; }
vec4 src(vec2 uv){ return texture(u_tex,cover(uv,u_size)); } vec4 prev(vec2 uv){ return texture(u_prev,uv); }
float luma(vec3 c){ return dot(c,vec3(.299,.587,.114)); }
${Object.entries(params).filter(([, p]) => p.type !== 'string').map(([k, p]) => `uniform ${p.type === 'color' ? 'vec3' : 'float'} u_${k.replace(/-/g, '_')};`).join('')}${GLSL}`;
/* baked(params, stages, body): heavy passes run only when the picture, size or parameters change.
   Each stage writes vec4 bake(vec2 uv) and reads the one before with prev(uv); body reads the last as u_bake. */
export const baked = (params, stages, body, max = 1500) => (ctx) => {
  let ps, a, b, key;
  const run = (gl, w, h, stamp) => {
    const v = ctx.sources[0], vid = v.localName === 'video'; if (!vid && key === stamp) return; key = stamp;
    ps ||= stages.map((s) => pass(gl, head(params) + s + '\nvoid main(){ o_color=bake(v_uv); }'));
    if (!a || a.w !== w || a.h !== h) { a && (a.free(), b.free()); a = target(gl, w, h); b = target(gl, w, h); }
    gl.viewport(0, 0, w, h);
    for (const p of ps) {
      p.set('u_res', [w, h]); p.set('u_dpr', w / ctx.width); p.set('u_dark', ctx.dark ? 1 : 0); p.set('u_bg', ctx.colors().bg); p.set('u_size', [v.videoWidth || v.naturalWidth || 1, v.videoHeight || v.naturalHeight || 1]);
      setParams(p, params, ctx); p.set('u_prev', { tex: a.tex, unit: 7 }); const l = gl.getUniformLocation(p.program, 'u_tex'); l && gl.uniform1i(l, 0);
      p.draw(b.fbo); [a, b] = [b, a];
    }
    gl.viewport(0, 0, ctx.canvas.width, ctx.canvas.height);
  };
  return film(params, 'uniform sampler2D u_bake;' + body, { frame(p, c, t, api) {
    const k = Math.min(1, max / c.canvas.width), w = Math.max(2, Math.round(c.canvas.width * k)), h = Math.max(2, Math.round(c.canvas.height * k));
    run(api.gl, w, h, [w, h, c.dark, c.colors().bg, JSON.stringify(c.params)].join()); p.set('u_bake', { tex: a.tex, unit: 6 });
  } })(ctx);
};
/* run while the page scrolls: still effects that use u_vel */
export const scrolled = (make) => (ctx) => { const api = make(ctx), off = G.onScroll(ctx.redraw), kill = api.destroy; api.destroy = () => { off(); kill(); }; return api; };
/* trail: a small feedback field that remembers the pointer. rg = velocity, b = amount. Body reads u_trail. */
export const trail = ({ size = 160, radius = 0.12, keep = 0.95, drag = 0.6 } = {}) => {
  let p, a, b, live = 0, last = 0;
  return { frame(ps, ctx, t, api) {
    const gl = api.gl, q = ctx.pointer, w = size, h = Math.max(8, Math.round(size * ctx.height / ctx.width));
    if (!p) { p = pass(gl, `#version 300 es
precision highp float; in vec2 v_uv; out vec4 o_color; uniform sampler2D u_prev; uniform vec4 u_ptr; uniform vec2 u_as; uniform float u_in,u_rad,u_keep,u_drag;
void main(){ vec2 v=texture(u_prev,v_uv).xy; vec3 c=texture(u_prev,v_uv-v*u_drag*.016).xyz; vec2 e=vec2(.012,0.); c=mix(c,(texture(u_prev,v_uv+e).xyz+texture(u_prev,v_uv-e).xyz+texture(u_prev,v_uv+e.yx).xyz+texture(u_prev,v_uv-e.yx).xyz)*.25,.22);
  vec2 d=(v_uv-u_ptr.xy)*u_as; float g=exp(-dot(d,d)/(u_rad*u_rad)); c=c*u_keep+vec3(u_ptr.zw*.16,min(length(u_ptr.zw)*.10+.012,.16))*g*u_in; o_color=vec4(clamp(c,-3.,3.),1.); }`); }
    if (!a || a.h !== h) { a && (a.free(), b.free()); a = target(gl, w, h); b = target(gl, w, h); }
    if (!ctx.reduced) {
      const now = performance.now(), n = Math.min(3, (now - last) / 16.7), k = Math.pow(keep, n); last = now;
      live = q.over > 0.02 ? 1 : live * k;
      gl.viewport(0, 0, w, h); p.set('u_prev', { tex: a.tex, unit: 7 }); p.set('u_ptr', [q.x, 1 - q.y, q.vx, q.vy]); p.set('u_as', [ctx.width / ctx.height, 1]); p.set('u_in', q.over); p.set('u_rad', radius); p.set('u_keep', k); p.set('u_drag', drag); p.draw(b.fbo); [a, b] = [b, a];
      gl.viewport(0, 0, ctx.canvas.width, ctx.canvas.height); if (live > 0.004) again(ctx);
    }
    ps.set('u_trail', { tex: a.tex, unit: 6 });
  } };
};
export { target };
