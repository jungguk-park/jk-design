#!/usr/bin/env node
/* Gyeol CLI. No dependencies, Node 18+.
   list [category]                         항목 목록
   search <말> [말...]                     용도, 이름, 태그로 찾기
   show <이름> [이름...] [--brief|--all]   언제 쓰는지, 파라미터, 복사할 HTML (brief: 예제 없이, all: 예제 전부)
   templates                               페이지 템플릿 목록
   new <템플릿> <폴더>                     템플릿으로 새 페이지 시작 (gyeol/ 포함)
   init <폴더> [--scan a.html,b.html] [--with 이름,이름]
                                           gyeol/ 복사. --scan이면 그 페이지와 연결된 JS, CSS에 쓰인 것만
   inline <in.html> -o <out.html> [--fonts] [--with 이름,이름]
                                           외부 파일이 없는 단일 HTML로 변환
   check <page.html>                       잘못된 이름, 파라미터, 접근성, 흔한 실수 점검 (연결된 JS 포함)
   shot <page.html> [-o 폴더] [--full] [--pdf] [--wait 초]
                                           Chrome으로 1440/375px, 밝음/어두움을 찍고 넘침, 잘린 글자, 콘솔 오류를 알림 */
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const find = (n) => [path.join(HERE, n), path.join(HERE, '..', n)].find((p) => fs.existsSync(p));
const DIST = find('dist'), TPL = find('templates');
const read = (f) => { if (!fs.existsSync(f)) { console.error(`파일이 없습니다: ${path.resolve(f)}`); process.exit(1); } return fs.readFileSync(f, 'utf8'); }, has = (f) => fs.existsSync(f);
if (!DIST) { console.error('dist/ 폴더를 찾을 수 없습니다. 먼저 node tools/build.mjs를 실행하세요.'); process.exit(1); }
const R = JSON.parse(read(path.join(DIST, 'registry.json'))), byName = Object.fromEntries(R.items.map((i) => [i.name, i]));
const [cmd, ...rest] = process.argv.slice(2);
const flag = (k) => { const i = rest.indexOf(k); return i < 0 ? undefined : rest[i + 1]; };
const words = rest.filter((w, i) => !w.startsWith('-') && !(i && /^(--scan|--with|--wait|-o)$/.test(rest[i - 1])));
const die = (m) => { console.error(m); process.exit(1); };
const kb = (n) => (n / 1024).toFixed(1) + 'KB';

const usage = (i) => ({ css: '클래스', element: `<gy-${i.name}>`, behavior: `data-gy-${i.name}`, fx: `<gy-fx name="${i.name}">`, chart: `<gy-chart type="${i.name}">`, media: `<gy-media fx="${i.name}">`, asset: '클래스' })[i.kind];
const line = (i) => `${i.name.padEnd(20)} ${usage(i).padEnd(34)} ${i.title} - ${i.summary}`;
const near = (n, pool) => { const d = (a, b) => { const m = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) m[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] !== b[j - 1])); return m[a.length][b.length]; }; return pool.map((p) => [d(n, p), p]).sort((a, b) => a[0] - b[0]).filter(([k, p]) => k <= 3 || p.includes(n)).slice(0, 3).map((x) => x[1]); };

