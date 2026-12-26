// 標準鏡頭與壓力測試用的固定局面
import { MA, BOSS, S, C, PH, T } from '../sim/const.js';
import { spawnAlly } from '../sim/souls.js';
import { spawnEnemy, bounds } from '../sim/waves.js';
import { spawnBoss } from '../sim/boss.js';
export function clearArmy(w) { for (let i = 0; i < MA; i++) if (w.alive[i]) { w.alive[i] = 0; w.nA--; } }
export function army(w, counts, fams) { // counts=[t1,t2,t3,t4]
  clearArmy(w); fams.forEach(f => (w.famOwn[f] = 1)); let n = 0;
  for (let t = 4; t >= 1; t--) for (let k = 0; k < counts[t - 1]; k++) { const r = 1 + Math.sqrt(n) * 0.62, a = n++ * 2.39996, i = spawnAlly(w, fams[k % fams.length], t, w.sx + Math.cos(a) * r, w.sz + Math.sin(a) * r); w.state[i] = S.FREE; w.stT[i] = 0; w.clip[i] = C.IDLE; w.clipT[i] = 0; }
}
export function horde(w, n, mix, r0, r1, sideOnly = false) { for (let k = 0; k < n; k++) { const a = sideOnly ? (k % 2 ? 0 : Math.PI) + (w.rnd() - 0.5) * 1.9 + (w.axis ? Math.PI / 2 : 0) : w.rnd() * 6.283, r = r0 + Math.sqrt(w.rnd()) * (r1 - r0); let q = w.rnd(), t = 0; for (let j = 5; j > 0; j--) { q -= mix[j]; if (q < 0) { t = j; break; } } const i = spawnEnemy(w, t, w.sx + Math.cos(a) * r, w.sz + Math.sin(a) * r, 0); if (i >= 0) { w.clip[i] = C.WALK; w.clipT[i] = -w.rnd(); } } }
export function toStage(w, s, t = 60) { w.stage = s; w.time = s * 250 + t; w.stageT = t; const b = bounds(s); w.sx = w.spx = 0; w.sz = w.spz = b.hl * 0.1; w.dmgAll = 1 + 0.23 * s * 4; w.emit(T.STAGE, s, 0, 0, 0, 0, 0); }
export const FULL = [54, 30, 12, 4];
export function setupStress(w) { w.stress = 1; w.time = 300; army(w, FULL, [0, 1, 2]); w.gauge = 300; }
export { spawnBoss };
