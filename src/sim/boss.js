// 三個 Boss
import { DT, MA, NU, BOSS, S, C, PH, T } from './const.js';
import enemies from '../../data/enemies.json';
import { turn } from './world.js';
import { zone } from './shots.js';
import { spawnEnemy, bossDown, bounds } from './waves.js';
import { hurt } from './combat.js';

const B = enemies.bosses, i = BOSS;
export function spawnBoss(w, k) {
  const d = B[k], b = bounds(w.stage); w.bossKind = k; w.bossOn = 1; w.bossStart = w.time; w.bossT = 1.5; w.bossCount = 0; w.bossSplit = 0; w.bossStun = 0; w.bellyN = 0;
  let dz = -Math.min(9, w.span * 0.55); if (w.sz + dz < -b.hl + 3) dz = -dz;
  w.alive[i] = 1; w.gen[i]++; w.kind[i] = k; w.tier[i] = 0; w.x[i] = w.px[i] = w.sx * 0.6; w.z[i] = w.pz[i] = w.sz + dz; w.y[i] = w.py[i] = 0; w.yaw[i] = w.pyaw[i] = dz < 0 ? 0 : Math.PI;
  w.r[i] = d.r; w.hp[i] = w.maxhp[i] = d.hp; w.state[i] = S.RISE; w.stT[i] = 0; w.replay(i, C.RISE); w.flash[i] = -9; w.born[i] = w.time; w.vx[i] = w.vz[i] = w.kx[i] = w.kz[i] = 0; w.hyHit[i] = 0; w.zAlive.fill(0);
  w.emit(T.BOSSIN, w.x[i], w.z[i], k, 0, 0, 0);
}
export function stepBoss(w) {
  if (!w.alive[i]) return;
  const d = B[w.bossKind], dt = DT; w.stT[i] += dt;
  if (w.state[i] === S.RISE) { if (w.stT[i] > 2) { w.state[i] = S.FREE; w.stT[i] = 0; } return; }
  if (w.state[i] === S.DIE) { w.zAlive.fill(0); { const Q = w.r[i] + 4.2; for (let k = 0; k < MA; k++) if (w.alive[k] && w.state[k] !== S.HY && w.state[k] !== S.MERGE) { const dx = w.x[k] - w.x[i], dz = w.z[k] - w.z[i], m = Math.hypot(dx, dz) || 1; if (m < Q) { const f = 3 + (1 - m / Q) * 10, g = Math.min(0.15, Q - m); w.x[k] += dx / m * g; w.z[k] += dz / m * g; w.kx[k] = dx / m * f; w.kz[k] = dz / m * f; } } } /* 自己人退開，把位置讓給倒下的那一具 */ const R = (w.stT[i] - 0.5) * 17; if (R > 0) for (let k = MA; k < BOSS; k++) if (w.alive[k] && w.state[k] !== S.GONE) { const dx = w.x[k] - w.x[i], dz = w.z[k] - w.z[i], m = Math.hypot(dx, dz) || 1; if (m < R) hurt(w, k, 1, dx / m, dz / m, 5, 4, 1); } /* 身體砸地的那一圈往外掃，小怪跟著倒 */ if (w.stT[i] > 2.6) { w.alive[i] = 0; w.gen[i]++; bossDown(w); } return; }
  if (w.hp[i] <= 0) {
    w.hp[i] = 0; w.state[i] = S.DIE; w.stT[i] = 0; w.replay(i, C.DIE); if (w.bellyN) spit(w); w.zAlive.fill(0); w.emit(T.BOSSDIE, w.x[i], w.z[i], w.bossKind, 0, 0, 0);
    for (let k = MA; k < BOSS; k++) if (w.alive[k]) { w.hp[k] = Math.min(w.hp[k], 0.01); } return;
  }
  if (w.bossStun > 0) { w.bossStun -= dt; w.setClip(i, C.HIT); return; }
  const dx = w.sx - w.x[i], dz = w.sz - w.z[i], dist = Math.hypot(dx, dz) || 1, want = Math.atan2(dx, dz);
  if (w.bossKind === 1) { // 分裂：每掉 1/splits 血就灑出一群
    const n = Math.floor((1 - w.hp[i] / w.maxhp[i]) * d.splits);
    if (n > w.bossSplit) { w.bossSplit = n; w.emit(T.SPLIT, w.x[i], w.z[i], n, 0, 0, 0); for (let k = 0; k < d.brood; k++) { const a = k / d.brood * 6.283 + w.rnd(); const e = spawnEnemy(w, w.rnd() < 0.85 ? 0 : 3, w.x[i] + Math.cos(a) * 1.6, w.z[i] + Math.sin(a) * 1.6, 0); if (e >= 0) { w.kx[e] = Math.cos(a) * 9; w.kz[e] = Math.sin(a) * 9; } } }
  }
  if (w.bellyN > 0) { // 吞魂者消化中
    w.bossHold += dt;
    if (w.belly <= 0) { spit(w); w.bossStun = 3.2; w.replay(i, C.HIT); w.emit(T.SPIT, w.x[i], w.z[i], 1, 0, 0, 0); return; }
    if (w.bossHold > d.digest) { for (let k = 0; k < MA; k++) if (w.alive[k] && w.state[k] === S.GONE) { w.alive[k] = 0; w.gen[k]++; w.nA--; w.lost++; } w.bellyN = 0; w.hp[i] = Math.min(w.maxhp[i], w.hp[i] + w.maxhp[i] * 0.05); w.emit(T.SPIT, w.x[i], w.z[i], 0, 0, 0, 0); }
  }
  if (w.state[i] === S.SPECIAL) { // 動作中
    if (w.bossKind === 1 && w.bossHold === 1 && w.stT[i] > 0.95) { w.x[i] += Math.sin(w.yaw[i]) * 15 * dt; w.z[i] += Math.cos(w.yaw[i]) * 15 * dt; }
    if (w.bossKind === 2 && w.bossT === -1) { if (w.stT[i] > 1.0) inhale(w, d); }
    if (w.stT[i] >= w.lk[i]) { w.state[i] = S.FREE; w.stT[i] = 0; w.bossT = d.cd * (w.hp[i] < w.maxhp[i] * 0.5 ? 0.7 : 1); }
    return;
  }
  w.yaw[i] = turn(w.yaw[i], want, 0.05); w.bossT -= dt;
  if (w.bossT <= 0 && w.hyT <= 0) { act(w, d, dist, want); return; }
  const near = w.bossKind === 0 ? 4.2 : 3.4; let sp = dist > near ? d.speed : 0;
  if (w.hyT > 0) sp = 0;
  w.vx[i] += (dx / dist * sp - w.vx[i]) * 0.1; w.vz[i] += (dz / dist * sp - w.vz[i]) * 0.1; w.x[i] += w.vx[i] * dt; w.z[i] += w.vz[i] * dt; w.setClip(i, sp > 0 ? C.WALK : C.IDLE);
}
function act(w, d, dist, want) {
  const n = w.bossCount++, dm = d.atk * w.dgrowth(); w.state[i] = S.SPECIAL; w.stT[i] = 0; w.yaw[i] = want; w.vx[i] = w.vz[i] = 0; w.bossHold = w.bellyN > 0 ? w.bossHold : 0;
  if (w.bossKind === 0) {
    const reach = Math.min(dist, 5.4), x = w.x[i] + Math.sin(want) * reach, z = w.z[i] + Math.cos(want) * reach; w.lk[i] = 2.0; w.replay(i, C.ATK); w.emit(T.SLAM, x, z, n, 0, 0, 0);
    zone(w, 1, x, z, 3.9, 1.35, dm * 2.2, BOSS);
    if (n % 3 === 2) { w.lk[i] = 2.5; for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283 + want; zone(w, 1, w.x[i] + Math.sin(a) * 7.2, w.z[i] + Math.cos(a) * 7.2, 2.3, 1.9, dm * 1.4, BOSS); } }
  } else if (w.bossKind === 1) {
    if (n % 2 === 0) { w.bossHold = 1; w.lk[i] = 1.6; w.replay(i, C.ATK); zone(w, 3, w.x[i], w.z[i], 1.7, 0.95, dm * 1.5, BOSS, want, 11); }
    else { w.bossHold = 2; w.lk[i] = 1.5; w.replay(i, C.ATK); for (let k = 0; k < 7; k++) { const a = w.rnd() * 6.283, r = k ? 2 + w.rnd() * (w.armyR + 2) : 0; zone(w, 5, w.sx + Math.cos(a) * r, w.sz + Math.sin(a) * r, 1.4, 1.1 + k * 0.09, dm * 1.2, BOSS); } }
  } else if (n % 3 === 0 && w.bellyN <= 0 && w.nA > 20) { w.bossT = -1; w.lk[i] = 2.6; w.replay(i, C.ATK); zone(w, 4, w.x[i], w.z[i], 8.5, 2.4, 0, BOSS, want, 8.5); }
  else { w.bossT = 0; w.lk[i] = 1.9; w.replay(i, C.ATK); for (let k = 0; k < 4; k++) { const a = want + (k - 1.5) * 0.55, r = 4 + (k % 2) * 3; zone(w, 1, w.x[i] + Math.sin(a) * r, w.z[i] + Math.cos(a) * r, 2.4, 1.2 + k * 0.12, dm * 1.5, BOSS); } }
}
function inhale(w, d) {
  const fx = Math.sin(w.yaw[i]), fz = Math.cos(w.yaw[i]);
  for (let k = 0; k < MA; k++) {
    if (!w.alive[k] || w.tier[k] > 2 || w.state[k] === S.GONE || w.state[k] === S.MERGE || w.state[k] === S.RISE) continue;
    const dx = w.x[k] - w.x[i], dz = w.z[k] - w.z[i], r = Math.hypot(dx, dz); if (r > 8.5 || (dx * fx + dz * fz) < r * 0.62) continue;
    w.kx[k] -= dx / r * 1.9; w.kz[k] -= dz / r * 1.9;
    if (r < d.r + 0.9 && w.bellyN < d.gulp) { if (!w.bellyN) { w.belly = w.bellyMax = w.maxhp[i] * d.belly; w.bossHold = 0; } w.bellyN++; w.state[k] = S.GONE; w.emit(T.GULP, w.x[k], w.z[k], w.kind[k], w.tier[k], 0, k); }
  }
}
function spit(w) {
  let n = 0; for (let k = 0; k < MA; k++) if (w.alive[k] && w.state[k] === S.GONE) { const a = n++ * 2.4; w.state[k] = S.FREE; w.x[k] = w.px[k] = w.x[i] + Math.cos(a) * 2; w.z[k] = w.pz[k] = w.z[i] + Math.sin(a) * 2; w.kx[k] = Math.cos(a) * 10; w.kz[k] = Math.sin(a) * 10; }
  w.bellyN = 0; w.belly = 0;
}
