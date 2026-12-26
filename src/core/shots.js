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
  const adv = (t, draw = 0.6) => { const n = Math.round(t / DT); for (let i = 0; i < n; i++) { R.skip = (n - i) * DT > draw; step(); } R.skip = false; };
  const init = (seed, stage = 0) => { w.reset(seed, w.axis); R.dir.tail = w.evHead; if (stage) toStage(w, stage); R.setStage(stage); };
  const cut = () => { w.span = 0; for (let i = 0; i < 1; i++); let a = 0; for (let i = 0; i < MA; i++) if (w.alive[i]) a += w.r[i] ** 2 * 3.1416; w.armyR = Math.sqrt(a / 0.7 / 3.1416) + 0.7; w.span = Math.min(21, Math.max(8, w.armyR * 2 / 0.6)); R.snap(w); };
  const D = {
    S01() { init(11); w.stress = 0; cut(); z = -0.8; adv(1.6); }, S02() { init(12); toStage(w, 0, 100); army(w, [100, 0, 0, 0], [0, 1, 2]); cut(); horde(w, 40, MIX, 8, 14, true); z = -0.7; adv(1.2); z = 0; adv(1.0); },
    S03() { init(13); toStage(w, 0, 95); w.time = 330; army(w, FULL, [0, 1, 2]); cut(); horde(w, 195, MIX, 6.5, 17); w.dmgAll = 2.2; w.stress = 1; adv(2.4); },
    S07() { init(17); toStage(w, 0, 211); army(w, [86, 10, 0, 0], [0, 1, 2]); cut(); w.phase = PH.BOSS; spawnBoss(w, 0); horde(w, 30, MIX, 7, 13, true); w.stress = 1; adv(4.6); }, S08() { init(18, 1); w.stageT = 211; army(w, [64, 30, 6, 0], [0, 1, 3]); cut(); w.phase = PH.BOSS; spawnBoss(w, 1); w.stress = 1; adv(4.4); }, S09() { init(19, 2); w.stageT = 211; army(w, FULL, [0, 1, 2]); cut(); w.phase = PH.BOSS; spawnBoss(w, 2); w.stress = 1; adv(4.2); },
    S10() { init(20); army(w, [16, 2, 0, 0], [0, 1]); w.stageT = -99; cut(); w.span = 15; R.snap(w); hook.f = () => { w.span = 15; }; z = -0.7; adv(2.2); }, S11() { init(21, 1); army(w, [16, 2, 0, 0], [0, 1]); w.stageT = -99; cut(); w.span = 15; R.snap(w); hook.f = () => { w.span = 15; }; z = -0.7; adv(2.2); }, S12() { init(22, 2); army(w, [16, 2, 0, 0], [0, 1]); w.stageT = -99; cut(); w.span = 15; R.snap(w); hook.f = () => { w.span = 15; }; z = -0.7; adv(2.2); },
  };
  window.__D = D; window.__X = { ...X, adv, init, cut, army, horde, step, hook, set: (a, b) => { x = a; z = b; }, toStage, spawnBoss, clearArmy, FULL, MIX, T, C, S, MA, BOSS, G, World };
  ui.show(id === 'S15' ? 'title' : 'play', w, game); if (D[id]) D[id](); ui.hud(w, R, 0.016); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); R.draw(); window.__ready = true;
}
