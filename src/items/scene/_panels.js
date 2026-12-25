/* Photo panels for ring-gallery and card-orbit. The picture is drawn in WebGL, while the original link
   stays in the DOM on top of it, so clicking, focus, middle-click and screen readers all keep working. */
import { DoubleSide, Mesh, ShaderMaterial, SRGBColorSpace, Texture, Vector2, Vector3 } from '@gyeol/three';
import { NOISE, named } from './_kit.js';
export const photos = async (ctx, renderer) => {
  named(ctx.host);
  const els = [...ctx.host.children].filter((e) => e.querySelector('img')), imgs = els.map((e) => e.querySelector('img'));
  if (!els.length) throw new Error('add children with an <img> inside');
  await Promise.all(imgs.map((i) => { i.loading = 'eager'; return i.decode().catch(() => {}); }));
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return els.map((el, i) => {
    const map = new Texture(imgs[i]); map.colorSpace = SRGBColorSpace; map.anisotropy = aniso; map.needsUpdate = true; return { el, slot: i, map, ratio: (imgs[i].naturalWidth || 1) / (imgs[i].naturalHeight || 1) };
  });
};
export const panel = ({ el, slot, map, ratio: ia }, geo, { w, h, radius = 0.05, shared }) => {
    const a = w / h;
    const u = { ...shared, map: { value: map }, crop: { value: new Vector2(Math.min(1, a / ia), Math.min(1, ia / a)) }, size: { value: new Vector2(w, h) }, rad: { value: radius }, dim: { value: 0 }, far: { value: 0 }, shine: { value: 0 }, lit: { value: 0 } };
    const mat = new ShaderMaterial({ uniforms: u, transparent: true, side: DoubleSide,
      vertexShader: `uniform float bend;uniform vec2 size;varying vec2 q;varying vec3 n,w;void main(){q=uv;vec3 p=position,N=vec3(0.,0.,1.);if(bend>.001){float an=p.x/bend;p=vec3(sin(an)*bend,p.y,cos(an)*bend-bend);N=vec3(sin(an),0.,cos(an));}n=normalMatrix*N;vec4 v=modelViewMatrix*vec4(p,1.);w=v.xyz;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `uniform sampler2D map;uniform vec2 crop,size;uniform float rad,dim,far,shine,lit,dark;uniform vec3 fog,back;varying vec2 q;varying vec3 n,w;${NOISE}
      void main(){vec2 p=(q-.5)*size,b=abs(p)-size*.5+rad;float d=length(max(b,0.))+min(max(b.x,b.y),0.)-rad,e=fwidth(d);float al=smoothstep(e*.5,-e*.5,d);if(al<.01)discard;
        vec2 t=(q-.5)*crop+.5;vec3 c=texture2D(map,t,far*2.6).rgb;vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.),V=normalize(-w);
        if(!gl_FrontFacing)c=mix(back,c,.3)*(.9+.1*kNoise(vec3(p*60.,1.)));
        /* a soft window reflection slides over the gloss as the panel turns */
        vec3 R=reflect(-V,N);float g=smoothstep(.16,.0,abs(R.x*.8+R.y*.55-.42))*.5+smoothstep(.05,.0,abs(R.x*.8+R.y*.55-.72))*.35;if(gl_FrontFacing)c+=g*mix(.2,.13,dark)*(.3+shine);
        c*=mix(1.,.84,smoothstep(.0,.9,1.-abs(dot(N,V)))*.8);c=mix(c,fog,clamp(dim,0.,.96));c+=smoothstep(e*2.4,e*.6,abs(d+e*1.4))*mix(.05,.16,dark)*(1.-dim)+lit*.05;gl_FragColor=vec4(c,al);
      #include <colorspace_fragment>
      }` });
    return { el, slot, mesh: new Mesh(geo, mat), u };
};
const v = new Vector3();
/* put the DOM link exactly over its panel */
export const cover = (ctx, camera, p, w, h, front, bend) => {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [0, 1]]) { const X = a * w / 2; v.set(bend ? Math.sin(X / bend) * bend : X, b * h / 2, bend ? Math.cos(X / bend) * bend - bend : 0).applyMatrix4(p.mesh.matrixWorld).project(camera); const x = (v.x * 0.5 + 0.5) * ctx.width, y = (0.5 - v.y * 0.5) * ctx.height; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  /* a picture on the far side cannot be clicked. Its link waits as a small square in a row along the bottom, so it never lies under another target and still takes focus */
  const s = p.el.style; if (front < 0.6) { x0 = 4 + p.slot * 28; x1 = x0 + 24; y1 = ctx.height - 4; y0 = y1 - 24; }
  s.transform = `translate(${x0.toFixed(1)}px,${y0.toFixed(1)}px)`; s.width = `${(x1 - x0).toFixed(1)}px`; s.height = `${(y1 - y0).toFixed(1)}px`; s.pointerEvents = front >= 0.6 ? 'auto' : 'none'; s.zIndex = Math.round(front * 100); s.setProperty('--front', front.toFixed(3));
};
export const uncover = (list) => list.forEach(({ el }) => { for (const k of ['transform', 'width', 'height', 'pointer-events', 'z-index', '--front']) el.style.removeProperty(k); });
/* a drag that ends on a link must not open it */
export const guard = (ctx, grip, signal) => ctx.host.addEventListener('click', (e) => { if (grip.moved > 8) { e.preventDefault(); e.stopPropagation(); } }, { capture: true, signal });
