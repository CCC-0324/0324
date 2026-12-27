// 主迴圈與狀態機
import { World, DATA } from '../sim/world.js';
import { DT, PH, T, MA, S } from '../sim/const.js';
import { Bot } from '../sim/bot.js';
import { Renderer } from '../render/renderer.js';
import { G } from '../render/glsl.js';
import { VIEW_MIN, VIEW_MAX } from '../render/camera.js';
import { LEVELS } from '../render/quality.js';
import { Input } from './input.js';
import { Save } from './save.js';
import { UI } from '../ui/ui.js';
import { Audio } from '../audio/audio.js';
import { setupStress } from './scenarios.js';
import { runShot } from './shots.js';

const Q = new URLSearchParams(location.search), HQ = location.hash.replace('#', '');
const opt = { stress: Q.has('stress') || HQ === 'stress', shot: Q.get('shot'), seed: +(Q.get('seed') || 0), q: Q.has('q') ? +Q.get('q') : null, auto: Q.has('auto'), fast: +(Q.get('fast') || 1), view: +(Q.get('view') || 1) };
const VIEWS = [1, 1.35, 1.75]; // 視野鈕的三段：標準、遠、最遠
const cv = document.getElementById('c'), ui = new UI(document.getElementById('ui')), au = new Audio();
const R = new Renderer(cv, { q: opt.q ?? 2, lock: opt.q !== null || !!opt.shot, keep: !!opt.shot, debug: Q.has('debug') });
const input = new Input(cv); input.bind(ui.el.stick, ui.el.stick.firstChild);
const w = new World(opt.seed || (Date.now() % 1e6) + 1, { axis: axis() });
const st = { mode: 'boot', acc: 0, last: 0, bot: null, saveT: 0, ts: 1, stop: 0, frames: 0, stage0: null, ready: false, choosing: false };
function axis() { return innerHeight >= innerWidth ? 1 : 0; }
function size() { w.axis = axis(); R.resize(innerWidth, innerHeight); ui.layout?.(innerWidth, innerHeight); }

