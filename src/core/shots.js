// 標準鏡頭：固定種子、固定時間點重現同一個畫面。由 tools/shots.mjs 呼叫 window.__shot。
import { World } from '../sim/world.js';
import { DT, C, PH, T, S, MA, BOSS } from '../sim/const.js';
import { army, horde, toStage, FULL, spawnBoss, clearArmy } from './scenarios.js';
import { G } from '../render/glsl.js';
const MIX = [0.62, 0.14, 0.08, 0.08, 0.05, 0.03];
export async function runShot(id, X) {
  const { w, R, ui, game, st } = X; let x = 0, z = 0; const hook = {};
  Math.random = (() => { let s = 12345; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();
  const step = () => { w.input.x = x; w.input.z = z; if (hook.f) hook.f(); w.step(); if (w.choosing) { w.input.pick = 0; w.step(); } R.sync(w); R.frameNoDraw ? R.frame(w, DT, 1, x * 4.7, z * 4.7, 0) : R.frame(w, DT, 1, x * 4.7, z * 4.7, 0); };
  const adv = t => { const n = Math.round(t / DT); for (let i = 0; i < n; i++) { R.skip = i < n - 1; step(); } R.skip = false; };
  const init = (seed, stage = 0) => { w.reset(seed, w.axis); R.dir.tail = w.evHead; if (stage) toStage(w, stage); R.setStage(stage); };
  const cut = () => { w.span = 0; for (let i = 0; i < 1; i++); let a = 0; for (let i = 0; i < MA; i++) if (w.alive[i]) a += w.r[i] ** 2 * 3.1416; w.armyR = Math.sqrt(a / 0.7 / 3.1416) + 0.7; w.span = Math.min(21, Math.max(8, w.armyR * 2 / 0.6)); R.snap(w); };
  const D = {
    S01() { init(11); w.stress = 0; cut(); z = -0.8; adv(1.6); }, S02() { init(12); toStage(w, 0, 100); army(w, [100, 0, 0, 0], [0, 1, 2]); cut(); horde(w, 40, MIX, 8, 14, true); z = -0.7; adv(1.2); z = 0; adv(1.0); },
    S03() { init(13); toStage(w, 0, 95); w.time = 330; army(w, FULL, [0, 1, 2]); cut(); horde(w, 195, MIX, 6.5, 17); w.dmgAll = 2.2; w.stress = 1; adv(2.4); },
    S07() { init(17); toStage(w, 0, 211); army(w, [86, 10, 0, 0], [0, 1, 2]); cut(); w.phase = PH.BOSS; spawnBoss(w, 0); horde(w, 30, MIX, 7, 13, true); w.stress = 1; adv(4.6); }, S08() { init(18, 1); w.stageT = 211; army(w, [64, 30, 6, 0], [0, 1, 3]); cut(); w.phase = PH.BOSS; spawnBoss(w, 1); w.stress = 1; adv(4.4); }, S09() { init(19, 2); w.stageT = 211; army(w, FULL, [0, 1, 2]); cut(); w.phase = PH.BOSS; spawnBoss(w, 2); w.stress = 1; adv(4.2); },
    S10() { init(20); army(w, [16, 2, 0, 0], [0, 1]); w.stageT = -99; cut(); w.span = 15; R.snap(w); hook.f = () => { w.span = 15; }; z = -0.7; adv(2.2); }, S11() { init(21, 1); army(w, [16, 2, 0, 0], [0, 1]); w.stageT = -99; cut(); w.span = 15; R.snap(w); hook.f = () => { w.span = 15; }; z = -0.7; adv(2.2); }, S12() { init(22, 2); army(w, [16, 2, 0, 0], [0, 1]); w.stageT = -99; cut(); w.span = 15; R.snap(w); hook.f = () => { w.span = 15; }; z = -0.7; adv(2.2); },
  };
  window.__D = D; window.__X = { ...X, adv, init, cut, army, horde, step, hook, set: (a, b) => { x = a; z = b; }, toStage, spawnBoss, clearArmy, FULL, MIX, T, C, S, MA, BOSS, G, World };
  // 近看一個模型：X.view(名稱, 動作, 時間, 角度, 視野)
  window.__X.view = (name, clip = 'idle', t = 0, yaw = 0.5, span = 3, tier = 1) => {
    init(3); w.stress = 1; clearArmy(w); w.zAlive.fill(0); w.syaw = yaw; R.ryaw = yaw; w.sx = w.spx = w.sz = w.spz = 0; R.rx = R.rz = 0; R.vx = R.vz = 0; const U = R.units, own = { lantern: 0, fox: 1, lion: 2, crow: 3, bell: 4 }, foes = ['grunt', 'shield', 'caster', 'assassin', 'bomber', 'exorcist'], ci = ['idle', 'walk', 'atk', 'hit', 'die', 'rise'].indexOf(clip); let i = -1;
    if (name !== 'summoner') { R.rx = 99; w.sx = w.spx = 99; }
    if (own[name] !== undefined) { i = 0; army(w, tier === 1 ? [1, 0, 0, 0] : tier === 2 ? [0, 1, 0, 0] : tier === 3 ? [0, 0, 1, 0] : [0, 0, 0, 1], [own[name]]); } else if (foes.includes(name)) { spawnBoss; i = 100; horde(w, 1, [1, 0, 0, 0, 0, 0], 0, 0); for (let k = MA; k < BOSS; k++) if (w.alive[k]) i = k; w.kind[i] = foes.indexOf(name); }
    if (i >= 0) { w.x[i] = w.px[i] = 0; w.z[i] = w.pz[i] = 0; w.y[i] = w.py[i] = 0; w.yaw[i] = w.pyaw[i] = yaw; w.clip[i] = ci; w.spin[i] = 0; w.time = 50; w.clipT[i] = 50 - t; w.state[i] = 0; U.lc[i] = ci; U.lcT[i] = w.clipT[i]; U.pc[i] = 255; U.gen[i] = w.gen[i]; w.r[i] = w.r[i]; }
    R.cam.snap(0, 0, span); w.span = span; R.sync(w); if (name === 'summoner') { const K = R.hero.k; R.hero.fresh = true; R.hero.act = 99; K.clip = clip; K.t = t; K.bl = 1; for (let q = 0; q < 40; q++) { K.t = t; R.hero.update(R, w, 1 / 60); } } R.foe?.view?.(name, clip, t, yaw, w);
    R.cam.x = 0; R.cam.z = 0; R.skip = true; const h = R.hero, f = R.foe; if (name !== 'summoner') { R.hero = null; G.uLamp.value.set(-1.4, 2.2, 1.6, .8); h.k.mesh.visible = false; } else h.k.mesh.visible = true; if (f) R.foe = null; R.frame(w, 0, 1, 0, 0, 0); R.hero = h; R.foe = f; R.skip = false; R.cam.x = 0; R.cam.lx = 0; R.cam.z = -span * 0.32; R.cam.place(R.cw, R.ch); if (h && name === 'summoner') G.uLamp.value.w = 1; R.draw();
  };
  ui.show(id === 'S15' ? 'title' : 'play', w, game); if (D[id]) { const sg = { S08: 1, S11: 1, S09: 2, S12: 2 }[id] || 0; await R.stage.prepare(sg); D[id](); } ui.hud(w, R, 0.016); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); R.draw(); window.__ready = true;
}
