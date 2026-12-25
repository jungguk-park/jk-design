import G from '@gyeol/core';
import { shader, texture, upload } from '@gyeol/gl';
import { KIT } from '../_kit.js';
import { params } from './item.json';

const SETS = { jamo: 'ㆍㅡㅣㄱㄴㅅㅇㅏㅗㅈㅊㅌㅁㅎㅂㅍㄲㅆㅃ', syllable: '그이소시라나모바하달물빛결숲흙볕뿔꿈밝뷁', symbol: '.:-~=+*<>?/|%&#@$', digit: '1723450698' };
/* glyphs sorted by how much ink they carry, drawn at the exact device size */
const atlas = (px, chars, font) => {
  const cv = document.createElement('canvas'), x = cv.getContext('2d', { willReadFrequently: true }), n = chars.length; cv.width = px * n; cv.height = px;
  const put = (list) => { x.clearRect(0, 0, cv.width, px); x.font = `500 ${Math.round(px * 0.88)}px ${font}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; list.forEach((c, i) => x.fillText(c, (i + 0.5) * px, px * 0.54)); };
  put(chars);
  const ink = chars.map((c, i) => { const d = x.getImageData(i * px, 0, px, px).data; let s = 0; for (let k = 3; k < d.length; k += 4) s += d[k]; return [c, s]; });
  put(ink.sort((a, b) => a[1] - b[1]).map((a) => a[0]));
  return cv;
};
const state = new WeakMap();

G.fx('ascii-field', {
  params,
  setup: shader(params, KIT + `
uniform sampler2D u_glyph; uniform float u_n;
float tone(vec2 q){ float t=u_time*.09; vec2 a=vec2(snoise(q*.6+t),snoise(q*.6+vec2(4.,-t))); float r=1.-abs(snoise(q*vec2(.5,.8)+a*.75+vec2(t,0.))); return r*r*.75+.35*snoise(q*.4+a*.4+9.-t)+.12; }
vec4 effect(vec2 uv, vec2 p){
  float cp=max(4.,floor(u_cell*u_dpr+.5)); vec2 g=gl_FragCoord.xy/cp, id=floor(g), f=g-id; vec2 q=((id+.5)*cp*2./u_res-1.)*vec2(u_res.x/u_res.y,1.);
  float v=tone(q*u_scale)*mix(.1,1.,quiet(gl_FragCoord.xy/u_res,u_quiet)), hot=u_over*exp(-9.*dot(q-u_ptr.xy,q-u_ptr.xy)); v+=hot*.55;
  float r=hash21(id), tick=floor(u_time*(.4+2.6*u_flicker)+r*7.), j=(hash21(id+tick*3.7)-.5)*.22*step(.02,u_flicker);
  float lv=clamp(v,0.,1.), k=clamp(floor((lv+j)*(u_n+1.)),0.,u_n); float ink=k<.5?0.:texture(u_glyph,vec2((k-1.+f.x)/u_n,f.y)).a;
  float edge=smoothstep(.0,.14,v);
  vec3 bg=okm(u_bg,u_c1,mix(.05,.05,u_dark)+.1*lv); vec3 col=mix(okm(okm(u_c1,u_bg,.2),u_c2,smoothstep(.2,.8,lv)),okm(u_c2,u_c1,smoothstep(.1,.65,lv)),u_dark);
  col=okm(col,mix(u_c3,u_c4,u_dark*.5),max(smoothstep(.78,1.02,v+j*.6),hot*.9)); float al=mix(.3,1.,smoothstep(.0,.8,lv))*mix(.55,1.3,u_contrast)*edge;
  return vec4(okm(bg,col,ink*min(al,1.)),1.);
}`, {
    frame(ps, ctx) {
      const gl = ctx.canvas.getContext('webgl2'), px = Math.max(4, Math.floor(ctx.params.cell * ctx.dpr + 0.5)), key = px + ctx.params.set;
      let s = state.get(ctx.canvas);
      if (!s) {
        state.set(ctx.canvas, s = { tex: texture(gl) });
        s.font = getComputedStyle(ctx.host).fontFamily;
        /* redraw once the web font for these glyphs has arrived */
        document.fonts.load(`500 20px ${s.font}`, SETS[ctx.params.set]).then(() => { s.key = ''; ctx.redraw(); }, () => {});
      }
      if (s.key !== key) { s.key = key; s.chars = [...SETS[ctx.params.set]]; upload(gl, s.tex, atlas(px, s.chars, s.font)); }
      ps.set('u_glyph', { tex: s.tex, unit: 0 }); ps.set('u_n', s.chars.length);
    },
  }),
});
