(() => {
  const R = window.GY_REGISTRY, G = window.Gyeol, h = G.h, main = document.getElementById('main'), rail = document.getElementById('rail'), root = document.documentElement;
  const CAT = R.categories, items = R.items, by = Object.fromEntries(items.map((i) => [i.name, i]));
  const THEMES = { gyeol: ['기본', '비색 바탕에 주홍 한 점'], studio: ['스튜디오', '평평한 면, 보라 하나'], noir: ['누아르', '흑연과 텅스텐 조명'], paper: ['종이', '한글 명조와 청먹'], block: ['블록', '굵은 테두리의 포스터'], glass: ['유리', '색 위에 뜬 반투명 판'], mono: ['계기판', '고정폭, 각진 모서리'], mallow: ['말랑', '둥글고 넉넉한 모바일'] };
  const save = () => { try { localStorage.gyeolSite = JSON.stringify({ theme: root.dataset.theme, mode: root.dataset.mode }); } catch {} };
  const tag = (i) => ({ css: `.gy-${i.name}`, element: `<gy-${i.name}>`, behavior: `data-gy-${i.name}`, fx: `gy-fx "${i.name}"`, chart: `gy-chart "${i.name}"`, media: `gy-media "${i.name}"`, asset: `.gy-${i.name}` })[i.kind];
  const dark = () => G.isDark();
  const thumb = (n) => h('img', { src: `thumbs/${n}-${dark() ? 'd' : 'l'}.webp`, alt: '', loading: 'lazy', 'data-t': n, width: 480, height: 300, onerror: (e) => e.target.remove() });
  const tile = (i) => h('a', { class: 'tile', href: '#/item/' + i.name }, h('div', { class: 'pic' }, thumb(i.name)), h('b', {}, i.title), h('code', {}, tag(i)), h('span', {}, i.summary));
  const kb = (n) => (n / 1024).toFixed(1) + ' KB';
  const show = (...k) => { main.replaceChildren(...k.flat()); };
  const head = (t, p) => h('div', { class: 'head pad' }, h('h1', {}, t), p && h('p', {}, p));

  /* rail and controls */
  const links = [['처음', '/'], ['시작하기', '/guide'], ['템플릿', '/templates'], ['토큰', '/tokens'], ['아이콘', '/icons']];
  const total = {}; items.forEach((i) => (total[i.category] = (total[i.category] || 0) + 1));
  rail.append(h('p', {}, '안내'), ...links.map(([t, u]) => h('a', { href: '#' + u }, t)));
  for (const g of R.groups) { const cs = g.cats.filter((c) => total[c]); if (!cs.length) continue; rail.append(h('p', {}, g.title), ...cs.map((c) => h('a', { href: '#/c/' + c }, CAT[c][0], h('small', {}, total[c])))); }
  const sel = document.getElementById('theme'); R.themes.forEach((t) => sel.append(h('option', { value: t }, THEMES[t] ? THEMES[t][0] : t)));
  const setTheme = (t) => { G.theme({ theme: t, animate: true }); sel.value = t; save(); };
  sel.value = root.dataset.theme || 'gyeol'; sel.onchange = () => setTheme(sel.value);
  const modeBtn = document.getElementById('mode'), modeIcon = () => modeBtn.firstElementChild.setAttribute('name', dark() ? 'sun' : 'moon'); modeIcon();
  modeBtn.onclick = () => { G.theme({ mode: dark() ? 'light' : 'dark', animate: true }); save(); };
  document.addEventListener('gy:theme', () => { modeIcon(); document.querySelectorAll('img[data-t]').forEach((i) => (i.src = `thumbs/${i.dataset.t}-${dark() ? 'd' : 'l'}.webp`)); document.querySelectorAll('.tcard').forEach((c) => c.setAttribute('aria-pressed', c.dataset.theme === (root.dataset.theme || 'gyeol'))); });
  const nav = document.getElementById('nav'); nav.onclick = () => nav.setAttribute('aria-expanded', rail.classList.toggle('open'));
  const q = document.getElementById('q');
  q.addEventListener('input', () => { const v = q.value.trim(); if (v) location.replace('#/find/' + encodeURIComponent(v)); else if (location.hash.startsWith('#/find')) location.replace('#/'); });
  addEventListener('keydown', (e) => { if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); q.focus(); } });

  const pages = {
    home() {
      show(
        h('section', { class: 'hero' }, h('gy-fx', { name: 'contour', lines: 11, scale: .62 }), h('h1', {}, 'jk-design'),
          h('div', { class: 'hero-foot' }, h('p', {}, `버튼 하나부터 셰이더와 3D까지 ${items.length}가지. HTML에 두 줄을 붙이면 쓰인 것만 불러옵니다.`), h('div', { class: 'gy-row' }, h('a', { class: 'gy-btn', 'data-variant': 'primary', 'data-size': 'lg', href: '#/guide' }, '시작하기'), h('a', { class: 'gy-btn', 'data-size': 'lg', href: '#/templates' }, '템플릿 보기')))),
        h('section', { class: 'sec pad' }, h('h2', {}, '같은 HTML, 여덟 가지 인상'), h('div', { class: 'themes' }, R.themes.map((t) => h('button', { type: 'button', class: 'tcard', 'data-theme': t, 'aria-pressed': String(t === (root.dataset.theme || 'gyeol')), onclick: () => setTheme(t) }, h('strong', {}, THEMES[t][0]), h('i', {}, ['primary', 'accent', 'surface', 'fx-1', 'fx-3'].map((c) => h('b', { style: `background:var(--gy-${c})` }))), h('span', {}, THEMES[t][1]))))),
        h('section', { class: 'sec pad index' }, h('h2', {}, '분류'), R.groups.flatMap((g) => g.cats).filter((c) => total[c]).map((c) => h('a', { href: '#/c/' + c }, h('b', {}, CAT[c][0]), h('span', {}, CAT[c][1]), h('div', {}, items.filter((i) => i.category === c).slice(0, 4).map((i) => thumb(i.name)))))));
    },
    c(c) { const l = items.filter((i) => i.category === c); if (!l.length) return pages.none(); show(head(CAT[c][0], CAT[c][1]), h('div', { class: 'tiles pad' }, l.map(tile))); },
    find(v) {
      const ws = v.toLowerCase().split(/\s+/), l = items.map((i) => [ws.reduce((s, w) => { const t = (x, k) => (String(x || '').toLowerCase().includes(w) ? k : 0); return s + t(i.name, 6) + t(i.title, 6) + t((i.tags || []).join(' '), 4) + t(i.summary, 3) + t([].concat(i.use || []).join(' '), 2); }, 0), i]).filter((x) => x[0]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
      show(head(`"${v}" 찾기`, l.length ? `${l.length}개` : '맞는 항목이 없습니다. 더 짧은 말이나 영어 이름으로 찾아 보세요.'), h('div', { class: 'tiles pad' }, l.map(tile)));
    },
    item(n) {
      const i = by[n]; if (!i) return pages.none();
      let ex = 0, width = '100%', html = i.examples[0].html; const live = {};
      const frame = h('iframe', { title: i.title + ' 미리보기', allow: 'fullscreen' }), pre = h('pre', { tabindex: 0 }, h('code'));
      const base = new URL('../dist/', location.href).href;
      const doc = (e) => `<!doctype html><html lang="ko" data-theme="${root.dataset.theme || 'gyeol'}" data-mode="${dark() ? 'dark' : 'light'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base href="${new URL('./', location.href).href}"><link rel="stylesheet" href="${base}gyeol.css"><script src="${base}gyeol.js" defer><\/script><style>.stage{padding:${e.opts.wide ? 0 : 'clamp(1rem,4vw,2.5rem)'}}</style></head><body><div class="stage">${html.replaceAll('{{media}}', base + 'media')}</div><script>addEventListener('message',function(e){var d=e.data;if(d.theme){Gyeol.theme(d)}if(d.sel){document.querySelectorAll(d.sel).forEach(function(n){n.setAttribute(d.k,d.v)})}});var s=0,f=function(){var h=document.querySelector('.stage').offsetHeight;if(Math.abs(h-s)>4){s=h;parent.postMessage({gyH:h},'*')}};new ResizeObserver(f).observe(document.querySelector('.stage'));document.addEventListener('click',function(e){var a=e.target.closest('a[href^="#"]');if(a)e.preventDefault()})<\/script></body></html>`;
      const draw = () => { frame.srcdoc = doc(i.examples[ex]); code(); }, code = () => { pre.firstChild.textContent = html.replaceAll('{{media}}', 'gyeol/media'); };
      const onmsg = (e) => { if (e.source === frame.contentWindow && e.data.gyH) frame.style.height = G.clamp(e.data.gyH, 220, 900) + 'px'; }; addEventListener('message', onmsg);
      const onth = () => frame.contentWindow && frame.contentWindow.postMessage({ theme: root.dataset.theme || 'gyeol', mode: dark() ? 'dark' : 'light' }, '*'); document.addEventListener('gy:theme', onth);
      pages.leave = () => { removeEventListener('message', onmsg); document.removeEventListener('gy:theme', onth); };
      const seg = (opts, on) => { const s = h('div', { class: 'seg' }, opts.map(([l, v], k) => h('button', { type: 'button', 'aria-pressed': String(k === 0), onclick: (e) => { [...s.children].forEach((b) => b.setAttribute('aria-pressed', b === e.target)); on(v); } }, l))); return s; };
      /* live params */
      const at = { fx: 'name', chart: 'type', media: 'fx' }[i.kind], ps = i.params || {}, can = at || i.kind === 'behavior';
      const setParam = (k, v) => {
        live[k] = v;
        if (at) { const t = { fx: 'gy-fx', chart: 'gy-chart', media: 'gy-media' }[i.kind]; frame.contentWindow.postMessage({ sel: `${t}[${at}="${n}"]`, k, v }, '*'); html = html.replace(new RegExp(`<${t}\\b([^>]*\\b${at}="${n}"[^>]*)>`, 'g'), (m, a) => `<${t}${new RegExp(`\\s${k}(="[^"]*")?(?=\\s|$)`).test(a) ? a.replace(new RegExp(`\\s${k}(="[^"]*")?(?=\\s|$)`), ` ${k}="${v}"`) : `${a} ${k}="${v}"`}>`); }
        else { const val = Object.entries(live).map(([a, b]) => `${a}: ${b}`).join('; '); frame.contentWindow.postMessage({ sel: `[data-gy-${n}]`, k: `data-gy-${n}`, v: val }, '*'); html = html.replace(new RegExp(`data-gy-${n}(="[^"]*")?`, 'g'), `data-gy-${n}="${val}"`); }
        code();
      };
      const readNow = (k) => { const m = at ? new RegExp(`\\b${at}="${n}"[^>]*?\\s${k}="([^"]*)"`).exec(html) || new RegExp(`\\s${k}="([^"]*)"[^>]*?\\b${at}="${n}"`).exec(html) : new RegExp(`data-gy-${n}="[^"]*\\b${k}:\\s*([^;"]+)`).exec(html); return m ? m[1] : ps[k].default; };
      const ctl = can && Object.keys(ps).length ? h('aside', { class: 'params' }, h('h2', {}, '조절'), Object.entries(ps).map(([k, p]) => {
        const now = readNow(k), out = h('output', {}, String(now)), on = (e) => { const v = p.type === 'bool' ? String(e.target.checked) : e.target.value; out.textContent = v; setParam(k, v); }; if (!at) live[k] = now;
        const inp = p.type === 'number' ? h('input', { type: 'range', min: p.min ?? 0, max: p.max ?? 100, step: p.step ?? 'any', value: now, oninput: on }) : p.type === 'enum' ? h('select', { onchange: on }, p.options.map((o) => h('option', { value: o, selected: o === now }, o))) : p.type === 'bool' ? h('input', { type: 'checkbox', checked: String(now) === 'true', onchange: on, style: 'justify-self:start' }) : h('input', { type: 'text', value: now, onchange: on });
        return h('label', {}, h('span', {}, h('b', {}, k), out), inp, h('small', {}, p.desc || ''));
      })) : null;
      const dl = (t, o) => o && Object.keys(o).length ? h('div', {}, h('h2', {}, t), h('dl', {}, Object.entries(o).flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, typeof v === 'object' ? JSON.stringify(v) : String(v))]))) : null;
      const ul = (t, l) => l && l.length ? h('div', {}, h('h2', {}, t), h('ul', {}, [].concat(l).map((x) => h('li', {}, x)))) : null;
      const cost = i.gzip.js ? `스크립트 ${kb(i.gzip.js)}${i.gzip.shared ? `, 공용 라이브러리 ${kb(i.gzip.shared)}` : ''}. 화면에 쓰일 때만 불러옵니다.` : `스크립트 없음. 스타일 ${kb(i.gzip.css)}.`;
      show(head(i.title, i.summary), h('div', { class: 'pad' },
        h('div', { class: 'bar' }, i.examples.length > 1 && seg(i.examples.map((e, k) => [e.title, k]), (k) => { ex = k; html = i.examples[k].html; draw(); }), h('span', { class: 'sp' }), seg([['넓게', '100%'], ['태블릿', '768px'], ['휴대폰', '375px']], (w) => { width = w; frame.style.width = `min(100%, ${w})`; })),
        h('div', { class: 'work' + (ctl ? ' has-params' : '') }, h('div', {}, h('div', { class: 'view' }, frame), h('div', { class: 'code' }, pre, h('button', { type: 'button', class: 'gy-btn', 'data-size': 'sm', onclick: async (e) => { try { await navigator.clipboard.writeText(pre.textContent); e.target.textContent = '복사했습니다'; } catch { getSelection().selectAllChildren(pre); e.target.textContent = '선택했습니다'; } setTimeout(() => (e.target.textContent = 'HTML 복사'), 1600); } }, 'HTML 복사'))), ctl),
        h('div', { class: 'facts' }, ul('쓸 때', i.use), ul('피할 때', i.avoid), dl('클래스와 속성', i.classes), dl('속성', i.attrs), dl('이벤트', i.events), dl('메서드', i.methods), ul('알아 둘 점', [i.a11y, i.touch && '터치: ' + i.touch, i.reduced && '움직임 줄이기: ' + i.reduced, cost].flat().filter(Boolean)))));
      draw();
    },
    templates() { show(head('템플릿', '바로 고쳐 쓰는 완성 페이지. 눌러서 실제 화면으로 엽니다.'), h('div', { class: 'tpls pad' }, R.templates.map((t) => h('a', { href: `../templates/${t.name}/index.html`, target: '_blank' }, h('div', { class: 'pic' }, h('img', { src: `thumbs/t-${t.name}.webp`, alt: '', loading: 'lazy', onerror: (e) => e.target.remove() })), h('b', {}, t.title), h('span', {}, t.summary))))); },
    tokens() {
      const sw = (l) => h('div', { class: 'swatches' }, l.map((n) => h('div', { class: 'swatch' }, h('i', { style: `background:var(--gy-${n})` }), '--gy-' + n)));
      show(head('토큰', '컴포넌트는 이 이름만 읽습니다. 값을 바꾸면 전체가 따라옵니다.'), h('div', { class: 'pad' },
        ...[['면', ['bg', 'surface', 'surface-2', 'surface-3', 'overlay', 'line', 'line-2']], ['글자', ['text', 'text-2', 'text-3']], ['브랜드', ['primary', 'on-primary', 'primary-soft', 'primary-text', 'accent', 'on-accent', 'accent-soft', 'accent-text']], ['상태', ['success', 'warning', 'danger', 'info']], ['데이터 (이 순서로, 8개까지)', [1, 2, 3, 4, 5, 6, 7, 8].map((k) => 'c' + k)], ['효과', ['fx-bg', 'fx-1', 'fx-2', 'fx-3', 'fx-4']]].flatMap(([t, l]) => [h('h2', { style: 'font-size:var(--gy-fs-lg);margin:2rem 0 .8rem' }, t), sw(l)]),
        h('h2', { style: 'font-size:var(--gy-fs-lg);margin:2.5rem 0 .8rem' }, '글자 크기'), ...['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl'].map((s) => h('p', { style: `font-size:var(--gy-fs-${s});line-height:1.35;white-space:nowrap;overflow:hidden` }, h('code', { style: 'font-size:12px;display:inline-block;width:8rem;color:var(--gy-text-3)' }, 'fs-' + s), '바람이 지나간 자리'))));
    },
    icons() {
      const box = h('div', { class: 'icons' }), inp = h('input', { type: 'text', 'aria-label': '아이콘 찾기', placeholder: '영어로 찾기: arrow, calendar', class: 'iq' }), say = h('p', { role: 'status' }, '누르면 HTML을 복사합니다.');
      const fill = () => { const v = inp.value.trim().toLowerCase(); box.replaceChildren(...R.icons.filter((n) => n.includes(v)).slice(0, 240).map((n) => h('button', { type: 'button', onclick: () => { navigator.clipboard && navigator.clipboard.writeText(`<gy-icon name="${n}"></gy-icon>`); say.textContent = `${n}을 복사했습니다.`; } }, h('gy-icon', { name: n }), h('span', {}, n)))); };
      inp.oninput = fill; inp.style.cssText = 'height:2.6rem;width:min(100%,24rem);border:var(--gy-border) solid var(--gy-line-2);border-radius:var(--gy-r-control);background:var(--gy-surface);padding-inline:.9rem;margin-bottom:.5rem'; fill(); show(head('아이콘', `Lucide ${R.icons.length}개 이름. 쓰인 글자 묶음만 불러옵니다. 한 번에 240개까지 보여 줍니다.`), h('div', { class: 'pad' }, inp, say, box));
    },
    guide() {
      const c = (t) => h('pre', { tabindex: 0 }, h('code', {}, t));
      show(head('시작하기'), h('div', { class: 'pad guide' },
        h('p', {}, 'dist 폴더를 프로젝트에 gyeol이라는 이름으로 두고 두 줄을 붙입니다. 빌드 도구는 필요 없고, 파일을 더블클릭해서 열어도 대부분 동작합니다.'), c('<link rel="stylesheet" href="gyeol/gyeol.css">\n<script src="gyeol/gyeol.js" defer></script>'),
        h('h2', {}, '테마와 브랜드 색'), c('<html lang="ko" data-theme="paper" data-mode="dark">\n\n<style>:root { --gy-primary: #0a5; --gy-radius: 1.4 }</style>'), h('p', {}, '주색 하나만 바꿔도 글자색, 옅은 배경, 초점 테두리가 대비를 맞춰 다시 계산됩니다. 구역마다 다른 테마를 쓸 때는 그 요소에 data-theme을 붙입니다.'),
        h('h2', {}, '세 가지 사용법'), c('<button class="gy-btn" data-variant="primary">저장</button>\n\n<div data-gy-reveal>화면에 들어오면 나타남</div>\n\n<gy-fx name="contour" lines="12"></gy-fx>'),
        h('h2', {}, '명령'), c('node cli/gyeol.mjs search 가격표\nnode cli/gyeol.mjs show pricing\nnode cli/gyeol.mjs new landing-studio ./my-page\nnode cli/gyeol.mjs inline index.html -o one.html   # 파일 하나로\nnode cli/gyeol.mjs check index.html'),
        h('h2', {}, '항목 추가'), h('p', {}, 'src/items/분류/이름 폴더에 item.json, demo.html, item.css, item.js를 넣고 node tools/build.mjs를 실행하면 카탈로그, 검색, 스킬, 테스트에 함께 들어갑니다. 규약은 docs/CONTRACT.md에 있습니다.')));
    },
    none() { show(head('찾는 화면이 없습니다', '왼쪽 분류에서 골라 주세요.')); },
  };
  const route = () => {
    pages.leave && pages.leave(); pages.leave = null;
    const [, p = '', a = ''] = location.hash.slice(1).split('/'); (pages[p || 'home'] && p !== 'leave' ? pages[p || 'home'] : pages.none)(decodeURIComponent(a));
    rail.querySelectorAll('a').forEach((l) => { const on = l.getAttribute('href') === (location.hash || '#/') || (p === 'item' && by[a] && l.getAttribute('href') === '#/c/' + by[a].category); on ? l.setAttribute('aria-current', 'page') : l.removeAttribute('aria-current'); });
    rail.classList.remove('open'); nav.setAttribute('aria-expanded', 'false'); if (p !== 'find') { scrollTo(0, 0); if (route.on) main.focus({ preventScroll: true }); } route.on = true; G.fonts();
    document.title = (main.querySelector('h1') ? main.querySelector('h1').textContent + ' | ' : '') + 'jk-design 디자인 시스템';
  };
  addEventListener('hashchange', route); route();
})();
