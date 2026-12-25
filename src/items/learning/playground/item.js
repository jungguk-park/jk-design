import G from '@gyeol/core';
const nf = (d) => new Intl.NumberFormat('ko-KR', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: true });
const FMT = { comma: nf(0), 0: nf(0), '0.0': nf(1), '0.00': nf(2) };
const text = (v, f) => (typeof v !== 'number' ? String(v ?? '') : !Number.isFinite(v) ? '-' : f === 'percent' ? nf(0).format(v * 100) + '%' : f ? FMT[f].format(v) : String(+v.toFixed(4)));
G.element('gy-playground', class extends G.Element {
  setup() {
    /* formulas may have been assigned before this file loaded */
    if (Object.hasOwn(this, 'formulas')) { const f = this.formulas; delete this.formulas; this._f = f; }
    this._f ||= {};
    this._in = this.$$('input[name], select[name]');
    for (const i of this._in) if (i.type === 'range' && !i.parentElement.querySelector('b')) i.before(G.h('b', { 'aria-hidden': 'true' }));
    this.on(this, 'input', () => this.update(true));
    this.on(this, 'click', (e) => { if (e.target.closest('button[type="reset"]')) { e.preventDefault(); this.reset(); } });
    this.update();
  }
  get formulas() { return this._f; }
  set formulas(f) { this._f = f; if (this._in) this.update(); }
  get values() { return Object.fromEntries(this._in.map((i) => [i.name, i.type === 'checkbox' ? i.checked : i.type === 'range' || i.type === 'number' ? +i.value : i.value])); }
  reset() { for (const i of this._in) { if (i.type === 'checkbox') i.checked = i.defaultChecked; else if (i.localName === 'select') i.value = [...i.options].find((o) => o.defaultSelected)?.value ?? i.options[0].value; else i.value = i.defaultValue; } this.update(true); }
  update(changed) {
    const values = this.values, memo = {};
    const v = new Proxy({}, { get: (_, k) => (k in values ? values[k] : k in memo ? memo[k] : this._f[k] ? (memo[k] = this._f[k](v)) : undefined) });
    for (const i of this._in) if (i.type === 'range') {
      const t = text(+i.value, i.dataset.format) + (i.dataset.unit || ''); i.parentElement.querySelector('b').textContent = t; i.setAttribute('aria-valuetext', t);
      i.style.setProperty('--_p', G.map01(+i.value, +(i.min || 0), +(i.max || 100)));
    }
    for (const el of this.$$('[data-bind]')) {
      const r = v[el.dataset.bind], a = el.dataset.bindAttr; if (r === undefined) continue; /* formulas not set yet: keep the written text */
      if (el.localName === 'gy-chart') { el._data = r; el.data = r; }
      else if (el.dataset.domain) el.setAttribute('d', this.path(el, r));
      else if (a) a.startsWith('--') ? el.style.setProperty(a, r) : el.setAttribute(a, r);
      else { const t = text(r, el.dataset.format); if (el.textContent !== t) el.textContent = t; }
    }
    if (changed) this.emit('gy-change', { values });
  }
  path(el, pts) {
    const [x0, x1, y0, y1] = el.dataset.domain.trim().split(/[\s,]+/).map(Number), b = el.ownerSVGElement.viewBox.baseVal;
    return pts.map(([x, y], i) => `${i ? 'L' : 'M'}${(b.x + (x - x0) / (x1 - x0) * b.width).toFixed(1)} ${(b.y + b.height - (y - y0) / (y1 - y0) * b.height).toFixed(1)}`).join('');
  }
});
