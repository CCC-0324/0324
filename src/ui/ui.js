// 介面：墨與紙
const h = (t, c, s = '') => { const e = document.createElement(t); if (c) e.className = c; if (s) e.innerHTML = s; return e; };
export class UI {
  constructor(root) { this.root = root; this.el = {}; this.cb = {}; root.append(this.el.hud = h('div', 'hud hide'), this.el.stick = h('div', 'stick', '<i></i>'), this.el.dbg = h('pre', 'dbg hide')); }
  show(n) { this.el.hud.classList.toggle('hide', n !== 'play'); }
  hud() {} toast() {}
}
