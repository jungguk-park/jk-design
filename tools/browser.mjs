/* Shared: static server + Chromium with working WebGL. */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { chromium, firefox, webkit } from 'playwright';
const MIME = { html: 'text/html;charset=utf-8', css: 'text/css', js: 'text/javascript', json: 'application/json', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', woff2: 'font/woff2', mp4: 'video/mp4', webm: 'video/webm', glb: 'model/gltf-binary' };
/* mounts: {'/': dir, '/dist/': dir}; virtual: {'/x.html': () => html} */
export const serve = (mounts, virtual = {}) => new Promise((ok) => {
  const keys = Object.keys(mounts).sort((a, b) => b.length - a.length);
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    if (u === '/favicon.ico') { r.writeHead(204); return r.end(); }
    if (virtual[u]) { r.writeHead(200, { 'content-type': MIME.html }); return r.end(virtual[u]()); }
    const k = keys.find((k) => u.startsWith(k)); let f = k && path.join(mounts[k], u.slice(k.length)); if (f && fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!f || !fs.existsSync(f)) { r.writeHead(404); return r.end('404'); }
    const size = fs.statSync(f).size, h = { 'content-type': MIME[f.split('.').pop()] || 'application/octet-stream', 'accept-ranges': 'bytes' }, m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || '');
    if (m) { const a = +m[1], b = m[2] ? +m[2] : size - 1; r.writeHead(206, { ...h, 'content-range': `bytes ${a}-${b}/${size}`, 'content-length': b - a + 1 }); return fs.createReadStream(f, { start: a, end: b }).pipe(r); }
    r.writeHead(200, { ...h, 'content-length': size }); fs.createReadStream(f).pipe(r);
  });
  srv.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${srv.address().port}`, close: () => srv.close() }));
});
const findChrome = () => {
  if (fs.existsSync(chromium.executablePath())) return undefined;
  const d = path.join(os.homedir(), '.cache/ms-playwright'); const v = fs.readdirSync(d).filter((x) => /^chromium-\d+$/.test(x)).sort((a, b) => b.split('-')[1] - a.split('-')[1]);
  for (const x of v) for (const s of ['chrome-linux64/chrome', 'chrome-linux/chrome']) if (fs.existsSync(path.join(d, x, s))) return path.join(d, x, s);
};
/* soft: CPU rendering. Slower, but independent of how busy the GPU is */
/* GY_BROWSER=firefox|webkit: the other two engines (npx playwright install firefox webkit). Headless Firefox has no WebGL: for those items run `GY_HEADED=1 xvfb-run -a node tools/test.mjs items --gl`. WebKit here is the Linux port: close to Safari, not Safari */
export const ENGINE = process.env.GY_BROWSER || 'chromium';
export const launch = (soft = !!process.env.GY_SOFT) => ENGINE === 'firefox' ? firefox.launch({ headless: !process.env.GY_HEADED, env: { ...process.env, LIBGL_ALWAYS_SOFTWARE: '1' }, firefoxUserPrefs: { 'webgl.force-enabled': true } }) : ENGINE === 'webkit' ? webkit.launch() : chromium.launch({ executablePath: findChrome(), args: ['--headless=new', ...(soft ? ['--use-gl=angle', '--use-angle=swiftshader'] : ['--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan', '--enable-gpu']), '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--hide-scrollbars'] });
export const collect = (page) => { const log = []; page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver Message|Automatic fallback|name records are not sorted|interactive-widget|WebGL context was lost\.|incurring lazy initialization|no further warnings will be reported|destination rect smaller than the viewport rect|bounce tracker/.test(m.text())) log.push(`[${m.type()}] ${m.text()}`); }); page.on('pageerror', (e) => log.push('[pageerror] ' + e.message)); page.on('requestfailed', (r) => { if (ENGINE === 'webkit' && /\.mp4$/.test(r.url())) return; /* the Linux WebKit build has no H.264 */ if (!/ERR_ABORTED/.test(r.failure()?.errorText || '')) log.push('[request] ' + r.url()); }); page.on('response', (r) => { if (r.status() >= 400) log.push(`[${r.status()}] ${r.url()}`); }); return log; };
