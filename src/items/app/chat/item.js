import G from '@gyeol/core';
const { h } = G;
G.element('gy-chat', class extends G.Element {
  setup() {
    this.tools = this.$(':scope > [data-tools]') || this.tools; this.files = [];
    const draft = this.input ? this.input.value : '';
    this.$$(':scope > [data-gen], [data-dots]').forEach((n) => n.remove());
    this.log = this.$('ol') || this.appendChild(h('ol'));
    /* a live list, not role=log: that role would take the list semantics away from the li */
    this.log.setAttribute('aria-live', 'polite'); this.log.setAttribute('aria-label', this.str('label', '대화')); this.log.tabIndex = 0;
    this.jump = h('button', { type: 'button', class: 'gy-chat-jump', 'data-gen': '', hidden: true, onclick: () => this.bottom(true) }, h('span', { html: G.svg('arrow-down') }), '새 답변 보기');
    this.log.after(this.jump);
    this.stick = true; this.top = 0; this.live = this.dots = null;
    /* late content such as charts, images and fonts, or a taller composer, must not lose the end */
    this.ro = new ResizeObserver(() => this.keep()); this.ro.observe(this.log); /* and each message (dress): a chart or font that arrives late grows the content, not the scroller */ this.off(() => this.ro.disconnect());
    [...this.log.children].forEach((li) => { li.removeAttribute('data-stream'); this.dress(li, true); }); this.group();
    this.on(this.log, 'scroll', () => { this.stick = this.log.scrollHeight - this.log.scrollTop - this.log.clientHeight < 48; if (this.stick) { this.jump.hidden = true; this.top = this.log.scrollTop; } }, { passive: true });
    if (!this.bool('readonly')) { this.composer(draft); if (this.hasAttribute('attach')) this.drop(); }
    this.end();
  }
  dress(li, authored) {
    this.ro.observe(li);
    if (li.querySelector(':scope > .gy-chat-body') || li.dataset.from === 'system') return;
    const body = h('div', { class: 'gy-chat-body' }); body.append(...li.childNodes);
    if (authored) { /* indentation of the HTML source is not a line break */
      for (const n of body.childNodes) if (n.nodeType === 3) n.data = n.data.replace(/\n[ \t]+/g, ' ');
      if (body.firstChild?.nodeType === 3) body.firstChild.data = body.firstChild.data.trimStart(); if (body.lastChild?.nodeType === 3) body.lastChild.data = body.lastChild.data.trimEnd();
    }
    li.append(h('span', { class: 'gy-chat-who' }, li.dataset.name || (li.dataset.from === 'me' ? '나' : this.str('name', '상대'))), body, ...(li.dataset.time ? [h('time', {}, li.dataset.time)] : []));
  }
  /* consecutive messages by one person read as one block */
  group() { let p; for (const li of this.log.children) { const k = li.dataset.from + (li.dataset.name || ''); li.toggleAttribute('data-cont', p === k); p = k; } }
  composer(draft) {
    this.input = h('textarea', { rows: 1, 'aria-label': this.str('placeholder', '메시지'), placeholder: this.str('placeholder', '메시지'), enterkeyhint: 'send' });
    this.send = h('button', { class: 'gy-chat-send', 'aria-label': '보내기', html: G.svg('arrow-up') });
    this.tips = h('div', { class: 'gy-chat-tips', 'data-gen': '', hidden: true });
    this.tray = h('ul', { class: 'gy-chat-files', 'aria-label': '붙인 파일', hidden: true });
    const form = h('form', { class: 'gy-chat-form', 'data-gen': '' }, this.tray, this.tools, this.hasAttribute('attach') && this.picker(), this.input, this.send);
    this.input.value = draft;
    this.append(this.tips, form);
    const fit = () => { if (CSS.supports('field-sizing: content')) return; this.input.style.height = 'auto'; this.input.style.height = this.input.scrollHeight + 'px'; };
    const state = () => this.send.toggleAttribute('data-empty', !this.input.value.trim() && !this.files.length && !this.live); this.state = state; state();
    this.on(this.input, 'input', () => { fit(); state(); });
    this.on(this.input, 'keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); if (!this.live) form.requestSubmit(); } });
    this.on(form, 'click', (e) => { if (e.target === form) this.input.focus(); });
    this.on(form, 'submit', (e) => {
      e.preventDefault();
      if (this.live) { this.emit('gy-stop'); return; }
      if (this.say(this.input.value.trim())) { this.input.value = ''; fit(); state(); }
    });
  }
  picker() {
    const inp = h('input', { type: 'file', multiple: true, hidden: true, accept: this.str('attach') || null });
    this.on(inp, 'change', () => { this.addFiles(inp.files); inp.value = ''; this.input.focus(); });
    return [h('button', { type: 'button', class: 'gy-chat-attach', 'aria-label': '파일 붙이기', onclick: () => inp.click() }, h('gy-icon', { name: 'paperclip' })), inp];
  }
  /* files dropped anywhere on the chat wait above the composer, like picked ones */
  drop() {
    const has = (e) => e.dataTransfer?.types.includes('Files'), over = (on) => this.toggleAttribute('data-over', on); over(false);
    this.on(this, 'dragover', (e) => { if (has(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; over(true); } });
    this.on(this, 'dragleave', (e) => { if (!this.contains(e.relatedTarget)) over(false); });
    this.on(this, 'drop', (e) => { over(false); if (!has(e)) return; e.preventDefault(); this.addFiles(e.dataTransfer.files); this.input.focus(); });
  }
  /* attach=".pdf,image/*" also holds for files that did not come through the picker */
  addFiles(files) {
    const want = this.str('attach').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
    const fits = (f) => !want.length || want.some((w) => (w[0] === '.' ? f.name.toLowerCase().endsWith(w) : w.endsWith('/*') ? f.type.startsWith(w.slice(0, -1)) : f.type === w));
    const all = [...files], yes = all.filter(fits); this.files.push(...yes); this.showFiles();
    if (yes.length < all.length) this.emit('gy-reject', { files: all.filter((f) => !fits(f)) });
    return yes;
  }
  showFiles() {
    this.tray.hidden = !this.files.length;
    this.tray.replaceChildren(...this.files.map((f, i) => h('li', {}, h('gy-icon', { name: 'file-text' }), h('span', {}, f.name), h('button', { type: 'button', 'aria-label': `${f.name} 빼기`, html: G.svg('x'), onclick: () => { this.files.splice(i, 1); this.showFiles(); (this.tray.querySelectorAll('button')[i] || this.input).focus(); } }))));
    this.state();
  }
  say(text) {
    const files = [...this.files];
    if (!text && !files.length) return false;
    /* added first, so a listener that replies at once still lands below it */
    const mine = this.add({ from: 'me', text, files });
    if (!this.emit('gy-send', { text, files })) { mine.el.remove(); this.group(); return false; }
    this.files = []; this.showFiles(); this.tips.hidden = true; this.bottom(true); return true;
  }
  add({ from = 'them', text = '', html, files = [], name, time } = {}) {
    const li = h('li', { 'data-from': from, 'data-name': name, 'data-time': time, 'data-new': '' }); if (html != null) li.innerHTML = html; else li.append(text);
    this.dress(li);
    this.log.insertBefore(li, this.dots || null); this.group();
    const body = li.querySelector('.gy-chat-body') || li;
    if (files.length) body.append(h('ul', { class: 'gy-chat-files', 'aria-label': '붙인 파일' }, files.map((f) => h('li', {}, h('gy-icon', { name: 'file-text' }), h('span', {}, f.name)))));
    this.follow();
    return { el: li, body, append: (s) => { body.append(s); body.normalize(); this.follow(); }, html: (s) => { body.innerHTML = s; this.follow(); }, done: () => { li.removeAttribute('data-stream'); if (this.live === li) { this.live = null; this.log.setAttribute('aria-busy', 'false'); this.mode(); } } };
  }
  stream(o = {}) {
    this.typing(false); this.log.setAttribute('aria-busy', 'true');
    const m = this.add({ from: 'them', ...o }); m.el.dataset.stream = ''; this.live = m.el; this.mode(); return m;
  }
  mode() { if (!this.send) return; const on = !!this.live; this.send.setAttribute('aria-label', on ? '답변 멈추기' : '보내기'); this.send.innerHTML = on ? '<i></i>' : G.svg('arrow-up'); this.state(); }
  typing(on, name) {
    if (this.dots) { this.dots.remove(); this.dots = null; }
    if (!on) return;
    this.dots = h('li', { 'data-from': 'them', 'data-name': name, 'data-new': '', 'data-dots': '' }, h('div', { class: 'gy-chat-body gy-chat-dots' }, h('i'), h('i'), h('i'), h('span', {}, `${name ? name + ' 님이 ' : ''}입력 중`)));
    this.log.append(this.dots); this.keep();
  }
  suggest(list) { this.tips.hidden = !list.length; this.tips.replaceChildren(...list.map((t) => h('button', { type: 'button', onclick: () => { this.say(t); this.input.focus(); } }, t))); this.keep(); }
  /* stay at the end unless the reader left it. Scroll events arrive a frame late: a position above both the one we set and the furthest possible means the reader just scrolled up */
  keep() {
    const l = this.log; if (this.stick && l.scrollTop < Math.min(this.top, l.scrollHeight - l.clientHeight) - 4) this.stick = false;
    if (this.stick) this.end(); return this.stick;
  }
  /* new words arrived */
  follow() { if (!this.keep()) this.jump.hidden = false; }
  end() { this.log.scrollTop = this.log.scrollHeight; this.top = this.log.scrollTop; }
  bottom(force) { if (force) this.stick = true; this.jump.hidden = true; this.end(); }
});
