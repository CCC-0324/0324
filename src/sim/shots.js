// 飛行物與警示區
import { DT, MA, BOSS, MP, MZ, S, T, E } from './const.js';
import { hurt, areaHurt, areaHurtAllies } from './combat.js';
import enemies from '../../data/enemies.json';
const ZD = enemies.zoneSummonerDmg; // 警示區打到召喚師的傷害，依類型

export function shoot(w, type, team, tier, x, z, y, tgt, dmg, spl, ang, speed = 11) {
  for (let i = 0; i < MP; i++) if (!w.pAlive[i]) {
    w.pAlive[i] = 1; w.pType[i] = type; w.pTeam[i] = team; w.pTier[i] = tier;
    w.pX[i] = w.ppX[i] = x; w.pZ[i] = w.ppZ[i] = z; w.pY[i] = w.ppY[i] = y;
    w.pTgt[i] = tgt; w.pGen[i] = tgt >= 0 ? w.gen[tgt] : 0;
    w.pVx[i] = Math.sin(ang) * speed; w.pVz[i] = Math.cos(ang) * speed; w.pDmg[i] = dmg; w.pSpl[i] = spl; w.pLife[i] = 2.2; w.pAge[i] = 0;
    w.emit(T.SHOT, x, z, y, type, tier, i);
    return i;
  }
  return -1;
}

export function stepProjectiles(w) {
  for (let i = 0; i < MP; i++) {
    if (!w.pAlive[i]) continue;
    w.pLife[i] -= DT; w.pAge[i] += DT;
    let t = w.pTgt[i]; const sp = Math.hypot(w.pVx[i], w.pVz[i]) + 6 * DT;
    if (t >= 0 && (!w.alive[t] || w.gen[t] !== w.pGen[i])) { t = w.pTgt[i] = -1; w.pLife[i] = Math.min(w.pLife[i], 0.35); }
    if (t >= 0) {
      const dx = w.x[t] - w.pX[i], dz = w.z[t] - w.pZ[i], d = Math.hypot(dx, dz) || 1;
      const k = Math.min(1, 0.1 + w.pAge[i] * 0.55);
      let vx = w.pVx[i] / sp * (1 - k) + dx / d * k, vz = w.pVz[i] / sp * (1 - k) + dz / d * k; const m = Math.hypot(vx, vz) || 1;
      w.pVx[i] = vx / m * sp; w.pVz[i] = vz / m * sp;
      const ty = t === BOSS ? 1.8 : 0.45; w.pY[i] += (ty - w.pY[i]) * 0.14;
      if (d < w.r[t] + sp * DT * 0.8) {
        w.pX[i] = w.x[t]; w.pZ[i] = w.z[t];
        w.emit(T.BOOM, w.pX[i], w.pZ[i], w.pSpl[i], w.pType[i], w.pTier[i], w.pY[i]);
        hurt(w, t, w.pDmg[i], w.pVx[i] / sp, w.pVz[i] / sp, 0.5 + w.pTier[i] * 0.4, w.pTier[i], 1);
        if (w.pSpl[i] > 0.3) areaHurt(w, w.pX[i], w.pZ[i], w.pSpl[i], w.pDmg[i] * 0.55, 0.6, w.pTier[i], t);
        w.pAlive[i] = 0; continue;
      }
    }
    w.pX[i] += w.pVx[i] * DT; w.pZ[i] += w.pVz[i] * DT;
    if (w.pLife[i] <= 0) { w.pAlive[i] = 0; w.emit(T.BOOM, w.pX[i], w.pZ[i], 0, w.pType[i], w.pTier[i], w.pY[i]); }
  }
}

// type: 0 術士符陣 1 Boss 砸地 2 自爆 3 直線衝撞 4 吸入扇形 5 根刺
export function zone(w, type, x, z, r, dur, dmg, src, yaw = 0, len = 0) {
  if (w.husT > 0 && src >= 0 && src !== BOSS && Math.hypot(x - w.husX, z - w.husZ) < 5 + r) return -1; // 4 階登場的陣裡，小怪放不出招
  if (w.bossOn && w.state[BOSS] === S.RISE && src !== BOSS) return -1; // 頭目登場的兩秒，小怪不搶戲
  for (let i = 0; i < MZ; i++) if (!w.zAlive[i]) {
    w.zAlive[i] = 1; w.zType[i] = type; w.zX[i] = x; w.zZ[i] = z; w.zR[i] = r; w.zT[i] = 0; w.zDur[i] = dur; w.zDmg[i] = dmg; w.zSrc[i] = src; w.zGen[i] = src >= 0 ? w.gen[src] : 0; w.zYaw[i] = yaw; w.zLen[i] = len;
    w.emit(T.WARN, x, z, r, dur, type, i); return i;
  }
  return -1;
}

export function stepZones(w) {
  if (w.husT > 0) w.husT -= DT;
  for (let i = 0; i < MZ; i++) {
    if (!w.zAlive[i]) continue;
    w.zT[i] += DT; const s = w.zSrc[i], ty = w.zType[i], ok = s < 0 || (w.alive[s] && w.gen[s] === w.zGen[i]);
    if (ty === 2) { // 自爆圈跟著本體走
      if (ok) { w.zX[i] = w.x[s]; w.zZ[i] = w.z[s]; }
    } else if (!ok && s !== BOSS) { w.zAlive[i] = 0; continue; }
    if (w.zT[i] < w.zDur[i]) continue;
    w.zAlive[i] = 0; const x = w.zX[i], z = w.zZ[i], r = w.zR[i], d = w.zDmg[i];
    w.emit(T.ZONE, x, z, r, ty, w.zYaw[i], w.zLen[i]);
    if (ty === 3) { lineHurt(w, x, z, w.zYaw[i], w.zLen[i], r, d); continue; }
    if (ty === 4) continue;
    areaHurtAllies(w, x, z, r, d, ty === 1 ? 3.2 : 1.8);
    const ds = Math.hypot(w.sx - x, w.sz - z);
    if (ds < r) w.hurtSummoner(ZD[ty], x, z);
    if (ty === 2) areaHurt(w, x, z, r * 1.15, d * 3.2 * (w.growth() / w.dgrowth()), 4, 3, -1);
  }
}
function lineHurt(w, x, z, yaw, len, r, d) {
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  for (let a = 0; a < MA; a++) {
    if (!w.alive[a]) continue;
    const dx = w.x[a] - x, dz = w.z[a] - z, u = dx * fx + dz * fz, v = Math.abs(dx * fz - dz * fx);
    if (u > 0 && u < len && v < r + w.r[a]) hurt(w, a, d, fx, fz, 3, 0, 0);
  }
  const dx = w.sx - x, dz = w.sz - z, u = dx * fx + dz * fz, v = Math.abs(dx * fz - dz * fx);
  if (u > 0 && u < len && v < r + 0.3) w.hurtSummoner(ZD[3], x, z);
}
