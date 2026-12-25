import { pass } from '@gyeol/gl';
import G from '@gyeol/core';
import { film, target, again } from '../_kit.js';
import { params } from './item.json';
const W = 240;
G.media('ripple-hover', {
  params, still: true,
  setup(ctx) {
    let p, a, b, live = 0, down = false, last = 0;
    return film(params, `
uniform sampler2D u_water; uniform vec2 u_cell;
float H(vec2 p){ return texture(u_water,p).x; }
vec4 effect(vec2 uv){
  vec2 e=u_cell; float h=H(uv); vec2 n=vec2(H(uv-vec2(e.x,0.))-H(uv+vec2(e.x,0.)),H(uv-vec2(0.,e.y))-H(uv+vec2(0.,e.y)));
  vec2 d=n*.085*u_depth; vec3 c=vec3(src(uv+d*1.10).r,src(uv+d).g,src(uv+d*.90).b);
  /* light gathered or spread by the curved surface, then the sky glint */
  float cv=H(uv+vec2(e.x*2.,0.))+H(uv-vec2(e.x*2.,0.))+H(uv+vec2(0.,e.y*2.))+H(uv-vec2(0.,e.y*2.))-4.*h; c*=1.-clamp(cv*1.1*u_light,-.55,.35);
  vec3 N=normalize(vec3(n*3.2,1.)); float s=pow(max(dot(N,normalize(vec3(-.42,.55,.86))),0.),70.); c+=s*u_light*.75*smoothstep(.01,.12,length(n)); return vec4(c,1.);
}`, { frame(ps, c, t, api) {
      const gl = api.gl, q = c.pointer, h = Math.max(8, Math.round(W * c.height / c.width));
      p ||= pass(gl, `#version 300 es
precision highp float; in vec2 v_uv; out vec4 o_color; uniform sampler2D u_prev; uniform vec2 u_cell,u_as; uniform vec4 u_hit; uniform float u_keep;
void main(){ vec2 e=u_cell; vec4 s=texture(u_prev,v_uv); float n=texture(u_prev,v_uv+vec2(e.x,0.)).x+texture(u_prev,v_uv-vec2(e.x,0.)).x+texture(u_prev,v_uv+vec2(0.,e.y)).x+texture(u_prev,v_uv-vec2(0.,e.y)).x;
  float v=s.x-s.y; float h=s.x+(v+(n*.25-s.x)*.42)*u_keep; vec2 d=(v_uv-u_hit.xy)*u_as; float r=length(d)/u_hit.w; h+=u_hit.z*(1.-r*r)*exp(-r*r*1.6); o_color=vec4(clamp(h,-2.,2.),s.x,0.,1.); }`);
      if (!a || a.h !== h) { a && (a.free(), b.free()); a = target(gl, W, h); b = target(gl, W, h); }
      if (!c.reduced) {
        const now = performance.now(), steps = Math.min(4, Math.max(1, Math.round((now - last) / 8.3))), hit = q.down && !down; last = now; down = q.down;
        const sp = Math.min(1, Math.hypot(q.vx, q.vy) * 0.35) * q.over; if (sp > 0.02 || hit) live = 1; else live *= 0.985;
        gl.viewport(0, 0, W, h);
        for (let i = 0; i < steps; i++) { p.set('u_prev', { tex: a.tex, unit: 7 }); p.set('u_cell', [1 / W, 1 / h]); p.set('u_as', [c.width / c.height, 1]); p.set('u_keep', 0.996 - 0.016 * c.params.damping); p.set('u_hit', [q.x, 1 - q.y, i ? 0 : hit ? -1.3 : -0.20 * sp, hit ? 0.05 : 0.032]); p.draw(b.fbo); [a, b] = [b, a]; }
        gl.viewport(0, 0, c.canvas.width, c.canvas.height); if (live > 0.02) again(c);
      }
      ps.set('u_water', { tex: a.tex, unit: 6 }); ps.set('u_cell', [1 / W, 1 / h]);
    } })(ctx);
  },
});
