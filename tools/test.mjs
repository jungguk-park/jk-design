#!/usr/bin/env node
/* Automated checks against dist/. Run parts separately and in parallel:
   node tools/test.mjs contrast            every token pair, 8 themes x 2 modes
   node tools/test.mjs items [--gl] [--shard 1/4] every demo (--gl: the WebGL ones, on the CPU): errors, overflow, effects live, a11y (axe), leaks
   node tools/test.mjs budget              file sizes
   node tools/test.mjs templates           template pages: errors, overflow, a11y, first-load weight
   node tools/test.mjs core                runtime and tokens: dialog by keyboard, behaviour lifecycle, theme events, reduced motion, print
   GY_DIST=dir tests another build instead of dist/ */
import fs from 'node:fs'; import path from 'node:path'; import { ROOT } from './build.mjs'; import { serve, launch, collect, ENGINE } from './browser.mjs';
const [what = 'contrast', ...a] = process.argv.slice(2), opt = (k) => { const i = a.indexOf('--' + k); return i < 0 ? null : a[i + 1]; };
const D = process.env.GY_DIST ? path.resolve(process.env.GY_DIST) : path.join(ROOT, 'dist'), R = JSON.parse(fs.readFileSync(path.join(D, 'registry.json'))), t0 = Date.now(); const fails = [];
const pool = async (jobs, n, fn) => { const q = [...jobs]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) { const j = q.shift(); try { await fn(j); } catch (e) { fails.push(`${j.name || j}: ${e.message.split('\n')[0]}`); } } })); };
const axe = () => fs.readFileSync(path.join(ROOT, 'node_modules/axe-core/axe.min.js'), 'utf8');
const runAxe = async (p, ctx) => { await p.evaluate(axe()); return p.evaluate(async (c) => { const r = await axe.run(c || document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'], resultTypes: ['violations'] }); return r.violations.map((v) => `${v.id} x${v.nodes.length}: ${v.nodes[0].target.join(' ')} ${(v.nodes[0].any[0] || v.nodes[0].all[0] || {}).message || ''}`.slice(0, 230)); }, ctx); };
const head = (t, m, x = '') => `<!doctype html><html lang="ko" data-theme="${t}" data-mode="${m}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>검사</title><link rel="stylesheet" href="/dist/gyeol.css">${['marketing', 'mobile', 'content', 'asset'].map((p) => `<link rel="stylesheet" href="/dist/packs/${p}.css">`).join('')}<script src="/dist/gyeol.js" defer></script><style>${x}</style></head><body>`;

if (what === 'budget') {
  const lim = { 'gyeol.js': 10, 'gyeol.css': 60, 'packs/marketing': 25, 'packs/mobile': 25, 'packs/content': 25, 'packs/asset': 35, 'lib/gl': 5, 'lib/fx': 6, 'lib/chart': 42, 'lib/three': 175 };
  for (const k in lim) { const v = R.sizes[k] / 1024; console.log(`${k.padEnd(12)} ${v.toFixed(1)} / ${lim[k]} KB gz`); if (v > lim[k]) fails.push(`${k} ${v.toFixed(1)} KB over ${lim[k]} KB`); }
  for (const i of R.items) if (i.gzip.js > (i.name === 'world-map' ? 60 : 40) * 1024) fails.push(`${i.name}: ${(i.gzip.js / 1024).toFixed(1)} KB item script`);
} else {
  const mob = (w) => (ENGINE === 'firefox' ? { hasTouch: w < 600 } : { hasTouch: w < 600, isMobile: w < 600 }); /* Firefox has no isMobile */
  const v = {}, srv = await serve({ '/dist/': D, '/': ROOT }, v), br = await launch(a.includes('--gl'));
  if (what === 'contrast') {
    const text = [['text', 'bg'], ['text', 'surface'], ['text', 'surface-2'], ['text', 'surface-3'], ['text', 'overlay'], ['text-2', 'bg'], ['text-2', 'surface'], ['text-2', 'surface-2'], ['text-3', 'bg'], ['text-3', 'surface'], ['text-3', 'surface-2'], ...['primary', 'accent', 'success', 'warning', 'danger', 'info'].flatMap((k) => [[`on-${k}`, k], [`${k}-text`, `${k}-soft`], [`${k}-text`, 'bg'], [`${k}-text`, 'surface']]), ['on-primary', 'primary-hover']], ui = [['line-2', 'bg'], ['line-2', 'surface'], ['focus', 'bg'], ['focus', 'surface']];
    await pool(R.themes.flatMap((t) => ['light', 'dark'].map((m) => ({ name: `${t}/${m}`, t, m }))), 6, async (j) => {
      v[`/c-${j.t}-${j.m}.html`] = () => head(j.t, j.m) + '</body></html>'; const p = await br.newPage(); await p.goto(`${srv.url}/c-${j.t}-${j.m}.html`);
      const bad = await p.evaluate(([text, ui]) => { const c = (n) => Gyeol.color(document.body, '--gy-' + n), bg = c('bg'), over = (x, b) => x.slice(0, 3).map((k, i) => k * x[3] + b[i] * (1 - x[3])), lum = (x) => { const f = x.map((k) => (k <= 0.04045 ? k / 12.92 : ((k + 0.055) / 1.055) ** 2.4)); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; }; const out = []; for (const [set, min] of [[text, 4.5], [ui, 3]]) for (const [f, b] of set) { const B = over(c(b), bg), F = over(c(f), B), [x, y] = [lum(F), lum(B)].sort((p, q) => q - p), r = (x + 0.05) / (y + 0.05); if (r < min) out.push(`${f} on ${b} ${r.toFixed(2)} < ${min}`); } return out; }, [text, ui]);
      bad.forEach((b) => fails.push(`${j.name}: ${b}`)); await p.close();
    });
    console.log(`${R.themes.length * 2} palettes x ${text.length + ui.length} pairs`);
  }
  if (what === 'items') {
    const [s, n] = (opt('shard') || '1/1').split('/').map(Number), only = opt('only') && opt('only').split(','); const isGL = (i) => /<gy-(fx|media)\b/.test(i.examples.map((e) => e.html).join('')) || ['fx', 'media'].includes(i.kind); const list = R.items.filter((i) => only ? only.includes(i.name) : isGL(i) === a.includes('--gl')).filter((i, k) => only || k % n === s - 1);
    const looks = [['gyeol', 'light', 1200], ['noir', 'dark', 1200], ['block', 'light', 375]]; let done = 0;
    await pool(list, ENGINE === 'webkit' && a.includes('--gl') ? 1 : 5, async (i) => { /* headless WebKit crashes with several WebGL pages at once */
      for (const [t, m, w] of looks) {
        const u = `/i-${i.name}-${t}.html`; v[u] = () => head(t, m, '.ex{padding:20px}') + '<main><h1 class="gy-sr">검사</h1><h2 class="gy-sr">검사</h2>' + i.examples.map((e) => `<section class="ex">${e.html.replaceAll('{{media}}', '/dist/media')}</section>`).join('') + '</main></body></html>';
        const cx = await br.newContext({ viewport: { width: w, height: 900 }, ...mob(w) }), p = await cx.newPage(), log = collect(p), id = `${i.name} [${t} ${w}]`;
        await p.goto(srv.url + u); await p.waitForTimeout(700);
        await p.evaluate(async () => { const h = document.documentElement.scrollHeight; for (let y = 0; y < Math.min(h, 9000); y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } scrollTo(0, 0); }); await p.waitForFunction(() => [...document.querySelectorAll('gy-chart')].every((c) => c.querySelector('svg,canvas')), null, { timeout: 6000 }).catch(() => {}); await p.waitForTimeout(700);
        const r = await p.evaluate(() => ({ over: document.documentElement.scrollWidth, dead: [...document.querySelectorAll('.is-fallback')].length, blank: [...document.querySelectorAll('gy-chart')].filter((c) => !c.querySelector('svg,canvas')).length }));
        r.over -= w; if (r.over > 1) fails.push(`${id}: overflow ${r.over}px`); if (r.dead) fails.push(`${id}: ${r.dead} effect(s) fell back`); if (r.blank) fails.push(`${id}: ${r.blank} chart(s) empty`);
        if (t !== 'noir') (await runAxe(p, 'main')).forEach((x) => fails.push(`${id}: axe ${x}`));
        if (t === 'gyeol') { await p.evaluate(async () => { const m = document.querySelector('main'), k = m.cloneNode(true); m.remove(); await new Promise((r) => setTimeout(r, 120)); document.body.append(k); await new Promise((r) => setTimeout(r, 400)); }); }
        [...new Set(log)].slice(0, 3).forEach((l) => fails.push(`${id}: ${l.slice(0, 260)}`)); await cx.close(); delete v[u];
      }
      done++;
    });
    console.log(`${done}/${list.length} items checked in 3 looks`);
  }
  if (what === 'core') {
    const ex = R.items.find((i) => i.name === 'dialog').examples[0].html, id = /<dialog[^>]*\bid="([^"]+)"/.exec(ex)[1], ok = (name, pass, got) => { console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}`); if (!pass) fails.push(`${name}: ${JSON.stringify(got)}`); };
    v['/core.html'] = () => head('gyeol', 'dark') + `<main><h1>검사</h1><a href="#a" id="before">앞</a>${ex}<a href="#b" id="after">뒤</a><div id="scope" data-theme="noir"><p id="deep">글</p></div></main></body></html>`;
    /* 1. a modal dialog by keyboard: opens, keeps Tab inside, Escape closes, focus returns to the opener */
    { const p = await br.newPage(), log = collect(p); await p.goto(srv.url + '/core.html'); await p.waitForTimeout(600); const at = () => p.evaluate(() => document.activeElement?.id || document.activeElement?.localName), open = () => p.evaluate((id) => document.getElementById(id).open, id);
      await p.focus(`button[commandfor="${id}"][command="show-modal"]`); await p.keyboard.press('Enter'); await p.waitForTimeout(400); ok('dialog opens with Enter', await open()); const seq = []; for (let i = 0; i < 7; i++) { await p.keyboard.press('Tab'); seq.push(await at()); } ok('Tab stays inside the dialog', !seq.includes('before') && !seq.includes('after'), seq);
      await p.keyboard.press('Escape'); await p.waitForTimeout(400); ok('Escape closes', !(await open())); ok('focus returns to the opener', await p.evaluate((id) => document.activeElement?.getAttribute('commandfor') === id, id), await at());
      /* 2. behaviours: a move keeps them, a removal cleans up, an attribute change remounts; nested theme change is announced */
      const r = await p.evaluate(async () => { const tick = (ms = 80) => new Promise((r) => setTimeout(r, ms)), m = document.querySelector('main'), o = {}; let on = 0, off = 0, th = 0; Gyeol.defs.behavior.tilt = { params: {}, mount() { on++; return () => off++; } };
        const a = document.createElement('div'), box = document.createElement('section'); a.setAttribute('data-gy-tilt', ''); m.append(a, box); await tick(); box.append(a); await tick(); o.move = [on, off]; a.setAttribute('data-gy-tilt', '4'); await tick(); o.attr = [on, off]; box.remove(); await tick(); o.gone = [on, off];
        document.addEventListener('gy:theme', () => th++); document.getElementById('scope').dataset.theme = 'paper'; await tick(150); o.nested = th; document.documentElement.dataset.mode = 'light'; await tick(150); o.root = th; return o; });
      ok('a moved element keeps its behaviour', r.move + '' === '1,0', r.move); ok('an attribute change remounts', r.attr + '' === '2,1', r.attr); ok('a removed element is cleaned up', r.gone + '' === '2,2', r.gone); ok('gy:theme fires for a nested scope and for the root', r.nested === 1 && r.root === 2, [r.nested, r.root]);
      log.filter((l) => l.startsWith('[pageerror]')).forEach((l) => fails.push('core: ' + l)); await p.close(); }
    /* 3. reduced motion: tokens and Gyeol.reduced agree, and data-motion="on" overrides both */
    { const cx = await br.newContext({ reducedMotion: 'reduce' }), p = await cx.newPage(); await p.goto(srv.url + '/core.html'); await p.waitForTimeout(300); const read = () => p.evaluate(() => [Gyeol.reduced, getComputedStyle(document.documentElement).getPropertyValue('--gy-dur-2').trim()]);
      const off = await read(); await p.evaluate(() => { document.documentElement.dataset.motion = 'on'; }); const on = await read(); ok('reduced motion shortens durations', off[0] === true && off[1] === '1ms', off); ok('data-motion="on" restores them', on[0] === false && on[1] !== '1ms', on); await cx.close(); }
    /* 4. print: a dark page prints dark ink (browsers leave backgrounds out) */
    { const p = await br.newPage(); await p.goto(srv.url + '/core.html'); await p.waitForTimeout(300); const lum = () => p.evaluate(() => Gyeol.color(document.getElementById('deep'), getComputedStyle(document.querySelector('h1')).color).slice(0, 3).reduce((s, x) => s + x, 0) / 3);
      const screen = await lum(); await p.emulateMedia({ media: 'print' }); const paper = await lum(); ok('dark page: light ink on screen, dark ink on paper', screen > 0.6 && paper < 0.4, [screen, paper]); await p.close(); }
  }
  if (what === 'templates') {
    const T = path.join(ROOT, 'templates'), list = fs.readdirSync(T).filter((d) => fs.existsSync(path.join(T, d, 'index.html')));
    await pool(list.flatMap((d) => [[1440, 'light'], [375, 'dark']].map(([w, m]) => ({ name: `${d} [${w} ${m}]`, d, w, m }))), ENGINE === 'webkit' ? 1 : 5, async (j) => {
      const cx = await br.newContext({ viewport: { width: j.w, height: j.w < 600 ? 812 : 900 }, colorScheme: j.m, ...mob(j.w) }), p = await cx.newPage(), log = collect(p); let bytes = 0; if (ENGINE === 'chromium') { const cdp = await cx.newCDPSession(p); await cdp.send('Network.enable'); cdp.on('Network.loadingFinished', (e) => (bytes += e.encodedDataLength)); }
      await p.goto(`${srv.url}/templates/${j.d}/index.html`); await p.evaluate((m) => { document.documentElement.dataset.mode = m; }, j.m); await p.waitForTimeout(1500);
      const h = await p.evaluate(() => document.documentElement.scrollHeight); for (let y = 0; y < Math.min(h, 14000); y += 600) { await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(60); } await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(700);
      const over = await p.evaluate(() => document.documentElement.scrollWidth) - p.viewportSize().width; if (over > 1) fails.push(`${j.name}: overflow ${over}px`); (await runAxe(p)).forEach((x) => fails.push(`${j.name}: axe ${x}`)); [...new Set(log)].slice(0, 4).forEach((l) => fails.push(`${j.name}: ${l.slice(0, 260)}`)); console.log(`${j.name}: ${(bytes / 1024).toFixed(0)} KB transferred, uncompressed`); await cx.close();
    });
  }
  await br.close(); srv.close();
}
if (ENGINE !== 'chromium') console.log('engine: ' + ENGINE);
console.log(fails.length ? `\nFAIL ${fails.length}\n- ` + [...new Set(fails)].join('\n- ') : 'PASS', `(${((Date.now() - t0) / 1000).toFixed(1)}s)`); process.exit(fails.length ? 1 : 0);
