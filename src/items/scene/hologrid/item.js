import G from '@gyeol/core';
import { scene, Mesh, InstancedBufferGeometry, InstancedBufferAttribute, PlaneGeometry, BufferGeometry, Float32BufferAttribute, LineSegments, ShaderMaterial, Vector3, Vector2, Color } from '@gyeol/three';
import { params } from './item.json';
import { drag, fit, named, noise, pins } from '../_kit.js';
const W = 6;
G.fx('hologrid', {
  params,
  setup: scene((api) => {
    const { root, camera, ctx, fxColors } = api, host = ctx.host, els = [...host.querySelectorAll('[data-at]')]; if (els.length) named(host);
    const u = { t: { value: 0 }, lo: { value: new Color() }, mid: { value: new Color() }, hi: { value: new Color() }, hot: { value: new Color() }, bg: { value: new Color() }, ink: { value: new Color() }, dark: { value: 0 }, dot: { value: 1 }, scan: { value: 1 }, half_: { value: new Vector2(3, 2) }, px: { value: 0.004 }, ptr: { value: new Vector3() } };
    let mesh, base, stems, key, D = 4, H = 1, val = () => 0, near = 9;
    /* Catmull-Rom through the given values, so few numbers still make a smooth sheet */
    const cr = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
    const field = (p) => {
      const v = p.data ? p.data.split(',').map(Number).filter(Number.isFinite) : []; if (!v.length) return { n: 40, m: 26, f: (x, y) => G.clamp(0.34 + noise(x * 2.7 + p.seed, y * 2, p.seed) * 0.85 + noise(x * 6, y * 5, p.seed + 3) * 0.24) };
      const n = Math.max(2, p.cols), m = Math.max(2, Math.ceil(v.length / n)), lo = Math.min(0, ...v), top = Math.max(...v), at = (i, j) => ((v[G.clamp(j, 0, m - 1) * n + G.clamp(i, 0, n - 1)] ?? 0) - lo) / (top - lo || 1);
      return { n, m, f: (x, y) => { const X = x * (n - 1), Y = y * (m - 1), i = Math.min(n - 2, Math.floor(X)), j = Math.min(m - 2, Math.floor(Y)), r = [-1, 0, 1, 2].map((d) => cr(at(i - 1, j + d), at(i, j + d), at(i + 1, j + d), at(i + 2, j + d), X - i)); return G.clamp(cr(...r, Y - j)); } };
    };
    const drop = (m) => { if (m) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } };
    const line = (pos, frag) => { const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); const m = new LineSegments(g, new ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform vec3 ink,hot;uniform float dark;varying vec3 p;void main(){${frag}\n#include <colorspace_fragment>\n}` })); root.add(m); return m; };
    const tags = els.map((el) => { const [x, y] = el.dataset.at.split(',').map(Number); return { el, x: G.clamp(x), y: G.clamp(y), p: new Vector3(), o: new Vector3() }; }), pin = pins(ctx, camera, tags, { gap: 8 });
    const build = () => {
      const p = ctx.params, k = [p.data, p.cols, p.density, p.height, p.seed].join(); if (k === key) return; key = k; [mesh, base, stems].forEach(drop);
      const { n, m, f } = field(p); val = f; D = W * G.clamp((m - 1) / (n - 1), 0.42, 0.85); H = 1.5 * p.height; u.half_.value.set(W / 2, D / 2);
      const nx = Math.round((ctx.low ? 64 : 92) * p.density), ny = Math.round(nx * D / W), a = new Float32Array(nx * ny * 3); for (let j = 0, q = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = i / (nx - 1), y = j / (ny - 1); a[q++] = (x - 0.5) * W; a[q++] = f(x, y); a[q++] = (y - 0.5) * D; }
      const g = new InstancedBufferGeometry(), quad = new PlaneGeometry(2, 2); g.index = quad.index; g.attributes.position = quad.attributes.position; g.setAttribute('at', new InstancedBufferAttribute(a, 3)); g.instanceCount = nx * ny;
      mesh = new Mesh(g, new ShaderMaterial({ uniforms: { ...u, r: { value: W / nx * 0.44 }, h: { value: H } }, transparent: true, depthWrite: false,
        vertexShader: `uniform float t,r,h,dot,scan,px;uniform vec2 half_;uniform vec3 ptr;attribute vec3 at;varying vec2 q;varying float v,w,al;
          void main(){q=position.xy;v=at.y;float s=mod(at.x+half_.x-t*.9,half_.x*2.+3.),ring=smoothstep(.75,0.,length(at.xz-ptr.xy))*ptr.z;w=max(smoothstep(half_.x*2.+3.-1.1,half_.x*2.+3.,s)*scan,ring);
            vec4 e=modelViewMatrix*vec4(at.x,at.y*h+w*.05,at.z,1.);float z=r*dot*(.45+.75*v+w*.5),least=px*-e.z*.8;al=min(1.,z/least);e.xy+=q*max(z,least);gl_Position=projectionMatrix*e;}`,
        fragmentShader: `uniform vec3 lo,mid,hi,hot;uniform float dark;varying vec2 q;varying float v,w,al;void main(){float d=length(q),e=fwidth(d);vec3 c=mix(mix(lo,mid,smoothstep(0.,.5,v)),hi,smoothstep(.55,.95,v));c=mix(c,hot,w*.8);gl_FragColor=vec4(c,smoothstep(1.+e*.5,1.-e*1.2,d)*al*(.62+.38*smoothstep(0.,.35,v+w)));\n#include <colorspace_fragment>\n}` })); mesh.frustumCulled = false; root.add(mesh);
      /* floor: outline and ticks at the data columns and rows */
      const pos = [], Y = -0.12, X0 = W / 2 + 0.12, Z0 = D / 2 + 0.12, seg = (...s) => pos.push(...s); seg(-X0, Y, -Z0, X0, Y, -Z0, X0, Y, -Z0, X0, Y, Z0, X0, Y, Z0, -X0, Y, Z0, -X0, Y, Z0, -X0, Y, -Z0);
      const sx = Math.max(1, Math.ceil(n / 14)), sy = Math.max(1, Math.ceil(m / 10)); for (let i = 0; i < n; i += sx) { const x = (i / (n - 1) - 0.5) * W; seg(x, Y, -D / 2, x, Y, D / 2, x, Y, Z0, x, Y, Z0 + 0.09); } for (let j = 0; j < m; j += sy) { const z = (j / (m - 1) - 0.5) * D; seg(-W / 2, Y, z, W / 2, Y, z, X0, Y, z, X0 + 0.09, Y, z); }
      base = line(pos, 'gl_FragColor=vec4(ink,mix(.17,.22,dark));'); base.renderOrder = -1;
      const st = []; tags.forEach((q) => { const y = val(q.x, q.y) * H; q.o.set((q.x - 0.5) * W, y + 0.42, (q.y - 0.5) * D); st.push(q.o.x, Y, q.o.z, q.o.x, y + 0.42, q.o.z); }); stems = st.length ? line(st, 'gl_FragColor=vec4(mix(ink,hot,.5),.8);') : null; if (stems) stems.renderOrder = 2;
    };
    const grip = drag(ctx, { lo: -0.3, hi: 0.6, gain: 0.005 }), cut = new Vector3(), dir = new Vector3();
    const size = () => { if (!camera.aspect) return; near = (fit(camera, W * 0.56 + (tags.length ? 0.25 : 0), D * 0.34 + H * 0.5 + 0.35) + D * 0.36) / ctx.params.zoom; u.px.value = Math.tan(camera.fov * Math.PI / 360) * 2 / ctx.height; };
    const update = () => { const c = fxColors(), p = ctx.params, d = ctx.dark; build(); u.lo.value.copy(c[1]).lerp(c[0], d ? 0.35 : 0.15); u.mid.value.copy(c[0]).lerp(c[1], d ? 0 : 0.5); u.hi.value.copy(d ? c[3] : c[2]); u.hot.value.copy(c[2]); if (!d) u.hot.value.lerp(c[1], 0.1); u.bg.value.copy(c.bg); u.ink.value.copy(api.col('text')); u.dark.value = d ? 1 : 0; u.dot.value = p.dot; u.scan.value = p.scan && !G.reduced ? 1 : 0; size(); };
    update();
    return {
      update, resize() { size(); pin.measure(); },
      frame(t, dt) {
        u.t.value = t; grip.step(dt); const x = ctx.pointer.x - 0.5, y = ctx.pointer.y - 0.5, h = 0.5 + grip.pitch - y * 0.1 + (camera.aspect < 0.8 ? 0.2 : 0); root.rotation.y = -0.42 + grip.yaw + x * 0.25 + (G.reduced ? 0 : Math.sin(t * 0.13) * 0.12);
        camera.position.set(0, Math.sin(h) * near + H * 0.35, Math.cos(h) * near); camera.lookAt(0, H * 0.3, 0); root.updateMatrixWorld(true); camera.updateMatrixWorld();
        /* the pointer lights the dots under it */
        dir.set(ctx.pointer.x * 2 - 1, 1 - ctx.pointer.y * 2, 0.5).unproject(camera).sub(camera.position); cut.copy(camera.position).addScaledVector(dir, (H * 0.35 - camera.position.y) / dir.y); root.worldToLocal(cut); u.ptr.value.set(cut.x, cut.z, ctx.pointer.over);
        for (const q of tags) root.localToWorld(q.p.copy(q.o)); pin.place(Math.max(0, dt));
      },
      destroy() { grip.dispose(); pin.clear(); },
    };
  }, { tone: false, fov: 26 }),
});
