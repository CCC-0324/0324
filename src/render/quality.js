// 畫質管理：用總畫素控制解析度；過慢就降級。
// 標準：最高只到「中」，跑得再順也不往上加——順不代表涼，以前會一路升到 2.5 倍畫素，把機器燒熱再掉回來。
// 清晰：玩家自己選的，關卡之間可以往上試。省電：每秒 30 格。
export const LEVELS = [
  { name: '極高', px: 4e6, msaa: 4, parts: 3000, bloom: 6, deco: 1 }, { name: '高', px: 2.4e6, msaa: 4, parts: 3000, bloom: 6, deco: 1 }, { name: '中', px: 1.6e6, msaa: 4, parts: 2000, bloom: 5, deco: 1 }, { name: '低', px: 1e6, msaa: 0, parts: 800, bloom: 5, deco: 1 }, { name: '低−', px: 7e5, msaa: 0, parts: 500, bloom: 3, deco: 0.5 }, { name: '最低', px: 5e5, msaa: 0, parts: 350, bloom: 3, deco: 0 },
];
export class Quality {
  constructor(start = 2, lock = false) { this.lv = start; this.lock = lock; this.avg = 16; this.slow = 0; this.up = false; this.noUp = false; this.capped = false; this.preAvg = 0; this.since = 0; this.top = 2; this.goal = 1000 / 60; this.m = ''; this.onChange = null; this.onCap = null; this.before = -1; this.hist = []; }
  get L() { return LEVELS[this.lv]; }
  set(l) { l = Math.max(0, Math.min(LEVELS.length - 1, l)); if (l === this.lv) return; this.lv = l; this.since = 0; this.slow = 0; this.hist.push([Math.round(performance.now() / 1000), LEVELS[l].name]); this.onChange?.(); }
  mode(m = '') {
    if (this.lock || m === this.m) return; this.m = m; this.top = m === 'fine' ? 0 : 2; this.goal = 1000 / (m === 'eco' ? 30 : 60); this.avg = this.goal; this.slow = 0; this.before = -1; this.up = this.noUp = this.capped = false; this.set(m === 'fine' ? Math.min(this.lv, 1) : Math.max(this.lv, 2));
  }
  frame(ms) {
    if (ms > 250) return; this.avg += (ms - this.avg) * 0.05; this.since += ms / 1000; if (this.lock || this.capped) return;
    // 剛降級 3 秒後檢查：33 ms 穩定又沒改善 → 系統把畫面鎖在 30 fps（低耗電模式）
    if (this.before >= 0 && this.since > 3 && this.goal < 20) { if (this.avg > 31 && this.avg < 36 && Math.abs(this.avg - this.preAvg) < 1.6) { this.capped = true; const b = this.before; this.before = -1; this.set(b); this.onCap?.(); return; } this.before = -1; }
    if (this.avg > this.goal * 1.11 && this.since > 1) { this.slow += ms / 1000; if (this.slow > 3 && this.lv < LEVELS.length - 1) { this.preAvg = this.avg; if (this.before < 0) this.before = this.lv; if (this.up || this.since > 45) { this.noUp = true; this.up = false; } /* 好好跑了一陣子才變慢，多半是熱到降頻：這次開機不再往上加 */ this.set(this.lv + 1); } } else this.slow = Math.max(0, this.slow - ms / 500);
  }
  between() { if (this.lock || this.noUp || this.capped || this.lv <= this.top) return; if (this.avg < this.goal * 1.03) { this.up = true; this.set(this.lv - 1); } }
  size(cw, ch, dpr) { const k = Math.min(dpr, Math.sqrt(this.L.px / (cw * ch))); return [Math.max(2, Math.round(cw * k)), Math.max(2, Math.round(ch * k))]; }
}
