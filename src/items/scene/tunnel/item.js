import G from '@gyeol/core';
import { scene, Mesh, PlaneGeometry, ShaderMaterial, Vector2, Color } from '@gyeol/three';
import { params } from './item.json';
import { NOISE, scrolled } from '../_kit.js';
const GAP = 1.7;
/* Sheets of paper with a hole in each. The hole is an SDF, so its edge, thickness and the shadow
   of the sheet in front all come from one function and no shadow map is needed. */
const HOLE = `uniform float shape,seed;float hole(vec2 p,float k){
  if(shape<.5){p.y+=.25;vec2 q=vec2(abs(p.x),p.y);return q.y>0.?length(q)-1.15:max(q.x-1.15,-q.y-1.1);}
  if(shape<1.5)return length(p)-1.3;
  if(shape<2.5){vec2 q=abs(p)-vec2(1.05,1.25);return length(max(q,0.))+min(max(q.x,q.y),0.)-.08;}
  float a=atan(p.y,p.x);return (length(p)-1.3-.34*kNoise(vec3(cos(a)*1.3,sin(a)*1.3,k*.55+seed)))*.85;}`;
G.fx('tunnel', {
  params,
  setup: scene((api) => {
    const { root, camera, ctx, fxColors } = api, geo = new PlaneGeometry(80, 50), sun = { value: new Color() }, bg = { value: new Color() }, dark = { value: 0 }, shape = { value: 0 }, seed = { value: 0 }; let sheets = [], prog = 0, z = 0, stop, n = 0;
    const path = (i) => [Math.sin(i * 0.62) * 0.55 * ctx.params.bend * G.clamp(camera.aspect, 0.35, 1), Math.sin(i * 0.41 + 1) * 0.3 * ctx.params.bend];
    const end = new Mesh(new PlaneGeometry(160, 100), new ShaderMaterial({ uniforms: { sun, bg, dark, c: { value: new Color() } }, depthWrite: false, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 sun,bg,c;uniform float dark;varying vec2 p;void main(){float r=length(p-vec2(0.,.3)),w=fwidth(r);vec3 k=mix(bg,c,exp(-r*.42)*mix(.45,.5,dark));k=mix(k,sun,smoothstep(1.25+w,1.25-w,r));gl_FragColor=vec4(k,1.);\n#include <colorspace_fragment>\n}' })); end.renderOrder = -999; root.add(end);
    const make = () => {
      sheets.forEach((s) => { s.removeFromParent(); s.material.dispose(); }); n = ctx.params.layers;
      sheets = Array.from({ length: n }, (_, i) => { const [x, y] = path(i), [px, py] = path(i - 1), m = new Mesh(geo, new ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { bg, dark, shape, seed, col: { value: new Color() }, k: { value: i }, off: { value: new Vector2(x - px, y - py) }, fog: { value: 0 }, first: { value: i ? 0 : 1 } },
        vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `${NOISE}${HOLE}uniform vec3 col,bg;uniform vec2 off;uniform float k,fog,first,dark;varying vec2 p;
          void main(){float d=hole(p,k),w=fwidth(d);float al=smoothstep(-w,w,d);if(al<.004)discard;
          /* light comes from the upper left, so the sheet in front throws its shadow down and right */
          float s=first>.5?1.:smoothstep(.34,-.3,hole(p+off-vec2(.3,-.36),k-1.));float near=first>.5?1.:smoothstep(.9,-.6,hole(p+off,k-1.));
          vec3 c=mix(pow(col,vec3(1.4))*.7,col,s)*(.86+.14*near);
          /* fibres, and the cut edge of thick paper catching light on the lower right */
          c*=1.+kNoise(vec3(p*vec2(26.,30.),k))*.05+kNoise(vec3(p*vec2(3.,110.),k+4.))*.035;
          vec2 e=vec2(.02,0.),g=normalize(vec2(hole(p+e.xy,k)-d,hole(p+e.yx,k)-d)+1e-5);float rim=smoothstep(.05,.03,d);c=mix(c,mix(col*.62,mix(col,vec3(1.),.62),smoothstep(-.6,.8,dot(g,vec2(.62,-.78)))),rim);
          gl_FragColor=vec4(mix(c,bg,fog),al);\n#include <colorspace_fragment>\n}` })); m.position.set(x, y, -i * GAP); m.renderOrder = -i; root.add(m); return m; });
      const [ex, ey] = path(n - 1); end.position.set(ex, ey, -(n + 3) * GAP);
    };
    const update = () => {
      const p = ctx.params, c = fxColors(), w = new Color('#fff'), d = ctx.dark; if (p.layers !== n) make(); dark.value = d ? 1 : 0; bg.value.copy(c.bg); shape.value = { arch: 0, circle: 1, door: 2, cave: 3 }[p.shape]; seed.value = p.seed; end.material.uniforms.c.value.copy(c[3]); sun.value.copy(c[2]).lerp(c[3], 0.12);
      /* the walk goes through the palette: deep, main, warm, light */
      const stops = [c[1], c[0], c[0].clone().lerp(w, d ? 0.15 : 0.45), c[3], c[2].clone().lerp(c[3], 0.35)]; sheets.forEach((s, i) => { const [x, y] = path(i), [px, py] = path(i - 1), f = i / Math.max(1, n - 1) * (stops.length - 1), a = Math.min(stops.length - 2, Math.floor(f)); s.position.x = x; s.position.y = y; s.material.uniforms.off.value.set(x - px, y - py); s.material.uniforms.col.value.copy(stops[a]).lerp(stops[a + 1], f - a).multiplyScalar(d ? 0.82 : 1); });
    };
    update(); stop = scrolled(ctx, (v) => { prog = v; });
    return {
      update, resize(w, h) { camera.fov = w < h ? 62 : 46; camera.updateProjectionMatrix(); update(); },
      frame(t, dt) {
        const p = ctx.params, to = p.progress >= 0 ? p.progress : prog; z = dt > 0 && !G.reduced ? z + (to - z) * (1 - Math.exp(-dt * 8)) : to;
        const at = z * (n - 0.4) * GAP, i = at / GAP, [x, y] = path(Math.max(0, i - 1.6)), [lx, ly] = path(i + 0.8), px = (ctx.pointer.x - 0.5) * 0.5, py = (0.5 - ctx.pointer.y) * 0.35, sway = G.reduced ? 0 : 1;
        const back = 3.7 - 0.6 * z; camera.position.set(x + px + Math.sin(t * 0.5) * 0.05 * sway, y + py + Math.sin(t * 0.37) * 0.04 * sway, back - at); camera.lookAt(lx, ly, back - at - 5.2);
        sheets.forEach((s, j) => { const d = camera.position.z - s.position.z; s.visible = d > 0.12; s.material.uniforms.fog.value = G.clamp((d - 4) / 26) * 0.72; });
      },
      destroy() { stop(); geo.dispose(); },
    };
  }, { tone: false, alpha: false, fov: 46 }),
});