/* ---------- which items does this HTML use? ---------- */
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function usedItems(html) {
  const used = new Set(), add = (n, kind) => { const i = byName[n]; if (i && (!kind || i.kind === kind)) used.add(n); };
  const scanText = (t, js) => {
    for (const m of t.matchAll(/<(gy-[\w-]+)([^>]*)>/g)) { const n = m[1].slice(3), at = m[2], a = (k) => (new RegExp(`\\b${k}="([^"]+)"`).exec(at) || [])[1]; if (n === 'fx') add(a('name'), 'fx'); else if (n === 'chart') add(a('type'), 'chart'); else if (n === 'media') add(a('fx'), 'media'); else add(n, 'element'); }
    for (const m of t.matchAll(/data-gy-([a-z][\w-]*)/g)) add(m[1], 'behavior');
    if (js) for (const m of t.matchAll(/["'`](gy-[a-z][\w-]*)["'`]/g)) add(m[1].slice(3), 'element');
    if (js) for (const m of t.matchAll(/setAttribute\(\s*["'](?:type|name|fx)["']\s*,\s*["']([\w-]+)/g)) if (['chart', 'fx', 'media'].includes(byName[m[1]]?.kind)) used.add(m[1]);
    for (const m of t.matchAll(/Gyeol\.(\w+)[.(]/g)) add(m[1]);
    for (const m of t.matchAll(/\.use\(\s*["'](\w+)["']\s*,\s*["']([\w-]+)["']/g)) add(m[2], m[1]);
    const cls = new Set([...t.matchAll(/\bgy-[a-z][\w-]*/g)].map((m) => m[0]));
    for (const i of R.items) if (i.own && i.own.some((c) => cls.has(c))) used.add(i.name);
  };
  html = html.replace(/<!--[\s\S]*?-->/g, ''); scanText(html, /<script/.test(html));
  (flag('--with') || '').split(',').filter(Boolean).forEach((n) => (byName[n] ? used.add(n) : die(`--with: 없는 항목 ${n}`)));
  /* items may build markup from other items */
  for (let size = -1; size !== used.size;) { size = used.size; for (const n of [...used]) { const f = path.join(DIST, 'items', n + '.js'); if (has(f)) scanText(read(f), true); } }
  return [...used];
}
const libsOf = (names, html = '') => { const s = new Set([...html.matchAll(/Gyeol\.need\(\s*["'](\w+)/g)].map((m) => m[1])); if (/Gyeol\.(fx|media)\(/.test(html)) { s.add('fx'); if (/\bthree\s*(?:\(|:)/.test(html)) s.add('three'); if (/\bglsl\s*:/.test(html)) s.add('gl'); } if (/<gy-fx\b/.test(html) || /<gy-media\b/.test(html)) s.add('fx'); for (const n of names) { const i = byName[n]; (i.needs || []).forEach((l) => s.add(l)); if (i.kind === 'fx' || i.kind === 'media') s.add('fx'); if (i.kind === 'chart') s.add('chart'); } return ['gl', 'three', 'fx', 'chart'].filter((l) => s.has(l)); };
const themesOf = (html) => R.themes.filter((t) => t !== 'gyeol' && new RegExp(`(data-theme=|theme["']?\\s*[:=]\\s*)\\\\?["']${esc(t)}`).test(html));
const cssFor = (names, themes) => [path.join(DIST, 'css/_core.css'), ...themes.map((t) => path.join(DIST, `themes/${t}.css`)), ...names.map((n) => path.join(DIST, `css/${n}.css`))].filter(has).map(read).join('\n');
/* every quoted word that is an icon name: catches names chosen in scripts too */
const iconSet = new Set(R.icons), iconsOf = (text) => { const want = new Set([...text.matchAll(/["'`]([a-z0-9][\w-]*)["'`]/g)].map((m) => m[1].replace(/^lucide-/, '')).filter((n) => iconSet.has(n))), out = {}; for (const n of want) { const f = path.join(DIST, 'icons', (/^[a-z]/.test(n) ? n[0] : '0') + '.js'); if (!has(f)) continue; const set = JSON.parse(read(f).replace(/^Gyeol\.addIcons\(/, '').replace(/\);?$/, '')); if (set[n]) out[n] = set[n]; } return out; };
/* the page plus the local scripts and styles it links, followed through imports */
const isGy = (u) => /(^|\/)(gyeol\.(css|js)|(gyeol|dist)\/(packs|items|lib|icons|fonts|themes)\/)/.test(u);
const localFile = (dir, u) => { if (/^(data:|https?:|\/\/|#|mailto:|tel:|blob:|javascript:)/.test(u)) return null; let p; try { p = decodeURI(u.split(/[?#]/)[0]); } catch { return null; } for (const f of [path.resolve(dir, p), path.join(dir, p)]) if (p && has(f) && fs.statSync(f).isFile()) return f; const m = /(?:gyeol|dist)\/(media\/.+)$/.exec(p); return m && has(path.join(DIST, m[1])) ? path.join(DIST, m[1]) : null; };
function linked(file) {
  const html = read(file).replaceAll('Gyeol?.', 'Gyeol.'), dir = path.dirname(path.resolve(file)), js = [], css = [], lost = [], seen = new Set();
  const go = (from, u, list) => { if (isGy(u)) return; const f = localFile(from, u); if (!f) { if (!/^(data:|blob:)/.test(u)) lost.push(u); return; } if (seen.has(f)) return; seen.add(f); const t = read(f).replaceAll('Gyeol?.', 'Gyeol.'); list.push(t); follow(path.dirname(f), t, list); };
  const follow = (d, t, list) => { const re = list === js ? /(?:\bfrom\s*|\bimport\s*\(?\s*)["'](\.{0,2}\/[^"']+)["']/g : /@import\s+(?:url\(\s*)?["']?([^"')\s;]+)/g; for (const m of t.matchAll(re)) go(d, m[1], list); };
  const live = html.replace(/<!--[\s\S]*?-->/g, '');
  for (const m of live.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)/g)) go(dir, m[1], js);
  for (const m of live.matchAll(/<link\b[^>]*>/g)) if (/rel=["']?stylesheet/.test(m[0])) go(dir, (/href=["']([^"']+)/.exec(m[0]) || [])[1] || '', css);
  for (const m of live.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)) follow(dir, m[1], css);
  for (const m of live.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) follow(dir, m[1], js);
  const text = html + js.map((t) => `\n<script>${t}</script>`).join('') + css.map((t) => `\n<style>${t}</style>`).join('');
  const dynamic = /(?:type|name|fx)=\\?["']?\$\{|setAttribute\(\s*["'](?:type|name|fx)["']\s*,\s*[^"'\s]/.test(js.join('\n') + (live.match(/<script\b[\s\S]*?<\/script>/g) || []).join('')) && /gy-(chart|fx|media|icon)/.test(text);
  return { html, js, css, text, lost: [...new Set(lost)], dynamic };
}
const notes = (p) => { const out = p.lost.filter((u) => !/^(https?:)?\/\//.test(u)); if (out.length) console.log('주의  찾지 못한 파일: ' + out.join(', ')); const ext = p.lost.filter((u) => /^(https?:)?\/\//.test(u)); if (ext.length) console.log('주의  외부 주소는 읽지 않았습니다: ' + ext.join(', ')); if (p.dynamic) console.log('주의  스크립트가 이름을 변수로 정하는 항목이 있습니다. 빠진 것이 있으면 --with 이름,이름 으로 더하세요.'); };
const FONT = { hahmlet: /gy-font-serif|gy-serif|Hahmlet|["']paper["']/, 'geist-mono': /gy-font-mono|<code|<pre|<kbd|gy-mono|Geist Mono|["']mono["']/, bricolage: /Bricolage|["']block["']/ };
const fontsOf = (text, names) => { const t = text + names.map((n) => path.join(DIST, `css/${n}.css`)).filter(has).map(read).join(''); return ['pretendard', ...Object.keys(FONT).filter((f) => FONT[f].test(t))]; };
/* @font-face blocks whose unicode-range covers the characters in the text */
const faces = (f, text) => { const cp = new Set([...text].map((c) => c.codePointAt(0))), hit = (r) => r.split(',').some((x) => { const m = /U\+([0-9a-f?]+)(?:-([0-9a-f]+))?/i.exec(x.trim()); if (!m) return false; const a = parseInt(m[1].replaceAll('?', '0'), 16), b = m[2] ? parseInt(m[2], 16) : parseInt(m[1].replaceAll('?', 'f'), 16); for (const c of cp) if (c >= a && c <= b) return true; return false; }); return read(path.join(DIST, `fonts/${f}.css`)).split(/(?=@font-face)/).filter((b) => { const m = /unicode-range:([^;}]+)/i.exec(b); return !m || hit(m[1]); }); };
const gz = (s) => zlib.gzipSync(s).length;
const copy = (a, b) => fs.cpSync(a, b, { recursive: true });

const cmds = {
  list() { const c = words[0]; const cats = [...new Set(R.items.map((i) => i.category))]; if (c && !cats.includes(c)) die(`분류가 없습니다: ${c}\n가능한 분류: ${cats.join(', ')}`); for (const k of c ? [c] : cats) { console.log(`\n## ${k}`); R.items.filter((i) => i.category === k).forEach((i) => console.log(line(i))); } },
  search() {
    if (!words.length) die('찾을 말을 적어 주세요. 예: search 가격 표');
    /* everyday business words -> items and templates that serve them */
    const TOPIC = [[/카페|커피|식당|음식|베이커리|로스터리|가게|매장|동네|세탁|미용|병원/, 'price-list hours contact event-schedule hero-media hero-split footer landing-studio mobile-app'], [/영업|운영 ?시간/, 'hours'], [/메뉴판|차림표/, 'price-list'], [/가격|요금/, 'pricing price-list plan-compare product-card'], [/오시는|찾아오|약도|주소|위치/, 'contact address-input'], [/전화|연락처|휴대폰/, 'phone-input contact'], [/공장|설비|생산|센서|가동|관제|모니터/, 'realtime gauge stat data-table drawer freshness timeline dashboard-ops'], [/대시보드|현황|지표/, 'stat data-table app-shell filter-bar line bar dashboard-ops report-data'], [/우주|과학관|천문|별|행성/, 'solar planet galaxy starfield journey globe landing-launch'], [/예약|신청|접수/, 'step-flow slot-picker date-picker form-summary mobile-flow lesson'], [/결제|주문|영수/, 'receipt desc-list amount-input coupon mobile-flow'], [/보고서|리포트|통계/, 'report-cover takeaway print toc report-data job-report'], [/부트스트랩|bootstrap|legacy|restyle|기존/, 'button field table alert card'], [/다크|어두운|테마/, 'theme-wipe switch'], [/학교|수업|강의|교육/, 'lesson-steps quiz schedule playground lesson'], [/푸터|바닥글|하단/, 'footer'], [/헤더|상단|내비/, 'site-header navbar app-bar'], [/도자기|공방|공예|도예/, 'landing-studio moon-jar hero-editorial'], [/진행|진척|달성/, 'progress ring gauge steps read-progress progress-map'], [/드래그|끌어|조작|만져/, 'drag-throw playground order-list match-pairs reorder-list slider'], [/행사|축제|전시|공연/, 'event-schedule countdown hero-type pass-card event-poster']];
    const q = words.join(' ').toLowerCase().split(/\s+/), all = q.join(' '), topic = {}; TOPIC.forEach(([re, l]) => re.test(all) && l.split(' ').forEach((n, k) => (topic[n] = Math.max(topic[n] || 0, 22 - k * 1.2))));
    const tpl = has(TPL) ? fs.readdirSync(TPL).filter((d) => has(path.join(TPL, d, 'template.json'))).map((d) => ({ ...JSON.parse(read(path.join(TPL, d, 'template.json'))), name: d, tpl: 1 })) : [];
    const rank = (i) => { let n = 0, s = topic[i.name] || 0; for (const w of q) { const f = (t, k) => { t = String(t || '').toLowerCase(); return t.split(/[\s,./()·]+/).some((x) => x === w) ? k * 1.6 : t.includes(w) ? k : 0; }; const v = f(i.name, 6) + f(i.title, 6) + f((i.tags || []).join(' '), 4) + f(i.summary, 3) + f([].concat(i.use || []).join(' '), 2) + f(i.category, 2); if (v) { n++; s += v; } } return s ? n * 8 + s : 0; };
    const top = (l, n) => l.map((i) => [rank(i), i]).filter((x) => x[0]).sort((a, b) => b[0] - a[0]).slice(0, n).map((x) => x[1]), r = top(R.items, 12), t = top(tpl, 3);
    if (!r.length && !t.length) die(`찾은 항목이 없습니다. 주제(예: 세탁소)보다 화면의 역할(가격표, 예약, 목록, 배경)로 찾아 보세요.\n완성 페이지는 templates, 전체 목록은 list. 분류: ${[...new Set(R.items.map((i) => i.category))].join(', ')}`);
    r.forEach((i) => console.log(line(i))); if (t.length) { console.log('\n템플릿 (new <이름> <폴더>)'); t.forEach((i) => console.log(`${i.name.padEnd(20)} ${i.title} - ${i.summary}`)); }
  },
  show() {
    if (!words.length) die('항목 이름을 적어 주세요. 예: show button dialog');
    for (const n of words) {
      const i = byName[n]; if (!i) { console.log(`없는 항목: ${n}${near(n, Object.keys(byName)).length ? ' / 비슷한 이름: ' + near(n, Object.keys(byName)).join(', ') : ''}`); continue; }
      console.log(`\n# ${i.name} (${i.title}) ${usage(i)}\n${i.summary}`);
      if (i.use) console.log('쓸 때: ' + [].concat(i.use).join(' / ')); if (i.avoid) console.log('피할 때: ' + [].concat(i.avoid).join(' / '));
      if (i.pack) console.log(`필요한 스타일: <link rel="stylesheet" href="gyeol/packs/${i.pack}.css">  (gyeol.css 다음 줄)`);
      const more = new Set(usedItems(i.examples.slice(0, 2).map((e) => e.html).join('')).map((n) => byName[n].pack).filter((p) => p && p !== i.pack)); if (more.size) console.log(`아래 예제 그대로 쓰면 함께 필요: ${[...more].map((p) => `packs/${p}.css`).join(', ')}`);
      const obj = (t, o) => { if (o && Object.keys(o).length) { console.log(t); for (const k in o) { const v = o[k]; console.log(`  ${k}: ${typeof v === 'object' ? `${v.type}${v.options ? ' ' + v.options.join('|') : ''} 기본 ${JSON.stringify(v.default)}${v.min != null ? ` (${v.min}~${v.max})` : ''} ${v.desc || ''}` : v}`); } } };
      obj('파라미터', i.params); obj('클래스와 속성', i.classes); obj('속성', i.attrs); obj('이벤트', i.events); obj('메서드', i.methods);
      for (const k of ['a11y', 'touch', 'reduced']) if (i[k]) console.log(`${{ a11y: '접근성', touch: '터치', reduced: '움직임 줄이기' }[k]}: ${[].concat(i[k]).join(' ')}`);
      console.log(`용량: ${i.gzip.js ? '스크립트 ' + kb(i.gzip.js) + (i.gzip.shared ? ' + 공용 ' + kb(i.gzip.shared) : '') : '스크립트 없음'} (gzip, 쓰일 때만 로드)`);
      if (rest.includes('--brief')) continue;
      const ex = rest.includes('--all') ? i.examples : i.examples.slice(0, i.examples[0].html.length > 2600 ? 1 : 2); ex.forEach((e) => console.log(`\n<!-- ${e.title} -->\n${e.html.replaceAll('{{media}}', 'gyeol/media')}`)); if (i.examples.length > ex.length) console.log(`\n(예제 ${i.examples.length - ex.length}개 더: --all)`);
    }
  },
  templates() { for (const d of fs.readdirSync(TPL).sort()) { const f = path.join(TPL, d, 'template.json'); if (has(f)) { const t = JSON.parse(read(f)); console.log(`${d.padEnd(20)} ${t.title} - ${t.summary}`); } } },
  new() {
    const [t, dir] = words; if (!t || !dir) die('사용법: new <템플릿> <폴더>'); const src = path.join(TPL, t); if (!has(path.join(src, 'index.html'))) die(`템플릿이 없습니다: ${t}. 목록: templates`);
    if (has(path.join(dir, 'index.html'))) die(`${dir}/index.html이 이미 있어 덮어쓰지 않았습니다.`);
    fs.mkdirSync(dir, { recursive: true }); for (const f of fs.readdirSync(src)) if (f !== 'template.json') copy(path.join(src, f), path.join(dir, f));
    for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.html'))) fs.writeFileSync(path.join(dir, f), read(path.join(dir, f)).replaceAll('../../dist/', 'gyeol/'));
    copy(DIST, path.join(dir, 'gyeol')); console.log(`${dir}/index.html을 만들었습니다. 배포 전에 init ${dir} --scan ${dir}/index.html 로 쓰지 않는 파일을 뺄 수 있습니다.`);
  },
  init() {
    const dir = words[0]; if (!dir) die('사용법: init <폴더> [--scan a.html,b.html]'); const out = path.join(dir, 'gyeol'), scan = flag('--scan');
    if (!scan) { copy(DIST, out); console.log(`${out} 에 전체를 복사했습니다.\n<link rel="stylesheet" href="gyeol/gyeol.css">\n<script src="gyeol/gyeol.js" defer></script>`); return; }
    const pages = scan.split(',').map(linked), html = pages.map((p) => p.text).join('\n'), names = usedItems(html), libs = libsOf(names, html);
    if (has(out) && !has(path.join(out, 'gyeol.js'))) die(`${out} 폴더가 Gyeol이 아닌 것 같아 바꾸지 않았습니다.`);
    fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(path.join(out, 'items'), { recursive: true });
    fs.writeFileSync(path.join(out, 'gyeol.css'), cssFor(names.filter((n) => !byName[n].pack), themesOf(html)));
    for (const p of new Set(names.map((n) => byName[n].pack).filter(Boolean).concat([...html.matchAll(/packs\/(\w+)\.css/g)].map((m) => m[1])))) { fs.mkdirSync(path.join(out, 'packs'), { recursive: true }); fs.writeFileSync(path.join(out, `packs/${p}.css`), names.filter((n) => byName[n].pack === p).map((n) => path.join(DIST, `css/${n}.css`)).filter(has).map(read).join('\n')); } fs.copyFileSync(path.join(DIST, 'gyeol.js'), path.join(out, 'gyeol.js'));
    for (const n of names) { const f = `items/${n}.js`; if (has(path.join(DIST, f))) fs.copyFileSync(path.join(DIST, f), path.join(out, f)); }
    for (const l of libs) { fs.mkdirSync(path.join(out, 'lib'), { recursive: true }); fs.copyFileSync(path.join(DIST, `lib/${l}.js`), path.join(out, `lib/${l}.js`)); }
    const js = names.map((n) => path.join(DIST, `items/${n}.js`)).filter(has).map(read), icons = iconsOf(html + js.join('\n')), shard = {}; fs.mkdirSync(path.join(out, 'icons'), { recursive: true });
    for (const n in icons) (shard[/^[a-z]/.test(n) ? n[0] : '0'] ||= {})[n] = icons[n]; for (const k in shard) fs.writeFileSync(path.join(out, `icons/${k}.js`), `Gyeol.addIcons(${JSON.stringify(shard[k])})`);
    const fam = fontsOf(html, names); fs.mkdirSync(path.join(out, 'fonts/files'), { recursive: true });
    for (const f of fam) { const c = read(path.join(DIST, `fonts/${f}.css`)); fs.writeFileSync(path.join(out, `fonts/${f}.css`), c); for (const m of c.matchAll(/files\/([^"')]+)/g)) fs.copyFileSync(path.join(DIST, 'fonts/files', m[1]), path.join(out, 'fonts/files', m[1])); }
    for (const m of html.matchAll(/gyeol\/(media\/[\w./-]+)/g)) if (has(path.join(DIST, m[1]))) { fs.mkdirSync(path.dirname(path.join(out, m[1])), { recursive: true }); fs.copyFileSync(path.join(DIST, m[1]), path.join(out, m[1])); }
    if (has(path.join(DIST, 'LICENSES.txt'))) fs.copyFileSync(path.join(DIST, 'LICENSES.txt'), path.join(out, 'LICENSES.txt'));
    console.log(`${out}: 항목 ${names.length}개만 담았습니다 (${names.join(', ')})`);
    const sz = (d) => (has(d) ? fs.readdirSync(d).filter((f) => /\.(js|css)$/.test(f)).reduce((s, f) => s + gz(read(path.join(d, f))), 0) : 0), ch = pages[0].text.replace(/data:[^"')]+/g, ''), fw = fam.slice(0, 1).flatMap((f) => faces(f, ch)).reduce((s, b) => s + fs.statSync(path.join(DIST, 'fonts/files', /files\/([^"')]+)/.exec(b)[1])).size, 0);
    console.log(`방문자가 받는 양(압축 기준, 많아야): 스타일 ${kb(gz(read(path.join(out, 'gyeol.css'))) + sz(path.join(out, 'packs')))}, 스크립트 ${kb(gz(read(path.join(out, 'gyeol.js'))) + sz(path.join(out, 'items')) + sz(path.join(out, 'lib')))}, 한글 글꼴 약 ${kb(fw)} (쓰인 글자 조각만, 글은 먼저 보임). 글꼴을 빼려면 <html data-fonts="off">`);
    pages.forEach(notes);
  },
  inline() {
    const src = words[0], out = flag('-o'); if (!src || !out) die('사용법: inline <in.html> -o <out.html> [--fonts]');
    const page = linked(src); let html = page.html;
    /* both closing tags are optional in HTML, and both are used as anchors below */
    if (!/<\/head>/i.test(html)) html = /<body\b/i.test(html) ? html.replace(/<body\b/i, '</head>\n$&') : html.replace(/(<\/title>)/i, '$1\n</head>'); if (!/<\/body>/i.test(html)) html += '\n</body>'; const dir = path.dirname(path.resolve(src)), names = usedItems(page.text), libs = libsOf(names, page.text), later = [];
    const safe = (js) => js.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
    const local = (u) => localFile(dir, u);
    const MIME = { webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', svg: 'image/svg+xml', avif: 'image/avif', mp4: 'video/mp4', webm: 'video/webm', woff2: 'font/woff2', glb: 'model/gltf-binary' };
    const uri = (p) => `data:${MIME[p.split('.').pop().toLowerCase()] || 'application/octet-stream'};base64,${fs.readFileSync(p).toString('base64')}`;
    const missing = [];
    /* css with its imports (layer, media kept) and files folded in, relative to its own folder */
    const fold = (css, d) => css.replace(/@import\s+(?:url\(\s*)?["']?([^"')\s;]+)["']?\s*\)?\s*([^;]*);/g, (t, u, tail) => { const p = localFile(d, u); if (!p) return t; let c = fold(read(p), path.dirname(p)), m; tail = tail.trim(); if ((m = /^layer(?:\(([^)]*)\))?/.exec(tail))) { tail = tail.slice(m[0].length).trim(); c = `@layer ${m[1] || ''}{${c}}`; } return tail ? `@media ${tail}{${c}}` : c; })
      .replace(/url\((['"]?)([^)'"]+)\1\)/g, (t, q, u) => { const p = localFile(d, u); return p ? `url("${uri(p)}")` : t; });
    html = html.replace(/<link\b[^>]*rel="stylesheet"[^>]*>/g, (t) => { const h = (/href="([^"]+)"/.exec(t) || [])[1] || ''; if (/gyeol\.css|packs\/\w+\.css/.test(h)) return ''; const p = local(h); return p ? `<style>${fold(read(p), path.dirname(p))}</style>` : t; });
    html = html.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/g, (t, a, c, z) => a + fold(c, dir) + z);
    html = html.replace(/<script\b([^>]*)src="([^"]+)"([^>]*)><\/script>/g, (t, a, u) => { if (/gyeol\.js/.test(u)) return ''; const p = local(u); if (!p) return t; const mod = /type=["']module/.test(a + t), s = `<script${mod ? ' type="module"' : ''}>${safe(read(p))}</script>`; if (mod && /(?:from|import)\s*\(?["']\.{0,2}\//.test(read(p))) console.log(`주의  ${u}: 다른 모듈을 import하므로 단일 파일에서 동작하지 않습니다. 먼저 하나로 묶으세요.`); if (/\bdefer\b/.test(t) && !mod) { later.push(s); return ''; } return s; }); /* inline scripts ignore defer: they go after Gyeol */
    html = html.replace(/\b(src|poster|depth|data-src|image)="([^"]+)"/g, (t, k, u) => { const p = local(u); if (!p) { if (!/^(data:|https?:|#)/.test(u) && /\.\w{2,5}$/.test(u)) missing.push(u); return t; } return `${k}="${uri(p)}"`; });
    html = html.replace(/url\((['"]?)([^)'"]+)\1\)/g, (t, q, u) => { const p = local(u); return p ? `url("${uri(p)}")` : t; });
    let css = cssFor(names, themesOf(page.text));
    if (rest.includes('--fonts')) {
      const text = html.replace(/data:[^"')]+/g, '') + later.join('');
      for (const f of fontsOf(page.text, names)) css += faces(f, text).map((b) => b.replace(/url\(["']?\.\/files\/([^"')]+)["']?\)/g, (_, n) => `url(${uri(path.join(DIST, 'fonts/files', n))})`)).join('');
    }
    const js = [`window.__GY_INLINE__=1`, read(path.join(DIST, 'gyeol.js')), ...libs.map((l) => read(path.join(DIST, `lib/${l}.js`)))];
    const items = names.map((n) => path.join(DIST, `items/${n}.js`)).filter(has).map(read);
    const icons = iconsOf(page.text + items.join('\n')); if (Object.keys(icons).length) js.push(`Gyeol.addIcons(${JSON.stringify(icons)})`);
    const bare = Buffer.byteLength(html);
    html = html.replace('</head>', () => `<style>${css}</style>\n</head>`).replace(/<\/body>(?![\s\S]*<\/body>)/, () => [...js, ...items].map((s) => `<script>${safe(s)}</script>`).concat(later).join('\n') + '\n</body>');
    fs.writeFileSync(out, html); console.log(`${out}: ${kb(Buffer.byteLength(html))}, 항목 ${names.length}개${libs.includes('three') ? ', three.js 포함' : ''} (페이지와 그림 ${kb(bare)}, 스타일과 글꼴 ${kb(Buffer.byteLength(css))}, 스크립트 ${kb([...js, ...items].reduce((s, t) => s + Buffer.byteLength(t), 0))})`); notes(page); if (missing.length) console.log('찾지 못한 파일: ' + [...new Set(missing)].join(', '));
  },
  check() {
    const f = words[0]; if (!f) die('사용법: check <page.html>'); const page = linked(f), html = page.html.replace(/<!--[\s\S]*?-->/g, ''), script = page.js.join('\n') + (html.match(/<script\b[\s\S]*?<\/script>/g) || []).join('\n'), err = [], warn = [];
    if (/__GY_INLINE__/.test(html)) die('inline으로 만든 파일입니다. check는 원본에 하고, 이 파일은 shot으로 확인하세요.');
    for (const m of html.matchAll(/(?:href|src)="([^"]*gyeol\.(?:css|js))"/g)) if (!/^https?:/.test(m[1]) && !localFile(path.dirname(path.resolve(f)), m[1])) err.push(`${m[1]} 파일이 없습니다. init으로 gyeol 폴더를 만드세요`);
    if (!/gyeol\.css/.test(html + page.css.join('')) || !/gyeol\.js/.test(html)) err.push('gyeol.css와 gyeol.js가 연결되어 있지 않습니다. 두 줄을 넣으세요 (init 출력 참고)');
    const mark = html.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, '');
    const attrs = (s) => Object.fromEntries([...s.matchAll(/([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'))?/g)].map((m) => [m[1], m[2] ?? m[3] ?? '']));
    const paramCheck = (i, at, ok, where) => { for (const k in at) { const p = (i.params || {})[k]; if (p) { if (p.type === 'enum' && !p.options.includes(at[k])) err.push(`${where} ${k}="${at[k]}": 가능한 값은 ${p.options.join(', ')}`); if (p.type === 'number' && (isNaN(parseFloat(at[k])) || at[k] < p.min || at[k] > p.max)) warn.push(`${where} ${k}="${at[k]}": 권장 범위는 ${p.min}~${p.max}`); } else if (!ok.test(k) && !(i.attrs || {})[k]) warn.push(`${where}: "${k}"는 모르는 속성입니다`); } };
    const G_ATTR = /^(id|class|style|slot|hidden|role|title|lang|dir|tabindex|name|fx|type|quality|colors|background|transparent|paused|trigger|duration|autoplay|active|label|unit|format|data|x|y|table|height|ratio|empty|animate|aria-.*|data-.*|on.*)$/;
    const own = new Set([...(html + page.js.join('\n')).matchAll(/Gyeol\.(?:fx|shader|scene|chart|media|behavior|element)\(\s*["'](?:gy-)?([\w-]+)/g)].map((m) => m[1])); // registered by the page itself
    for (const m of mark.matchAll(/<(gy-[\w-]+)([^>]*)>/g)) { const n = m[1].slice(3), at = attrs(m[2]); if (own.has(n) || own.has(at.name) || own.has(at.type) || own.has(at.fx)) continue; if (n === 'icon') { at.name = (at.name || '').replace(/^lucide[-:]/, ''); if (at.name && !R.icons.includes(at.name)) err.push(`아이콘 "${at.name}"이 없습니다${near(at.name, R.icons).length ? ' → ' + near(at.name, R.icons).join(', ') : ''}`); continue; } const host = { fx: ['fx', 'name'], chart: ['chart', 'type'], media: ['media', 'fx'] }[n]; const key = host ? at[host[1]] : n, i = byName[key]; if (!i || (host && i.kind !== host[0]) || (!host && i.kind !== 'element')) { const pool = R.items.filter((x) => x.kind === (host ? host[0] : 'element')).map((x) => x.name); err.push(`<${m[1]}${host ? ` ${host[1]}="${key}"` : ''}>: 없는 항목입니다${near(key || '', pool).length ? ' → ' + near(key || '', pool).join(', ') : ''}`); continue; } if (host) paramCheck(i, at, G_ATTR, `${host[0]} ${key}`); if (n === 'chart' && !at.label && !at['aria-label']) err.push(`chart ${key}: label에 결론을 적어 주세요`); }
    for (const m of mark.matchAll(/data-gy-([a-z][\w-]*)(?:="([^"]*)")?/g)) { const i = byName[m[1]]; if (m[1] === 'scope' || own.has(m[1])) continue; if (!i || i.kind !== 'behavior') { if (!R.items.some((x) => JSON.stringify(x.attrs || {}).includes('data-gy-' + m[1]) || x.examples.some((e) => e.html.includes('data-gy-' + m[1])))) err.push(`data-gy-${m[1]}: 없는 동작입니다`); } else if (m[2] && /^[\w-]+\s*:/.test(m[2])) paramCheck(i, Object.fromEntries(m[2].split(';').filter((x) => x.includes(':')).map((x) => [x.slice(0, x.indexOf(':')).trim(), x.slice(x.indexOf(':') + 1).trim()])), /^$/, `data-gy-${m[1]}`); }
    /* the same names inside scripts */
    for (const m of script.matchAll(/<gy-(icon|fx|chart|media)\b[^>]*?\b(name|type|fx)=\\?["']([\w-]+)\\?["']/g)) { if (own.has(m[3])) continue; if (m[1] === 'icon' ? m[2] === 'name' && !iconSet.has(m[3].replace(/^lucide-/, '')) : m[2] === { fx: 'name', chart: 'type', media: 'fx' }[m[1]] && byName[m[3]]?.kind !== m[1]) err.push(`스크립트 안 <gy-${m[1]} ${m[2]}="${m[3]}">: 없는 이름입니다`); }
    /* unlayered page css always beats Gyeol, which lives in layers */
    const plain = [...page.css, ...(html.match(/<style\b[^>]*>[\s\S]*?<\/style>/g) || []).map((t) => t.replace(/<\/?style[^>]*>/g, ''))].filter((c) => !/@layer/.test(c)).join('\n'), clash = new Set();
    if (!/layer\(gy\.legacy\)/.test(html)) for (const m of mark.matchAll(/class="([^"]*\bgy-[^"]*)"/g)) for (const c of m[1].split(/\s+/)) if (c && !c.startsWith('gy-') && new RegExp(`\\.${esc(c)}\\s*(?:,[^{]*)?\\{[^}]*(?:background|border|color|padding)\\s*:`).test(plain)) clash.add(c);
    if (clash.size > 2) warn.push(`기존 CSS(.${[...clash].slice(0, 4).join(', .')})가 jk-design 스타일을 이깁니다. 기존 페이지를 고치는 중이면 references/restyle.md의 gy.legacy 방법을 쓰세요`);
    if (!/<html[^>]*\blang=/.test(html)) err.push('<html>에 lang="ko"가 없습니다'); if (!/name="viewport"/.test(html)) err.push('viewport 메타가 없습니다'); if (!/<title>[^<]+/.test(html)) err.push('<title>이 없습니다'); if (/maximum-scale=1|user-scalable=no/.test(html)) err.push('확대를 막는 viewport 설정을 빼 주세요');
    const h1 = (mark.match(/<h1\b/g) || []).length; if (h1 !== 1) warn.push(`h1이 ${h1}개입니다. 페이지에 하나가 좋습니다`);
    for (const m of mark.matchAll(/<img\b[^>]*>/g)) if (!/\balt=/.test(m[0])) err.push(`alt 없는 이미지: ${m[0].slice(0, 70)}`);
    for (const m of mark.matchAll(/<(button|a)\b([^>]*)>([\s\S]*?)<\/\1>/g)) { const t = m[3].replace(/<[^>]+>/g, '').trim(); if (!t && !/aria-label|title=/.test(m[2]) && !/aria-label=|alt="[^"]/.test(m[3])) err.push(`이름 없는 ${m[1]}: ${m[0].slice(0, 80)}`); }
    const labels = new Set([...mark.matchAll(/<label\b[^>]*\bfor="([^"]+)"/g)].map((m) => m[1])), bare = mark.replace(/<label\b[\s\S]*?<\/label>/g, ''); for (const m of bare.matchAll(/<(input|select|textarea)\b([^>]*)>/g)) { const a = attrs(m[2]); if (['hidden', 'submit', 'button'].includes(a.type) || 'data-answer' in a) continue; if (!labels.has(a.id) && !a['aria-label'] && !a['aria-labelledby']) err.push(`라벨 없는 입력: ${m[0].slice(0, 80)}`); }
    const heavy = [...mark.matchAll(/<gy-fx\b/g)].length; notes(page); if (heavy > 3) warn.push(`gy-fx가 ${heavy}개입니다. 한 화면에 하나, 페이지에 3개 이하를 권합니다`);
    const styles = (html.match(/<style\b[\s\S]*?<\/style>/g) || []).join(''); const hex = (styles.replace(/--[\w-]+\s*:[^;}]*/g, '').match(/#[0-9a-f]{3,8}\b/gi) || []).length + (mark.match(/style="[^"]*#[0-9a-f]{3,8}/gi) || []).length; if (hex > 4) warn.push(`직접 쓴 색이 ${hex}개입니다. --gy-* 토큰을 쓰면 테마와 다크 모드가 유지됩니다`);
    const known = new Set(R.items.flatMap((i) => i.own || []).concat(R.coreClasses || [])); for (const c of new Set([...mark.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/)).filter((c) => c.startsWith('gy-')))) if (!known.has(c)) warn.push(`.${c}: jk-design에 없는 클래스입니다${near(c, [...known]).length ? ' → ' + near(c, [...known]).join(', ') : ''}`);
    for (const p of new Set(usedItems(html).map((n) => byName[n].pack).filter(Boolean))) if (!html.includes(`packs/${p}.css`)) warn.push(`packs/${p}.css 링크가 없습니다. 자동으로 불러오지만 첫 화면이 잠깐 흔들릴 수 있습니다`);
    if (/linear-gradient\([^)]*(#6366f1|#8b5cf6|#667eea|#764ba2)/i.test(html)) warn.push('보라-파랑 그라데이션은 흔한 인상을 줍니다'); if (/[\u{1F300}-\u{1FAFF}]/u.test(mark)) warn.push('이모지 대신 gy-icon을 쓰세요');
    console.log(err.length || warn.length ? [...new Set(err)].map((e) => '오류  ' + e).concat([...new Set(warn)].map((e) => '주의  ' + e)).join('\n') : '문제를 찾지 못했습니다.'); console.log(`오류 ${new Set(err).size}, 주의 ${new Set(warn).size}. 이름과 마크업만 본 결과입니다. 화면은 shot 명령으로 확인하세요.`); process.exitCode = err.length ? 1 : 0;
  },
  async shot() {
    const f = words[0]; if (!f) die('사용법: shot <page.html> [-o 폴더] [--full] [--pdf]'); read(f); if (typeof WebSocket === 'undefined') die('shot에는 Node 22 이상이 필요합니다. 다른 브라우저 도구로 확인하세요.');
    const { spawn } = await import('node:child_process'), http = await import('node:http'), os = await import('node:os'), out = path.resolve(flag('-o') || 'gyeol-shots'), root = path.dirname(path.resolve(f));
    const pw = path.join(os.homedir(), '.cache/ms-playwright'), cand = [process.env.CHROME_PATH, ...(has(pw) ? fs.readdirSync(pw).filter((d) => /^chromium-\d+$/.test(d)).sort().reverse().flatMap((d) => ['chrome-linux64/chrome', 'chrome-linux/chrome'].map((s) => path.join(pw, d, s))) : []), '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'];
    const bin = cand.find((c) => c && has(c)); if (!bin) die('Chrome을 찾지 못했습니다. CHROME_PATH에 실행 파일 경로를 넣어 주세요.');
    const T = { html: 'text/html;charset=utf-8', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript', svg: 'image/svg+xml', json: 'application/json', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', mp4: 'video/mp4', woff2: 'font/woff2' };
    const srv = http.createServer((q, r) => { const p = path.join(root, path.normalize(decodeURIComponent(q.url.split('?')[0]))); if (!p.startsWith(root) || !has(p) || !fs.statSync(p).isFile()) { r.writeHead(q.url === '/favicon.ico' ? 204 : 404); return r.end(); } r.writeHead(200, { 'content-type': T[p.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }); await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
    const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'gyeol-shot-')), ch = spawn(bin, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${prof}`, '--no-first-run', '--no-sandbox', '--hide-scrollbars', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
    let bad = 0;
    try {
      const url = await new Promise((ok, no) => { let s = ''; ch.stderr.on('data', (d) => { s += d; const m = /ws:\/\/\S+/.exec(s); if (m) ok(m[0]); }); ch.on('exit', () => no(new Error('Chrome이 바로 종료됐습니다: ' + s.slice(-300)))); setTimeout(() => no(new Error('Chrome 시작 시간 초과')), 20000); });
      const ws = new WebSocket(url); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; }); let id = 0; const wait = {}, ev = {}; ws.onmessage = (m) => { m = JSON.parse(m.data); if (m.id) { const w = wait[m.id]; delete wait[m.id]; m.error ? w[1](new Error(m.error.message)) : w[0](m.result); } else ev[m.sessionId]?.(m.method, m.params); };
      const send = (method, params = {}, sessionId) => new Promise((ok, no) => { wait[++id] = [ok, no]; ws.send(JSON.stringify({ id, method, params, sessionId })); });
      fs.mkdirSync(out, { recursive: true }); const base = path.basename(f).replace(/\.\w+$/, '');
      await Promise.all([[1440, 900, 'light'], [1440, 900, 'dark'], [375, 812, 'light'], [375, 812, 'dark']].map(async ([w, h, mode]) => {
        const { browserContextId } = await send('Target.createBrowserContext'), { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId }), { sessionId: s } = await send('Target.attachToTarget', { targetId, flatten: true }), log = new Set(), S = (m, p) => send(m, p, s), sleep = (t) => new Promise((ok) => setTimeout(ok, t));
        ev[s] = (m, p) => { if (m === 'Runtime.exceptionThrown') log.add(p.exceptionDetails.exception?.description?.split('\n')[0] || p.exceptionDetails.text); if (m === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(p.type)) log.add(p.args.map((a) => a.value ?? a.description).join(' ').slice(0, 200)); if (m === 'Network.responseReceived' && p.response.status >= 400) log.add(`${p.response.status} ${p.response.url.replace(/^http:\/\/[^/]+/, '')}`); };
        await S('Page.enable'); await S('Runtime.enable'); await S('Network.enable'); await S('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 }); await S('Emulation.setTouchEmulationEnabled', { enabled: w < 600 }); await S('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: mode }] });
        await S('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}/${encodeURIComponent(path.basename(f))}` }); await sleep((parseFloat(flag('--wait')) || 3.5) * 1000);
        const js = async (e) => (await S('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result.value;
        const r = await js(`(async()=>{if(window.Gyeol?.renderAll)await Gyeol.renderAll();const tall=()=>document.documentElement.scrollHeight;for(let y=0;y<Math.min(tall(),20000);y+=600){scrollTo(0,y);await new Promise(r=>setTimeout(r,90))}scrollTo(0,0);await new Promise(r=>setTimeout(r,500));const H=tall();
          const name=e=>e.localName+(e.id?'#'+e.id:'')+(typeof e.className==='string'&&e.className?'.'+e.className.trim().split(/\\s+/)[0]:''),W=${w},wide=[],cut=[];
          const clip=e=>{for(let p=e.parentElement;p&&p!==document.body;p=p.parentElement){const o=getComputedStyle(p);if(o.overflowX!=='visible'||o.position==='fixed')return true}return false};
          for(const e of document.body.querySelectorAll('*')){const c=getComputedStyle(e);if(c.display==='none'||c.visibility==='hidden'||e.closest('svg'))continue;const b=e.getBoundingClientRect();if(b.width&&b.right>W+1&&wide.length<4&&!clip(e))wide.push(name(e));if(e.childElementCount===0&&e.textContent.trim()&&c.overflowX==='hidden'&&e.scrollWidth>e.clientWidth+2&&e.clientWidth>8&&c.textOverflow!=='ellipsis'&&cut.length<4)cut.push(name(e)+' "'+e.textContent.trim().slice(0,16)+'"')}
          return{over:document.documentElement.scrollWidth-W,wide,cut,h:H,mode:document.documentElement.dataset.mode||''}})()`);
        const file = path.join(out, `${base}-${w}-${mode}.png`), full = rest.includes('--full') || w < 600, clip = full ? { x: 0, y: 0, width: w, height: Math.min(r.h, 12000), scale: 1 } : undefined;
        const { data } = await S('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!clip, clip }); fs.writeFileSync(file, Buffer.from(data, 'base64'));
        if (rest.includes('--pdf') && w > 600 && mode === 'light') { const d = await S('Page.printToPDF', { preferCSSPageSize: true, printBackground: false }); fs.writeFileSync(path.join(out, base + '.pdf'), Buffer.from(d.data, 'base64')); const t = Buffer.from(d.data, 'base64').toString('latin1'), n = (t.match(/\/Type\s*\/Page\b/g) || []).length; console.log(`${path.join(out, base + '.pdf')}: ${n}쪽. 빈 쪽이나 잘린 표가 없는지 열어 보세요`); }
        console.log(file + (full ? (r.h > 12000 ? ` (전체 ${r.h}px 중 위 12000px)` : '') : r.h > h + 40 ? ` (첫 화면만. 전체 ${r.h}px는 --full)` : '')); if (r.over > 1) { bad++; console.log(`  넘침 ${r.over}px: ${r.wide.join(', ')}`); } if (r.cut.length) console.log(`  잘린 글자: ${r.cut.join(', ')}`); if (log.size) { bad++; console.log('  콘솔: ' + [...log].slice(0, 6).join('\n        ')); }
      })); ws.close();
    } catch (e) { bad++; console.error(e.message); } finally { srv.close(); const gone = new Promise((ok) => ch.on('exit', ok)); ch.kill(); await Promise.race([gone, new Promise((ok) => setTimeout(ok, 3000))]); fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
    console.log(bad ? `확인할 것 ${bad}건` : '넘침과 콘솔 오류가 없습니다. 이미지를 열어 직접 보세요. (긴 이미지에서 화면에 고정된 막대는 첫 화면 위치에 찍힙니다)'); process.exit(bad ? 1 : 0);
  },
};
if (!cmds[cmd]) { console.log(read(fileURLToPath(import.meta.url)).split('*/')[0].replace(/^[\s\S]*?\/\* /, '')); process.exit(cmd ? 1 : 0); }
await cmds[cmd]();