const keep = () => { if (w.phase !== PH.DEAD) Save.snap(w, st.stage0); }; // 倒下的那一局不留存檔
const game = {
  start(from) { // 新的一局或接續
    const low = st.mode === 'title' || st.mode === 'win'; if (low) R.rise();
    const kept = !!from && w.restore(from); if (!kept) { w.reset(opt.seed || (Date.now() % 1e6) + 1, axis()); st.stage0 = w.snapshot(); } // 存檔壞了或格式不同：當作新的一局
    w.axis = axis(); R.dir.tail = w.evHead; R.snap(w); R.setStage(w.stage); R.dir.dimT = 1; if (low) R.dir.dim = 0; else R.inkIn = 1; R.hero.fresh = true; R.field.first = true; R.sync(w); st.acc = 0; st.choosing = false; game.go('play'); w.emit(T.STAGE, w.stage, 0, 0, 0, 0, 0); if (w.phase === PH.DEAD) w.phase = PH.PLAY; return kept;
  },
  retry() { const s = st.stage0; if (s && w.restore(s)) { w.axis = axis(); R.snap(w); R.sync(w); R.dir.tail = w.evHead; R.dir.dimT = 1; R.setStage(w.stage); R.inkIn = 1; game.go('play'); } else game.start(); },
  go(m) { clearTimeout(st.over); st.over = 0; /* 上一局的結算不會追到下一局 */ st.mode = m; if (m === 'play') st.ended = false; input.enabled = m === 'play'; if (m !== 'play') input.release(); ui.show(m, w, game); au.mode?.(m); st.last = 0; },
  pause() { if (st.mode === 'play' && !w.choosing && w.phase < PH.DEAD) game.go('pause'); }, resume() { game.go('play'); }, quit() { keep(); game.go('title'); },
  pick(i) { w.input.pick = i; w.step(); st.choosing = false; R.dir.run(w); input.enabled = true; ui.show('play', w, game); },
  // 視野：k 是相對倍率（兩指、滾輪），0 是換下一段；存進設定
  view(k, end) {
    const c = R.cam, near = VIEWS.findIndex(v => v > c.view + 0.04); if (!end) c.view = k ? Math.max(VIEW_MIN, Math.min(VIEW_MAX, c.view * k)) : VIEWS[near < 0 ? 0 : near]; ui.view(c.view);
    clearTimeout(st.vt); st.vt = setTimeout(() => { game.settings.view = +c.view.toFixed(3); Save.setSettings(game.settings); }, 400);
  },
  unlock() { au.unlock(); }, best: () => Save.best(), saved: () => Save.load(), settings: Save.settings(), setSettings(s) { Object.assign(game.settings, s); Save.setSettings(game.settings); au.apply?.(game.settings); R.digits.on = game.settings.num !== false; R.q.mode(game.settings.pow); },
};
function logic() {
  if (st.bot) st.bot.act(w); else input.apply(w);
  const t0 = performance.now(); w.step(); st.lms = (st.lms || 0) * 0.95 + (performance.now() - t0) * 0.05; st.lmax = Math.max(st.lmax || 0, performance.now() - t0);
  R.sync(w); st.saveT += DT;
  if (!opt.stress && !opt.shot && (st.saveT > 30 || w.saveReq)) { if (w.saveReq) { st.stage0 = w.snapshot(); R.q.between(); } w.saveReq = 0; st.saveT = 0; keep(); }
}
// 兩張圖之間至少隔多久：120 Hz 的螢幕也只畫 60 格；暫停約 20 格，選卡片、開頭、結算與省電約 30 格。門檻比整數格略小，容許時間抖動
const pace = () => st.mode === 'pause' ? 44 : st.mode === 'title' || st.mode === 'win' || st.mode === 'play' && (w.choosing || R.q.goal > 20) ? 27 : 10.5;
function loop(now) {
  requestAnimationFrame(loop); if (!st.ready || lost || st.last && now - st.last < pace()) return; const ms = st.last ? now - st.last : 16.7; st.last = now; const dt = Math.min(0.1, ms / 1000); st.frames++;
  if (st.mode === 'play') {
    R.q.frame(ms); const D = R.dir; if (D.stop > 0) { D.stop -= dt; st.ts = 0.02; } else if (D.slow > 0) { D.slow -= dt; st.ts = D.slowK; } else st.ts += (1 - st.ts) * Math.min(1, dt * 10);
    if (w.choosing) { if (!st.choosing) { st.choosing = true; input.enabled = false; input.release(); if (st.bot) st.bot.act(w); else ui.choose(w, game); } if (st.bot) { w.step(); st.choosing = w.choosing > 0; } R.frame(w, dt * 0.15, 1, 0, 0, 0); }
    else {
      st.acc += dt * st.ts * opt.fast; let n = 0; while (st.acc >= DT && n < 6 * opt.fast) { st.acc -= DT; logic(); n++; if (w.choosing || w.phase >= PH.DEAD) break; } if (st.acc > DT) st.acc = DT * 0.999;
      let vx = st.bot ? w.svx : input.x, vz = st.bot ? w.svz : input.z; if (!st.bot) { const k = 4.7 * (w.chargeT > 0 ? 1.25 : 1); vx *= k; vz *= k; } if (w.phase === PH.CLEAR) { vx = w.svx; vz = w.svz; }
      R.frame(w, dt * st.ts, st.acc / DT, vx * st.ts, vz * st.ts, st.acc);
    }
    ui.hud(w, R, dt); if (w.phase === PH.DEAD && !st.over && !st.ended) { st.ended = true; st.over = setTimeout(() => { st.over = 0; game.go('dead'); }, 2600); Save.clear(); } if (w.phase === PH.WIN && !st.over && !st.ended) { st.ended = true; st.over = setTimeout(() => { st.over = 0; const b = Save.best(); if (!b.kills || w.kills > b.kills) Save.setBest({ kills: w.kills, t: Math.round(w.time) }); Save.clear(); game.go('win'); }, 1800); }
  } else if (st.mode === 'stress') stress(ms, dt); else R.idle?.(w, dt, st.mode) ?? R.frame(w, dt, 1, 0, 0, 0);
  au.update?.(w, dt);
}
// ---- 壓力測試 ----
const S5 = { t: 0, n: 0, sum: 0, max: 0, over: 0, calls: 0, tris: 0, fx: 0, seg: [], cur: 0, curN: 0 };
function stress(ms, dt) {
  R.q.frame(ms); S5.t += ms / 1000; if (S5.t > 2) { S5.n++; S5.sum += ms; S5.max = Math.max(S5.max, ms); if (ms > 18.5) S5.over++; S5.calls = Math.max(S5.calls, R.stats.calls); S5.tris = Math.max(S5.tris, R.stats.tris); S5.cur += ms; S5.curN++; if (S5.cur > 30000) { S5.seg.push((S5.cur / S5.curN).toFixed(1)); S5.cur = S5.curN = 0; } }
  st.acc += dt; let n = 0; while (st.acc >= DT && n++ < 4) { st.acc -= DT; w.input.x = Math.sin(w.time * 0.35) * 0.9; w.input.z = Math.cos(w.time * 0.27) * 0.9; w.gauge = 300; w.input.charge = w.chargeCd <= 0; const c = Math.floor(w.time) % 24; w.input.hy = c === 12 && w.hyT <= 0; if (w.time - S5.fx > 0.5) { S5.fx = w.time; const a = w.rnd() * 6.28, r = 4 + w.rnd() * 5, x = w.sx + Math.cos(a) * r, z = w.sz + Math.sin(a) * r; w.emit(T.SACBOOM, x, z, 0, 0, 2, 0); w.emit(T.ZONE, x, z, 2, 0, 0, 0); w.emit(T.SIG, w.sx + Math.cos(a) * 3, w.sz + Math.sin(a) * 3, Math.floor(w.rnd() * 5), a, 0, 0); } { const t0 = performance.now(); w.step(); st.lms = (st.lms || 0) * 0.95 + (performance.now() - t0) * 0.05; } R.sync(w); } if (st.acc > DT) st.acc = 0;
  R.frame(w, dt, st.acc / DT, w.svx, w.svz, 0); const el = ui.el.dbg; if (st.frames % 15 === 0) el.textContent = report(); if (S5.t > 302 && !S5.done) { S5.done = 1; ui.el.copy.classList.remove('hide'); }
}
function report() { const t = Math.min(300, Math.max(0, S5.t - 2)); return `百鬼夜行 壓力測試 ${S5.done ? '完成' : `${t.toFixed(0)}/300 秒`}\n平均 ${(S5.sum / Math.max(1, S5.n)).toFixed(1)} ms　最慢 ${S5.max.toFixed(0)} ms　超過 18.5 ms ${(S5.over / Math.max(1, S5.n) * 100).toFixed(1)}%\n畫質 ${R.q.L.name}${R.q.capped ? '（系統限 30 fps）' : ''}　畫素 ${R.w}×${R.h}\n繪製 ${S5.calls}　三角面 ${(S5.tris / 1000).toFixed(0)}k　邏輯 ${(st.lms || 0).toFixed(2)} ms\n召喚物 ${w.nA}　敵人 ${w.nE}\n分段平均 ${S5.seg.join(' ')}\n升降級 ${R.q.hist.map(h => h.join('s ')).join('，') || '無'}\n裝置 ${innerWidth}×${innerHeight} @${devicePixelRatio}　${gpu()}\n${navigator.userAgent}`; }
function gpu() { if (gpu.v) return gpu.v; try { const g = R.gl.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); gpu.v = g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER); } catch { gpu.v = '?'; } return gpu.v; }
function startStress() {
  setupStress(w); R.snap(w); R.sync(w); R.setStage(Math.max(0, +(Q.get('stage') || 0))); st.mode = 'stress'; ui.show('stress'); ui.el.dbg.classList.remove('hide'); const b = ui.el.copy = document.createElement('button'); b.className = 'copy hide'; b.textContent = '複製報告'; b.onclick = async () => { const s = report(); try { await navigator.clipboard.writeText(s); b.textContent = '已複製'; } catch { const ta = document.createElement('textarea'); ta.value = s; ta.className = 'ta'; ta.readOnly = true; ui.root.append(ta); ta.focus(); ta.select(); b.textContent = '請長按文字複製'; } }; ui.root.append(b);
}
// ---- 繪圖環境被收回 ----
let lost = false; cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; if (st.mode === 'play') keep(); clearTimeout(st.lostT); st.lostT = setTimeout(() => { if (lost) { try { sessionStorage.setItem('hy.resume', '1'); } catch { /* 忽略 */ } location.reload(); } }, 4000); }, false);
cv.addEventListener('webglcontextrestored', () => { clearTimeout(st.lostT); if (st.mode === 'play') game.pause(); R.restore(w).then(() => { lost = false; size(); st.last = 0; st.restored = (st.restored || 0) + 1; }).catch(() => location.reload()); }, false);
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (st.mode === 'play') { keep(); if (!st.bot) game.pause(); } au.suspend?.(); } else { st.last = 0; au.resume?.(); } });
for (const k of ['touchend', 'pointerup']) addEventListener(k, () => { if (!document.hidden) au.wake?.(); }, { capture: true, passive: true });
addEventListener('pagehide', () => { if (st.mode === 'play' || st.mode === 'pause') keep(); });
let rz; const onSize = () => { clearTimeout(rz); rz = setTimeout(size, 60); }; addEventListener('resize', onSize); addEventListener('orientationchange', onSize); visualViewport?.addEventListener('resize', onSize);
R.q.onCap = () => ui.toast('手機正在省電模式，畫面被限制在每秒 30 格');

