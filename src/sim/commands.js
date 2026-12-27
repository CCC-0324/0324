// 衝鋒、獻祭、百鬼夜行
import { DT, MA, NU, MZ, BOSS, S, C, T, PH, HY_T, HY_SW, CHARGE_T, CHARGE_CD, SAC_CD, SAC_N, SAC_MIN, SAC_STEP } from './const.js';
import units from '../../data/units.json';
import { tryMerge } from './souls.js';
import { areaHurt, hurt, dmgOf } from './combat.js';

const POW = units.tiers.power;
export function stepCommands(w) {
  const I = w.input;
  if (w.chargeT > 0) w.chargeT -= DT; if (w.chargeCd > 0) w.chargeCd -= DT; if (w.sacCd > 0) w.sacCd -= DT;
  if (w.phase === PH.CLEAR) { w.chargeT = 0; return; }
  if (I.charge && w.chargeCd <= 0 && w.hyT <= 0) {
    w.chargeT = CHARGE_T; w.chargeCd = CHARGE_CD; w.cdx = w.mdx; w.cdz = w.mdz; w.emit(T.CHARGE, w.sx, w.sz, w.mdx, w.mdz, 0, 0);
    for (let i = 0; i < MA; i++) if (w.alive[i]) { w.kx[i] += w.mdx * 3; w.kz[i] += w.mdz * 3; }
  }
  if (I.sac && w.sacCd <= 0 && w.nA >= SAC_MIN && w.hyT <= 0 && !w.sacN) startSac(w);
  if (w.sacN > 0) stepSac(w);
  if (w.wvT > 0) stepWave(w);
  if (I.hy && w.gauge >= units.gauge && w.hyT <= 0) startHy(w);
  if (w.hyT > 0) stepHy(w);
}
const tmp = new Int16Array(MA);
function startSac(w) {
  // 最低階 20 隻，依離召喚師距離由外往內排；白階、金階不會被拿去燒
  let n = 0;
  for (let t = 1; t <= 2 && n < SAC_N; t++) { let m = 0; for (let i = 0; i < MA; i++) if (w.alive[i] && w.tier[i] === t && w.state[i] !== S.MERGE && w.state[i] !== S.GONE) tmp[m++] = i; for (let k = 0; k < m && n < SAC_N; k++) w.sacQ[n++] = tmp[k]; }
  const d = i => (w.x[i] - w.sx) ** 2 + (w.z[i] - w.sz) ** 2;
  for (let a = 1; a < n; a++) { const v = w.sacQ[a]; let b = a - 1; while (b >= 0 && d(w.sacQ[b]) < d(v)) { w.sacQ[b + 1] = w.sacQ[b]; b--; } w.sacQ[b + 1] = v; }
  if (!n) return; w.sacD = Math.min(units.sac.line, w.sacD + n); // 滿員線跟著降：燒掉的位置不必全補回來，就能接著合成
  w.sacN = n; w.sacI = 0; w.sacT = -0.22; w.sacCd = SAC_CD; for (let k = 0; k < n; k++) { const i = w.sacQ[k]; w.state[i] = S.SAC; w.stT[i] = 0; w.replay(i, C.HIT); }
  w.emit(T.SAC, w.sx, w.sz, n, 0, 0, 0);
}
function stepSac(w) {
  w.sacT += DT;
  for (let k = w.sacI; k < w.sacN; k++) { const i = w.sacQ[k]; if (!w.alive[i]) continue; const dx = w.x[i] - w.sx, dz = w.z[i] - w.sz, r = Math.hypot(dx, dz) || 1; if (r < 2.8) { w.x[i] += dx / r * 4.5 * DT; w.z[i] += dz / r * 4.5 * DT; } } // 等著炸的往外讓開，主角四周留空，不會被白光蓋住
  while (w.sacI < w.sacN && w.sacT >= w.sacI * SAC_STEP) {
    const i = w.sacQ[w.sacI++], last = w.sacI === w.sacN; if (!w.alive[i]) continue;
    const x = w.x[i], z = w.z[i], p = dmgOf(w, i); w.souls += units.sac.back * (w.tier[i] > 1 ? 3 : 1); /* 一半的魂回到燈裡，馬上能讓屍體站起來 */ w.alive[i] = 0; w.gen[i]++; w.nA--;
    w.emit(T.SACBOOM, x, z, last ? 1 : 0, w.kind[i], w.tier[i], w.sacI);
    // 傷害看整支軍團，低階也炸得痛
    let pw = 0; for (let k = 0; k < MA; k++) if (w.alive[k]) pw += POW[w.tier[k] - 1];
    const d = (p * 3.5 + pw * 0.10 * w.dmgAll) * w.sacUp;
    areaHurt(w, x, z, (last ? 5.5 : 2.3) * (0.8 + 0.2 * w.sacUp), last ? d * 1.8 : d, last ? 8 : 3, 3, -1);
    if (last) { w.wvT = DT; w.wvD = d * 0.09; } // 衝擊波以召喚師為圓心：幾乎不痛，但把圍上來的敵人整圈推開
  }
  if (w.sacI >= w.sacN) { w.sacN = 0; w.shp = Math.min(w.shpMax, w.shp + units.sac.heal); /* 燈吃飽了，召喚師也緩過一口氣 */ for (let k = 0; k < units.sac.forge; k++) if (!tryMerge(w)) break; /* 魂灌進留下來的靈體：炸完馬上三隻合成一隻 */ w.emit(T.SACEND, w.sx, w.sz, 0, 0, 0, 0); }
}
// 衝擊波：和畫面上的青環同一條曲線往外走，掃到誰、誰才飛。每個敵人只吃一次
const WV_T = 0.9, WV_R = 12, wvAt = (w, t) => 1.3 + 0.88 * (w.span * 0.92 - 1.5) * (1 - Math.pow(1 - Math.min(1, t / WV_T), 2.3));
function stepWave(w) {
  const r0 = w.wvT <= DT ? 0 : wvAt(w, w.wvT - DT), r1 = Math.min(WV_R, wvAt(w, w.wvT));
  for (let j = MA; j < NU; j++) {
    if (!w.alive[j]) continue; const dx = w.x[j] - w.sx, dz = w.z[j] - w.sz, d = Math.hypot(dx, dz); if (d < r0 || d >= r1) continue;
    hurt(w, j, w.wvD, d > 0.01 ? dx / d : 0, d > 0.01 ? dz / d : 1, j === BOSS ? 0 : 10.5 - d * 0.25, 3, 0);
  }
  w.wvT = r1 >= WV_R ? 0 : w.wvT + DT;
}
function startHy(w) {
  w.gauge = 0; w.hyT = DT; w.hySweep = 0; w.hyN++; w.emit(T.HY, w.sx, w.sz, w.axis, 0, 0, 0);
  for (let i = 0; i < MA; i++) if (w.alive[i]) { if (w.state[i] !== S.MERGE && w.state[i] !== S.GONE) { w.state[i] = S.HY; w.stT[i] = 0; w.charm[i] = 0; } }
  w.hyHit.fill(0);
  // 聲音抽空的那一刻，敵人正在蓄力的招全部打斷
  for (let z = 0; z < MZ; z++) if (w.zAlive[z] && (w.zType[z] === 0 || w.zType[z] === 2)) w.zAlive[z] = 0;
  for (let j = MA; j < BOSS; j++) if (w.alive[j] && (w.state[j] === S.CAST || w.state[j] === S.FUSE)) { w.state[j] = S.FREE; w.stT[j] = 0; }
}
// 橫掃前緣沿長軸的位置（以召喚師為原點），畫面與判定共用
// 第幾掃＋進度（0–2.999），不在橫掃中回傳 -1
export function hyPhase(t) { for (let s = 0; s < 3; s++) { const a = HY_SW[s]; if (t >= a[0] && t < a[0] + a[1]) return s + (t - a[0]) / a[1]; } return -1; }
export function hyFront(w, t = w.hyT) {
  const u = hyPhase(t); if (u < 0) return null;
  const s = Math.floor(u), f = u - s, L = w.span * (w.axis === 1 ? 1.75 : 1.35); return (s % 2 === 0 ? 1 : -1) * (L - f * 2 * L);
}
function stepHy(w) {
  w.hyT += DT; w.sInv = 0.2;
  const p = hyFront(w);
  if (p !== null) {
    const sw = Math.floor(hyPhase(w.hyT)) + 1;
    if (sw !== w.hySweep) { w.hySweep = sw; w.emit(T.HYSWEEP, w.sx, w.sz, sw, w.axis, 0, 0); }
    let pw = 0; for (let k = 0; k < MA; k++) if (w.alive[k]) pw += POW[w.tier[k] - 1];
    const d = pw * w.dmgAll * [0.55, 0.55, 0.85][sw - 1], band = w.span * [0.24, 0.42, 9][sw - 1]; // 一掃比一掃寬，最後一掃才清場
    const dir = sw % 2 ? -1 : 1;
    for (let j = MA; j < NU; j++) {
      if (!w.alive[j] || w.hyHit[j] === sw) continue; const along = w.axis === 1 ? w.z[j] - w.sz : w.x[j] - w.sx, lat = Math.abs(w.axis === 1 ? w.x[j] - w.sx : w.z[j] - w.sz); if (lat > band && j !== BOSS) continue;
      if (dir * (p - along) > 0 && Math.abs(p - along) < 6) { w.hyHit[j] = sw; hurt(w, j, d, w.axis === 1 ? 0 : dir, w.axis === 1 ? dir : 0, 5, 4, 1); }
    }
  }
  if (w.hyT >= HY_T) { w.hyT = 0; for (let i = 0; i < MA; i++) if (w.alive[i] && w.state[i] === S.HY) { w.state[i] = S.FREE; w.stT[i] = 0; w.x[i] = w.px[i] = w.sx + w.slotx[i]; w.z[i] = w.pz[i] = w.sz + w.slotz[i]; w.vx[i] = w.vz[i] = 0; w.setClip(i, C.IDLE); } w.emit(T.HYEND, w.sx, w.sz, 0, 0, 0, 0); }
}
