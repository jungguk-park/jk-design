import G from '@gyeol/core';
import { scene, Mesh, Group, SphereGeometry, PlaneGeometry, RingGeometry, MeshPhysicalMaterial, MeshStandardMaterial, ShaderMaterial, PointLight, DirectionalLight, Vector3, Color, DoubleSide } from '@gyeol/three';
import { params } from './item.json';
import { NOISE, SAFE, drag, fit, named, neutral } from '../_kit.js';
const TAU = Math.PI * 2, CORE = 0.62, UP = new Vector3(0, 1, 0), spot = new Vector3();
/* Keep each name beside its own planet. Every frame a name tries eight sides at four distances and takes the cheapest free one,
   preferring where it already is; when it has to stand off, a thin line ties it to the planet. Items: { el, p, pad } */
const DIRS = [[1, 0], [-1, 0], [0.8, -0.8], [-0.8, -0.8], [0.8, 0.8], [-0.8, 0.8], [0, -1], [0, 1]], GAPS = [4, 16, 32, 52, 76];
const tether = (ctx, camera, items) => ({
  measure(only) { for (const i of only || items) { i.bw = i.el.offsetWidth; i.bh = i.el.offsetHeight; } },
  place(dt, discs) {
    const W = ctx.width, H = ctx.height, k = dt > 0 && !G.reduced ? 1 - Math.exp(-dt * 7) : 1, done = [];
    for (const i of [...items, ...discs]) { spot.copy(i.p).project(camera); i.x = (spot.x * 0.5 + 0.5) * W; i.y = (0.5 - spot.y * 0.5) * H; }
    for (const i of items) {
      let best = 1e9, pick; const ox = i.x - W / 2, oy = i.y - H / 2, ol = Math.hypot(ox, oy) + 1;
      for (let d = 0; d < 8; d++) for (let g = 0; g < GAPS.length; g++) {
        const [a, b] = DIRS[d], r = i.pad + GAPS[g], x = i.x + a * r + (a > 0.1 ? 0 : a < -0.1 ? -i.bw : -i.bw / 2), y = i.y + b * r + (b > 0.1 ? 0 : b < -0.1 ? -i.bh : -i.bh / 2);
        let c = GAPS[g] * 0.8 + (1 - (a * ox + b * oy) / ol) * 7 + (d > 5 ? 6 : 0) - (i.slot === d * 8 + g ? 22 : 0) + Math.max(0, 3 - x, x + i.bw - W + 3, 3 - y, y + i.bh - H + 3) * 40;
        for (const q of done) { const X = Math.min(x + i.bw, q.x + q.w) - Math.max(x, q.x) + 4, Y = Math.min(y + i.bh, q.y + q.h) - Math.max(y, q.y) + 3; if (X > 0 && Y > 0) c += 60 + Math.min(X, Y) * 9; }
        for (const q of discs) { if (q.el === i.el) continue; const X = q.x - G.clamp(q.x, x, x + i.bw), Y = q.y - G.clamp(q.y, y, y + i.bh), o = q.pad + 2 - Math.hypot(X, Y); if (o > 0) c += 16 + o * 4; }
        if (c < best) { best = c; pick = [x, y, d * 8 + g]; }
      }
      i.slot = pick[2]; const tx = pick[0] - i.x, ty = pick[1] - i.y; if (i.ox === undefined) { i.ox = tx; i.oy = ty; } i.ox += (tx - i.ox) * k; i.oy += (ty - i.oy) * k; done.push({ x: pick[0], y: pick[1], w: i.bw, h: i.bh });
      const x = G.clamp(i.x + i.ox, 2, Math.max(2, W - i.bw - 2)), y = G.clamp(i.y + i.oy, 2, Math.max(2, H - i.bh - 2)), s = i.el.style; s.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      const nx = G.clamp(i.x - x, 0, i.bw), ny = G.clamp(i.y - y, 0, i.bh), lx = i.x - x - nx, ly = i.y - y - ny, l = Math.hypot(lx, ly), len = l - i.pad; /* from the near edge of the plate to the surface of the planet */
      s.setProperty('--lx', nx.toFixed(1) + 'px'); s.setProperty('--ly', ny.toFixed(1) + 'px'); s.setProperty('--ll', (len > 7 ? len : 0).toFixed(1) + 'px'); s.setProperty('--la', Math.atan2(ly, lx).toFixed(3) + 'rad');
    }
  },
  clear() { for (const { el } of items) for (const n of ['transform', '--lx', '--ly', '--ll', '--la']) el.style.removeProperty(n); },
});
G.fx('solar', {
  params,
  setup: scene((api) => {
    const { scene: sc, root, camera, ctx, fxColors } = api, host = ctx.host, ac = new AbortController(), sig = { signal: ac.signal }; neutral(api, 1);
    const els = [...host.querySelectorAll('[data-orbit]')], mid = host.querySelector('[data-center]'), ball = new SphereGeometry(1, 64, 44), system = new Group(); root.add(system); if (els.length || mid) named(host);
    /* without children there is still something to look at */
    const spec = els.length ? els.map((el) => ({ el, k: Math.max(1, parseFloat(el.dataset.orbit) || 1), size: parseFloat(el.dataset.size) || 0.2, ring: 'ring' in el.dataset, color: el.dataset.color, phase: parseFloat(el.dataset.phase) })) : [[1, 0.13], [2, 0.22], [3, 0.18], [3, 0.12], [4, 0.3, true]].map(([k, size, ring]) => ({ k, size, ring, phase: NaN }));
    const glaze = (stripe) => { const m = new MeshPhysicalMaterial({ roughness: 0.5, clearcoat: 0.6, clearcoatRoughness: 0.25, envMapIntensity: 0.7 }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO;${NOISE}`).replace('#include <color_fragment>', `#include <color_fragment>\n{float g=kFbm(vO*1.6+${stripe.toFixed(1)},3),b=kNoise(vec3(vO.x*.5+g,vO.y*5.+g*2.2,${stripe.toFixed(1)}));diffuseColor.rgb*=1.+b*.42+g*.16;}`).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>' + SAFE); }; m.customProgramCacheKey = () => 'solar' + stripe.toFixed(1); return m; };
    const step = (k) => 1.35 + (k - 1) * 0.78, far = Math.max(...spec.map((s) => step(s.k) + s.size));
    const core = new Mesh(ball, glaze(9)); core.scale.setScalar(CORE); system.add(core);
    const hu = { c: { value: new Color() }, a: { value: 0.5 } }, halo = new Mesh(new PlaneGeometry(5, 5), new ShaderMaterial({ uniforms: hu, transparent: true, depthWrite: false, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform vec3 c;uniform float a;varying vec2 p;void main(){float r=length(p);gl_FragColor=vec4(c,exp(-max(r-${CORE.toFixed(2)},0.)*2.6)*smoothstep(2.4,.7,r)*a);\n#include <colorspace_fragment>\n}` })); halo.renderOrder = -2; sc.add(halo);
    const glow = new PointLight('#fff', 3, 0, 0), key = new DirectionalLight('#fff', 1.2); key.position.set(-3, 5, 5); system.add(glow); sc.add(key);
    /* one thin line per orbit; the stretch behind each planet is drawn stronger */
    const lines = [...new Set(spec.map((s) => s.k))].map((k) => { const on = spec.filter((s) => s.k === k).slice(0, 4), r = step(k), u = { r: { value: r }, base: { value: new Color() }, dark: { value: 0 }, ph: { value: [0, 0, 0, 0] }, hot: { value: [0, 0, 0, 0] }, tint: { value: [0, 1, 2, 3].map(() => new Color()) } };
      const m = new Mesh(new RingGeometry(r - 0.06, r + 0.06, 160, 1), new ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: DoubleSide, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform vec3 base,tint[4];uniform float r,ph[4],hot[4],dark;varying vec2 p;
        void main(){float a=atan(p.y,p.x),l=length(p),d=abs(l-r),w=fwidth(l);vec3 c=base;float k=0.,al=mix(.3,.34,dark);for(int i=0;i<${on.length};i++){float t=exp(-mod(ph[i]-a,6.28318)*1.5),h=max(t,hot[i]*.75);c=mix(c,tint[i],h);k=max(k,h);}
        gl_FragColor=vec4(c,smoothstep(w*(.9+k*1.1),w*(.1+k*.6),d)*mix(al,1.,k));\n#include <colorspace_fragment>\n}` })); m.rotation.x = -Math.PI / 2; m.renderOrder = -1; system.add(m); return { k, u, on }; });
    const same = {}; spec.forEach((s, i) => { const n = spec.filter((q) => q.k === s.k).length, j = same[s.k] = (same[s.k] ?? -1) + 1; s.r = step(s.k); s.a = Number.isFinite(s.phase) ? s.phase * Math.PI / 180 : s.k * 2.2 + 0.5 + j / n * TAU; s.w = 0.55 * Math.pow(s.r, -1.1); s.hot = 0; s.p = new Vector3(); s.mesh = new Mesh(ball, glaze(i + 1)); s.mesh.scale.setScalar(s.size); s.mesh.rotation.z = 0.35; system.add(s.mesh);
      if (s.ring) { s.band = new Mesh(new RingGeometry(1.45, 2.05, 72, 1), new MeshStandardMaterial({ side: DoubleSide, roughness: 0.8, transparent: true, opacity: 0.75 })); s.band.rotation.x = -Math.PI / 2 + 0.25; s.mesh.add(s.band); } });
    const at = new Vector3(), head = { el: mid, p: at, pad: 0 }, tags = spec.filter((s) => s.el); if (mid) tags.unshift(head); const discs = [head, ...spec];
    const pin = tether(ctx, camera, tags); let over = null, held = null, hot = null, clock = 0, calm = 1, tilt = 0.4, near = 9;
    const light = () => { const next = over || held; if (next === hot) return; for (const s of [hot, next]) if (s && s.el) s.el.classList.toggle('is-hot', s === next); const old = hot; hot = next; pin.measure([old, hot].filter((s) => s && s.el)); ctx.redraw(); };
    for (const [on, v] of [['pointerover', 1], ['focusin', 1], ['pointerout', 0], ['focusout', 0]]) host.addEventListener(on, (e) => { if (e.pointerType === 'touch') return; over = v ? spec.find((s) => s.el && s.el.contains(e.target)) || null : null; light(); }, sig);
    /* a tap on a planet or its name keeps the note open until the next tap */
    host.addEventListener('click', (e) => { if (grip.moved > 8 || !e.isTrusted && !e.detail && !e.clientX) return; const b = host.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let near = spec.find((s) => s.el && s.el.contains(e.target)); if (!near) { let d = 30; for (const s of spec) { const q = Math.hypot(s.x - x, s.y - y) - s.pad; if (s.el && q < d) { d = q; near = s; } } } held = near && near !== held ? near : null; light(); }, sig);
    /* notes under every name when there is room for them, otherwise one at a time */
    const room = () => { if (!tags.length) return; host.classList.toggle('is-narrow', ctx.width < 540); host.classList.remove('is-tight'); pin.measure(); const full = tags.reduce((a, i) => a + (i.bw + 10) * (i.bh + 8), 0) > ctx.width * ctx.height * 0.2; if (full) { host.classList.add('is-tight'); pin.measure(); } };
    document.fonts.addEventListener('loadingdone', () => { room(); ctx.redraw(); }, sig); const seen = new ResizeObserver(() => { pin.measure(); ctx.redraw(); }); tags.forEach((i) => seen.observe(i.el));
    const grip = drag(ctx, { lo: -0.5, hi: 0.7, gain: 0.005 });
    const update = () => {
      const c = fxColors(), w = new Color('#fff'), d = ctx.dark, own = mid && mid.dataset.color && api.col(mid.dataset.color), sun = (k) => own ? own.clone() : c[2].clone().lerp(c[3], k); core.material.color.copy(sun(0.3)); core.material.emissive.copy(sun(0.4)); core.material.emissiveIntensity = d ? 0.45 : 0.2; hu.c.value.copy(sun(0.6)); hu.a.value = d ? 0.5 : 0.42; glow.color.copy(w).lerp(own || c[3], 0.4); glow.intensity = d ? 2.4 : 1.2; key.intensity = d ? 0.5 : 1.7;
      const pal = [c[0], c[1], c[3], c[0].clone().lerp(w, 0.45), c[2]]; spec.forEach((s, i) => { s.mesh.material.color.copy(s.color ? api.col(s.color) : pal[i % 5]); if (s.band) s.band.material.color.copy(s.mesh.material.color).lerp(w, d ? 0.25 : 0.4); });
      const ink = api.col('text'); lines.forEach((l) => { l.u.base.value.copy(ink); l.u.dark.value = d ? 1 : 0; l.on.forEach((s, i) => l.u.tint.value[i].copy(s.mesh.material.color).lerp(ink, d ? 0 : 0.2)); }); size();
    };
    /* upright screens look down on the system so that it fills the height as well */
    const size = () => { if (!camera.aspect) return; tilt = ctx.params.tilt * Math.PI / 180 + (1 - G.clamp((camera.aspect - 0.5) / 0.9)) * 0.62; near = (fit(camera, far + 0.35, far * Math.sin(Math.min(1.5, tilt)) + 0.45) + far * 0.38) / ctx.params.zoom; };
    update();
    return {
      update, resize() { size(); room(); },
      frame(t, dt) {
        dt = Math.max(0, dt); grip.step(dt); const x = ctx.pointer.x - 0.5, y = ctx.pointer.y - 0.5; calm += ((hot || grip.held ? 0 : 1) - calm) * (1 - Math.exp(-dt * 4)); if (!G.reduced) clock += dt * ctx.params.speed * calm;
        const h = G.clamp(tilt + grip.pitch - y * 0.12, 0.06, 1.5); system.rotation.y = grip.yaw + x * 0.3; camera.position.set(0, Math.sin(h) * near, Math.cos(h) * near); camera.lookAt(0, 0, 0); halo.quaternion.copy(camera.quaternion); core.rotation.y = clock * 0.12; root.updateMatrixWorld(true);
        const px = ctx.height / 2 / Math.tan(camera.fov * Math.PI / 360); head.pad = CORE * px / near;
        for (const s of spec) { const a = s.a + clock * s.w; s.hot += ((s === hot ? 1 : 0) - s.hot) * (G.reduced ? 1 : 1 - Math.exp(-dt * 8)); s.now = a; s.mesh.position.set(Math.cos(a) * s.r, 0, -Math.sin(a) * s.r); s.mesh.rotation.y = clock * 0.4; s.mesh.scale.setScalar(s.size * (1 + s.hot * 0.18)); s.p.copy(s.mesh.position).applyAxisAngle(UP, system.rotation.y); s.pad = s.size * (s.ring ? 1.9 : 1) * px / camera.position.distanceTo(s.p); }
        for (const l of lines) l.on.forEach((s, i) => { l.u.ph.value[i] = s.now; l.u.hot.value[i] = s.hot; });
        camera.updateMatrixWorld(); pin.place(dt, discs);
      },
      destroy() { ac.abort(); seen.disconnect(); grip.dispose(); pin.clear(); host.classList.remove('is-tight', 'is-narrow'); if (hot && hot.el) hot.el.classList.remove('is-hot'); },
    };
  }, { env: true, fov: 26 }),
});
