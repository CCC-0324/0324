// 聲音引擎：樣本由 synth.js 算出。50 ms 內同音合併、最多 16 聲、依戰況疊加的鼓與琴
import { BANK } from './synth.js';
import { T, MA, BOSS, S, PH, F } from '../sim/const.js';
const PENTA = [0, 2, 5, 7, 9], semi = n => Math.pow(2, n / 12), deg = d => PENTA[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5);
const LOOPS = { wind: 1, water: 1, drone: 1, choir: 1 };
export class Audio {
  constructor() { this.c = null; this.b = {}; this.last = {}; this.v = []; this.mute = false; this.combo = 0; this.comboT = 0; this.inten = 0; this.next = 0; this.step = 0; this.md = 2; this.hyK = 0; this.m = 'title'; this.log = null; }
  unlock() { // 只能在點擊裡呼叫
    if (this.c) { this.wake(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; try { const c = this.c = new AC({ latencyHint: 'interactive' });
      this.out = c.createGain(); this.out.gain.value = this.mute ? 0 : 0.85; const cp = c.createDynamicsCompressor(); cp.threshold.value = -16; cp.ratio.value = 5; cp.attack.value = 0.004; cp.release.value = 0.18; this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 18000; this.sfx = c.createGain(); this.mus = c.createGain(); this.mus.gain.value = 0.55; this.sfx.connect(this.lp); this.mus.connect(this.lp); this.lp.connect(cp); cp.connect(this.out); this.out.connect(c.destination);
      // 短殘響：用雜訊衰減做脈衝
      const n = Math.floor(c.sampleRate * 1.9), ir = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let y = 0; for (let i = 0; i < n; i++) { y += ((Math.random() * 2 - 1) - y) * (0.55 * Math.exp(-i / n * 2.2) + 0.05); d[i] = y * Math.pow(1 - i / n, 2.6); } } this.rv = c.createConvolver(); this.rv.buffer = ir; this.rg = c.createGain(); this.rg.gain.value = 0.5; this.rv.connect(this.rg); this.rg.connect(this.lp);
      this.names = Object.keys(BANK); this.make(); c.resume?.(); } catch { this.c = null; }
  }
  make() { // 分段產生樣本，每段讓出主執行緒
    const c = this.c, t0 = performance.now(); while (this.names.length && performance.now() - t0 < 7) { const n = this.names.shift(), r = Math.min(32000, c.sampleRate), a = BANK[n](r), b = c.createBuffer(1, a.length, r); b.copyToChannel(a, 0); this.b[n] = b; if (LOOPS[n]) this.loop(n); } if (this.names.length) setTimeout(() => this.make(), 4); else this.apply({ mute: this.mute });
  }
  loop(n) { const c = this.c, s = c.createBufferSource(), g = c.createGain(); s.buffer = this.b[n]; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(this.mus); s.start(); (this.lg || (this.lg = {}))[n] = g; }
  setLoop(n, v, tc = 0.8) { const g = this.lg?.[n]; if (g) g.gain.setTargetAtTime(v, this.c.currentTime, tc); }
  // 大場面時配樂退到 v 倍，hold 秒後慢慢回來
  duck(v, hold) { const c = this.c; if (!c) return; const g = this.mus.gain, t = c.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(0.55 * v, t, 0.04); g.setTargetAtTime(0.55, t + hold, 0.45); }
  // 播一聲。pr 優先權：聲部滿了就頂掉較低的
  play(n, vol = 1, rate = 1, pan = 0, { pr = 1, rev = 0.25, at = 0, gap = 0.05, bus = null, key = n } = {}) {
    const c = this.c, b = this.b[n]; if (!c || !b || c.state !== 'running' || this.mute) return; const t = c.currentTime + at; if (this.last[key] !== undefined && Math.abs(t - this.last[key]) < gap) return; this.last[key] = t; if (this.log) this.log.push(n);
    for (let i = this.v.length - 1; i >= 0; i--) if (this.v[i].e < c.currentTime) this.v.splice(i, 1); if (this.v.length >= 16) { let m = 0; for (let i = 1; i < 16; i++) if (this.v[i].pr < this.v[m].pr || (this.v[i].pr === this.v[m].pr && this.v[i].e < this.v[m].e)) m = i; if (this.v[m].pr > pr) return; const o = this.v[m]; try { o.g.gain.setTargetAtTime(0, c.currentTime, 0.01); o.s.stop(c.currentTime + 0.06); } catch { /* 已停 */ } this.v.splice(m, 1); }
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); let o = g; if (c.createStereoPanner && pan) { const p = c.createStereoPanner(); p.pan.value = Math.max(-0.8, Math.min(0.8, pan)); g.connect(p); o = p; } o.connect(bus || this.sfx); if (rev > 0) { const q = c.createGain(); q.gain.value = rev; o.connect(q); q.connect(this.rv); } s.start(t); this.v.push({ s, g, e: t + b.duration / rate, pr });
  }
  on(t, a, b, c, d, e, f, w) {
    if (!this.c) return; const px = (a - (w?.sx || 0)) / Math.max(8, w?.span || 12) * 1.2, r = () => 0.94 + Math.random() * 0.12;
    switch (t) {
      case T.HIT: if (f >= MA) { if (d > 0) this.play('hit', 0.10 + d * 0.05, r() * (1.35 - d * 0.14), px, { rev: 0.05, pr: 0, gap: 0.06 }); } break;
      case T.KILL: { const now = this.c.currentTime; if (now - this.comboT > 1.3) this.combo = 0; this.comboT = now; this.combo = Math.min(24, this.combo + 0.5); this.play('crack', 0.24, r() * 1.1, px, { rev: 0.12, pr: 1, gap: 0.07 }); this.play('soul', 0.17, semi(deg(Math.floor(this.combo) - 2)) * 0.75, px, { rev: 0.5, pr: 1, gap: 0.085 }); break; }
      case T.BEAM: this.play('beam', 0.30, r(), 0, { rev: 0.4, pr: 2, gap: 0.12 }); break;
      case T.RISE: this.play('rise', 0.34, semi(deg(Math.floor(Math.random() * 3)) - 5), px, { rev: 0.6, pr: 2, gap: 0.14 }); break;
      case T.MERGE: this.play('suck', 0.26, 1.1, px, { rev: 0.2, pr: 2, gap: 0.15 }); break;
      case T.MERGED: this.play('bell', 0.24 + c * 0.07, semi([0, 0, 7, 2, -5][c]), px, { rev: 0.7, pr: 2 + c, gap: 0.1 }); if (c === 4) this.duck(0.3, 0.6); if (c > 2) this.play(c === 4 ? 'gong' : 'taikoL', c === 4 ? 0.5 : 0.45, c === 4 ? 1.35 : 1, px, { pr: 4 }); break;
      case T.ALLYDIE: this.play('paper', 0.26, r(), px, { rev: 0.2, pr: 1, gap: 0.1 }); break;
      case T.SHOT: this.play('fire', 0.06 + (d === 0 ? 0 : 0.05), 1.7 * r(), px, { rev: 0.1, pr: 0, gap: 0.11 }); break;
      case T.BOOM: if (c > 0.6) this.play('fire', 0.10 + e * 0.05, 1.25 * r(), px, { rev: 0.15, pr: 1, gap: 0.12 }); break;
      case T.SWING: if (d === F.BELL) this.play('bell', 0.14, semi(12 + deg(Math.floor(Math.random() * 4))), px, { rev: 0.8, gap: 0.3, key: 'suzu' }); else if (d === F.LION && e > 0) this.play('wood', 0.16 + e * 0.07, 0.62 * r(), px, { rev: 0.1, gap: 0.12, key: 'lion' }); else if (d === F.LANTERN && e > 2) this.play('whoosh', 0.2, 0.9, px, { rev: 0.1, gap: 0.2 }); break;
      case T.DIVE: this.play('whoosh', 0.10 + e * 0.04, 1.7 * r(), px, { rev: 0.1, pr: 0, gap: 0.14, key: 'dive' }); if (e > 2 || Math.random() < 0.12) this.play('crow', 0.16, r() * (e > 2 ? 0.8 : 1.1), px, { rev: 0.4, gap: 0.5 }); break;
      case T.BLOCK: this.play('wood', 0.14, 1.25 * r(), px, { rev: 0.05, pr: 0, gap: 0.1 }); break;
      case T.SHIELDBREAK: this.play('crack', 0.5, 0.65, px, { pr: 2, gap: 0.08, key: 'brk' }); this.play('wood', 0.5, 0.55, px, { pr: 2, key: 'brk2' }); break;
      case T.ZONE: if (d === 1) this.play('boom', 0.85, 0.85, px, { pr: 5 }); else this.play('boom', 0.28, 1.5 * r(), px, { pr: 2, gap: 0.09, key: 'zone' }); break;
      case T.CHARGE: this.play('taikoL', 0.8, 1, 0, { pr: 5 }); this.play('whoosh', 0.6, 0.65, 0, { pr: 4 }); this.play('taiko', 0.6, 1.1, 0, { at: 0.16, gap: 0, pr: 4 }); break;
      case T.SAC: this.play('suck', 0.6, 0.9, 0, { pr: 5 }); this.sk = 0; break;
      case T.SACBOOM: if (c) { this.play('boom', 1, 0.7, 0, { pr: 6 }); this.play('gong', 0.6, 1, 0, { pr: 6 }); } else { this.play('boom', 0.34, 1.25 + 0.03 * (this.sk = (this.sk || 0) + 1), px, { pr: 3, gap: 0.03, key: 'sac' }); this.play('soul', 0.2, semi(deg(this.sk)) * 0.6, px, { gap: 0.03, pr: 3, key: 'sacb' }); } break;
      case T.SIG: this.play(['fire', 'fire', 'boom', 'whoosh', 'bellL'][c], 0.6, [0.6, 0.8, 0.8, 0.7, 1.5][c], px, { pr: 4, rev: 0.5, gap: 0.2, key: 'sig' + c }); this.play('bell', 0.3, semi([-5, 0, -12, -3, 7][c]), px, { pr: 4, rev: 0.8, gap: 0.2, key: 'sigb' }); break;
      case T.FULL: this.duck(0.25, 0.9); [0, 0.12, 0.24, 0.36, 0.52].forEach((q, i) => this.play('bell', 0.5, semi(deg(i * 1 + 2)), 0, { at: q, gap: 0, pr: 6, rev: 0.9 })); this.play('gong', 0.55, 1.2, 0, { pr: 6 }); this.play('taikoL', 0.8, 1, 0, { pr: 6, at: 0.52, gap: 0 }); break;
      case T.HY: this.play('gong', 1, 0.8, 0, { pr: 7 }); this.play('suck', 0.7, 0.62, 0, { pr: 7 }); this.hyK = 1; break;
      case T.HYSWEEP: this.play('taikoL', 1, 0.85, 0, { pr: 7 }); this.play('taiko', 0.6, 1, 0, { at: 0.26, gap: 0, pr: 7 }); this.play('taiko', 0.7, 1.05, 0, { at: 0.52, gap: 0, pr: 7 }); this.play('whoosh', 0.9, 0.45, 0, { pr: 6, key: 'swp' }); this.play('bellL', 0.6, semi(deg(3 + (c || 0))) * 0.9, 0, { pr: 6, rev: 0.9 }); break;
      case T.HYEND: this.play('boom', 0.9, 0.75, 0, { pr: 7 }); [0, 0.07, 0.14, 0.21, 0.3].forEach((q, i) => this.play('soul', 0.4, semi(deg(5 - i)), (i - 2) * 0.3, { at: q, gap: 0, pr: 5, rev: 0.9 })); break;
      case T.PHURT: this.play('hurt', 0.75, r(), 0, { pr: 6, gap: 0.12 }); break;
      // Boss 登場：100 地鳴（配樂退開、鼓點越來越密），101 落定那一刻
      case 100: this.duck(0.12, 1.3); this.play('boom', 0.5, 0.42, 0, { pr: 6, rev: 0.9 }); [0, 0.34, 0.60, 0.80, 0.95, 1.07].forEach((q, i) => this.play('taikoL', 0.20 + i * 0.07, 0.72, 0, { at: q, gap: 0, pr: 6, rev: 0.4 })); break;
      case 101: this.duck(0.2, 0.9); this.play('boom', 1, 0.62, 0, { pr: 7, key: 'bin' }); this.play('roar', 0.95, [0.8, 1.15, 0.62][c] || 1, 0, { pr: 7, rev: 0.7 }); this.play('gong', 0.85, 0.7, 0, { pr: 7 }); this.next = 0; this.step = 0; break;
      case 103: this.play('boom', 1, 0.5, 0, { pr: 7, key: 'thud' }); this.play('wood', 0.7, 0.35, 0, { pr: 7, key: 'thud2', rev: 0.6 }); break;
      case 102: this.play('boom', [0.5, 0.6, 1][c], [1.0, 0.9, 0.6][c], 0, { pr: 6, key: 'pass' }); this.play('taikoL', 0.8, [1, 0.94, 0.8][c], 0, { pr: 6, key: 'passt' }); break;
      case T.BOSSDIE: this.duck(0.05, 2.2); this.play('roar', 0.9, 0.55, 0, { pr: 7, rev: 0.9 }); this.play('boom', 1, 0.6, 0, { pr: 7 }); [0.5, 0.75, 1.0, 1.3, 1.65].forEach((q, i) => this.play('bell', 0.5, semi(deg(i + 1)), 0, { at: q, gap: 0, pr: 6, rev: 1 })); break;
      case T.SPLIT: this.play('crack', 0.8, 0.5, px, { pr: 5, key: 'spl' }); this.play('roar', 0.5, 1.4, px, { pr: 4 }); break;
      case T.GULP: this.play('suck', 0.4, 1.4 * r(), px, { pr: 4, gap: 0.09 }); break;
      case T.SPIT: if (c) { this.play('boom', 0.9, 0.9, px, { pr: 6 }); this.play('rise', 0.7, 1, px, { pr: 6 }); } break;
      case T.CHARM: this.play('bellL', 0.6, 1.06, px, { pr: 5, rev: 0.9 }); this.play('hurt', 0.4, 0.6, px, { pr: 4 }); break;
      case T.UNCHARM: this.play('soul', 0.3, 1.2, px, { gap: 0.1 }); break;
      case T.UPG: this.play('bell', 0.5, semi(7), 0, { pr: 6, rev: 0.8 }); this.play('paper', 0.4, 0.9, 0, { pr: 6 }); break;
      case T.STAGE: this.play('bellL', 0.7, 0.9, 0, { pr: 6, rev: 1 }); break;
      case T.CLEAR: [0, 0.2, 0.4].forEach((q, i) => this.play('bell', 0.45, semi(deg(i + 3)), 0, { at: q, gap: 0, pr: 6, rev: 1 })); break;
      case T.DEAD: this.duck(0.0, 3); this.play('gong', 0.9, 0.6, 0, { pr: 7 }); this.play('suck', 0.6, 0.5, 0, { pr: 7 }); break;
      case T.WIN: [0, 0.18, 0.36, 0.6, 0.9].forEach((q, i) => this.play('bellL', 0.5, semi(deg(i * 2)), 0, { at: q, gap: 0, pr: 7, rev: 1 })); break;
      case 99: this.play('soul', 0.12, semi(deg(Math.floor(Math.random() * 5))) * 1.5, px, { rev: 0.9, gap: 0.2, key: 'lampon' }); this.play('fire', 0.10, 1.9, px, { gap: 0.2, key: 'lampf' }); break;
    }
  }
  ui(k) { this.play('ui', 0.6, k === 'pick' ? 1.2 : 1, 0, { pr: 7 }); if (k === 'pick') { this.play('paper', 0.5, 0.8, 0, { pr: 7 }); this.play('bell', 0.4, semi(2), 0, { pr: 7, rev: 0.8, at: 0.06 }); } }
  mode(m) { this.m = m; }
  update(w, dt) {
    const c = this.c; if (!c || c.state !== 'running' || !this.lg) return; const play = this.m === 'play' || this.m === 'stress', hy = play && w.hyT > 0, near = play ? Math.min(1, w.nE / 70) : 0, tgt = !play ? 0 : w.phase === PH.BOSS ? 1 : 0.25 + 0.65 * near; this.inten += (tgt - this.inten) * Math.min(1, dt * 0.5);
    this.tk = (this.tk || 0) - dt; if (this.tk <= 0) { this.tk = 0.25; const hush = hy && w.hyT < 1.15; this.setLoop('wind', hush ? 0.02 : [0.30, 0.18, 0.42][w.stage] || 0.3); this.setLoop('water', w.stage === 1 && !hush ? 0.35 : 0); this.setLoop('drone', hush ? 0 : 0.20 + 0.16 * this.inten, hush ? 0.12 : 1); this.setLoop('choir', hy && !hush ? 0.55 : w.phase === PH.BOSS && play ? 0.10 : 0, hy ? 0.35 : 1.2); this.lp.frequency.setTargetAtTime(hush ? 420 : this.m === 'pause' || this.m === 'dead' ? 700 : 18000, c.currentTime, 0.12); this.sfx.gain.setTargetAtTime(hush ? 0.6 : hy ? 0.75 : 1, c.currentTime, 0.1); }
    if (hy) { this.next = 0; return; }
    // 配樂：每分鐘 84 拍，十六分音符排程
    const st = 60 / 84 / 4; if (this.next < c.currentTime - 0.3) this.next = c.currentTime + 0.05; while (this.next < c.currentTime + 0.14) { this.note(this.step, this.next - c.currentTime, this.inten, play); this.step = (this.step + 1) % 128; this.next += st; }
  }
  note(s, at, k, play) {
    const m = { bus: this.mus, gap: 0, rev: 0.3, pr: 1, at }, h = s % 16, bar = Math.floor(s / 16), P = (n, v, r = 1, o = {}) => this.play(n, v, r, 0, { ...m, ...o });
    if (play) { if (h === 0) P('taikoL', 0.30 + 0.5 * k); if (k > 0.35 && (h === 6 || h === 10)) P('taiko', 0.18 + 0.3 * k, 1); if (k > 0.55 && (h === 3 || h === 13 || (bar % 2 && h === 15))) P('taiko', 0.22 * k, 1.25); if (k > 0.45 && h % 4 === 2) P('rim', 0.16 * k, 1); if (k > 0.85 && h % 2 === 1) P('rim', 0.10, 1.2); if (bar % 4 === 3 && h > 11 && k > 0.5) P('taiko', 0.20 + 0.05 * (h - 11), 0.9 + 0.08 * (h - 11)); }
    const mel = [0, , , 1, , , 2, , 3, , , , 1, , , ,][h]; if ((mel !== undefined && Math.random() < (play ? 0.42 : 0.55)) || (h === 0 && bar % 2 === 0)) { this.md += Math.floor(Math.random() * 5) - 2; this.md = Math.max(-2, Math.min(7, this.md)); P(this.md > 2 ? 'qinH' : 'qin', 0.42, semi(deg(this.md) - (this.md > 2 ? 12 : 0)), { rev: 0.6 }); } if (h === 0 && bar % 4 === 0 && Math.random() < 0.7) P('flute', play ? 0.16 : 0.26, semi(deg([0, 2, 3, 1][Math.floor(Math.random() * 4)]) - 0), { rev: 1 });
  }
  apply(s) { this.mute = !!s.mute; if (this.c) this.out.gain.setTargetAtTime(this.mute ? 0 : 0.85, this.c.currentTime, 0.05); }
  suspend() { this.c?.suspend?.(); } resume() { this.wake(); }
  // 電話、Siri、鎖定畫面打斷後，iOS 要在下一次點擊裡才肯恢復
  wake() { const c = this.c; if (c && c.state !== 'running' && c.state !== 'closed') c.resume?.()?.catch?.(() => {}); }
}
