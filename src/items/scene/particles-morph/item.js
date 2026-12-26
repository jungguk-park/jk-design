import G from '@gyeol/core';
import { scene, Points, BufferGeometry, BufferAttribute, ShaderMaterial, NormalBlending, Vector2 } from '@gyeol/three';
import { params } from './item.json';
import { NOISE, fit, noise, scrolled, rng } from '../_kit.js';
const TAU = Math.PI * 2;
/* each shape: (i, n, random) -> x,y,z in about [-1.3, 1.3] */
const jarR = (y) => 0.98 * Math.pow(Math.cos(y), 0.9);
const FORM = {
  sphere(i, n, r) { const y = 1 - 2 * (i + 0.5) / n, k = Math.sqrt(1 - y * y), a = i * 2.39996, q = r() < 0.86 ? 1.12 : 1.12 * Math.cbrt(r()); return [Math.cos(a) * k * q, y * q, Math.sin(a) * k * q]; },
  jar(i, n, r) { const p = r(), a = r() * TAU; if (p < 0.06) { const R = 0.45; return [Math.cos(a) * R, 0.86 + r() * 0.11, Math.sin(a) * R]; } if (p < 0.1) return [Math.cos(a) * 0.43, -0.98 + r() * 0.07, Math.sin(a) * 0.43]; let y; do y = Math.asin(r() * 2 - 1); while (Math.abs(y) > 1.1); const R = jarR(y) * (1 + 0.03 * noise(Math.cos(a), y, 3)); return [Math.cos(a) * R, Math.sin(y) * 0.97, Math.sin(a) * R]; },
  knot(i, n, r) { const t = r() * TAU, a = r() * TAU, R = 0.27, q = 0.72 + 0.3 * Math.cos(3 * t), c = [q * Math.cos(2 * t), q * Math.sin(2 * t), 0.42 * Math.sin(3 * t)], e = 0.01, q2 = 0.72 + 0.3 * Math.cos(3 * (t + e)), d = [q2 * Math.cos(2 * (t + e)) - c[0], q2 * Math.sin(2 * (t + e)) - c[1], 0.42 * Math.sin(3 * (t + e)) - c[2]], L = Math.hypot(...d), T = d.map((x) => x / L), U = [T[1], -T[0], 0], ul = Math.hypot(...U) || 1, u = U.map((x) => x / ul), w = [T[1] * u[2] - T[2] * u[1], T[2] * u[0] - T[0] * u[2], T[0] * u[1] - T[1] * u[0]]; return c.map((x, k) => (x + R * (Math.cos(a) * u[k] + Math.sin(a) * w[k])) * 1.12); },
  ring(i, n, r) { const a = r() * TAU, k = r() * TAU, R = 0.16 * Math.sqrt(r()); return [Math.cos(a) * (1.1 + R * Math.cos(k)), R * Math.sin(k), Math.sin(a) * (1.1 + R * Math.cos(k))]; },
  wave(i, n, r) { const m = Math.ceil(Math.sqrt(n * 1.5)), x = (i % m) / m * 3.6 - 1.8, z = Math.floor(i / m) / (n / m) * 2.4 - 1.2; return [x, 0.3 * Math.sin(x * 2.4 + z * 1.5) * Math.cos(z * 1.9 - x * 0.6) + 0.1 * Math.sin(x * 5 + z * 3) - 0.1, z]; },
  ridge(i, n, r) { const row = i % 26, x = (r() * 2 - 1) * 1.75, z = 1.1 - row / 25 * 2.2, env = Math.exp(-x * x * 0.9); return [x, env * (0.35 + 0.9 * Math.pow(Math.abs(noise(x * 2.1, row * 0.33, 4)) * 1.7, 1.2)) * 1.05 - 0.62, z]; },
  helix(i, n, r) { const t = r(), s = r(), y = t * 2.7 - 1.35, a = t * TAU * 1.6; if (s < 0.24) { const q = Math.round(t * 22) / 22, b = q * TAU * 1.6, k = r() * 2 - 1; return [Math.cos(b) * 0.62 * k, q * 2.7 - 1.35, Math.sin(b) * 0.62 * k]; } const o = s < 0.62 ? 0 : Math.PI, w = 0.07; return [Math.cos(a + o) * 0.62 + (r() - 0.5) * w, y + (r() - 0.5) * w, Math.sin(a + o) * 0.62 + (r() - 0.5) * w]; },
  galaxy(i, n, r) { const q = Math.pow(r(), 0.7), a = q * 5.2 + Math.floor(r() * 3) * TAU / 3 + (r() + r() - 1) * 0.55, R = 0.1 + q * 1.6, h = (r() + r() + r() - 1.5) * 0.26 * Math.exp(-q * 2.4); return [Math.cos(a) * R, h, Math.sin(a) * R]; },
  cube(i, n, r) { const f = Math.floor(r() * 6), g = 9, a = (Math.floor(r() * g) + 0.5 + (r() - 0.5) * 0.78) / g * 2 - 1, b = (Math.floor(r() * g) + 0.5 + (r() - 0.5) * 0.78) / g * 2 - 1, s = f < 3 ? 1 : -1, p = [[s, a, b], [a, s, b], [a, b, s]][f % 3]; return p.map((x) => x * 0.82); },
};
const written = async (ctx, text, n, r) => {
  const cs = getComputedStyle(ctx.host), fam = cs.getPropertyValue('--gy-font-display') || cs.fontFamily, font = `800 220px ${fam}`; await document.fonts.load(font, text).catch(() => {});
  const c = G.h('canvas'), x = c.getContext('2d', { willReadFrequently: true }); x.font = font; const w = Math.ceil(x.measureText(text).width) + 20; c.width = w; c.height = 300; x.font = font; x.textBaseline = 'middle'; x.fillText(text, 10, 155);
  const d = x.getImageData(0, 0, w, 300).data, on = []; for (let y = 0; y < 300; y++) for (let i = 0; i < w; i++) if (d[(y * w + i) * 4 + 3] > 128) on.push(i, y);
  const out = new Float32Array(n * 3), s = Math.min(3.1 / w, 2 / 230), m = on.length / 2 || 1; for (let i = 0; i < n; i++) { const q = Math.floor(r() * m) * 2; out[i * 3] = ((on[q] || 0) + r() - w / 2) * s; out[i * 3 + 1] = (150 - (on[q + 1] || 0) - r()) * s; out[i * 3 + 2] = (r() - 0.5) * 0.16; } return { data: out, flat: 1 };
};
G.fx('particles-morph', {
  params,
  /* the words are the part of the picture that can be told without WebGL */
  fallback: (host, p) => { const n = p.shapes.split(',').filter((x) => x.trim() === 'text').length, w = [...new Set(p.text.split('|').slice(0, n))]; return n ? G.h('p', { class: 'gy-fx-words' }, w.flatMap((x, i) => (i ? [G.h('br'), x] : [x]))) : null; },
  setup: scene(async ({ root, camera, ctx, fxColors }) => {
    const u = { t: { value: 0 }, mixT: { value: 0 }, px: { value: 1 }, size: { value: 1 }, dark: { value: 0 }, c1: { value: null }, c2: { value: null }, c3: { value: null }, c4: { value: null }, bg: { value: null }, focus: { value: 6 }, mouse: { value: new Vector2(9, 9) }, over: { value: 0 } };
    const mat = new ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: NormalBlending, vertexShader: `${NOISE}uniform float t,mixT,px,size,focus,dark,over;uniform vec2 mouse;uniform vec3 c1,c2,c3,c4;attribute vec3 to;attribute vec4 seed;varying vec4 col;varying float soft;
      void main(){float d=seed.x*.38+.12*(position.y+1.),k=clamp((mixT*1.5-d)/.98,0.,1.);k=k*k*k*(k*(k*6.-15.)+10.);float air=4.*k*(1.-k);
        vec3 p=mix(position,to,k);vec3 q=p*.9+vec3(0.,t*.12,seed.y*.35);vec3 swirl=vec3(kNoise(q+vec3(0.,11.,0.)),kNoise(q+vec3(5.,0.,2.)),kNoise(q+vec3(1.,3.,17.)));p+=swirl*(air*1.45+.028)+normalize(p+.001)*air*seed.z*.35;
        p+=vec3(kNoise(vec3(seed.w*40.,t*.3,1.)),kNoise(vec3(seed.w*40.,t*.3,7.)),0.)*.02;
        vec4 v=modelViewMatrix*vec4(p,1.);vec2 m=mouse*(-v.z)-v.xy;float r=length(m);v.xy-=m/(r+.02)*exp(-r*r*9.)*.3*over;
        float z=-v.z,blur=smoothstep(.45,2.1,abs(z-focus)),s=(.0072+.0125*pow(seed.z,6.))*size;soft=blur;float dia=s*(1.+blur*2.6);gl_Position=projectionMatrix*v;gl_PointSize=max(dia*px/z,1.6);
        float field=smoothstep(-.35,.35,kNoise(p*.85+vec3(0.,0.,t*.05))),up=smoothstep(-1.,1.1,p.y);vec3 a=mix(c2,c1,mix(up,field,.6)*mix(.75,1.,dark)),b=mix(c3,c4,seed.y*mix(.35,.8,dark));
        vec3 c=mix(a,b,smoothstep(.62,.95,kNoise(p*1.15+vec3(7.,0.,t*.07))*1.5+seed.w*.55)+air*.18*seed.x);float deep=smoothstep(-1.3,1.5,z-focus);
        col=vec4(c,mix(.95,mix(.3,.22,dark),deep)*mix(1.,.24,blur));}`,
      fragmentShader: `uniform float dark;varying vec4 col;varying float soft;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);float a=smoothstep(1.,mix(.55,.0,soft),r);if(a<.01)discard;float hi=smoothstep(1.1,.0,length(p-vec2(-.3,-.35)));gl_FragColor=vec4(mix(col.rgb*mix(.86,.9,dark),min(col.rgb*1.25+.1,1.),hi*(1.-soft)),a*col.a);
      #include <colorspace_fragment>
      }` });
    const pts = new Points(new BufferGeometry(), mat); pts.frustumCulled = false; root.add(pts);
    let sets = [], key, from = 0, to = 0, clock = 0, scrollP = 0, job = 0;
    const show = (a, b) => { if (a === from && b === to && pts.geometry.attributes.to) return; from = a; to = b; pts.geometry.setAttribute('position', sets[a].attr); pts.geometry.setAttribute('to', sets[b].attr); };
    const make = async () => {
      const p = ctx.params, k = [p.shapes, p.text, p.count].join(); if (k === key) return; key = k; const id = ++job, n = Math.round(ctx.low ? p.count * 0.45 : p.count), words = p.text.split('|'), out = []; let w = 0;
      const names = p.shapes.split(',').map((s) => s.trim()).filter((s) => s === 'text' || FORM[s]); if (!names.length) names.push('sphere');
      for (const [j, s] of names.entries()) { const r = rng(j + 3); let q; if (s === 'text') q = await written(ctx, words[w++ % words.length], n, r); else { const data = new Float32Array(n * 3); for (let i = 0; i < n; i++) data.set(FORM[s](i, n, r), i * 3); q = { data, flat: 0 }; } out.push({ attr: new BufferAttribute(q.data, 3), flat: q.flat }); }
      if (id !== job) return; const g = new BufferGeometry(), sd = new Float32Array(n * 4), r = rng(77); for (let i = 0; i < sd.length; i++) sd[i] = r(); g.setAttribute('seed', new BufferAttribute(sd, 4)); pts.geometry.dispose(); pts.geometry = g; sets = out; from = to = -1; show(0, 1 % sets.length); clock = 0; ctx.redraw();
    };
    await make();
    const stop = scrolled(ctx, (x) => { scrollP = x; });
    const update = () => { const c = fxColors(), p = ctx.params; u.c1.value = c[0]; u.c2.value = c[1]; u.c3.value = c[2]; u.c4.value = c[3]; u.bg.value = c.bg; u.dark.value = ctx.dark ? 1 : 0; u.size.value = p.size; make(); };
    update(); let turn = 0, big = 1;
    return {
      update, resize(w, h, d) { camera.position.z = fit(camera, 1.72, 1.45); big = Math.min(0.94 / 1.55 * Math.tan(camera.fov * Math.PI / 360) * camera.position.z * w / h, 1.45); u.focus.value = camera.position.z - 0.35; u.px.value = ctx.canvas.height / (2 * Math.tan(camera.fov * Math.PI / 360)) * 2; },
      frame(t, dt) {
        const p = ctx.params, n = sets.length; u.t.value = t; let flat;
        const given = p.progress >= 0 ? p.progress : p.scroll ? scrollP : -1;
        if (n < 2) { show(0, 0); u.mixT.value = 0; flat = sets[0].flat; }
        else if (given >= 0) { const s = Math.min(given * (n - 1), n - 1.0001), i = Math.floor(s), f = G.clamp((s - i - 0.2) / 0.6); show(i, i + 1); u.mixT.value = f; flat = G.lerp(sets[i].flat, sets[i + 1].flat, f); }
        else { clock = Math.max(0, clock + dt); const go = 2.6, len = p.hold + go, i = Math.floor(clock / len) % n, f = G.clamp((clock % len - p.hold) / go); show(i, (i + 1) % n); u.mixT.value = f; flat = G.lerp(sets[i].flat, sets[(i + 1) % n].flat, f); }
        turn += dt * (typeof p.speed === 'number' ? p.speed : 1) * 0.16; const x = ctx.pointer.x - 0.5, y = ctx.pointer.y - 0.5, e = 1 - flat;
        root.scale.setScalar(G.lerp(1, big, flat)); root.rotation.set(0.2 * e + y * 0.3, Math.sin(turn + 0.4) * 0.9 * e + x * 0.6 + Math.sin(turn * 1.7) * 0.12 * flat, 0);
        const k = Math.tan(camera.fov * Math.PI / 360); u.mouse.value.set(x * 2 * k * camera.aspect, -y * 2 * k); u.over.value = ctx.pointer.over;
      },
      destroy() { job++; stop(); },
    };
  }, { fov: 32, tone: false, antialias: false }),
});
