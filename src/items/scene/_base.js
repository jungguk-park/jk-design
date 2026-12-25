/* The part of the scene kit that does not need three.js, for scenes drawn in one shader pass. */
import G from '@gyeol/core';

/* ---- GLSL: integer-hashed gradient noise, no trigonometric hash so it is stable on mobile ---- */
export const NOISE = `
vec3 kGrad(ivec3 p){ uint h=uint(p.x)*73856093u^uint(p.y)*19349663u^uint(p.z)*83492791u; h^=h>>13; h*=1274126177u; h^=h>>16; h*=2654435769u; h^=h>>15; return vec3(float(h&1023u),float((h>>10)&1023u),float((h>>20)&1023u))/511.5-1.; }
float kNoise(vec3 p){ vec3 b=floor(p),f=p-b,u=f*f*f*(f*(f*6.-15.)+10.); ivec3 i=ivec3(b); ivec2 e=ivec2(0,1);
  #define K(o) dot(kGrad(i+o),f-vec3(o))
  return mix(mix(mix(K(e.xxx),K(e.yxx),u.x),mix(K(e.xyx),K(e.yyx),u.x),u.y),mix(mix(K(e.xxy),K(e.yxy),u.x),mix(K(e.xyy),K(e.yyy),u.x),u.y),u.z);
  #undef K
}
float kFbm(vec3 p,int n){ float s=0.,a=.5; for(int i=0;i<n;i++){ s+=a*kNoise(p); p=p.yzx*2.03+vec3(3.1,7.7,1.3); a*=.5; } return s; }
float kRand(vec2 p){ uvec2 q=uvec2(ivec2(p)); uint h=q.x*1597334677u^q.y*3812015801u; h^=h>>15; h*=2246822519u; h^=h>>13; return float(h&65535u)/65535.; }
`;
/* drag, fling and arrow keys -> yaw/pitch. Vertical page scrolling stays with the browser on touch. */
export const drag = (ctx, { yaw = 0, pitch = 0, lo = -0.5, hi = 0.6, gain = 0.008, key = 0.25, onMove } = {}) => {
  const s = { yaw, pitch, toYaw: yaw, toPitch: pitch, v: 0, held: false, moved: 0, idle: 9 }, ac = new AbortController(), o = { signal: ac.signal }, h = ctx.host;
  ctx.canvas.style.touchAction = 'pan-y'; ctx.canvas.style.cursor = 'grab';
  const push = (dx, dy) => { s.toYaw += dx; s.toPitch = G.clamp(s.toPitch + dy, lo, hi); s.idle = 0; if (G.reduced) { s.yaw = s.toYaw; s.pitch = s.toPitch; } onMove && onMove(s); ctx.redraw(); };
  let x = 0, y = 0, id = null;
  h.addEventListener('pointerdown', (e) => { if (e.button) return; id = e.pointerId; x = e.clientX; y = e.clientY; s.moved = 0; s.v = 0; s.held = true; ctx.canvas.style.cursor = 'grabbing'; }, o);
  addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const dx = e.clientX - x, dy = e.clientY - y; x = e.clientX; y = e.clientY; s.moved += Math.abs(dx) + Math.abs(dy); s.v = dx * gain * 60; push(dx * gain, e.pointerType === 'touch' ? 0 : dy * gain * 0.6); }, o);
  const up = (e) => { if (e.pointerId !== id) return; id = null; s.held = false; s.idle = 0; ctx.canvas.style.cursor = 'grab'; };
  addEventListener('pointerup', up, o); addEventListener('pointercancel', up, o);
  h.addEventListener('dragstart', (e) => e.preventDefault(), o);
  h.addEventListener('keydown', (e) => { const k = { ArrowLeft: [-key, 0], ArrowRight: [key, 0], ArrowUp: [0, -key * 0.6], ArrowDown: [0, key * 0.6] }[e.key]; if (!k || e.target !== h) return; e.preventDefault(); push(...k); }, o);
  s.step = (dt) => { dt = Math.max(0, dt); s.idle += dt; if (!s.held) { s.toYaw += s.v * dt; s.v *= Math.exp(-dt * 3.2); } const k = 1 - Math.exp(-dt * 12); s.yaw += (s.toYaw - s.yaw) * k; s.pitch += (s.toPitch - s.pitch) * k; };
  s.dispose = () => ac.abort();
  return s;
};

/* the runtime hides decorative effects from screen readers; scenes that carry real content must not be hidden */
export const named = (host) => { if (host.getAttribute('aria-hidden')) { host.removeAttribute('aria-hidden'); if (!host.hasAttribute('role')) host.setAttribute('role', 'group'); } };
