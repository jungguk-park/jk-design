import G from '@gyeol/core';
import { texture } from '@gyeol/gl';
import { film } from '../_kit.js';
import { params } from './item.json';
G.media('depth-parallax', {
  params, start: 0,
  async setup(ctx) {
    const im = new Image(); im.crossOrigin = 'anonymous'; im.src = ctx.params.depth; await im.decode();
    let tex;
    return film(params, `
uniform sampler2D u_depthmap; uniform vec2 u_look;
float D(vec2 p){ return texture(u_depthmap,cover(p,u_size)).r; }
vec4 effect(vec2 uv){
  vec2 v=u_look*.085*u_strength; vec2 b=(uv-.5)*(1.-.10*u_strength)+.5;
  /* march from the nearest layer back until the surface is met, so near things cover far ones */
  const float N=28.; float h=1., pd=0., ph=1.; vec2 p=b; for(float i=0.;i<=N;i++){ h=1.-i/N; p=b-v*(h-u_focus); float d=D(p); if(d>=h){ float a=ph-pd, c=d-h; float k=a/(a+c+1e-5); h=mix(ph,h,k); p=b-v*(h-u_focus); break; } pd=d; ph=h; }
  return vec4(src(p).rgb,1.);
}`, { frame(ps, c, t, { gl }) {
      if (!tex) { gl.activeTexture(gl.TEXTURE5); tex = texture(gl, im); }
      const q = c.pointer, d = c.reduced ? 0 : c.params.drift * (1 - q.over), k = c.reduced ? 0 : 1;
      ps.set('u_depthmap', { tex, unit: 5 }); ps.set('u_look', [k * (q.x - 0.5) * 1.6 * q.over + d * Math.sin(t * 0.55), k * ((0.5 - q.y) * 1.1 * q.over + (c.scroll - 0.5) * 0.7) + d * 0.45 * Math.cos(t * 0.41)]);
    } })(ctx);
  },
});
