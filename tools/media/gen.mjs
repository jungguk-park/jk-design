#!/usr/bin/env node
/* Render the sample pictures in src/media from the GLSL in ./scenes.
   node tools/media/gen.mjs dune,sea [--spp 96] [--scale 1] [--out DIR]   (needs python3 + Pillow for WebP)
   node tools/media/gen.mjs loop [--frames 180]                           (needs ffmpeg)
   Without --out the results go to src/media. */
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { launch } from '../browser.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), a = process.argv.slice(2), g = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; };
const OUT = path.resolve(g('out', path.join(HERE, '../../src/media'))), S = +g('scale', 1), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'gy-media-')); fs.mkdirSync(OUT, { recursive: true });
const SPP = { dune: 48, 'dune-depth': 16, sea: 96, ridge: 12, paper: 400, bloom: 400, city: 96, still: 500, forest: 24, loop: 90 };
/* lens glow for the night view; gentle denoise for the path-traced ones */
const GLOW = `from PIL import ImageFilter,ImageChops
b=im.point(lambda v:max(0,v-120)*2)
for r,k in ((4,.34),(16,.30),(52,.26)): im=ImageChops.screen(im,b.filter(ImageFilter.GaussianBlur(r*im.width/1600)).point(lambda v,k=k:int(v*k)))`, CLEAN = `import cv2,numpy as np
im=Image.fromarray(cv2.fastNlMeansDenoisingColored(np.array(im),None,2.2,2.2,5,15))`;
const POST = { city: GLOW, still: CLEAN, paper: CLEAN, bloom: CLEAN };
const read = (f) => fs.readFileSync(path.join(HERE, 'scenes', f), 'utf8'), common = read('_common.glsl');
const b = await launch(), p = await b.newPage(); p.on('console', (m) => m.type() === 'error' && console.log(m.text())); await p.goto('about:blank');
await p.evaluate(() => {
  window.open_ = (frag, w, h) => {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const gl = cv.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false }); gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_float_blend');
    const prog = (fs) => { const pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0,1);}'], [gl.FRAGMENT_SHADER, fs]]) { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); gl.attachShader(pr, sh); } gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); return pr; };
    const A = prog(frag), B = prog('#version 300 es\nprecision highp float;uniform sampler2D t;uniform float n;out vec4 o;void main(){vec3 c=texelFetch(t,ivec2(gl_FragCoord.xy),0).rgb/n;uvec2 q=uvec2(gl_FragCoord.xy);uint h=q.x*1664525u+q.y*22695477u;h^=h>>15;h*=2246822519u;h^=h>>13;o=vec4(c+(float(h&255u)/255.-.5)/255.,1);}');
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.viewport(0, 0, w, h);
    const px = new Uint8Array(4), U = (n) => gl.getUniformLocation(A, n);
    window.shoot_ = async (spp, time, type) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(A); gl.uniform2f(U('R'), w, h); gl.uniform1f(U('T'), time); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.enable(gl.SCISSOR_TEST);
      const K = 4; for (let i = 0; i < spp; i++) { gl.uniform1i(U('F'), i); for (let y = 0; y < K; y++) for (let x = 0; x < K; x++) { gl.scissor(Math.floor(x * w / K), Math.floor(y * h / K), Math.ceil(w / K), Math.ceil(h / K)); gl.drawArrays(gl.TRIANGLES, 0, 3); } if (i % 4 === 3) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, new Float32Array(4)); }
      gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(B); gl.uniform1f(gl.getUniformLocation(B, 'n'), spp); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return cv.toDataURL(type || 'image/png', 1).split(',')[1];
    };
  };
});
for (const n of a[0].split(',')) {
  const t0 = Date.now();
  if (/^p\d$/.test(n)) { const svg = (await import('./faces.mjs')).faces[n]; await p.setViewportSize({ width: 800, height: 800 }); await p.setContent(`<body style="margin:0">${svg}</body>`); const f = path.join(TMP, n + '.png'); await p.screenshot({ path: f }); execFileSync('python3', ['-c', `from PIL import Image;Image.open(${JSON.stringify(f)}).convert('RGB').resize((400,400),Image.LANCZOS).save(${JSON.stringify(path.join(OUT, n + '.webp'))},quality=86,method=6)`]); console.log(n); continue; }
  const src = n === 'dune-depth' ? 'dune.glsl' : n === 'loop' ? 'still.glsl' : n + '.glsl', W = Math.round((n === 'loop' ? 1280 : 1600) * S), H = Math.round((n === 'loop' ? 720 : 1000) * S), spp = +g('spp', SPP[n]);
  await p.evaluate(([f, w, h]) => window.open_(f, w, h), ['#version 300 es\nprecision highp float;precision highp int;\n' + (n === 'dune-depth' ? '#define DEPTH\n' : n === 'loop' ? '#define LOOP\n' : '') + common + (/^(still|paper|bloom|loop)$/.test(n) ? read('_path.glsl') : '') + read(src) + '\nvoid main(){ seed(uvec2(gl_FragCoord.xy), uint(F)); vec2 j=vec2(rnd(),rnd()); vec2 uv=(gl_FragCoord.xy-.5+j)/R; O=vec4(render(uv,(uv*2.-1.)*vec2(R.x/R.y,1.)),1.); }', W, H]);
  if (n === 'loop') {
    const N = +g('frames', 180), only = g('only'), list = only ? only.split(',').map(Number) : Array.from({ length: N }, (_, i) => i);
    for (const i of list) fs.writeFileSync(path.join(only ? OUT : TMP, `f${String(i).padStart(3, '0')}.png`), Buffer.from(await p.evaluate(([s, t]) => window.shoot_(s, t), [spp, i / N]), 'base64'));
    if (!only) { execFileSync('python3', ['-c', `import cv2,glob;from multiprocessing import Pool
def f(p): cv2.setNumThreads(1);cv2.imwrite(p,cv2.fastNlMeansDenoisingColored(cv2.imread(p),None,3,3,5,15))
if __name__=='__main__': Pool(16).map(f,glob.glob(${JSON.stringify(TMP)}+'/f*.png'))`]); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(N / 6), '-i', path.join(TMP, 'f%03d.png'), '-vf', 'hqdn3d=3:3:2:2,scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-preset', 'veryslow', '-crf', g('crf', '25'), '-g', '6', '-keyint_min', '6', '-sc_threshold', '0', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', '-an', path.join(OUT, 'loop.mp4')]); }
  } else {
    const f = path.join(TMP, n + '.png'); fs.writeFileSync(f, Buffer.from(await p.evaluate(([s]) => window.shoot_(s, 0), [spp]), 'base64'));
    execFileSync('python3', ['-c', `from PIL import Image;import os
im=Image.open(${JSON.stringify(f)}).convert('RGB');o=${JSON.stringify(path.join(OUT, n + '.webp'))}
${POST[n] || ''}
for q in (${n === 'dune-depth' ? 90 : 84},80,76,72,66,60,54):
  im.save(o,quality=q,method=6)
  if os.path.getsize(o)<178000: break
print(q,os.path.getsize(o))`], { stdio: 'inherit' });
  }
  console.log(n, ((Date.now() - t0) / 1000).toFixed(1) + 's');
}
await b.close(); fs.rmSync(TMP, { recursive: true, force: true });
