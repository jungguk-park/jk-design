#!/usr/bin/env node
/* Build Gyeol: src/ -> dist/. Every folder in src/items/<category>/<name>/ is one item.
   node tools/build.mjs [--out dir] [--lenient] [--quiet] */
import { build as esbuild, transform } from 'esbuild';
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src'), NM = path.join(ROOT, 'node_modules');
const read = (f) => fs.readFileSync(f, 'utf8');
const has = (f) => fs.existsSync(f);
export const gz = (b) => zlib.gzipSync(b, { level: 9 }).length;
export const VERSION = JSON.parse(read(path.join(ROOT, 'package.json'))).version;
const KINDS = ['css', 'element', 'behavior', 'fx', 'chart', 'media', 'asset'];
const EAGER = new Set(['css', 'element', 'asset']);
/* styles outside the common set ship as packs, so a page only downloads the families it uses */
export const PACK = { marketing: 'marketing', mobile: 'mobile', content: 'content', learning: 'content', asset: 'asset' };

/* ---- items ---- */
export function readItems() {
  const items = [], errors = [], base = path.join(SRC, 'items');
  for (const cat of fs.readdirSync(base).sort()) {
    const cdir = path.join(base, cat); if (!fs.statSync(cdir).isDirectory()) continue;
    for (const name of fs.readdirSync(cdir).sort()) {
      const dir = path.join(cdir, name), jf = path.join(dir, 'item.json'); if (!has(jf)) continue;
      try {
        const it = JSON.parse(read(jf)); it.name = name; it.category = cat; it.dir = dir;
        if (!KINDS.includes(it.kind)) throw new Error(`bad kind "${it.kind}"`);
        for (const k of ['title', 'summary']) if (!it[k]) throw new Error(`missing "${k}"`);
        it.examples = has(path.join(dir, 'demo.html')) ? parseDemo(read(path.join(dir, 'demo.html'))) : [];
        if (!it.examples.length) errors.push(`${cat}/${name}: demo.html has no example`);
        if (items.some((x) => x.name === name)) throw new Error('duplicate name');
        items.push(it);
      } catch (e) { errors.push(`${cat}/${name}: ${e.message}`); }
    }
  }
  return { items, errors };
}
/* <!-- @example Title | wide height=420 mode=dark --> then html */
export const parseDemo = (t) => t.split(/<!--\s*@example\s+/).slice(1).map((b) => { const i = b.indexOf('-->'); const [title, o = ''] = b.slice(0, i).split('|'); const opts = {}; for (const w of o.trim().split(/\s+/).filter(Boolean)) { const [k, v] = w.split('='); opts[k] = v ?? true; } return { title: title.trim(), opts, html: b.slice(i + 3).trim() }; });

/* ---- shared libraries become globals so each item stays tiny ---- */
const D3_SHARED = ['d3-array', 'd3-scale', 'd3-shape', 'd3-format', 'd3-interpolate', 'd3-time', 'd3-time-format'];
const shared = (skip, used, threeNames) => ({
  name: 'gyeol-shared', setup(b) {
    const map = { '@gyeol/core': 'window.Gyeol', '@gyeol/gl': 'window.Gyeol.lib.gl', '@gyeol/three': 'window.Gyeol.lib.three', three: 'window.Gyeol.lib.three', '@gyeol/chart': 'window.Gyeol.lib.chart' };
    for (const d of D3_SHARED) map[d] = 'window.Gyeol.lib.chart.d3';
    b.onResolve({ filter: /^(@gyeol\/|three$|d3-)/ }, (a) => { if (!map[a.path] || skip.includes(a.path)) return; const m = map[a.path].match(/lib\.(\w+)/); if (m && used) used.add(m[1]); return { path: a.path, namespace: 'gy-shared' }; });
    b.onLoad({ filter: /.*/, namespace: 'gy-shared' }, (a) => ({ contents: `module.exports = ${map[a.path]};`, loader: 'js' }));
    if (threeNames) b.onLoad({ filter: /\.js$/ }, async (a) => { const t = await fs.promises.readFile(a.path, 'utf8'); for (const m of t.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"](?:three|@gyeol\/three)['"]/g)) m[1].replace(/\/\/.*$/gm, '').split(',').map((x) => x.trim().split(/\s+as\s+/)[0]).filter(Boolean).forEach((n) => threeNames.add(n)); return { contents: t, loader: 'js' }; });
  },
});
const common = { bundle: true, minify: true, write: false, format: 'iife', target: ['chrome125', 'safari18', 'firefox129'], legalComments: 'none', logLevel: 'silent', nodePaths: [NM], charset: 'utf8' };
const minCss = async (t) => (await transform(t, { loader: 'css', minify: true, target: ['chrome125', 'safari18.2', 'firefox129'] })).code.trim();
const layer = (css) => /^\s*@layer\b/.test(css) ? css : `@layer gy.components {\n${css}\n}`;

