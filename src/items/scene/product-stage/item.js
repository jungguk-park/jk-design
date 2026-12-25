import G from '@gyeol/core';
import { scene, Mesh, InstancedMesh, Group, CircleGeometry, CylinderGeometry, SphereGeometry, TubeGeometry, LatheGeometry, PlaneGeometry, MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, CatmullRomCurve3, CanvasTexture, SRGBColorSpace, Box3, Vector2, Vector3, Matrix4, Color } from '@gyeol/three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { params } from './item.json';
import { blob, css, daylight, drag, fit, ground, neutral, scrolled } from '../_kit.js';
const v3 = (...a) => new Vector3(...a);
/* a small radio: enough different materials to show off a studio light */
const radio = (ctx, mats) => {
  const g = new Group(), put = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  put(new RoundedBoxGeometry(2.3, 1.36, 0.78, 7, 0.2), mats.body, 0, 0.78, 0); put(new RoundedBoxGeometry(2.12, 1.18, 0.1, 5, 0.05), mats.face, 0, 0.78, 0.365);
  const holes = [], R = 0.44, s = 0.052; for (let j = -10; j <= 10; j++) for (let i = -10; i <= 10; i++) { const x = (i + (j & 1) * 0.5) * s, y = j * s * 0.866; if (Math.hypot(x, y) < R) holes.push(x, y); }
  const hm = new InstancedMesh(new CircleGeometry(0.0165, 12), mats.hole, holes.length / 2), m4 = new Matrix4(); for (let i = 0; i < holes.length / 2; i++) hm.setMatrixAt(i, m4.makeTranslation(holes[i * 2] - 0.5, holes[i * 2 + 1] + 0.78, 0.4165)); g.add(hm);
  put(new LatheGeometry([[0.455, 0], [0.485, 0.004], [0.495, 0.014], [0.485, 0.024], [0.47, 0.018], [0.455, 0]].map((p) => new Vector2(...p)), 72), mats.metal, -0.5, 0.78, 0.41, Math.PI / 2);
  /* tuning scale behind a clear strip */
  const c = G.h('canvas', { width: 512, height: 160 }), x = c.getContext('2d'); mats.scale.map = new CanvasTexture(c); mats.scale.map.colorSpace = SRGBColorSpace; mats.scale.map.anisotropy = 8; mats.drawScale = () => { const col = ctx.colors(); x.fillStyle = css(ctx.dark ? [0.96, 0.9, 0.76] : [0.98, 0.96, 0.9]); x.fillRect(0, 0, 512, 160); x.fillStyle = '#221d18'; for (let i = 0; i <= 40; i++) { const h = i % 10 ? (i % 5 ? 20 : 34) : 52; x.fillRect(36 + i * 11, 150 - h, 2.5, h); } x.font = `700 30px ${getComputedStyle(ctx.host).fontFamily}`; x.textAlign = 'center'; ['88', '92', '96', '102', '108'].forEach((t, i) => x.fillText(t, 37 + i * 110, 62)); x.font = `600 17px ${getComputedStyle(ctx.host).fontFamily}`; x.fillText('MHz', 470, 30); x.fillStyle = css(col[2]); x.fillRect(232, 0, 5, 160); mats.scale.map.needsUpdate = true; };
  put(new RoundedBoxGeometry(0.8, 0.29, 0.03, 4, 0.014), mats.dark, 0.5, 1.13, 0.405); put(new PlaneGeometry(0.74, 0.23), mats.scale, 0.5, 1.13, 0.4215).castShadow = false; put(new PlaneGeometry(0.76, 0.25), mats.glass, 0.5, 1.13, 0.426).castShadow = false;
  const knob = (r, h, px, py) => { const k = new Group(); k.position.set(px, py, 0.41); const side = new CylinderGeometry(r, r * 1.03, h, 120, 1), p = side.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)), q = Math.hypot(p.getX(i), p.getZ(i)); if (q > r * 0.5) { const e = 1 + 0.018 * Math.sign(Math.sin(a * 30)); p.setX(i, p.getX(i) * e); p.setZ(i, p.getZ(i) * e); } } side.computeVertexNormals(); const a = new Mesh(side, mats.metal); a.rotation.x = Math.PI / 2; a.position.z = h / 2; const cap = new Mesh(new LatheGeometry([[0, 0], [r * 0.7, 0.002], [r * 0.86, 0.012], [r * 0.93, 0.008], [r * 0.985, 0]].map((q) => new Vector2(...q)).reverse(), 72), mats.cap); cap.rotation.x = Math.PI / 2; cap.position.z = h; const tick = new Mesh(new RoundedBoxGeometry(0.018, r * 0.42, 0.012, 2, 0.005), mats.mark); tick.position.set(0, r * 0.55, h + 0.012); k.add(a, cap, tick); k.traverse((o) => { o.castShadow = o.receiveShadow = true; }); g.add(k); return k; };
  const dial = knob(0.23, 0.15, 0.31, 0.66), vol = knob(0.13, 0.12, 0.76, 0.66); [0, 1, 2].forEach((i) => put(new RoundedBoxGeometry(0.13, 0.05, 0.05, 3, 0.02), i ? mats.face2 : mats.mark, 0.36 + i * 0.17, 0.33, 0.42));
  /* leather strap bowed between two posts */
  const strap = new CatmullRomCurve3([v3(-0.92, 1.4, 0), v3(-0.86, 1.62, 0), v3(-0.45, 1.78, 0), v3(0, 1.82, 0), v3(0.45, 1.78, 0), v3(0.86, 1.62, 0), v3(0.92, 1.4, 0)]), st = new TubeGeometry(strap, 72, 0.045, 12), sp = st.attributes.position; for (let i = 0; i < sp.count; i++) sp.setZ(i, sp.getZ(i) * 3.1); st.computeVertexNormals(); put(st, mats.leather);
  for (const q of [-0.92, 0.92]) put(new CylinderGeometry(0.075, 0.085, 0.07, 32), mats.metal, q, 1.475, 0);
  const an = put(new CylinderGeometry(0.014, 0.018, 1.25, 16), mats.metal, 1.02 + 0.2, 2.02, -0.24, 0, 0, -0.32); an.castShadow = true; put(new SphereGeometry(0.034, 20, 14), mats.metal, 1.02 + 0.2 + Math.sin(0.32) * 0.64, 2.02 + Math.cos(0.32) * 0.64, -0.24); put(new CylinderGeometry(0.045, 0.045, 0.09, 24), mats.metal, 1.02, 1.44, -0.24);
  for (const a of [-0.85, 0.85]) for (const b of [-0.22, 0.22]) put(new CylinderGeometry(0.09, 0.075, 0.12, 28), mats.dark, a, 0.06, b);
  put(new RoundedBoxGeometry(1.7, 0.8, 0.05, 4, 0.02), mats.face2, 0, 0.72, -0.385); for (let i = 0; i < 7; i++) put(new RoundedBoxGeometry(0.7, 0.022, 0.02, 2, 0.008), mats.hole, -0.36, 0.95 - i * 0.06, -0.412); g.userData = { dial, vol }; return g;
};
G.fx('product-stage', {
  params,
  setup: scene(async (api) => {
    const { root, scene: sc, camera, ctx, fxColors } = api; neutral(api, 1.02);
    const li = daylight(api, { pos: [-3.2, 6, 4.2], size: 3.4, key: 2.3, fill: 0.6, radius: 6, map: 2048, far: 16 }), floor = ground(sc, 0, { opacity: 0.3 }), foot = blob(sc, 0.002, 3.1, 1.5, 0.34); root.add(floor, foot);
    const P = (o) => new MeshPhysicalMaterial(o), mats = { body: P({ roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.12 }), face: P({ roughness: 0.6 }), face2: P({ roughness: 0.55 }), hole: new MeshStandardMaterial({ color: '#0a0b0b', roughness: 0.9 }), dark: P({ roughness: 0.5 }), metal: P({ metalness: 1, roughness: 0.24, envMapIntensity: 1.6 }), cap: P({ metalness: 1, roughness: 0.34, envMapIntensity: 1.4 }), mark: P({ roughness: 0.4 }), leather: P({ roughness: 0.7, sheen: 0.4 }), scale: new MeshBasicMaterial({ toneMapped: false }), glass: P({ transparent: true, opacity: 0.12, roughness: 0.03, clearcoat: 1, envMapIntensity: 2 }) };
    const model = new Group(); root.add(model); let src, box = v3(1.5, 1.28, 0.6), mid = 1.0, job = 0, builtin;
    const load = async () => {
      const p = ctx.params; if (p.src === src) return; src = p.src; const id = ++job; let next;
      if (src) { try { next = (await new GLTFLoader().loadAsync(src)).scene; } catch (e) { console.warn('Gyeol product-stage: cannot load ' + src, e.message); } if (id !== job) return; }
      builtin = !next; next ||= radio(ctx, mats); const b = new Box3().setFromObject(next), s = b.getSize(v3()), c = b.getCenter(v3()), k = 2.7 / Math.max(s.x, s.y, s.z);
      if (!builtin) { next.scale.multiplyScalar(k); next.position.sub(c.multiplyScalar(k)); next.position.y += s.y * k / 2; next.traverse((o) => { o.castShadow = o.receiveShadow = true; }); box = s.multiplyScalar(k / 2); mid = box.y; foot.scale.set(box.x / 1.15, box.z / 0.4 * 0.7, 1); }
      model.traverse((o) => o.geometry && o.geometry.dispose()); model.clear(); model.add(next); size();
    };
    let base = 7, prog = 0; const size = () => { if (camera.aspect) base = fit(camera, Math.hypot(box.x, box.z) * 1.04 + 0.12, box.y * 1.2 + 0.2) + 0.5; };
    const update = () => { const c = fxColors(), d = ctx.dark, w = new Color('#fff'), mix = (a, b, k) => a.clone().lerp(b, k), tint = api.col(ctx.params.tint); mats.body.color.copy(tint); mats.face.color.copy(mix(w, c[3], 0.16)).multiplyScalar(0.95); mats.face2.color.copy(mix(tint, new Color('#161412'), 0.35)); mats.dark.color.set('#1b1c1d'); mats.metal.color.set('#d9d8d4'); mats.cap.color.set('#c9c8c4'); mats.mark.color.copy(c[2]); mats.leather.color.copy(mix(c[3], new Color('#5a3018'), 0.78)); if (mats.drawScale) mats.drawScale(); li.sun.intensity = d ? 2.1 : 2.3; li.sky.intensity = d ? 0.25 : 0.75; floor.material.opacity = d ? 0.5 : 0.24; foot.material.opacity = d ? 0.6 : 0.36; return load(); };
    await update(); if (mats.drawScale) mats.drawScale(); const grip = drag(ctx, { lo: -0.5, hi: 0.9 }), stop = scrolled(ctx, (x) => { prog = x; }), track = ctx.host.closest('[data-scene-track]'); let yaw, pitch, zoom, key, keys = [];
    return {
      update, resize: size,
      frame(t, dt) {
        const p = ctx.params; if (key !== p.views) { key = p.views; keys = key.split(';').map((s) => s.split(',').map(Number)).filter((a) => a.length === 3 && a.every(Number.isFinite)); if (!keys.length) keys = [[-28, 12, 1]]; }
        let g = p.progress; if (g < 0) { const css = parseFloat(getComputedStyle(ctx.host).getPropertyValue('--p')); g = Number.isFinite(css) ? css : track ? prog : 0; }
        const s = G.clamp(g) * (keys.length - 1), i = Math.min(Math.floor(s), Math.max(0, keys.length - 2)), f = G.clamp(s - i), e = f * f * (3 - 2 * f), A = keys[i], B = keys[i + 1] || A, q = (n) => G.lerp(A[n], B[n], e), k = yaw === undefined || G.reduced ? 1 : 1 - Math.exp(-dt * 7);
        yaw = (yaw ?? 0) + (q(0) * Math.PI / 180 - (yaw ?? 0)) * k; pitch = (pitch ?? 0) + (q(1) * Math.PI / 180 - (pitch ?? 0)) * k; zoom = (zoom ?? 0) + (q(2) - (zoom ?? 0)) * k; grip.step(dt); if (!grip.held && grip.idle > 4 && track) { grip.toYaw *= Math.exp(-dt); grip.toPitch *= Math.exp(-dt); }
        const y = yaw - grip.yaw + (ctx.pointer.x - 0.5) * 0.12 + (G.reduced ? 0 : Math.sin(t * 0.45) * p.spin), h = G.clamp(pitch + grip.pitch, 0.015, 1.35), d = base / Math.max(0.2, zoom), vw = Math.tan(camera.fov * Math.PI / 360) * d * camera.aspect, off = p.x * Math.max(0, vw - box.x * 1.05);
        camera.position.set(Math.sin(y) * Math.cos(h) * d, mid + Math.sin(h) * d, Math.cos(y) * Math.cos(h) * d); camera.lookAt(0, mid, 0); camera.setViewOffset(ctx.width, ctx.height, -off / vw * ctx.width / 2, 0, ctx.width, ctx.height);
        if (builtin) { const r = model.children[0].userData; r.dial.rotation.z = -y * 1.2 + Math.sin(t * 0.6) * 0.25; r.vol.rotation.z = 0.6; }
      },
      destroy() { job++; stop(); grip.dispose(); li.dispose(); for (const k in mats) mats[k].dispose && mats[k].dispose(); },
    };
  }, { env: true, fov: 26 }),
});
