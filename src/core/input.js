// 觸控搖桿（左半邊任意處）、按鈕、鍵盤。每幀直接讀 x,z，沒有慣性。
export class Input {
  constructor(el) {
    this.x = 0; this.z = 0; this.jid = null; this.ox = this.oy = 0; this.keys = new Set(); this.charge = this.sac = this.hy = false; this.R = 58; this.stick = null; this.knob = null; this.enabled = false; this.touched = false;
    this.pt = new Map(); this.pinch = null; this.onView = null; // 縮放視野：onView(倍率) 是相對值，onView(0) 是換下一段
    const opt = { passive: false }; el.addEventListener('wheel', e => { e.preventDefault(); if (this.enabled) this.onView?.(Math.exp(Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 16 : 1))) * (e.ctrlKey ? 0.010 : 0.0022))); }, opt);
    el.addEventListener('pointerdown', e => this.down(e), opt); addEventListener('pointermove', e => this.move(e), opt); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => this.up(e), opt);
    addEventListener('blur', () => { this.keys.clear(); this.pt.clear(); this.pinch = null; this.release(); });
    addEventListener('keydown', e => { if (e.repeat) return; const k = e.key.toLowerCase(); if (!this.enabled) return; if (k === 'j') this.charge = true; else if (k === 'k') this.sac = true; else if (k === 'l') this.hy = true; else if (k === '-' || k === '_') this.onView?.(1.15); else if (k === '=' || k === '+') this.onView?.(1 / 1.15); else if (k === 'v') this.onView?.(0); else this.keys.add(k); this.kb(); }); addEventListener('keyup', e => { this.keys.delete(e.key.toLowerCase()); this.kb(); });
    // iOS：擋雙擊縮放、長按選字、捏合
    for (const k of ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu', 'selectstart']) document.addEventListener(k, e => e.preventDefault(), opt); document.addEventListener('touchmove', e => { if (e.touches.length > 1 || !e.target.closest?.('.scroll')) e.cancelable && e.preventDefault(); }, opt);
  }
  bind(stick, knob) { this.stick = stick; this.knob = knob; }
  kb() { if (this.jid !== null) return; const k = this.keys, x = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0), z = (k.has('s') || k.has('arrowdown') ? 1 : 0) - (k.has('w') || k.has('arrowup') ? 1 : 0), m = Math.hypot(x, z) || 1; this.x = x / m; this.z = z / m; if (x || z) this.touched = true; }
  // 兩指開合：第二指在 0.3 秒內跟著落下，或第一指不在搖桿上，才算開合；一手搖桿、一手按鈕不會誤觸
  down(e) {
    if (!this.enabled) return; const now = performance.now(), P = this.pt; if (e.isPrimary) { P.clear(); this.pinch = null; if (this.jid !== null) this.release(); } /* 第一指落下時還記著別的手指，就是系統手勢吃掉了放開 */ P.set(e.pointerId, { x: e.clientX, y: e.clientY, t: now });
    if (P.size === 2 && !this.pinch) { const [a, b] = [...P.keys()], A = P.get(a), B = P.get(b); if (now - A.t < 300 || this.jid === null) { this.release(); this.pinch = { a, b, d: Math.hypot(A.x - B.x, A.y - B.y) }; e.preventDefault(); return; } }
    if (this.pinch || this.jid !== null || e.clientX > innerWidth * 0.55) return; e.preventDefault(); this.jid = e.pointerId; this.ox = e.clientX; this.oy = e.clientY; this.x = this.z = 0; this.touched = true; if (this.stick) { this.stick.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; this.stick.classList.add('on'); this.knob.style.transform = ''; } }
  move(e) {
    const q = this.pt.get(e.pointerId); if (q) { q.x = e.clientX; q.y = e.clientY; }
    const n = this.pinch; if (n) { if (q && (e.pointerId === n.a || e.pointerId === n.b)) { e.preventDefault(); const A = this.pt.get(n.a), B = this.pt.get(n.b), d = Math.max(40, Math.hypot(A.x - B.x, A.y - B.y)); if (n.d > 40 && Math.abs(d - n.d) > 0.5) this.onView?.(n.d / d); n.d = d; } return; }
    if (e.pointerId !== this.jid) return; e.preventDefault(); let dx = e.clientX - this.ox, dy = e.clientY - this.oy; const d = Math.hypot(dx, dy), R = this.R; if (d > R * 1.35) { const k = (d - R * 1.35) / d; this.ox += dx * k; this.oy += dy * k; dx -= dx * k; dy -= dy * k; if (this.stick) this.stick.style.transform = `translate(${this.ox}px,${this.oy}px)`; } const m = Math.hypot(dx, dy), g = Math.min(1, m / R), dead = 0.1; const s = g < dead ? 0 : Math.min(1, (g - dead) / 0.55); this.x = m ? dx / m * s : 0; this.z = m ? dy / m * s : 0; if (this.knob) { const q = Math.min(m, R) / (m || 1); this.knob.style.transform = `translate(${dx * q}px,${dy * q}px)`; } }
  up(e) { this.pt.delete(e.pointerId); if (this.pinch && (e.pointerId === this.pinch.a || e.pointerId === this.pinch.b)) { this.pinch = null; this.onView?.(1, true); } if (e.pointerId === this.jid) this.release(); }
  release() { this.jid = null; this.x = this.z = 0; this.stick?.classList.remove('on'); this.kb(); }
  apply(w) { w.input.x = this.x; w.input.z = this.z; if (this.charge) w.input.charge = true; if (this.sac) w.input.sac = true; if (this.hy) w.input.hy = true; this.charge = this.sac = this.hy = false; }
}
