import G from '@gyeol/core';
/* Code 128 bar and space widths, symbols 0-105, then the stop pattern */
const W = '212222222122222221121223121322131222122213122312132212221213221312231212112232122132122231113222123122123221223211221132221231213212223112312131311222321122321221312212322112322211212123212321232121111323131123131321112313132113132311211313231113231311112133112331132131113123113321133121313121211331231131213113213311213131311123311321331121312113312311332111314111221411431111111224111422121124121421141122141221112214112412122114122411142112142211241211221114413111241112134111111242121142121241114212124112124211411212421112421211212141214121412121111143111341131141114113114311411113411311113141114131311141411131211412211214211232'.match(/.{6}/g);
W.push('2331112');
const B = 104, C = 105;
/* four or more digits in a row go into set C, two per symbol */
const encode = (text) => {
  const out = []; let set = 0, i = 0;
  while (i < text.length) {
    const run = /^\d*/.exec(text.slice(i))[0].length, even = run - (run % 2);
    const wantC = set === C ? run >= 2 : even >= 4 || (even === text.length && even >= 2);
    if (wantC && set !== C) { if (run % 2 && set === B) { out.push(text.charCodeAt(i++) - 32); } out.push(set ? 99 : C); set = C; continue; }
    if (!wantC && set !== B) { out.push(set ? 100 : B); set = B; continue; }
    if (set === C) { out.push(+text.slice(i, i + 2)); i += 2; } else out.push(text.charCodeAt(i++) - 32);
  }
  out.push(out.reduce((s, v, k) => s + v * (k || 1), 0) % 103, 106);
  return out;
};
G.element('gy-barcode', class extends G.Element {
  static observedAttributes = ['value'];
  attributeChangedCallback() { if (this._ac) this.draw(); }
  setup() { this._text ??= this.textContent.trim(); this.draw(); }
  draw() {
    const v = this.str('value') || this._text;
    if (!/^[\x20-\x7e]+$/.test(v)) { console.warn('Gyeol: gy-barcode takes printable ASCII only'); return; }
    let x = 10, d = ''; /* 10 modules of quiet zone */
    for (const s of encode(v)) [...W[s]].forEach((w, i) => { if (i % 2 === 0) d += `M${x} 0h${w}v1h-${w}Z`; x += +w; });
    x += 10;
    this.innerHTML = `<svg viewBox="0 0 ${x} 1" preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true"><path d="${d}"/></svg><span>${G.esc(v)}</span>`;
    this.style.setProperty('--_n', x);
  }
});
