import G from '@gyeol/core';
import { film, WIPE } from '../_kit.js';
import { params } from './item.json';
const EDGE = '|/-\\', W = 64, H = 96;
/* glyph strip, sorted by how much ink each glyph really lays down */
const strip = (el, chars) => {
  const cjk = /[ᄀ-ᇿ㄰-㆏가-힣]/.test(chars), w = cjk ? H : W, font = getComputedStyle(el).getPropertyValue(cjk ? '--gy-font-body' : '--gy-font-mono');
  const cv = G.h('canvas', { width: w, height: H }), c = cv.getContext('2d', { willReadFrequently: true });
  const draw = (x, g, ch) => { g.font = `600 ${cjk ? 82 : 92}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(ch, x + w / 2, H * 0.53); };
  const ink = (ch) => { c.clearRect(0, 0, w, H); draw(0, c, ch); let s = 0; const d = c.getImageData(0, 0, w, H).data; for (let i = 3; i < d.length; i += 4) s += d[i]; return s; };
  const list = [...new Set(chars)].map((ch) => [ch, ink(ch)]).sort((a, b) => a[1] - b[1]), top = list.at(-1)[1] || 1;
  const all = [...list.map((x) => x[0]), ...EDGE], out = G.h('canvas', { width: w * all.length, height: H }), g = out.getContext('2d');
  all.forEach((ch, i) => { g.save(); g.beginPath(); g.rect(i * w, 0, w, H); g.clip(); draw(i * w, g, ch); g.restore(); });
  return { out, n: list.length, ratio: w / H, tones: list.map((x) => x[1] / top) };
};
G.media('ascii-image', {
  params, still: true,
  setup(ctx) {
    let tex, s, key;
    return film(params, WIPE + `
uniform sampler2D u_glyphs; uniform float u_n, u_ratio, u_tones[24];
float tone(vec2 c){ vec3 s=vec3(0.); for(int y=0;y<3;y++)for(int x=0;x<3;x++) s+=src(c+(vec2(x,y)-1.)*.33*vec2(u_ratio,1.)*u_cell*u_dpr/u_res).rgb; return clamp((luma(s/9.)-.5)*u_contrast+.5,0.,1.); }
vec4 effect(vec2 uv){
  vec2 cs=floor(vec2(u_ratio,1.)*u_cell*u_dpr+.5), g=gl_FragCoord.xy/cs, id=floor(g), f=g-id; vec2 e=cs/u_res, c=(id+.5)*e;
  float l=tone(c); float d=u_dark>.5?l:1.-l;
  /* pointer: letters shuffle just outside the clear area */
  float r=wipe(c,.55), stir=r*(1.-r)*4.; d=clamp(pow(d,.82)*1.04+(hash21(id)-.5)*.13*smoothstep(.04,.2,d)+stir*(hash21(id+floor(u_time*14.))-.5)*1.2,0.,1.);
  float a=tone(c-vec2(e.x,0.)),b=tone(c+vec2(e.x,0.)),lo=tone(c-vec2(0.,e.y)),hi=tone(c+vec2(0.,e.y)); vec2 gr=vec2(b-a,(hi-lo)*u_ratio);
  float k=0.; for(int i=1;i<int(u_n);i++) k=d>(u_tones[i]+u_tones[i-1])*.5?float(i):k;
  if(length(gr)>mix(.9,.17,u_edges)&&u_edges>0.&&stir<.2){ float an=mod(atan(gr.y,gr.x)+PI_,PI_)/PI_*4.; k=u_n+mod(floor(an+.5),4.); }
  float m=texture(u_glyphs,vec2((k+clamp(f.x,.02,.98))/(u_n+4.),f.y)).a;
  vec3 pic=src(c).rgb, ink=u_color>.5?(u_dark>.5?pic*1.45:pic*.68):mix(u_ink,u_dark>.5?vec3(1.):vec3(0.),.3*d);
  vec3 bg=mix(u_paper,ink,.16*d*d); vec3 o=mix(bg,ink,min(1.,m*1.25)*mix(.75,1.,d));
  return vec4(mix(o,src(uv).rgb,smoothstep(.55,1.,r)),1.);
}`.replaceAll('PI_', '3.14159265'), { frame(ps, c, t, { gl }) {
      const k = c.params.chars + document.fonts.size;
      if (k !== key) {
        key = k; s = strip(ctx.host, c.params.chars.slice(0, 24)); tex ||= gl.createTexture(); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s.out); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.useProgram(ps.program); gl.uniform1fv(gl.getUniformLocation(ps.program, 'u_tones'), new Float32Array(24).map((_, i) => s.tones[i] ?? 1));
      }
      ps.set('u_glyphs', { tex, unit: 5 }); ps.set('u_n', s.n); ps.set('u_ratio', s.ratio);
    } })(ctx);
  },
});
