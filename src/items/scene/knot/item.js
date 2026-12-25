import G from '@gyeol/core';
import { scene, Mesh, TorusKnotGeometry, MeshPhysicalMaterial, DirectionalLight } from '@gyeol/three';
import { params } from './item.json';
import { fit } from '../_kit.js';
G.fx('knot', {
  params,
  setup: scene(({ root, scene: sc, camera, ctx, fxColors }) => {
    const mat = new MeshPhysicalMaterial(), mesh = new Mesh(undefined, mat); root.add(mesh);
    const sun = new DirectionalLight('#fff', 2.2); sun.position.set(3, 5, 4); sc.add(sun);
    const update = () => {
      const p = ctx.params; mesh.geometry.dispose(); mesh.geometry = new TorusKnotGeometry(1, p.tube, ctx.low ? 160 : 320, 40, p.p, p.q);
      mat.color.copy(fxColors()[2]); mat.metalness = p.finish === 'metal' ? 1 : 0; mat.roughness = { lacquer: 0.22, metal: 0.24, matte: 0.85 }[p.finish]; mat.clearcoat = p.finish === 'lacquer' ? 1 : 0; mat.clearcoatRoughness = 0.06;
    };
    update();
    return {
      resize() { camera.position.z = Math.max(6.4, fit(camera, 1.95, 1.5) + 0.6); },
      update,
      frame(t) { root.rotation.y = t * 0.4 + (ctx.pointer.x - 0.5) * 1.1; root.rotation.x = t * 0.17 + (ctx.pointer.y - 0.5) * 0.8; },
    };
  }, { env: true }),
});
