/* Shared by the input elements. A native control stays in the page as the source of truth
   (name, value, validation, reset) while a generated control is shown in its place. */
import G from '@gyeol/core';

/* drop what an earlier setup generated, so setup can run again */
export const clean = (host) => host.querySelectorAll(':scope [data-part]').forEach((n) => n.remove());

/* write a value the way a person would, so frameworks and form code notice */
export const commit = (native, value) => {
  if (native.value === value) return false;
  native.value = value;
  for (const t of ['input', 'change']) native.dispatchEvent(new Event(t, { bubbles: true }));
  return true;
};

/* native.form can be missing while disconnected, so listen on the document */
export const onReset = (host, native, fn) => host.on(document, 'reset', (e) => { if (e.target === native.form) setTimeout(fn); });

/* hide `native`, and keep `shown` named, described, disabled and focused like it */
export const mirror = (host, native, shown, suffix = '') => {
  native.tabIndex = -1; native.setAttribute('aria-hidden', 'true');
  const labels = [...native.labels || []];
  if (labels.length) shown.setAttribute('aria-labelledby', [...labels.map((l) => G.id(l)), ...suffix ? [G.id(suffix)] : []].join(' '));
  else shown.setAttribute('aria-label', native.getAttribute('aria-label') || '');
  const sync = () => {
    shown.disabled = native.matches(':disabled');
    shown.readOnly = !!native.readOnly;
    for (const a of ['aria-invalid', 'aria-describedby', 'aria-errormessage']) native.hasAttribute(a) ? shown.setAttribute(a, native.getAttribute(a)) : shown.removeAttribute(a);
    shown.toggleAttribute('aria-required', false); if (native.required) shown.setAttribute('aria-required', 'true');
  };
  sync();
  const mo = new MutationObserver(sync); mo.observe(native, { attributes: true, attributeFilter: ['aria-invalid', 'aria-describedby', 'aria-errormessage', 'disabled', 'readonly', 'required'] });
  host.off(() => mo.disconnect());
  host.on(native, 'focus', () => shown.focus());
};

/* spoken feedback without moving focus */
export const speaker = (host) => { const s = G.h('span', { class: 'gy-sr', role: 'status', 'data-part': '' }); host.append(s); return (t) => { s.textContent = s.textContent === t ? t + '\u00a0' : t; }; };

/* a line under the control that says why the typed text was not taken. tell('') clears it */
export const note = (host) => { const s = G.h('span', { class: 'gy-input-note', role: 'status', 'data-part': '' }); host.append(s); return (t) => { if (s.textContent !== t) s.textContent = t; }; };
