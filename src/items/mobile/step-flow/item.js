import G from '@gyeol/core';
G.element('gy-step-flow', class extends G.Element {
  setup() {
    const f = this.form = this.$('form'); this.steps = this.$$('.gy-step-flow-step'); this.go = this.$('.gy-step-flow-foot button'); if (!f || !this.steps.length || !this.go) return;
    f.noValidate = true; this.last ??= this.go.textContent; this.i ??= 0;
    this.$$('.gy-step-flow-top').forEach((n) => n.remove());
    this.back = G.h('button', { type: 'button', 'aria-label': '이전 질문', html: G.svg('chevron-left') });
    this.bar = G.h('div', { class: 'gy-step-flow-bar', role: 'progressbar', 'aria-label': '진행', 'aria-valuemin': 0, 'aria-valuemax': this.steps.length });
    this.count = G.h('span', { 'aria-hidden': 'true' });
    f.prepend(this.top = G.h('div', { class: 'gy-step-flow-top' }, this.back, this.bar, this.count));
    this.on(this.back, 'click', () => this.show(this.i - 1));
    /* Enter and the button both arrive as submit, so there is one path forward */
    this.on(f, 'submit', (e) => {
      if (!this.check()) { e.preventDefault(); e.stopImmediatePropagation(); return; }
      if (this.i < this.steps.length - 1) { e.preventDefault(); e.stopImmediatePropagation(); this.show(this.i + 1); return; }
      if (!this.emit('gy-submit', { data: Object.fromEntries(new FormData(f)) })) e.preventDefault();
    }, { capture: true });
    this.on(f, 'keydown', (e) => { if (e.key === 'Enter' && (e.isComposing || e.keyCode === 229)) e.preventDefault(); });
    this.on(f, 'input', (e) => { if (this.bad && (e.target === this.bad || this.bad.validity.valid)) this.clear(); this.echo(); });
    let tap = 0;
    this.on(f, 'pointerdown', (e) => (tap = e.target.closest('.gy-step-flow-choice') ? Date.now() : 0));
    /* click, not change: after going back, tapping the same answer moves on too */
    this.on(f, 'click', (e) => { if (e.target.type === 'radio' && this.steps[this.i].hasAttribute('data-auto') && Date.now() - tap < 700 && this.i < this.steps.length - 1) { const at = this.i; setTimeout(() => this.isConnected && at === this.i && this.show(at + 1), G.reduced ? 0 : 220); } });
    const vv = window.visualViewport;
    if (vv) for (const t of ['resize', 'scroll']) this.on(vv, t, () => { const kb = vv.scale > 1.05 ? 0 : Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop)); this.style.setProperty('--_kb', kb + 'px'); this.toggleAttribute('data-kb', kb > 80); });
    this.draw(); if (this.hasAttribute('history')) this.track();
  }
  /* fields the visitor can reach. A part the page has hidden does not block the way */
  fields(s) { return [...s.querySelectorAll('input, select, textarea')].filter((x) => !x.closest('[hidden]:not(.gy-step-flow-step)')); }
  ok(s) { return this.fields(s).every((x) => x.validity.valid || !x.willValidate); }
  /* one history entry per question, so the phone's Back button walks the flow.
     The entry's position is its question number, which keeps go(n) exact */
  track() {
    const at = history.state?.gyStep || 0, keep = history.scrollRestoration; history.scrollRestoration = 'manual'; this.off(() => { history.scrollRestoration = keep; });
    /* after a reload the browser may have restored the answers: continue as far as they are valid */
    let i = this.i; if (at > i) while (i < Math.min(at, this.steps.length - 1) && this.ok(this.steps[i])) i++;
    if (i !== this.i) { this.i = i; this.draw(); }
    if (at > i) { this.own = true; history.go(i - at); } else if (at < i) this.push(at, i); else history.replaceState({ ...history.state, gyStep: i }, '');
    this.on(window, 'popstate', (e) => {
      const j = e.state?.gyStep; if (j == null) return;
      if (this.own) { if (j === this.i) this.own = false; return; }
      if (j > this.i && !this.steps.slice(this.i, j).every((s) => this.ok(s))) { this.own = true; history.go(this.i - j); return; }
      this.show(j, true);
    });
  }
  push(a, b) { for (let k = a + 1; k <= b; k++) history.pushState({ ...history.state, gyStep: k }, ''); }
  check() {
    const s = this.steps[this.i], bad = this.fields(s).find((x) => !x.checkValidity()); this.clear(); if (!bad) return true;
    /* a gy-field with its own message keeps it; otherwise the message goes right after the control */
    let p = bad.closest('.gy-field')?.querySelector('.gy-field-error:not(:empty)');
    if (!p) { p = this.err = G.h('p', { class: 'gy-step-flow-error', role: 'alert' }, (bad.validity.customError && bad.validationMessage) || bad.dataset.error || s.dataset.error || bad.validationMessage); this.outer(bad, s).after(p); }
    this.bad = bad; bad.setAttribute('aria-invalid', 'true'); this.desc(bad, G.id(p, 'gy-step'), true);
    bad.focus({ preventScroll: true }); p.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    if (!G.reduced && this.err) p.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], { duration: 260 });
    return false;
  }
  /* the whole control around a field: its label, group or gy-* element, and the row it sits in */
  outer(x, s) {
    let at = x; const pick = x.type === 'radio' || x.type === 'checkbox' ? 'label, fieldset, .gy-step-flow-choices, .gy-radio-group' : 'label, .gy-input-group';
    for (let n = x.parentElement; n && n !== s; n = n.parentElement) { const c = getComputedStyle(n); if (n.localName.startsWith('gy-') || n.matches(pick) || n === at.parentElement && c.display.includes('flex') && c.flexDirection.startsWith('row')) at = n; }
    return at;
  }
  desc(x, id, on) { const d = (x.getAttribute('aria-describedby') || '').split(' ').filter((k) => k && k !== id); if (on) d.push(id); d.length ? x.setAttribute('aria-describedby', d.join(' ')) : x.removeAttribute('aria-describedby'); }
  clear() { const x = this.bad; if (x) { x.removeAttribute('aria-invalid'); this.desc(x, this.err?.id || x.closest('.gy-field')?.querySelector('.gy-field-error')?.id); } this.err?.remove(); this.bad = this.err = null; }
  /* <span data-echo="name"> repeats an earlier answer */
  echo() { this.$$('[data-echo]').forEach((o) => { const x = this.form.elements[o.dataset.echo], v = x && (x.value || ''); const l = x && [...(x.length && !x.options ? x : [])].find((r) => r.checked); o.textContent = (l?.dataset.text) || v || o.dataset.empty || ''; }); }
  draw() {
    const n = this.steps.length, i = this.i;
    this.steps.forEach((s, k) => (s.hidden = k !== i)); this.back.hidden = i === 0;
    this.bar.style.setProperty('--_p', (i + 1) / n); this.bar.setAttribute('aria-valuenow', i + 1); this.bar.setAttribute('aria-valuetext', `${n}개 질문 중 ${i + 1}번째`); this.count.textContent = `${i + 1}/${n}`;
    this.go.textContent = i === n - 1 ? this.last : this.steps[i].dataset.next || '다음'; this.echo();
  }
  /* pop: the browser already moved in its history. Asking for the current question again restores its focus and tells the page */
  show(i, pop) {
    if (i < 0 || i >= this.steps.length) return; const was = this.i, dir = Math.sign(i - was);
    if (this.hasAttribute('history') && !pop && dir) { if (dir > 0) this.push(was, i); else { this.own = true; history.go(i - was); } }
    this.clear(); this.i = i; this.draw(); const s = this.steps[i];
    /* back to the top of the flow, and of the page when the flow starts on the first screen, so a header above it stays */
    let p = this.parentElement; while (p && !/auto|scroll/.test(getComputedStyle(p).overflowY)) p = p.parentElement;
    if (p) p.scrollTo({ top: 0, behavior: 'instant' }); else { const y = this.getBoundingClientRect().top + scrollY, to = y < innerHeight * 0.6 ? 0 : y; if (scrollY > to) scrollTo({ top: to, behavior: 'instant' }); }
    /* focus inside the tap so iOS opens the keyboard, but only when the first thing to do is to type words.
       Anything else (choices, numbers, dates, hidden or disabled fields) starts at the question */
    const first = this.fields(s).find((x) => x.type !== 'hidden'), text = first?.matches('textarea, input:is(:not([type]), [type="text"], [type="tel"], [type="email"], [type="search"], [type="url"], [type="password"]):not([inputmode="none"])') && !first.disabled && !first.readOnly && first.checkVisibility() ? first : null;
    text?.focus({ preventScroll: true });
    if (!text || document.activeElement !== text) { const t = s.querySelector('h1, h2, h3, legend, label') || s; t.tabIndex = -1; t.focus({ preventScroll: true }); }
    if (dir && !G.reduced) [...s.children].forEach((c, k) => c.animate([{ opacity: 0, transform: `translateX(${dir * 28}px)` }, { opacity: 1, transform: 'none' }], { duration: 380, delay: Math.min(k, 4) * 45, easing: 'cubic-bezier(0.22,0.8,0.24,1)', fill: 'backwards' }));
    this.emit('gy-step', { index: i });
  }
});
