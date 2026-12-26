/* scene(build, opts): setup for G.fx backed by Three.js. Handles renderer, size, theme, disposal. */
import { ACESFilmicToneMapping, Color, DoubleSide, Group, Mesh, MeshBasicMaterial, PMREMGenerator, PerspectiveCamera, PlaneGeometry, SRGBColorSpace, Scene, WebGLRenderer } from 'three';
import G from '@gyeol/core';

export const scene = (build, { fov = 35, z = 6, alpha = true, antialias = true, tone = true, env = false } = {}) => async (ctx) => {
  /* made here rather than by three, which logs several errors when WebGL is missing */
  const context = ctx.canvas.getContext('webgl2', { alpha: true, depth: true, stencil: false, antialias: antialias && !ctx.low, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!context) throw Object.assign(new Error('WebGL2 is not available'), { name: 'NoWebGL' });
  const renderer = new WebGLRenderer({ canvas: ctx.canvas, context, alpha });
  renderer.outputColorSpace = SRGBColorSpace;
  if (tone) { renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1; }
  const sc = new Scene(), camera = new PerspectiveCamera(fov, 1, 0.1, 200); camera.position.z = z;
  const root = new Group(); sc.add(root);
  const api = { renderer, scene: sc, camera, root, ctx, G,
    col: (n) => { const c = ctx.color(n); return new Color().setRGB(c[0], c[1], c[2], SRGBColorSpace); },
    fxColors: () => { const c = ctx.colors(), to = (a) => new Color().setRGB(a[0], a[1], a[2], SRGBColorSpace); const o = c.map(to); o.bg = to(c.bg); return o; },
    /* soft studio environment coloured by the theme; cheap replacement for an HDR file */
    studio: () => {
      const c = api.fxColors(), look = [ctx.dark, ...[...c, c.bg].map((x) => x.getHex())].join(); if (look === api._look) return api._env.texture; api._look = look;
      const s = new Scene(); s.background = c.bg.clone().multiplyScalar(ctx.dark ? 0.25 : 0.38);
      const add = (color, x, y, zz, w, h, k) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: color.clone().multiplyScalar(k), side: DoubleSide })); m.position.set(x, y, zz); m.lookAt(0, 0, 0); s.add(m); };
      add(new Color('#fff'), 0, 6, 2, 8, 4, ctx.dark ? 5 : 3.2); add(c[0], -6, 1, 2, 3, 7, ctx.dark ? 4 : 1.6); add(c[2], 6, -1, 1, 2, 6, ctx.dark ? 4 : 1.6); add(new Color('#fff'), 2, 1, 7, 1.2, 5, ctx.dark ? 3 : 2); add(c[1], 0, -6, 0, 9, 5, ctx.dark ? 2 : 0.8);
      const g = new PMREMGenerator(renderer), rt = g.fromScene(s, 0.035); if (api._env) api._env.dispose(); api._env = rt; sc.environment = rt.texture; sc.environmentIntensity = ctx.dark ? 1 : 0.8;
      g.dispose(); s.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } });
      return rt.texture;
    } };
  if (env) api.studio();
  const item = (await build(api)) || {};
  return {
    resize(w, h, dpr) { renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); item.resize && item.resize(w, h); },
    update(p) { if (env) api.studio(); item.update && item.update(p); },
    frame(t, dt) { item.frame && item.frame(t, dt); item.render ? item.render() : renderer.render(sc, camera); },
    destroy() {
      item.destroy && item.destroy(); if (api._env) api._env.dispose();
      sc.traverse((o) => { if (o.geometry) o.geometry.dispose(); for (const m of [].concat(o.material || [])) { for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose(); m.dispose(); } });
      renderer.dispose(); if (!context.isContextLost()) renderer.forceContextLoss();
    },
  };
};
