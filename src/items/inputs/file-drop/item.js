import G from '@gyeol/core';
import { clean } from '../_lib/native.js';
const size = (n) => n < 1024 ? n + 'B' : n < 1048576 ? Math.round(n / 1024) + 'KB' : (n / 1048576).toFixed(1).replace('.0', '') + 'MB';
const bytes = (s) => { const m = /([\d.]+)\s*([kmg]?)b?/i.exec(s || ''); return m ? m[1] * 1024 ** ' kmg'.indexOf((m[2] || ' ').toLowerCase()) : Infinity; };
const key = (f) => [f.name, f.size, f.lastModified].join('|');
G.element('gy-file-drop', class extends G.Element {
  setup() {
    const input = this.$('input[type=file]'), limit = bytes(this.str('max-size')), max = input.multiple ? this.num('max', Infinity) : 1; clean(this);
    const list = G.h('ul', { class: 'gy-file-drop-list', 'data-part': '', 'aria-label': '고른 파일' }), err = G.h('p', { class: 'gy-file-drop-error', role: 'alert', 'data-part': '' }); this.append(err, list);
    this._rows = new Map(); // key -> {file, li, small, url}
    const ok = (f) => !input.accept || input.accept.split(',').map((a) => a.trim().toLowerCase()).some((a) => a.startsWith('.') ? f.name.toLowerCase().endsWith(a) : a.endsWith('/*') ? f.type.startsWith(a.slice(0, -1)) : f.type === a);
    const row = (f) => {
      const img = f.type.startsWith('image/') && f.type !== 'image/heic', url = img && URL.createObjectURL(f), dot = f.name.lastIndexOf('.'), cut = dot > 0 ? dot : f.name.length;
      const small = G.h('small', {}, size(f.size));
      const li = G.h('li', {}, img ? G.h('img', { src: url, alt: '' }) : G.h('i', { 'aria-hidden': 'true' }, f.name.slice(cut + 1, cut + 5).toUpperCase() || '파일'), G.h('b', { title: f.name }, G.h('span', {}, f.name.slice(0, cut)), G.h('span', {}, f.name.slice(cut))), small, G.h('button', { type: 'button', 'aria-label': `${f.name} 빼기`, html: G.svg('x'), onclick: () => { const near = li.nextElementSibling || li.previousElementSibling; drop(f); (near ? near.querySelector('button') : input).focus(); this._sync(true); } }));
      list.append(li); this._rows.set(key(f), { file: f, li, small, url });
    };
    const drop = (f) => { const r = this._rows.get(key(f)); if (!r) return; r.url && URL.revokeObjectURL(r.url); r.li.remove(); this._rows.delete(key(f)); };
    this._drop = drop;
    /* the native input always holds exactly the files on screen, so a plain form post works */
    this._sync = (say, rejected = []) => { const dt = new DataTransfer(); this.files.forEach((f) => dt.items.add(f)); input.files = dt.files; if (say) this.emit('gy-change', { files: this.files, rejected }); };
    const add = (files) => {
      const no = []; if (max === 1 && files.length) this.files.forEach(drop);
      for (const f of files) {
        if (this._rows.has(key(f))) continue;
        const why = !ok(f) ? '받지 않는 형식입니다' : f.size > limit ? `${size(limit)}를 넘습니다(${size(f.size)})` : this._rows.size >= max ? `${max}개까지만 올릴 수 있습니다` : '';
        why ? no.push({ file: f, why }) : row(f);
      }
      err.textContent = no.length ? no.slice(0, 3).map((n) => `${n.file.name}: ${n.why}`).join(' / ') + (no.length > 3 ? ` 외 ${no.length - 3}개` : '') : '';
      this._sync(true, no);
    };
    this.on(input, 'change', () => add([...input.files]));
    this.on(document, 'reset', (e) => { if (e.target === input.form) { this.files.forEach(drop); err.textContent = ''; } });
    let depth = 0; const over = (on) => this.toggleAttribute('data-over', on);
    this.on(this, 'dragenter', (e) => { if (e.dataTransfer?.types.includes('Files') && !input.disabled) { e.preventDefault(); depth++; over(true); } });
    this.on(this, 'dragover', (e) => { if (this.hasAttribute('data-over')) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
    this.on(this, 'dragleave', () => { if (depth && !--depth) over(false); });
    this.on(this, 'drop', (e) => { if (!depth) return; e.preventDefault(); depth = 0; over(false); add([...e.dataTransfer.files]); });
    this.on(input.closest('.gy-file-drop-zone') || input, 'paste', (e) => { if (e.clipboardData.files.length) { e.preventDefault(); add([...e.clipboardData.files]); } });
    this.off(() => this.files.forEach(drop));
  }
  get files() { return [...(this._rows?.values() || [])].map((r) => r.file); }
  _set(file, state, p, text) { const r = this._rows.get(key(file)); if (!r) return; r.li.dataset.state = state; r.li.style.setProperty('--_p', p); r.small.textContent = text; }
  progress(file, ratio) { this._set(file, 'busy', ratio, `${size(file.size)} · ${Math.round(ratio * 100)}% 올리는 중`); }
  done(file) { this._set(file, 'done', 1, `${size(file.size)} · 올렸습니다`); }
  fail(file, why = '올리지 못했습니다') { this._set(file, 'fail', 0, why); }
  clear() { this.files.forEach(this._drop); this._sync(true); }
});
