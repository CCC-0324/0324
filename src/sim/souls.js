// 魂、轉化、合成、死亡
import { DT, MA, BOSS, MC, MM, MZ, S, C, E, PH, T, CONV_T, MERGE_T, SUP_T, skin } from './const.js';
import units from '../../data/units.json';
import { zone } from './shots.js';
import enemies from '../../data/enemies.json';

const Q = units.tiers.quota, POW = units.tiers.power, DIA = units.tiers.diameter, FAM = units.families;

export function spawnAlly(w, fam, tier, x, z) {
  let i = -1; for (let k = 0; k < MA; k++) if (!w.alive[k]) { i = k; break; }
  if (i < 0) return -1;
  w.alive[i] = 1; w.gen[i]++; w.kind[i] = fam; w.tier[i] = tier; w.nA++;
  w.x[i] = w.px[i] = x; w.z[i] = w.pz[i] = z; w.y[i] = w.py[i] = 0; w.yaw[i] = w.pyaw[i] = w.syaw;
  w.vx[i] = w.vz[i] = w.kx[i] = w.kz[i] = 0; w.r[i] = DIA[tier - 1] / 2;
  w.maxhp[i] = w.hp[i] = FAM[fam].hp * POW[tier - 1] * units.tiers.hpMul[tier - 1] * w.famHp[fam] * (0.75 + 0.25 * w.dmgAll) * Math.pow(1.16, w.time / 60);
  w.atk[i] = 0; w.cd[i] = 0.2 + w.rnd() * 0.5; w.sig[i] = 2 + w.rnd() * 2; w.stT[i] = 0; w.flash[i] = -9; w.born[i] = w.time;
  w.slow[i] = w.haste[i] = w.charm[i] = w.brk[i] = w.lk[i] = 0; w.spin[i] = w.rnd(); w.target[i] = -1; w.rank[i] = i;
  const a = w.spin[i] * 6.28; w.slotx[i] = Math.cos(a) * w.armyR * 0.8 || 1; w.slotz[i] = Math.sin(a) * w.armyR * 0.8 || 1;
  w.state[i] = S.RISE; w.replay(i, C.RISE); w.lastSpawn = i;
  return i;
}
export function killAlly(w, i) {
  if (!w.alive[i]) return; w.alive[i] = 0; w.gen[i]++; w.nA--; w.lost++;
  w.emit(T.ALLYDIE, w.x[i], w.z[i], w.kind[i], w.tier[i], w.yaw[i], i);
}
export function killEnemy(w, i, dx, dz) {
  if (!w.alive[i]) return; const ty = w.kind[i], x = w.x[i], z = w.z[i];
  if (ty === E.BOMBER && w.state[i] === S.FUSE && w.stT[i] < enemies.types[4].tele) {
    // 引信中被打死：原地立刻爆，也炸敵人
    zone(w, 2, x, z, enemies.types[4].blast * 0.9, 0.05, w.atk[i] * 0.7, -1);
  }
  if (ty === E.EXORCIST) for (let k = 0; k < MA; k++) if (w.alive[k] && w.charm[k] > 0 && w.ax[k] === i) { w.charm[k] = 0; w.emit(T.UNCHARM, w.x[k], w.z[k], 0, 0, 0, k); }
  w.alive[i] = 0; w.gen[i]++; w.nE--; w.kills++;
  // 屍體環：優先覆蓋最舊的
  let c = -1, old = -1;
  for (let k = 0; k < MC; k++) { if (!w.cAlive[k]) { c = k; break; } if (w.cState[k] === 0 && w.cT[k] > old) { old = w.cT[k]; c = k; } }
  const kk = w.hyT > 0 ? 13 : 4.4; if (c >= 0) { w.cAlive[c] = 1; w.cKind[c] = ty | (ty ? 0 : skin(w.spin[i]) << 4); /* 高四位＝小鬼的樣子，只給畫面用 */ w.cState[c] = 0; w.cX[c] = x; w.cZ[c] = z; w.cYaw[c] = w.yaw[i]; w.cT[c] = 0; w.cKx[c] = w.kx[i] * 0.5 + dx * kk; w.cKz[c] = w.kz[i] * 0.5 + dz * kk; }
  w.emit(T.KILL, x, z, ty, dx, dz, i);
  if (w.hyT > 0) return; // 大招期間的擊倒不回充
  w.souls++; w.soulsTotal++; if (w.quotaT) w.gauge = Math.min(units.gauge, w.gauge + 1); w.emit(T.SOUL, x, z, 0, 0, 0, 0);
}
function tierCount(w, t) { let n = 0; for (let i = 0; i < MA; i++) if (w.alive[i] && w.tier[i] === t && w.state[i] !== S.MERGE) n++; for (let m = 0; m < MM; m++) if (w.mAlive[m] && w.mTier[m] === t) n++; return n; }
// 各階名額；金階每放一次百鬼夜行多一席，後期軍團才會繼續長
export const quota = (w, t) => t === 4 ? Math.min(units.tiers.goldMax, Q[3] + w.hyN) : Q[t - 1];
const cand = new Int16Array(MA);
// 三隻同族同階開始合成
export function fuse(w, a, b, c, t, fam) {
  let s = -1; for (let m = 0; m < MM; m++) if (!w.mAlive[m]) { s = m; break; } if (s < 0) return false;
  w.mAlive[s] = 1; w.mTier[s] = t + 1; w.mFam[s] = fam; w.mA[s] = a; w.mB[s] = b; w.mC[s] = c; w.mT[s] = 0;
  w.mX[s] = (w.x[a] + w.x[b] + w.x[c]) / 3; w.mZ[s] = (w.z[a] + w.z[b] + w.z[c]) / 3;
  if (t === 3) { const dx = w.mX[s] - w.sx, dz = w.mZ[s] - w.sz, d = Math.hypot(dx, dz) || 1, m = 3.6 + 2.4 * Math.max(0, dz / d); if (d < m) { w.mX[s] = w.sx + dx / d * m; w.mZ[s] = w.sz + dz / d * m; } if (dz > 0 && Math.abs(w.mX[s] - w.sx) < 2.6) w.mX[s] = w.sx + (dx < 0 ? -2.6 : 2.6); /* 站在正前方時往旁邊讓，狐尾才不擋主角 */ w.supT = SUP_T; w.supX = w.mX[s]; w.supZ = w.mZ[s]; } // 4 階體型大，登場離召喚師遠一點才不會蓋住主角
  for (const i of [a, b, c]) { w.state[i] = S.MERGE; w.stT[i] = 0; w.y[i] = 0; }
  if (t === 3) { w.husT = 2.4; w.husX = w.mX[s]; w.husZ = w.mZ[s]; for (let k = 0; k < MZ; k++) if (w.zAlive[k] && w.zSrc[k] >= 0 && w.zSrc[k] !== BOSS && Math.hypot(w.zX[k] - w.husX, w.zZ[k] - w.husZ) < 5 + w.zR[k]) w.zAlive[k] = 0; } // 4 階登場：附近小怪的招被墨陣壓掉
  w.emit(T.MERGE, w.mX[s], w.mZ[s], t + 1, fam, s, 0); w.merges++;
  return true;
}
export function tryMerge(w) {
  if (w.alive[BOSS] && w.state[BOSS] === S.DIE) return false; // Boss 倒下時別搶戲
  if (w.sacN) return false; // 獻祭的連鎖炸完才合成，一次只演一件事
  for (let t = 1; t <= 3; t++) {
    if (tierCount(w, t + 1) >= quota(w, t + 1)) continue;
    let best = -1, bn = 2;
    for (let f = 0; f < 5; f++) { let n = 0; for (let i = 0; i < MA; i++) if (w.alive[i] && w.tier[i] === t && w.kind[i] === f && free(w, i)) n++; if (n > bn) { bn = n; best = f; } }
    if (best < 0) continue;
    // 選離召喚師最近的一隻，再找離牠最近的兩隻
    let a = -1, bd = 1e9; for (let i = 0; i < MA; i++) if (w.alive[i] && w.tier[i] === t && w.kind[i] === best && free(w, i)) { const d = (w.x[i] - w.sx) ** 2 + (w.z[i] - w.sz) ** 2; if (d < bd) { bd = d; a = i; } }
    let b = -1, c = -1; for (let k = 0; k < 2; k++) { let m = -1; bd = 1e9; for (let i = 0; i < MA; i++) if (i !== a && i !== b && w.alive[i] && w.tier[i] === t && w.kind[i] === best && free(w, i)) { const d = (w.x[i] - w.x[a]) ** 2 + (w.z[i] - w.z[a]) ** 2; if (d < bd) { bd = d; m = i; } } if (k === 0) b = m; else c = m; }
    if (c < 0) continue;
    return fuse(w, a, b, c, t, best);
  }
  return false;
}
const merging = w => { let n = 0; for (let m = 0; m < MM; m++) if (w.mAlive[m]) n++; return n; };
const free = (w, i) => (w.state[i] === S.FREE || w.state[i] === S.ATK) && w.charm[i] <= 0;
export function quotasFull(w) { return tierCount(w, 2) >= Q[1] && tierCount(w, 3) >= Q[2] && tierCount(w, 4) >= quota(w, 4); }
function pickFamily(w) {
  // 補位給目前總戰力最少的族，讓各族都有存在感
  let best = 0, bv = 1e9;
  for (let f = 0; f < 5; f++) { if (!w.famOwn[f]) continue; let p = 0; for (let i = 0; i < MA; i++) if (w.alive[i] && w.kind[i] === f) p += POW[w.tier[i] - 1]; for (let c = 0; c < MC; c++) if (w.cAlive[c] && w.cState[c] === 1 && w.cFam[c] === f) p += 1; p = p * (f === 4 ? 1.8 : 1) + w.rnd() * 3; if (p < bv) { bv = p; best = f; } }
  return best;
}

