/* Shared by the shader items in this folder. Bundled into each item, unused parts drop out. */
import { context, pass, texture, setParams, GLSL } from '@gyeol/gl';

/* okm: perceptual colour mix. quiet: room for text. vn/vf: cheap value noise and its 4-octave sum, both 0..1. fine: hides 8-bit banding. */
export const KIT = `
vec3 _lab(vec3 c){ c=pow(max(c,0.),vec3(2.2)); return pow(vec3(dot(c,vec3(.4122,.5363,.0515)),dot(c,vec3(.2119,.6807,.1074)),dot(c,vec3(.0883,.2817,.63))),vec3(1./3.)); }
vec3 okm(vec3 a, vec3 b, float t){ vec3 m=mix(_lab(a),_lab(b),clamp(t,0.,1.)); m*=m*m; return pow(max(vec3(dot(m,vec3(4.0767,-3.3077,.231)),dot(m,vec3(-1.2685,2.6098,-.3413)),dot(m,vec3(-.0042,-.7034,1.7076))),0.),vec3(1./2.2)); }
float vn(vec2 p){ vec2 i=floor(p), f=p-i; f*=f*f*(f*(f*6.-15.)+10.); return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y); }
float vf(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s/.9375; }
/* 1 where the effect may show fully, fading out on the left (or at the bottom when narrow) to leave room for text */
float quiet(vec2 uv,float k){ float e=u_res.x>u_res.y?smoothstep(.08,.84,uv.x):smoothstep(.08,.8,uv.y); return mix(1.,e,k); }
vec3 fine(vec3 c){ return c+(hash21(gl_FragCoord.xy)-.5)/200.; }
`;

/* Simulation effects: a float state texture stepped at a fixed rate, then drawn.
   step: GLSL "vec4 step_(vec2 uv)" reading the previous state with S(uv); u_px = one texel, u_i = step index,
         u_mouse = pointer uv + movement in uv per step, u_press = 0..1
   view: GLSL "vec4 effect(vec2 uv, vec2 p)" reading S(uv) smoothly
   cells: texels along the longer side, or (ctx) => texels, hz: steps per second, warm: steps that lead to a settled picture; the first 400 run at once, the rest over the next frames */
export const sim = (params, { step, view, cells = 512, hz = 60, warm = 200, max = 4 }) => (ctx) => {
  const gl = context(ctx.canvas);
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('no float render target');
  const uni = `#version 300 es
precision highp float; in vec2 v_uv; out vec4 o_color; uniform sampler2D u_s; uniform vec2 u_px, u_res; uniform float u_time, u_dpr, u_i, u_press, u_over, u_dark; uniform vec4 u_mouse, u_ptr; uniform vec3 u_c1,u_c2,u_c3,u_c4,u_bg;
vec4 S(vec2 uv){ return texture(u_s, uv); }
${Object.keys(params).map((k) => `uniform ${params[k].type === 'color' ? 'vec3' : 'float'} u_${k};`).join('')}` + GLSL + KIT;
  const stepper = pass(gl, uni + step + `void main(){ o_color=step_(v_uv); }`);
  const viewer = pass(gl, uni + view + `void main(){ vec4 c=effect(v_uv,(v_uv*2.-1.)*vec2(u_res.x/u_res.y,1.)); o_color=vec4(c.rgb*c.a,c.a); }`);
  const copy = pass(gl, uni + `void main(){ o_color=S(v_uv); }`);
  let a, b, W = 0, H = 0, n = 0, last, debt = 0, left = 0, mx, my;
  const target = (w, h) => {
    const tex = texture(gl), fb = gl.createFramebuffer();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    return { tex, fb };
  };
  const free = (t) => { if (t) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); } };
  const run = (k, mouse, press) => {
    gl.viewport(0, 0, W, H); stepper.set('u_mouse', mouse); stepper.set('u_press', press);
    for (let i = 0; i < k; i++) { stepper.set('u_s', { tex: a.tex, unit: 0 }); stepper.set('u_i', n++); stepper.set('u_time', n / hz); stepper.draw(b.fb); [a, b] = [b, a]; }
  };
  const paint = () => {
    const c = ctx.colors();
    for (const ps of [stepper, viewer]) { ['u_c1', 'u_c2', 'u_c3', 'u_c4'].forEach((k, i) => ps.set(k, c[i])); ps.set('u_bg', c.bg); ps.set('u_dark', ctx.dark ? 1 : 0); setParams(ps, params, ctx); }
  };
  paint();
  const api = {
    resize() {
      const k = (typeof cells === 'function' ? cells(ctx) : cells) / Math.max(ctx.width, ctx.height), w = Math.max(16, Math.round(ctx.width * k)), h = Math.max(16, Math.round(ctx.height * k));
      if (w !== W || h !== H) {
        const old = a; free(b); W = w; H = h; a = target(w, h); b = target(w, h);
        stepper.set('u_px', [1 / w, 1 / h]); stepper.set('u_res', [w, h]); viewer.set('u_px', [1 / w, 1 / h]);
        if (old) { gl.viewport(0, 0, w, h); copy.set('u_s', { tex: old.tex, unit: 0 }); copy.draw(a.fb); free(old); } else { const now = ctx.reduced || ctx.host.hasAttribute('paused') ? warm : Math.min(warm, 400); left = warm - now; run(now, [-9, -9, 0, 0], 0); }
      }
      viewer.set('u_res', [ctx.canvas.width, ctx.canvas.height]); viewer.set('u_dpr', ctx.dpr);
    },
    update() { paint(); api.resize(); },
    frame(t) {
      debt = Math.min(max, debt + (t - (last ?? t)) * hz); last = t;
      const k = Math.floor(debt), q = ctx.pointer, x = q.x, y = 1 - q.y; debt -= k;
      if (left > 0) { const more = Math.min(left, ctx.low ? 24 : 60); left -= more; run(more, [-9, -9, 0, 0], 0); }
      if (k) { run(k, [x, y, (x - (mx ?? x)) / k, (y - (my ?? y)) / k], q.over * (q.down ? 1 : 0.5)); mx = x; my = y; }
      gl.viewport(0, 0, ctx.canvas.width, ctx.canvas.height);
      viewer.set('u_s', { tex: a.tex, unit: 0 }); viewer.set('u_time', t); viewer.set('u_over', q.over);
      viewer.set('u_ptr', [(q.x * 2 - 1) * ctx.width / ctx.height, 1 - q.y * 2, q.vx, q.vy]);
      viewer.draw();
    },
    destroy() { const e = gl.getExtension('WEBGL_lose_context'); e && !gl.isContextLost() && e.loseContext(); },
  };
  return api;
};
