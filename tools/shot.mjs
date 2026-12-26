#!/usr/bin/env node
/* Render item demos or a page and screenshot them.
   node tools/shot.mjs <item,item|path.html> --out DIR [--theme gyeol,noir] [--mode light,dark] [--width 1200]
     [--example 0] [--wait 1200] [--hover "css"] [--click "css"] [--scroll 600] [--eval "js"] [--frames 3 --gap 500] [--reduced] [--forced] [--full] [--touch]
   --forced: forced-colors (Windows high contrast), Chromium only */
import path from 'node:path'; import fs from 'node:fs'; import os from 'node:os'; import { build, ROOT } from './build.mjs'; import { serve, launch, collect } from './browser.mjs';
const a = process.argv.slice(2), g = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; }, f = (k) => a.includes('--' + k);
const what = a[0]; if (!what || what.startsWith('--')) { console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('*/')[0]); process.exit(1); }
const OUT = path.resolve(g('out', path.join(os.tmpdir(), 'gyeol-shots'))); fs.mkdirSync(OUT, { recursive: true });
const dist = path.join(OUT, '_dist');
const { registry, errors } = await build({ out: dist, quiet: true, assets: false });
const isPage = what.endsWith('.html'), names = isPage ? [] : what.split(',');
const mine = errors.filter((e) => names.some((n) => e.includes('/' + n + ':'))); if (mine.length) { console.error('BUILD ERRORS\n' + mine.join('\n')); process.exit(1); }
const page = (it, theme, mode) => () => `<!doctype html><html lang="ko" data-theme="${theme}" data-mode="${mode}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${it.title}</title><link rel="stylesheet" href="/dist/gyeol.css">${['marketing', 'mobile', 'content', 'asset'].map((p) => `<link rel="stylesheet" href="/dist/packs/${p}.css">`).join('')}<script src="/dist/gyeol.js" defer></script><style>.ex{padding:24px}.ex>h6{font:600 12px/1 monospace;color:var(--gy-text-3);margin:0 0 12px;letter-spacing:0}</style></head><body>${it.examples.filter((_, i) => g('example') == null || +g('example') === i).map((e) => `<section class="ex" ${e.opts.wide ? 'style="padding-inline:0"' : ''}><h6>${e.title}</h6>${e.html.replaceAll('{{media}}', '/dist/media')}</section>`).join('')}</body></html>`;
const virtual = {}; const jobs = [];
for (const theme of g('theme', 'gyeol').split(',')) for (const mode of g('mode', 'light').split(',')) {
  if (isPage) jobs.push({ id: path.basename(path.dirname(path.resolve(what))) + '-' + path.basename(what, '.html'), url: '/' + path.relative(ROOT, path.resolve(what)), theme, mode });
  for (const n of names) { const it = registry.items.find((i) => i.name === n); if (!it) { console.error('unknown item', n); process.exit(1); } const u = `/_demo/${n}-${theme}-${mode}.html`; virtual[u] = page(it, theme, mode); jobs.push({ id: n, url: u, theme, mode }); }
}
const T0 = Date.now(); const srv = await serve({ '/dist/': dist, '/dist/fonts/': path.join(ROOT, 'dist/fonts'), '/dist/media/': path.join(ROOT, 'src/media'), '/': ROOT }, virtual), br = await launch(); let bad = 0;
const run = async (j) => {
  const W = +g('width', 1200), cx = await br.newContext({ viewport: { width: W, height: +g('height', W < 600 ? 844 : 800) }, deviceScaleFactor: +g('dpr', 1), reducedMotion: f('reduced') ? 'reduce' : 'no-preference', colorScheme: j.mode === 'dark' ? 'dark' : 'light', forcedColors: f('forced') ? 'active' : 'none', hasTouch: f('touch'), isMobile: f('touch') });
  const p = await cx.newPage(), log = collect(p);
  await p.goto(srv.url + j.url, { waitUntil: 'load' });
  if (isPage && (g('theme') || g('mode'))) await p.evaluate(([t, m]) => { if (t) document.documentElement.dataset.theme = t; if (m) document.documentElement.dataset.mode = m; }, [g('theme') && j.theme, g('mode') && j.mode]);
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(+g('wait', 1200));
  if (g('scroll')) { await p.mouse.move(W / 2, 300); await p.mouse.wheel(0, +g('scroll')).catch(() => p.evaluate((y) => scrollBy(0, y), +g('scroll'))); /* mobile WebKit has no wheel */ await p.waitForTimeout(700); }
  if (g('click')) { await p.click(g('click')); await p.waitForTimeout(600); }
  if (g('hover')) { await p.hover(g('hover')); await p.waitForTimeout(600); }
  if (g('eval')) { const r = await p.evaluate(g('eval')); if (r !== undefined) console.log('eval:', JSON.stringify(r)); await p.waitForTimeout(500); }
  const ov = await p.evaluate(() => document.documentElement.scrollWidth) - p.viewportSize().width; if (ov > 1) log.push(`[layout] horizontal overflow ${ov}px`);
  for (let i = 0; i < +g('frames', 1); i++) { const file = path.join(OUT, `${j.id}-${j.theme}-${j.mode}${W !== 1200 ? '-' + W : ''}${f('forced') ? '-forced' : ''}${+g('frames', 1) > 1 ? '-f' + i : ''}.png`); await p.screenshot({ path: file, fullPage: !isPage && !g('scroll') || f('full') }); console.log(file); if (i + 1 < +g('frames', 1)) await p.waitForTimeout(+g('gap', 500)); }
  if (log.length) { bad++; console.log(`  LOG ${j.id}/${j.theme}/${j.mode}:\n   ` + [...new Set(log)].slice(0, 12).join('\n   ')); }
  await cx.close();
};
const q = [...jobs]; await Promise.all(Array.from({ length: Math.min(process.env.GY_BROWSER === 'webkit' ? 1 : 6, q.length) }, async () => { while (q.length) { const j = q.shift(); try { await run(j); } catch (e) { bad++; console.log(`  FAILED ${j.id}/${j.theme}/${j.mode}: ${e.message.split('\n')[0]}`); } } }));
await br.close(); srv.close(); console.log(bad ? `${bad} page(s) logged problems` : 'clean: no console errors, no overflow'); console.log(`${((Date.now() - T0) / 1000).toFixed(1)}s`); process.exit(bad ? 2 : 0);