const ICONS = 'arrow-right arrow-left arrow-up arrow-down arrow-up-right chevron-down chevron-up chevron-left chevron-right chevrons-up-down check x plus minus search menu ellipsis ellipsis-vertical circle-alert circle-check info triangle-alert loader-circle copy eye eye-off calendar clock upload trash-2 star pause play external-link sun moon settings user house bell grip-vertical arrow-up-down'.split(' ');
function iconSets() {
  const cache = path.join(NM, '.gyeol-icons.json'), dir = path.join(NM, 'lucide-static/icons'); let all;
  if (has(cache)) all = JSON.parse(read(cache));
  else { all = {}; for (const f of fs.readdirSync(dir).sort()) all[f.slice(0, -4)] = read(path.join(dir, f)).replace(/<!--[\s\S]*?-->/g, '').replace(/^[\s\S]*?<svg[^>]*>|<\/svg>\s*$/g, '').replace(/\s+/g, ' ').replace(/ ?\/>/g, '/>').replace(/> </g, '><').trim(); fs.writeFileSync(cache, JSON.stringify(all)); }
  const builtin = {}; for (const k of ICONS) { if (!all[k]) throw new Error('icon missing: ' + k); builtin[k] = all[k]; }
  return { all, builtin };
}

export async function build({ out = path.join(ROOT, 'dist'), quiet = false, assets = true } = {}) {
  const t0 = Date.now(), { items, errors } = readItems();
  const w = (f, d) => { const p = path.join(out, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, d); return gz(Buffer.from(d)); };
  for (const d of ['items', 'lib', 'css', 'themes', 'icons', 'packs']) fs.rmSync(path.join(out, d), { recursive: true, force: true });
  const { all, builtin } = iconSets();

  /* items */
  const threeNames = new Set(['Color', 'Vector2', 'Vector3']), MAP = {};
  await Promise.all(items.map(async (it) => {
    it.files = {}; it.needs = [];
    const cssf = path.join(it.dir, 'item.css'), jsf = path.join(it.dir, 'item.js');
    let css = has(cssf) ? read(cssf) : '';
    try {
      if (css) it.css = await minCss(layer(css));
      if (has(path.join(it.dir, 'critical.css'))) it.critical = await minCss(layer(read(path.join(it.dir, 'critical.css'))));
      if (has(jsf)) {
        const used = new Set();
        const lazyCss = it.css && !EAGER.has(it.kind);
        const r = await esbuild({ ...common, stdin: { contents: `${lazyCss ? `import G from '@gyeol/core'; G.css(${JSON.stringify(it.name)}, ${JSON.stringify(await minCss(css))});` : ''}import ${JSON.stringify(jsf)};`, resolveDir: it.dir }, plugins: [shared([], used, threeNames)] });
        it.js = r.outputFiles[0].text; it.needs = [...used];
        MAP[it.name] = { k: it.kind, ...(it.needs.length ? { n: it.needs } : {}) };
      } else if (!EAGER.has(it.kind)) throw new Error(`kind ${it.kind} needs item.js`);
      else if (it.kind === 'element') throw new Error('kind element needs item.js');
    } catch (e) { it.broken = true; errors.push(`${it.category}/${it.name}: ${e.message.split('\n').slice(0, 6).join('\n')}`); }
  }));
  const ok = items.filter((i) => !i.broken);
  for (const n of Object.keys(MAP).sort()) { const v = MAP[n]; delete MAP[n]; MAP[n] = v; } /* items finish in any order: keep the output identical between builds */

  /* libraries */
  const sizes = {};
  const lib = async (name, contents, skip = []) => { const r = await esbuild({ ...common, stdin: { contents, resolveDir: path.join(SRC, 'lib') }, globalName: 'Gyeol.lib.' + name, plugins: [shared(skip, null, null)] }); sizes['lib/' + name] = w(`lib/${name}.js`, r.outputFiles[0].text); };
  await lib('gl', `export * from './gl.js'`);
  await lib('fx', `export * from './fx.js'`);
  await lib('chart', `export * from './chart.js'`, D3_SHARED);
  const T = await import(path.join(NM, 'three/build/three.module.js'));
  const names = [...threeNames].filter((n) => n in T).sort();
  await lib('three', `export { ${names.join(', ')} } from 'three'; export { scene } from './three-helpers.js';`, ['three']);

  /* items to disk */
  for (const it of ok) { if (it.js) it.bytes = w(`items/${it.name}.js`, it.js); if (it.css && EAGER.has(it.kind)) w(`css/${it.name}.css`, it.css); if (it.critical) w(`css/${it.name}.css`, it.critical); }

  /* class ownership and packs */
  const core = [read(path.join(SRC, 'core/layers.css')), read(path.join(SRC, 'core/tokens.css')), read(path.join(SRC, 'core/base.css'))].join('\n');
  const classesIn = (t) => [...new Set([...t.matchAll(/\.(gy-[a-zA-Z][\w-]*)/g)].map((m) => m[1]))];
  const coreClasses = classesIn(core); const pick = (t) => classesIn(t).filter((c) => !coreClasses.includes(c));
  /* a class belongs to `.gy-<name>...`, otherwise to the item whose css mentions it most */
  const owner = {}, best = {}; for (const i of ok) for (const c of pick(i.css || '')) { const n = c === 'gy-' + i.name || c.startsWith('gy-' + i.name + '-') ? 1e6 + i.name.length : i.css.split(new RegExp(`\\.${c}(?![\\w-])`)).length; if (!(best[c] >= n)) { best[c] = n; owner[c] = i.name; } }
  for (const i of ok) i.own = pick(i.css || '').filter((c) => owner[c] === i.name);
  const packOf = (i) => (i.css && EAGER.has(i.kind) && PACK[i.category]) || null, PACKS = {};
  for (const i of ok) { i.pack = packOf(i); if (!i.pack) continue; if (MAP[i.name]) MAP[i.name].p = i.pack; (PACKS[i.pack] ||= []).push(...i.own.filter((c) => !i.own.some((o) => o !== c && c.startsWith(o + '-')))); }

  /* runtime */
  const rt = await esbuild({ ...common, entryPoints: [path.join(SRC, 'core/runtime.js')], plugins: [{ name: 'virtual', setup(b) {
    b.onResolve({ filter: /^virtual:/ }, (a) => ({ path: a.path, namespace: 'v' }));
    b.onLoad({ filter: /.*/, namespace: 'v' }, (a) => ({ contents: a.path === 'virtual:map' ? `export const MAP=${JSON.stringify(MAP)};export const VERSION=${JSON.stringify(VERSION)};export const PACKS=${JSON.stringify(PACKS)};` : `export const BUILTIN=${JSON.stringify(builtin)};` }));
  } }] });
  sizes['gyeol.js'] = w('gyeol.js', rt.outputFiles[0].text);

  /* css */
  const themes = {}; for (const f of fs.readdirSync(path.join(SRC, 'themes')).filter((f) => f.endsWith('.css'))) themes[f.slice(0, -4)] = await minCss(read(path.join(SRC, 'themes', f)));
  const coreMin = await minCss(core);
  w('css/_core.css', coreMin); for (const k in themes) w(`themes/${k}.css`, themes[k]);
  const part = (list) => list.filter((i) => (i.css && EAGER.has(i.kind)) || i.critical).map((i) => (EAGER.has(i.kind) ? i.css || '' : '') + (i.critical || '')).join('\n');
  for (const p of Object.keys(PACKS)) sizes['packs/' + p] = w(`packs/${p}.css`, part(ok.filter((i) => i.pack === p)));
  sizes['gyeol.css'] = w('gyeol.css', [coreMin, ...Object.values(themes), part(ok.filter((i) => !i.pack))].join('\n'));

  /* icons, sharded by first letter */
  const shards = {}; for (const k in all) if (!builtin[k]) (shards[/^[a-z]/.test(k) ? k[0] : '0'] ||= {})[k] = all[k];
  for (const k in shards) w(`icons/${k}.js`, `Gyeol.addIcons(${JSON.stringify(shards[k])})`);

  /* fonts and media only when missing: they are large and never change */
  if (assets) {
    const F = path.join(out, 'fonts');
    if (!has(path.join(F, 'pretendard.css'))) {
      fs.mkdirSync(path.join(F, 'files'), { recursive: true });
      const cp = (d, f) => fs.copyFileSync(path.join(d, f), path.join(F, 'files', f));
      const pd = path.join(NM, 'pretendard/dist/web/variable'); for (const f of fs.readdirSync(path.join(pd, 'woff2-dynamic-subset'))) cp(path.join(pd, 'woff2-dynamic-subset'), f);
      fs.writeFileSync(path.join(F, 'pretendard.css'), await minCss(read(path.join(pd, 'pretendardvariable-dynamic-subset.css')).replaceAll('./woff2-dynamic-subset/', './files/')));
      const fs5 = async (pkg, src, file, keep) => { const d = path.join(NM, '@fontsource-variable', pkg); const css = read(path.join(d, src)).split(/(?=@font-face)|(?=\/\*)/).filter((b) => b.startsWith('@font-face') && keep(b)).join('\n'); for (const m of css.matchAll(/\.\/files\/([\w.-]+)/g)) cp(path.join(d, 'files'), m[1]); fs.writeFileSync(path.join(F, file), await minCss(css)); };
      await fs5('hahmlet', 'index.css', 'hahmlet.css', (b) => !/vietnamese/.test(b));
      await fs5('geist-mono', 'index.css', 'geist-mono.css', (b) => /-latin-|symbols2/.test(b));
      await fs5('bricolage-grotesque', 'index.css', 'bricolage.css', (b) => /-latin-/.test(b));
    }
    const media = path.join(SRC, 'media'); if (has(media)) fs.cpSync(media, path.join(out, 'media'), { recursive: true });
  }

  const LIC = ['three', 'd3-array', 'd3-sankey', 'topojson-client', 'world-atlas', 'lucide-static', 'pretendard', '@fontsource-variable/hahmlet', '@fontsource-variable/geist-mono', '@fontsource-variable/bricolage-grotesque'];
  w('LICENSES.txt', '이 폴더에 포함된 외부 소프트웨어와 글꼴의 사용 조건입니다. d3-array 항목은 함께 묶인 다른 d3 모듈(ISC)에도 해당합니다.\n\n' + LIC.map((n) => { const d = path.join(NM, n), f = fs.readdirSync(d).find((x) => /^licen[cs]e/i.test(x)), v = JSON.parse(read(path.join(d, 'package.json'))); return `==== ${n} ${v.version} (${v.license || 'OFL-1.1'}) ====\n${f ? read(path.join(d, f)).trim() : 'https://www.npmjs.com/package/' + n}`; }).join('\n\n'));

  /* registry: the single machine-readable description of everything */
  const libz = (n) => sizes['lib/' + n] || 0;
  const registry = { version: VERSION, sizes, coreClasses, themes: ['gyeol', ...Object.keys(themes)], icons: Object.keys(all), items: ok.map((i) => ({ name: i.name, title: i.title, kind: i.kind, category: i.category, summary: i.summary, use: i.use, avoid: i.avoid, tags: i.tags, params: i.params, attrs: i.attrs, classes: i.classes, events: i.events, methods: i.methods, a11y: i.a11y, touch: i.touch, reduced: i.reduced, needs: i.needs, own: i.own, pack: i.pack || undefined, gzip: { css: i.css && EAGER.has(i.kind) ? gz(Buffer.from(i.css)) : 0, js: i.bytes || 0, shared: i.needs.concat(['fx', 'media'].includes(i.kind) ? ['fx'] : i.kind === 'chart' ? ['chart'] : []).filter((x, n, a) => a.indexOf(x) === n).reduce((s, n) => s + libz(n), 0) }, examples: i.examples })) };
  w('registry.json', JSON.stringify(registry));
  if (!quiet) { console.log(`Gyeol ${VERSION}: ${ok.length} items in ${Date.now() - t0} ms`); console.log(Object.entries(sizes).map(([k, v]) => `  ${k.padEnd(14)} ${(v / 1024).toFixed(1)} KB gz`).join('\n')); }
  return { registry, errors, out };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), g = (k) => { const i = a.indexOf(k); return i < 0 ? null : a[i + 1]; };
  const r = await build({ out: g('--out') ? path.resolve(g('--out')) : undefined, quiet: a.includes('--quiet') });
  if (r.errors.length) { console.error('\nProblems:\n- ' + r.errors.join('\n- ')); if (!a.includes('--lenient')) process.exit(1); }
}