export function stepSouls(w) {
  if (w.nA >= MA && !w.fullT && !(w.alive[BOSS] && w.state[BOSS] === S.DIE)) { w.fullT = w.time; w.emit(T.FULL, w.sx, w.sz, 0, 0, 0, 0); }
  for (let c = 0; c < MC; c++) {
    if (!w.cAlive[c]) continue; w.cT[c] += DT;
    w.cX[c] += w.cKx[c] * DT; w.cZ[c] += w.cKz[c] * DT; w.cKx[c] *= 0.85; w.cKz[c] *= 0.85;
    if (w.cState[c] === 1) {
      w.cConv[c] += DT;
      if (w.cConv[c] >= CONV_T) {
        w.cAlive[c] = 0; w.pending--; if (w.nA < MA) { const i = spawnAlly(w, w.cFam[c], 1, w.cX[c], w.cZ[c]); w.yaw[i] = w.pyaw[i] = w.cYaw[c]; w.recruits++; w.emit(T.RISE, w.cX[c], w.cZ[c], w.cFam[c], 1, 0, i); }
      }
    } else if (w.cT[c] > 6) w.cAlive[c] = 0;
  }
  for (let m = 0; m < MM; m++) {
    if (!w.mAlive[m]) continue; w.mT[m] += DT; const u = Math.min(1, w.mT[m] / MERGE_T);
    for (let n = 0; n < 3; n++) { const i = n === 0 ? w.mA[m] : n === 1 ? w.mB[m] : w.mC[m], R = [0, 0, 1.1, 1.7, 2.9][w.mTier[m]] * (1 - (w.mTier[m] === 4 ? u ** 7 : u * u * u)), a = 0.35 + n * 2.094 + u * u * 1.2, tx = w.mX[m] + Math.sin(a) * R, tz = w.mZ[m] + Math.cos(a) * R; /* 三隻各站一方、面向圓心，最後一刻才絞進去：看得出是三合一 */ w.x[i] += (tx - w.x[i]) * 0.24; w.z[i] += (tz - w.z[i]) * 0.24; w.yaw[i] = Math.atan2(w.mX[m] - w.x[i], w.mZ[m] - w.z[i]); w.y[i] = u * u * 0.8; }
    if (w.mTier[m] === 4) for (let k = 0; k < MA; k++) if (w.alive[k] && w.state[k] !== S.MERGE && w.state[k] !== S.HY) { const dx = w.x[k] - w.mX[m], dz = w.z[k] - w.mZ[m], d = Math.hypot(dx, dz); if (d < 4 && d > 0.2) { const v = 34 * DT * (1 - d / 5); w.kx[k] += dx / d * v; w.kz[k] += dz / d * v; } } // 自己人也退到陣外，三隻才看得清楚
    if (w.mTier[m] === 4) for (let k = MA; k < BOSS; k++) if (w.alive[k]) { const dx = w.x[k] - w.mX[m], dz = w.z[k] - w.mZ[m], d = Math.hypot(dx, dz); if (d < 6 && d > 0.2) { const v = 40 * DT * (1 - d / 7); w.kx[k] += dx / d * v; w.kz[k] += dz / d * v; } } // 陣一展開就把敵人往外推，圈裡留白
    if (u >= 1) {
      w.mAlive[m] = 0; for (let n = 0; n < 3; n++) { const i = n === 0 ? w.mA[m] : n === 1 ? w.mB[m] : w.mC[m]; if (w.alive[i]) { w.alive[i] = 0; w.gen[i]++; w.nA--; } }
      const i = spawnAlly(w, w.mFam[m], w.mTier[m], w.mX[m], w.mZ[m]); w.yaw[i] = w.pyaw[i] = 0.5; w.emit(T.MERGED, w.mX[m], w.mZ[m], w.mTier[m], w.mFam[m], 0, i);
      if (w.mTier[m] === 4) for (let k = 0; k < MA; k++) if (w.alive[k] && k !== i) { const dx = w.x[k] - w.mX[m], dz = w.z[k] - w.mZ[m], d = Math.hypot(dx, dz); if (d < 3.2 && d > 0.2) { w.kx[k] += dx / d * 6; w.kz[k] += dz / d * 6; } } // 4 階登場，周圍讓開
      if (w.mTier[m] === 4) for (let k = MA; k < BOSS; k++) if (w.alive[k]) { const dx = w.x[k] - w.mX[m], dz = w.z[k] - w.mZ[m], d = Math.hypot(dx, dz); if (d < 5 && d > 0.2) { const v = 13 * (1 - d / 6); w.kx[k] += dx / d * v; w.kz[k] += dz / d * v; } } // 敵人被墨浪推出陣外
    }
  }
  if (w.phase === PH.CLEAR || w.hyT > 0) return;
  let guard = 0, fused = false;
  while (w.souls >= w.need() && guard++ < 3) {
    const n = w.nA + w.pending, line = MA - w.sacD; // 滿員線：平常 100，獻祭過就暫時降低，每合成一次升回一點
    if (n < line || (n < MA && fused)) {
      let best = -1, bd = 1e9;
      for (let c = 0; c < MC; c++) if (w.cAlive[c] && w.cState[c] === 0 && w.cT[c] > 0.25) { const d = (w.cX[c] - w.sx) ** 2 + (w.cZ[c] - w.sz) ** 2; if (d < bd) { bd = d; best = c; } }
      if (best < 0) break;
      w.souls -= w.need(); w.cState[best] = 1; w.cConv[best] = 0; w.cFam[best] = pickFamily(w); w.pending++;
      w.emit(T.BEAM, w.cX[best], w.cZ[best], w.cFam[best], best, 0, 0);
    } else if (w.souls < w.need() * (merging(w) * 2 + 1)) break; // 等合成落地，空出位置再補兵；魂夠多就同時合成好幾組
    else if (tryMerge(w)) { w.sacD = Math.max(0, w.sacD - units.sac.pay); break; }
    else if (n < MA) fused = true; // 沒有三隻同族可合成，就照常補兵
    else {
      if (!w.quotaT && w.time > 60 && quotasFull(w)) w.quotaT = w.time;
      if (quotasFull(w)) { if (w.quotaT === w.time) w.gauge = Math.min(units.gauge, w.gauge + w.souls); w.souls = Math.min(w.souls, w.need()); } // 名額滿過以後，每打倒一隻都直接進計量（見 killEnemy），合成和大招同時進行
      break;
    }
  }
}