input.onView = (k, end) => game.view(k, end); R.cam.view = R.cam.vw = opt.shot ? opt.view : Math.max(VIEW_MIN, Math.min(VIEW_MAX, game.settings.view || opt.view));
game.au = au; game.setStage0 = s => { st.stage0 = s; }; ui.bindGame(game, input);
window.__hy = { w, R, st, input, game, ui, G, au, LEVELS, get lost() { return lost; }, Save };
(async () => {
  try {
    ui.loading?.(0); try { await document.fonts.load('900 40px HY', '百鬼夜行0123456789'); } catch { /* 用系統字 */ }
    if (opt.shot) R.dpr = 9; await R.load(p => ui.loading?.(p)); size(); R.dir.sfx = (t, a, b, c, d, e, f, w) => { au.on?.(t, a, b, c, d, e, f, w); if (st.mode === 'play') ui.event(t, a, b, c); }; game.setSettings({}); R.snap(w); R.sync(w); R.dir.tail = w.evHead; R.setStage(0); await R.warm(w); st.ready = true; ui.loading?.(1);
    if (opt.shot) { await runShot(opt.shot, { w, R, ui, game, st, input }); return; }
    requestAnimationFrame(loop); let res = false; try { res = sessionStorage.getItem('hy.resume'); sessionStorage.removeItem('hy.resume'); } catch { /* 忽略 */ }
    if (opt.stress) startStress(); else if (opt.auto) { st.bot = new Bot(opt.seed || 5); game.start(); } else game.go('title'); window.__ready = true;
  } catch (e) { console.error(e); ui.fatal?.(e); }
})();
