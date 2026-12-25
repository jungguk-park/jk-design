import G from '@gyeol/core';
const write = async (text) => {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* http pages and blocked permissions */ }
  const t = G.h('textarea', { readonly: true, style: 'position:fixed;opacity:0' }); t.value = text; document.body.append(t);
  const back = document.activeElement; t.select();
  const ok = document.execCommand('copy'); t.remove(); back && back.focus({ preventScroll: true });
  return ok;
};
G.element('gy-copy-btn', class extends G.Element {
  setup() {
    const b = this.$('button');
    if (!this.$('.gy-copy-btn-faces')) {
      const face = G.h('span'); face.append(...b.childNodes);
      b.append(G.h('span', { class: 'gy-copy-btn-faces' }, face, G.h('span', { 'aria-hidden': 'true' })));
      this.append(G.h('span', { class: 'gy-sr', role: 'status' }));
    }
    const back = this.$('.gy-copy-btn-faces > span:last-child'), say = this.$('[role=status]'); let timer = 0;
    this.off(() => clearTimeout(timer));
    this.on(b, 'click', async () => {
      const t = this.str('target') && document.querySelector(this.str('target'));
      const text = this.hasAttribute('value') ? this.str('value') : t ? t.value ?? t.innerText.trim() : '';
      const ok = await write(text), msg = ok ? this.str('done', '복사했습니다') : '복사하지 못했습니다';
      back.innerHTML = G.svg(ok ? 'check' : 'circle-alert') + (b.hasAttribute('data-icon') ? '' : G.esc(msg));
      this.dataset.state = ok ? 'done' : 'fail'; say.textContent = msg;
      this.emit(ok ? 'gy-copy' : 'gy-error', { text });
      clearTimeout(timer); timer = setTimeout(() => { delete this.dataset.state; say.textContent = ''; }, 2000);
    });
  }
});
