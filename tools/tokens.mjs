#!/usr/bin/env node
/* Resolve tokens in a browser -> dist/tokens.json (sRGB hex per theme and mode, for Android, iOS, slides...) and dist/tailwind.css */
import fs from 'node:fs'; import path from 'node:path'; import { ROOT } from './build.mjs'; import { serve, launch } from './browser.mjs';
const D = path.join(ROOT, 'dist'), R = JSON.parse(fs.readFileSync(path.join(D, 'registry.json'))), css = fs.readFileSync(path.join(ROOT, 'src/core/tokens.css'), 'utf8');
const names = [...new Set([...css.matchAll(/--gy-([\w-]+)\s*:/g)].map((m) => m[1]))], isColor = (n) => /^(primary|accent|on-|bg|surface|overlay|scrim|text|line|success|warning|danger|info|focus|c\d|seq|div|fx)/.test(n);
const v = { '/x.html': () => '<!doctype html><html><head><link rel="stylesheet" href="/dist/gyeol.css"><script src="/dist/gyeol.js"></script></head><body></body></html>' }, srv = await serve({ '/dist/': D }, v), br = await launch(), p = await br.newPage({ viewport: { width: 1280, height: 800 } }); await p.goto(srv.url + '/x.html');
const out = await p.evaluate(([themes, colors, rest]) => {
  const o = { note: 'colors: #RRGGBB or #RRGGBBAA. sizes in px at a 1280px wide container.', themes: {} }, root = document.documentElement, hex = (c) => '#' + c.map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('').replace(/ff$/, (m, i) => (i === 6 ? '' : m));
  const px = (n) => { const d = document.createElement('div'); d.style.cssText = `position:absolute;width:var(--gy-${n})`; document.body.append(d); const w = parseFloat(getComputedStyle(d).width); d.remove(); return +w.toFixed(2); };
  for (const t of themes) { root.dataset.theme = t; const e = (o.themes[t] = { light: {}, dark: {}, size: {}, font: {} }); for (const m of ['light', 'dark']) { root.dataset.mode = m; for (const c of colors) e[m][c] = hex(Gyeol.color(document.body, '--gy-' + c)); } for (const n of rest.filter((n) => /^(r-|sp-|fs-|control-|pad-card|border|section|gutter|container)/.test(n))) e.size[n] = px(n); for (const n of ['font-body', 'font-display', 'font-mono']) e.font[n] = getComputedStyle(document.body).getPropertyValue('--gy-' + n).trim(); }
  return o;
}, [R.themes, names.filter(isColor), names.filter((n) => !isColor(n))]);
await br.close(); srv.close(); fs.writeFileSync(path.join(D, 'tokens.json'), JSON.stringify(out, null, 1));
const tw = names.filter(isColor).map((n) => `  --color-${n}: var(--gy-${n});`).concat(['sm', 'md', 'lg', 'xl'].map((n) => `  --radius-${n}: var(--gy-r-${n});`), ['body:sans', 'display:display', 'serif:serif', 'mono:mono'].map((x) => { const [a, b] = x.split(':'); return `  --font-${b}: var(--gy-font-${a});`; }));
fs.writeFileSync(path.join(D, 'tailwind.css'), `/* Tailwind CSS v4: import after gyeol.css. Gives bg-surface, text-text-2, rounded-lg... that follow the Gyeol theme. */\n@theme inline {\n${tw.join('\n')}\n}\n`);
console.log('tokens.json', Object.keys(out.themes).length, 'themes;', JSON.stringify(out.themes.gyeol.light).slice(0, 160));
