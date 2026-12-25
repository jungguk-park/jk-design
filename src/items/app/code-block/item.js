import G from '@gyeol/core';
const { h, esc } = G;
/* Small tokenizer: one sticky alternation per language. Order matters. k keyword, s string, n number, c comment, f function, t type/tag, p property */
const JS = 'await|async|break|case|catch|class|const|continue|debugger|default|delete|do|else|export|extends|finally|for|from|function|get|if|import|in|instanceof|let|new|of|return|set|static|super|switch|this|throw|try|typeof|var|void|while|with|yield|true|false|null|undefined';
const TS = JS + '|abstract|as|declare|enum|implements|interface|keyof|namespace|private|protected|public|readonly|satisfies|type|any|boolean|never|number|string|unknown';
const js = (kw) => [['c', /\/\/.*|\/\*[\s\S]*?(?:\*\/|$)/], ['s', /`(?:\\[\s\S]|[^\\`])*(?:`|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?/], ['s', /(?<=[=(,:;!&|?{}\n]\s*)\/(?![/*])(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n])+\/[a-z]*/], ['n', /\b(?:0x[\da-f]+|\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?n?)\b/i], ['k', new RegExp(`(?<![.\\w$])(?:${kw})\\b(?!\\s*:)`)], ['f', /[A-Za-z_$][\w$]*(?=\s*\()/], ['t', /\b[A-Z][\w$]*\b/], ['p', /[A-Za-z_$][\w$]*(?=\s*:)/], ['', /[A-Za-z_$][\w$]*/]];
const L = {
  js: js(JS), ts: js(TS),
  json: [['p', /"(?:\\.|[^"\\\n])*"(?=\s*:)/], ['s', /"(?:\\.|[^"\\\n])*"?/], ['n', /-?\b\d+(?:\.\d+)?(?:e[+-]?\d+)?\b/i], ['k', /\b(?:true|false|null)\b/]],
  css: [['c', /\/\*[\s\S]*?(?:\*\/|$)/], ['s', /"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?/], ['k', /@[\w-]+|!important/], ['p', /--[\w-]+|(?<=[{;]\s*)[a-z-]+(?=\s*:)/], ['n', /#[\da-f]{3,8}\b|(?<![\w-])-?\d*\.?\d+(?:%|[a-z]+)?/i], ['f', /[\w-]+(?=\()/], ['t', /[.#][A-Za-z_][\w-]*|::?[a-z-]+(?=[^;{}]*\{)/], ['', /[\w-]+/]],
  html: [['c', /<!--[\s\S]*?(?:-->|$)/], ['t', /<\/?[A-Za-z][\w-]*|\/?>|<!doctype/i], ['s', /(?<==)(?:"[^"]*"?|'[^']*'?)/], ['p', /(?<=<[^<>]*\s)[@:\w-]+(?=[=\s/>])/], ['k', /&[\w#]+;/]],
  bash: [['c', /(?<=^|\s)#.*/m], ['s', /"(?:\\[\s\S]|[^"\\])*"?|'[^']*'?/], ['p', /\$\{[^}]*\}|\$[\w@#?*!-]+/], ['k', /(?<![\w./-])(?:if|then|else|elif|fi|for|in|do|done|while|until|case|esac|function|return|export|local|sudo)(?![\w./-])/], ['n', /(?<=\s)--?[A-Za-z][\w-]*/], ['f', /(?<=^\s*|[|&;(]\s*)[\w./-]+/m], ['', /[\w./-]+/]],
  python: [['c', /#.*/], ['s', /[rbfu]{0,2}(?:"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)/i], ['k', /\b(?:and|as|assert|async|await|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield|None|True|False|self|match|case)\b/], ['t', /@[\w.]+/], ['n', /\b\d[\d_]*(?:\.\d+)?\b/], ['f', /[A-Za-z_]\w*(?=\s*\()/], ['', /[A-Za-z_]\w*/]],
};
Object.assign(L, { javascript: L.js, jsx: L.js, mjs: L.js, typescript: L.ts, tsx: L.ts, xml: L.html, svg: L.html, sh: L.bash, shell: L.bash, py: L.python });
const compiled = {};
export const tokenize = (src, lang) => {
  const defs = L[lang]; if (!defs) return [['', src]];
  const re = (compiled[lang] ||= new RegExp(defs.map(([, r]) => `(${r.source.replace(/\\.|\[(?:\\.|[^\]\\])*\]|\((?!\?)/g, (x) => (x === '(' ? '(?:' : x))})`).join('|'), 'g' + (defs.some(([, r]) => r.flags.includes('i')) ? 'i' : '') + (defs.some(([, r]) => r.flags.includes('m')) ? 'm' : '')));
  const out = []; let at = 0;
  for (const m of src.matchAll(re)) { if (!m[0]) continue; if (m.index > at) out.push(['', src.slice(at, m.index)]); const i = m.slice(1).findIndex((x) => x !== undefined); out.push([defs[i][0], m[0]]); at = m.index + m[0].length; }
  if (at < src.length) out.push(['', src.slice(at)]);
  return out;
};
const ranges = (s) => { const r = new Set(); s.split(',').forEach((p) => { const [a, b = a] = p.split('-').map(Number); for (let i = a; i <= b; i++) r.add(i); }); return r; };

G.element('gy-code-block', class extends G.Element {
  setup() {
    this.pre = this.$('pre') || this.appendChild(h('pre')); this.el = this.pre.querySelector('code') || this.pre.appendChild(h('code'));
    this.src ??= this.el.textContent.replace(/^\n|\s+$/g, '');
    const lang = this.lang_();
    this.$('.gy-code-block-head')?.remove(); this.pre.tabIndex = 0; this.pre.setAttribute('role', 'region'); this.pre.setAttribute('aria-label', `${this.str('name') || lang} 코드`.trim());
    const btn = h('button', { type: 'button', 'aria-label': '코드 복사', html: G.svg('copy') }), said = h('span', { class: 'gy-sr', role: 'status' });
    let t; this.off(() => clearTimeout(t));
    this.on(btn, 'click', async () => {
      const text = this.clean(); let ok = true;
      try { await navigator.clipboard.writeText(text); } catch { const ta = h('textarea', { style: 'position:fixed;opacity:0' }); ta.value = text; this.append(ta); ta.select(); ok = document.execCommand('copy'); ta.remove(); btn.focus(); }
      btn.innerHTML = G.svg(ok ? 'check' : 'x'); btn.toggleAttribute('data-done', ok); said.textContent = ok ? '복사했습니다' : '복사하지 못했습니다. 직접 골라 복사해 주세요';
      clearTimeout(t); t = setTimeout(() => { btn.innerHTML = G.svg('copy'); btn.removeAttribute('data-done'); said.textContent = ''; }, 1800);
      this.emit('gy-copy', { text });
    });
    this.prepend(h('div', { class: 'gy-code-block-head' }, h('span', {}, this.str('name') || lang), btn, said));
    this.toggleAttribute('data-named', this.hasAttribute('name'));
    this.paint();
  }
  /* in HTML, lang names a human language: keep it only until the script has read it */
  lang_() { if (this.hasAttribute('lang')) { this.dataset.lang = this.str('lang'); this.removeAttribute('lang'); } return this.dataset.lang || ''; }
  get code() { return this.src; }
  set code(v) { this.src = v; if (this.el) this.paint(); }
  clean() { return this.bool('diff') ? this.src.split('\n').filter((l) => l[0] !== '-').map((l) => l.slice(1)).join('\n') : this.src; }
  paint() {
    const diff = this.bool('diff'), rows = this.src.split('\n'), marks = diff ? rows.map((l) => l[0]) : [], text = diff ? rows.map((l) => l.slice(1)).join('\n') : this.src;
    const lines = [[]];
    for (const [k, v] of tokenize(text, this.lang_().toLowerCase())) v.split('\n').forEach((part, i) => { if (i) lines.push([]); if (part) lines.at(-1).push(k ? `<span data-t="${k}">${esc(part)}</span>` : esc(part)); });
    const start = this.num('lines', 1), hot = ranges(this.str('highlight')), num = this.hasAttribute('lines');
    this.el.innerHTML = lines.map((l, i) => { const d = { '+': 'add', '-': 'del' }[marks[i]]; return `<span class="gy-code-block-line"${num ? ` data-n="${start + i}"` : ''}${hot.has(start + i) ? ' data-hot' : ''}${d ? ` data-d="${d}"` : ''}>${d ? `<span class="gy-sr">${d === 'add' ? '추가: ' : '삭제: '}</span>` : ''}${l.join('')}\n</span>`; }).join('');
    this.el.style.setProperty('--_w', String(start + lines.length - 1).length + 'ch');
  }
});
