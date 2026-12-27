// 空間格、群聚、索敵、攻擊
import { DT, MA, NU, BOSS, S, C, F, E, PH, T, RISE_T, CHARGE_T } from './const.js';
import units from '../../data/units.json';
import enemies from '../../data/enemies.json';
import { turn } from './world.js';
import { shoot, zone } from './shots.js';
import { killEnemy, killAlly } from './souls.js';
import { bounds } from './waves.js';

const FAM = units.families, POW = units.tiers.power, ET = enemies.types;
const CS = 2.7, GW = 26, GH = 40, OX = -GW * CS / 2, OZ = -GH * CS / 2;
const start = new Int32Array(GW * GH + 1), items = new Int16Array(NU), cellOf = new Int32Array(NU);
const cx = x => { const c = ((x - OX) / CS) | 0; return c < 0 ? 0 : c >= GW ? GW - 1 : c; };
const cz = z => { const c = ((z - OZ) / CS) | 0; return c < 0 ? 0 : c >= GH ? GH - 1 : c; };

export function buildGrid(w) {
  start.fill(0);
  for (let i = 0; i < NU; i++) if (w.alive[i]) { const c = cz(w.z[i]) * GW + cx(w.x[i]); cellOf[i] = c; start[c + 1]++; }
  for (let c = 0; c < GW * GH; c++) start[c + 1] += start[c];
  for (let i = NU - 1; i >= 0; i--) if (w.alive[i]) items[--start[cellOf[i] + 1]] = i;
  // start[c+1] 已經退回到格子起點，往前搬一格
  for (let c = 0; c < GW * GH; c++) start[c] = start[c + 1];
  start[GW * GH] = w.nA + w.nE + (w.alive[BOSS] ? 1 : 0);
}
const solid = (w, i) => w.alive[i] && w.state[i] !== S.GONE && w.state[i] !== S.MERGE;

// 找最近的敵方；mode 0: 召喚物找敵人, 1: 敵人找召喚物
function nearest(w, x, z, R, mode, lx, lz, leash) {
  const x0 = cx(x - R), x1 = cx(x + R), z0 = cz(z - R), z1 = cz(z + R); let best = -1, bd = R * R;
  for (let gz = z0; gz <= z1; gz++) for (let gx = x0; gx <= x1; gx++) {
    const c = gz * GW + gx;
    for (let k = start[c]; k < start[c + 1]; k++) {
      const j = items[k]; if (!w.alive[j] || (mode === 0 ? j < MA : j >= MA)) continue;
      const st = w.state[j]; if (st === S.GONE || st === S.MERGE || st === S.HY) continue;
      const dx = w.x[j] - x, dz = w.z[j] - z; let d = Math.max(0, Math.hypot(dx, dz) - w.r[j]); d *= d;
      if (mode === 0) {
        const ddx = w.x[j] - lx, ddz = w.z[j] - lz; if (ddx * ddx + ddz * ddz > leash * leash) continue;
        const t = w.kind[j]; if (j !== BOSS) { if (t === E.ASSASSIN) d *= 0.35; else if (t === E.EXORCIST) d *= 0.4; else if (t === E.CASTER) d *= 0.8; else if (t === E.BOMBER) d *= 0.7; }
      } else { if (w.charm[j] > 0) continue; if (w.kind[j] === F.LION) d *= 0.3; if (w.kind[j] === F.CROW) d *= 2.2; }
      if (d < bd) { bd = d; best = j; }
    }
  }
  return best;
}
export const nearestAlly = (w, x, z, R) => nearest(w, x, z, R, 1, 0, 0, 0);
export const nearestFoe = (w, x, z, R) => nearest(w, x, z, R, 0, x, z, 99);

export function dmgOf(w, i) {
  const f = w.kind[i];
  return POW[w.tier[i] - 1] * FAM[f].atk * (w.dmgAll + w.famDmg[f]) * (w.chargeT > 0 ? 1.62 * w.chargeUp : 1);
}

// 傷害。(dx,dz) 是受力方向，kb 擊退
export function hurt(w, i, dmg, dx, dz, kb, tier, fly) {
  if (!w.alive[i] || w.state[i] === S.GONE) return;
  if (i >= MA) {
    if (i !== BOSS && w.kind[i] === E.SHIELD && w.brk[i] <= 0 && !fly) {
      const fx = Math.sin(w.yaw[i]), fz = Math.cos(w.yaw[i]);
      if (w.chargeT > 0) { w.brk[i] = 5; w.state[i] = S.STUN; w.stT[i] = 0; w.setClip(i, C.HIT); kb += 4; w.emit(T.SHIELDBREAK, w.x[i], w.z[i], dx, dz, 0, i); }
      else if (fx * dx + fz * dz < -0.25) { dmg *= 1 - ET[E.SHIELD].block; kb *= 0.3; w.emit(T.BLOCK, w.x[i], w.z[i], dx, dz, 0, i); }
    }
    if (i === BOSS && w.bossStun > 0) dmg *= 1.5;
    if (i === BOSS && w.phaseT < 2) dmg *= 0.1;
    w.hp[i] -= dmg; w.dmgDealt += dmg;
    if (i === BOSS && w.bellyN > 0) w.belly -= dmg;
    const m = i === BOSS ? 0 : kb * (w.kind[i] === E.SHIELD ? 0.5 : 1);
    w.kx[i] += dx * m; w.kz[i] += dz * m;
    w.emit(T.HIT, w.x[i], w.z[i], dmg, tier, dx, i); w.flash[i] = w.time;
    if (w.hp[i] <= 0 && i !== BOSS) killEnemy(w, i, dx, dz);
    else if (kb > 2.5 && i !== BOSS && w.state[i] === S.FREE) { w.state[i] = S.STUN; w.stT[i] = 0; w.replay(i, C.HIT); }
  } else {
    if (w.state[i] === S.RISE || w.state[i] === S.MERGE || w.hyT > 0 || w.phase === PH.CLEAR || w.stress) return; // 正在合成的打不到：敵人可能在合成前就鎖定牠了
    w.hp[i] -= dmg; w.flash[i] = w.time; w.kx[i] += dx * kb * 0.6; w.kz[i] += dz * kb * 0.6;
    w.emit(T.HIT, w.x[i], w.z[i], dmg, 0, dx, i);
    if (w.hp[i] <= 0) killAlly(w, i);
  }
}
export function areaHurt(w, x, z, R, dmg, kb, tier, skip) {
  const x0 = cx(x - R - 1), x1 = cx(x + R + 1), z0 = cz(z - R - 1), z1 = cz(z + R + 1); let n = 0;
  for (let gz = z0; gz <= z1; gz++) for (let gx = x0; gx <= x1; gx++) {
    const c = gz * GW + gx;
    for (let k = start[c]; k < start[c + 1]; k++) {
      const j = items[k]; if (j < MA || j === skip || !w.alive[j] || j === BOSS) continue;
      const dx = w.x[j] - x, dz = w.z[j] - z, d = Math.hypot(dx, dz); if (d > R + w.r[j]) continue;
      hurt(w, j, dmg, d > 0.01 ? dx / d : 0, d > 0.01 ? dz / d : 1, kb, tier, 0); n++;
    }
  }
  if (skip !== BOSS && w.alive[BOSS] && Math.hypot(w.x[BOSS] - x, w.z[BOSS] - z) < R + w.r[BOSS]) { hurt(w, BOSS, dmg, 0, 0, 0, tier, 0); n++; }
  return n;
}
export function areaHurtAllies(w, x, z, R, dmg, kb) {
  for (let j = 0; j < MA; j++) {
    if (!w.alive[j]) continue; const dx = w.x[j] - x, dz = w.z[j] - z, d = Math.hypot(dx, dz); if (d > R + w.r[j]) continue;
    hurt(w, j, dmg * (w.kind[j] === F.CROW ? 0.4 : 1), d > 0.01 ? dx / d : 0, d > 0.01 ? dz / d : 1, kb, 0, 0);
  }
}
// 直線穿刺（夜鴉、鴉群）
export function lineHurtFoes(w, x, z, fx, fz, len, rad, dmg, tier) {
  for (let j = MA; j < NU; j++) {
    if (!w.alive[j]) continue; const dx = w.x[j] - x, dz = w.z[j] - z, u = dx * fx + dz * fz, v = Math.abs(dx * fz - dz * fx);
    if (u > -0.3 && u < len + w.r[j] && v < rad + w.r[j]) hurt(w, j, dmg, fx, fz, 0.8, tier, 1);
  }
}

const order = new Int16Array(MA), key = new Float32Array(MA);
const CORNER = [0.70, 2.44, -0.62, -2.52, 0.04, 3.10, -1.57, 1.57]; // 右前、左前、右後、左後，第五隻起守右、左、後、前（畫面座標，z 往下）
function reslot(w) {
  // 護衛圈：石獅和高階在外圈，遠程和輔助靠內；黃金角排列，半徑依累積面積推
  let n = 0;
  for (let i = 0; i < MA; i++) if (w.alive[i]) {
    const f = w.kind[i], t = w.tier[i];
    key[i] = (f === F.LION ? 3 : f === F.LANTERN ? 2 : f === F.CROW ? 1.4 : f === F.FOX ? 1 : 0.6) + (t === 4 ? 2.4 : t === 3 ? 1.7 : t === 2 ? 0.2 : 0) + (i % 7) * 0.11;
    let k = n++; while (k > 0 && key[order[k - 1]] > key[i]) { order[k] = order[k - 1]; k--; } order[k] = i;
  }
  let area = 8.6, g4 = 0; // 召喚師身邊留空
  for (let k = 0; k < n; k++) {
    const i = order[k], a = w.r[i] * w.r[i] * 3.1416 / 0.62, rad = Math.max(w.tier[i] > 2 ? (w.kind[i] === F.FOX ? 2.5 : 1.7) + w.r[i] : 0, Math.sqrt((area + a * 0.5) / 3.1416)); area += a; w.rank[i] = k; // 大型不貼著召喚師站，免得把玩家蓋住
    const ang = w.tier[i] === 4 ? CORNER[g4++ & 7] : k * 2.399963; /* 四隻金階各守一角：不擠在同一邊，召喚師永遠在四團金光中間 */ w.slotx[i] = Math.cos(ang) * rad; w.slotz[i] = Math.sin(ang) * rad;
  }
}

// 過關的行列：左右各三路，召喚師提燈走在中間；同族同階排在一起，左右對稱，像一條夜行的隊伍。大的走最外側
function march(w) {
  let n = 0, m = 0;
  for (let i = 0; i < MA; i++) if (w.alive[i]) { key[i] = (w.tier[i] > 2 ? 0 : 1e4) + ((w.kind[i] * 2 + 3) % 5) * 1000 + w.tier[i] * 200 + i * 0.1; let k = n++; while (k > 0 && key[order[k - 1]] > key[i]) { order[k] = order[k - 1]; k--; } order[k] = i; if (w.tier[i] > 2) m++; }
  const s = n - m, rows = Math.ceil(s / 6), gap = 1.2, top = -(rows - 1) * gap * 0.5, big = Math.ceil(m / 2);
  for (let k = 0; k < n; k++) {
    const i = order[k]; w.rank[i] = k;
    if (k < m) { const r = k >> 1; w.slotx[i] = (k & 1 ? 1 : -1) * 5.9; w.slotz[i] = big > 1 ? top + (rows - 1) * gap * (r + 0.5) / big : 0; }
    else { const q = k - m, f = q % 6; w.slotx[i] = (f & 1 ? 1 : -1) * (2.5 + (f >> 1) * 1.05); w.slotz[i] = top + ((q / 6) | 0) * gap; }
  }
}

// 衝鋒的箭頭隊形：大的在尖端，往後一排比一排寬，召喚師四周留一個身位；(ux, uz) 是衝鋒方向
const WT = 1.42, WC = 0.86; // 尖端與最寬處，以軍團半徑為單位
function wedge(w, ux, uz) {
  const A = w.armyR; let n = 0;
  for (let i = 0; i < MA; i++) if (w.alive[i]) { key[i] = -Math.round(w.r[i] * 5) * 100 - (w.x[i] - w.sx) * ux - (w.z[i] - w.sz) * uz; let k = n++; /* 同級的照目前前後順序分，少繞路 */ while (k > 0 && key[order[k - 1]] > key[i]) { order[k] = order[k - 1]; k--; } order[k] = i; }
  let k = 0, f = A * WT;
  while (k < n) {
    const r0 = w.r[order[k]], big = w.tier[order[k]] > 2, sp = big ? 1.42 : 1.1, rk = big ? 1.26 : 1.04, hw = Math.min(A * WC, 0.4 + (big ? 1.0 : 0.72) * (A * WT - f + r0)); /* 高大的前鋒左右、前後都拉開：斜俯視時才不會疊成一根柱子 */ f -= r0 * rk;
    let m = 0, wide = 0; while (k + m < n && (m === 0 || (big === w.tier[order[k + m]] > 2 && wide + w.r[order[k + m]] * 2 * sp <= hw * 2))) { wide += w.r[order[k + m]] * 2 * sp; m++; }
    for (let a = k + 1; a < k + m; a++) { const i = order[a], l = (w.x[i] - w.sx) * -uz + (w.z[i] - w.sz) * ux; let b = a; while (b > k && (w.x[order[b - 1]] - w.sx) * -uz + (w.z[order[b - 1]] - w.sz) * ux > l) { order[b] = order[b - 1]; b--; } order[b] = i; } // 同一排照目前左右順序站，不互相穿過
    let l = -wide / 2;
    for (let a = k; a < k + m; a++) {
      const i = order[a], r = w.r[i]; l += r * sp; let x = f * ux - l * uz, z = f * uz + l * ux; l += r * sp;
      const d = Math.hypot(x, z) || 0.01, need = 2.0 + r + 0.8 * Math.max(0, z / d) - d; if (need > 0) { const s = l - r * sp < 0 ? -1 : 1; x += -uz * s * need * 1.2; z += ux * s * need * 1.2; }
      w.slotx[i] = x; w.slotz[i] = z; w.rank[i] = a;
    }
    k += m; f -= r0 * rk;
  }
}

export function stepAllies(w) {
  const mv = w.moving, tight = !mv && w.idleT > 0.25, rush = w.chargeT > 0;
  const um = Math.hypot(w.mdx, w.mdz), ux = um > 0.1 ? w.mdx / um : w.cdx, uz = um > 0.1 ? w.mdz / um : w.cdz, fwd = rush && !w.bossOn ? 6 : 0; // 衝鋒：全軍往移動方向壓過去，先找前面的敵人，不各自散開。Boss 戰照舊貼著打：玩家多半在繞圈閃躲，整隊跟著衝會丟下 Boss（40 局勝率掉到 35%）
  const lead = mv ? (fwd ? 0.9 : rush ? 3.4 : 1.7) : 0, comp = tight ? 0.9 : 1.06;
  const ccx = w.sx + w.mdx * lead, ccz = w.sz + w.mdz * lead;
  const leash = w.armyR + (fwd ? 4.5 : rush ? 9 : tight ? 2.8 : 5.0);
  if (fwd ? w.stepN % 6 === 1 || w.chargeT > CHARGE_T - DT * 1.5 : w.stepN % 15 === 1) fwd ? wedge(w, ux, uz) : w.phase === PH.CLEAR ? march(w) : reslot(w);
  const ph = w.stepN % 6;
  for (let i = 0; i < MA; i++) {
    if (!w.alive[i]) continue;
    const f = w.kind[i], fd = FAM[f], t = w.tier[i], st = w.state[i], sz = w.r[i];
    w.stT[i] += DT; if (w.haste[i] > 0) w.haste[i] -= DT; if (w.lk[i] > 0) w.lk[i] -= DT;
    w.hp[i] = Math.min(w.maxhp[i], w.hp[i] + w.maxhp[i] * units.regen * DT);
    if (st === S.HY || st === S.GONE || st === S.MERGE || st === S.SAC) continue;
    if (st === S.RISE) { if (w.stT[i] >= (w.tier[i] === 4 ? RISE_T + 0.55 : RISE_T)) { w.state[i] = S.FREE; w.stT[i] = 0; } else continue; }
    if (st === S.ROOT) { w.setClip(i, C.HIT); if (w.stT[i] > 2.6) w.state[i] = S.FREE; integrate(w, i, 0, 0, 0.3); continue; }
    const charmed = w.charm[i] > 0;
    if (charmed) { w.charm[i] -= DT; if (w.charm[i] <= 0) { w.charm[i] = 0; w.emit(T.UNCHARM, w.x[i], w.z[i], 0, 0, 0, i); } }
    const rate = w.rateAll * w.famRate[f] * (w.haste[i] > 0 ? 1.45 : 1);
    w.cd[i] -= DT * rate; if (t === 4) w.sig[i] -= DT * rate;
    // 索敵
    if (i % 6 === ph) {
      let j;
      if (charmed) { j = -1; let bd = 30; for (let k = 0; k < MA; k++) if (k !== i && w.alive[k] && w.charm[k] <= 0) { const d = (w.x[k] - w.x[i]) ** 2 + (w.z[k] - w.z[i]) ** 2; if (d < bd) { bd = d; j = k; } } }
      else j = nearest(w, w.x[i] + ux * fwd * 0.4, w.z[i] + uz * fwd * 0.4, fd.aggro + sz + fwd * 0.4, 0, w.sx + ux * fwd, w.sz + uz * fwd, leash + (f === F.FOX || f === F.CROW ? 3 : 0));
      if (fwd && j < 0 && !charmed) j = nearest(w, w.x[i], w.z[i], fd.aggro + sz, 0, w.sx, w.sz, w.armyR + 9); // 前面沒有敵人才找身邊的，不空跑
      w.target[i] = j; if (j >= 0) w.tgen[i] = w.gen[j];
    }
    if (t < 4 && !charmed && st !== S.DIVE && f !== F.CROW) { const dx = w.x[i] - w.sx, dz = w.z[i] - w.sz, d = Math.hypot(dx, dz) || 1, g = 2.05 + 0.75 * Math.max(0, dz / d) + sz + (w.tier[i] > 2 && w.kind[i] === F.FOX ? 0.9 : 0) - d; if (g > 0) { const q = Math.min(g, 0.09); w.x[i] += dx / d * q; w.z[i] += dz / d * q; if (fwd && dx * ux + dz * uz < 0.5 && w.slotx[i] * ux + w.slotz[i] * uz > 0) { const s = dz * ux - dx * uz < 0 ? -0.10 : 0.10; w.x[i] -= uz * s; w.z[i] += ux * s; } /* 衝鋒：後面的從主角旁邊繞上去 */ } } // 不貼到召喚師身上
    let j = w.target[i]; if (j >= 0 && (!w.alive[j] || w.gen[j] !== w.tgen[i] || w.state[j] === S.GONE)) j = w.target[i] = -1;

    if (st === S.DIVE) { // 夜鴉俯衝：0.42 秒穿過目標
      const u = w.stT[i] / 0.42; w.x[i] += w.ax[i] * DT; w.z[i] += w.az[i] * DT;
      const base = 1.5 + sz * 0.8; w.y[i] = base * (1 - Math.sin(Math.min(1, u) * 3.1416) * 0.86);
      if (u >= 1) { w.state[i] = S.FREE; w.stT[i] = 0; w.setClip(i, C.WALK); }
      continue;
    }
    if (st === S.ATK) {
      // 預備 0.1 → 出手 → 收勢 0.2
      if (!w.struck[i] && w.stT[i] >= 0.1) { w.struck[i] = 1; strike(w, i, j, f, t, sz, charmed); }
      if (j >= 0) w.yaw[i] = turn(w.yaw[i], Math.atan2(w.x[j] - w.x[i], w.z[j] - w.z[i]), 0.4);
      if (w.state[i] === S.ATK) { if (w.stT[i] >= 0.36) { w.state[i] = S.FREE; w.stT[i] = 0; } integrate(w, i, fwd ? w.svx : 0, fwd ? w.svz : 0, 0.35); /* 衝鋒中邊衝邊打，不停下來掉隊 */ }
      continue;
    }
    // 位置
    const tx = ccx + w.slotx[i] * comp, tz = ccz + w.slotz[i] * comp;
    let gx, gz, sp = fwd ? Math.max(fd.speed * 1.55, 8.4) : fd.speed * (rush ? 1.55 : 1), arr = 1;
    if (j >= 0) {
      const dx = w.x[j] - w.x[i], dz = w.z[j] - w.z[i], d = Math.hypot(dx, dz) || 1, reach = fd.range + sz + w.r[j];
      if (t === 4 && w.sig[i] <= 0 && !charmed && d < reach + 2.5) { signature(w, i, j, f, sz); w.sig[i] = fd.sigCd; w.cd[i] = 0.5; w.state[i] = S.ATK; w.struck[i] = 1; w.stT[i] = 0; w.replay(i, C.ATK); continue; }
      let rx = 0, rz = 0; const ring = j === BOSS && !charmed && (f === F.LION || f === F.LANTERN); // 圍頭目：每隻認一個角度，沿著面向召喚師的那半圈散開，不全擠在正前方疊成一團
      if (ring) { const an = Math.atan2(w.sx - w.x[j], w.sz - w.z[j]) + ((i * 0.618034) % 1 - 0.5) * 3.7, R = w.r[j] + sz + fd.range * 0.72; rx = w.x[j] + Math.sin(an) * R - w.x[i]; rz = w.z[j] + Math.cos(an) * R - w.z[i]; }
      if (d < reach) {
        if (w.cd[i] <= 0) { w.state[i] = S.ATK; w.stT[i] = 0; w.struck[i] = 0; w.cd[i] = fd.cd * (0.92 + w.spin[i] * 0.16); w.replay(i, C.ATK); w.yaw[i] = turn(w.yaw[i], Math.atan2(dx, dz), 0.7); continue; }
        // 等冷卻：遠程邊走邊跟隊，近戰貼著打
        if (ring) { gx = rx * 0.8; gz = rz * 0.8; } else if (f === F.LANTERN || f === F.LION) { gx = dx / d * 0.25; gz = dz / d * 0.25; }
        else { gx = (tx - w.x[i]) * 1.2; gz = (tz - w.z[i]) * 1.2; }
      } else { gx = dx / d; gz = dz / d; if (ring) { gx = gx * 0.35 + rx; gz = gz * 0.35 + rz; } if (f === F.FOX || f === F.BELL) { gx = gx * 0.5 + (tx - w.x[i]) * 0.4; gz = gz * 0.5 + (tz - w.z[i]) * 0.4; } if (fwd && !charmed) { gx = gx * 0.25 + (tx - w.x[i]) * 1.1; gz = gz * 0.25 + (tz - w.z[i]) * 1.1; } }
    } else {
      const dx = tx - w.x[i], dz = tz - w.z[i]; gx = dx * 1.5; gz = dz * 1.5; const d = Math.hypot(dx, dz);
      if (d < 0.35 && !mv) { gx = gz = 0; arr = 0; }
      if (d > 14) { w.x[i] += dx * 0.5; w.z[i] += dz * 0.5; }
    }
    const m = Math.hypot(gx, gz); if (m > 1) { gx /= m; gz /= m; }
    // 跟上召喚師：領頭方向給一點前饋，停下時立刻收
    let vx = gx * sp, vz = gz * sp; if ((j < 0 || fwd) && mv) { const q = w.phase === PH.CLEAR ? 1.25 : fwd && w.chargeT > CHARGE_T - 0.9 ? 1.5 : 0.55; /* 起衝的 0.9 秒內全速歸位：箭頭一開始就成形，不是衝完才排好 */ vx = vx * q + w.svx * 0.85; vz = vz * q + w.svz * 0.85; }
    integrate(w, i, vx, vz, f === F.LION ? 0.2 : 0.28);
    if (w.phase === PH.CLEAR) { const q = 0.09 * Math.min(1, Math.max(0, (w.phaseT + 1.9) / 1.4)); w.x[i] += (tx - w.x[i]) * q; w.z[i] += (tz - w.z[i]) * q; w.vx[i] *= 0.6; } // 走進下一夜：站定自己的位置、面朝前方，隊伍才整齊
    const v = Math.hypot(w.vx[i], w.vz[i]);
    if (v > 0.5) { w.yaw[i] = turn(w.yaw[i], Math.atan2(w.vx[i], w.vz[i]), 0.25); w.setClip(i, C.WALK); }
    else { if (j >= 0) w.yaw[i] = turn(w.yaw[i], Math.atan2(w.x[j] - w.x[i], w.z[j] - w.z[i]), 0.2); else if (!arr) { const c = (w.x[i] - w.sx) * Math.sin(w.lookYaw) + (w.z[i] - w.sz) * Math.cos(w.lookYaw); w.yaw[i] = turn(w.yaw[i], c < -w.armyR * 0.35 ? w.lookYaw + Math.PI : w.lookYaw, 0.05); } // 前半看敵人來的方向，後半守住背後
      w.setClip(i, C.IDLE); }
    if (f === F.CROW) { const base = 1.5 + sz * 0.8 + Math.sin(w.time * 1.7 + w.spin[i] * 9) * 0.18; w.y[i] += (base - w.y[i]) * 0.14; }
  }
}
function integrate(w, i, vx, vz, k) {
  w.vx[i] += (vx - w.vx[i]) * k; w.vz[i] += (vz - w.vz[i]) * k;
  w.x[i] += (w.vx[i] + w.kx[i]) * DT; w.z[i] += (w.vz[i] + w.kz[i]) * DT; w.kx[i] *= 0.82; w.kz[i] *= 0.82;
}

function strike(w, i, j, f, t, sz, charmed) {
  const d = dmgOf(w, i), fd = FAM[f], yaw = w.yaw[i];
  if (charmed) { if (j >= 0 && j < MA) { const dx = w.x[j] - w.x[i], dz = w.z[j] - w.z[i], m = Math.hypot(dx, dz) || 1; hurt(w, j, w.maxhp[j] * 0.12, dx / m, dz / m, 1, 0, 0); w.emit(T.SWING, w.x[i], w.z[i], yaw, f, t, i); } return; }
  if (f === F.FOX) {
    const n = t === 4 ? 4 : t === 3 ? 2 : 1;
    for (let k = 0; k < n; k++) { const q = k - (n - 1) / 2, B = n > 1; /* 大狐的火從尾尖飛出去，先往兩旁散開再追目標 */ shoot(w, 0, 0, t, w.x[i] + (B ? Math.cos(yaw) * q * sz * 0.8 - Math.sin(yaw) * sz * 0.7 : Math.sin(yaw) * sz), w.z[i] + (B ? -Math.sin(yaw) * q * sz * 0.8 - Math.cos(yaw) * sz * 0.7 : Math.cos(yaw) * sz), B ? 0.4 + sz * 1.7 : 0.5 + sz * 0.8, j, d / n * (n > 1 ? 1.15 : 1), fd.splash * w.famArea[f] * (0.7 + t * 0.35), yaw + q * (B ? 1.0 : 0.7) + (w.rnd() - 0.5) * 0.5); }
    w.emit(T.SWING, w.x[i], w.z[i], yaw, f, t, i); return;
  }
  if (f === F.CROW) {
    let fx = Math.sin(yaw), fz = Math.cos(yaw), len = 3.2 + sz;
    if (j >= 0) { const dx = w.x[j] - w.x[i], dz = w.z[j] - w.z[i], m = Math.hypot(dx, dz) || 1; fx = dx / m; fz = dz / m; len = m + 1.6 + sz; }
    w.yaw[i] = Math.atan2(fx, fz); w.state[i] = S.DIVE; w.stT[i] = 0; w.ax[i] = fx * len / 0.42; w.az[i] = fz * len / 0.42;
    lineHurtFoes(w, w.x[i], w.z[i], fx, fz, len, (0.22 + sz * 0.6) * w.famArea[f], d * 0.8, t);
    w.emit(T.DIVE, w.x[i], w.z[i], yaw, len, t, i); return;
  }
  if (f === F.BELL) {
    const R = (1.8 + sz * 1.6) * w.famArea[f]; w.emit(T.SWING, w.x[i], w.z[i], R, f, t, i);
    areaHurt(w, j >= 0 ? w.x[j] : w.x[i], j >= 0 ? w.z[j] : w.z[i], R * 0.7, d * 0.7, 0.2, t, -1);
    for (let k = 0; k < NU; k++) { if (!w.alive[k]) continue; const dd = (w.x[k] - w.x[i]) ** 2 + (w.z[k] - w.z[i]) ** 2; if (dd > (R * 1.6) ** 2) continue; if (k < MA) w.haste[k] = Math.max(w.haste[k], 1.4); else w.slow[k] = Math.max(w.slow[k], 1.6); }
    return;
  }
  // 近戰：落點前方的小範圍
  const R = (sz + fd.splash * (0.6 + sz * 0.5)) * w.famArea[f], ox = w.x[i] + Math.sin(yaw) * (sz + 0.3), oz = w.z[i] + Math.cos(yaw) * (sz + 0.3);
  w.emit(T.SWING, w.x[i], w.z[i], yaw, f, t, i);
  areaHurt(w, ox, oz, R, d, f === F.LION ? 2.0 + t : 0.7 + t * 0.4, t, -1);
  w.kx[i] += Math.sin(yaw) * (f === F.LION ? 4 : 2.6); w.kz[i] += Math.cos(yaw) * (f === F.LION ? 4 : 2.6);
}
function signature(w, i, j, f, sz) {
  const d = dmgOf(w, i), x = w.x[i], z = w.z[i];
  const yaw = Math.atan2(w.x[j] - x, w.z[j] - z); w.yaw[i] = yaw;
  w.emit(T.SIG, x, z, f, yaw, 0, i);
  if (f === F.LANTERN) areaHurt(w, x, z, 3.7 * w.famArea[f], d * 1.6, 3.4, 4, -1);
  else if (f === F.LION) areaHurt(w, x, z, 4.4, d * 1.5, 7, 4, -1);
  else if (f === F.FOX) { for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283; const g = nearest(w, x + Math.sin(a) * 4, z + Math.cos(a) * 4, 6, 0, x, z, 12); shoot(w, 1, 0, 4, x, z, 1.7, g >= 0 ? g : j, d * 0.4, 1.2 * w.famArea[f], a, 9); } }
  else if (f === F.CROW) lineHurtFoes(w, x - Math.sin(yaw) * 4, z - Math.cos(yaw) * 4, Math.sin(yaw), Math.cos(yaw), 18, 2.0, d * 1.3, 4);
  else { for (let k = 0; k < MA; k++) if (w.alive[k]) { w.haste[k] = 3; w.cd[k] = Math.min(w.cd[k], 0.15); } areaHurt(w, x, z, 5, d * 0.9, 1, 4, -1); for (let k = MA; k < NU; k++) if (w.alive[k]) w.slow[k] = Math.max(w.slow[k], 2.5); }
}

export function stepEnemies(w) {
  if (w.supT > 0) w.supT -= DT; const ph = w.stepN % 6, b = bounds(w.stage), hush = w.alive[BOSS] && w.state[BOSS] === S.DIE; // Boss 倒下那幾秒小怪愣住
  for (let i = MA; i < BOSS; i++) {
    if (!w.alive[i]) continue;
    if (w.supT > 0 && (w.x[i] - w.supX) ** 2 + (w.z[i] - w.supZ) ** 2 < 27) { integrate(w, i, 0, 0, 0.12); continue; } // 沉在四階的墨陣裡：看不見的時候也不能出手
    const ty = w.kind[i], d = ET[ty], st = w.state[i]; w.stT[i] += DT;
    if (w.slow[i] > 0) w.slow[i] -= DT; if (w.brk[i] > 0) w.brk[i] -= DT; w.cd[i] -= DT * (w.slow[i] > 0 ? 0.6 : 1);
    if (st === S.RISE) { if (w.stT[i] > 0.5) { w.state[i] = S.FREE; w.stT[i] = 0; } continue; }
    if ((w.hyT > 0 || hush) && st !== S.STUN) { // 百鬼夜行、Boss 倒下：先愣一下，再面向召喚師一步步往後退
      const bx = w.x[i] - w.sx, bz = w.z[i] - w.sz, bd = Math.hypot(bx, bz) || 1, go = (hush ? w.stT[BOSS] : w.hyT) > 0.9 + w.spin[i] * 0.7 && bd < 17, v = go ? 0.8 + w.spin[i] * 0.7 : 0;
      integrate(w, i, bx / bd * v, bz / bd * v, 0.12); w.yaw[i] = turn(w.yaw[i], Math.atan2(-bx, -bz), 0.12); w.setClip(i, go ? C.WALK : C.HIT); continue; }
    if (st === S.STUN) { if (w.stT[i] > (w.brk[i] > 0 ? 1.1 : 0.4)) { w.state[i] = S.FREE; w.stT[i] = 0; } integrate(w, i, 0, 0, 0.3); continue; }
    const sdx = w.sx - w.x[i], sdz = w.sz - w.z[i], sd = Math.hypot(sdx, sdz) || 1;
    if (sd > 42 && w.phase !== PH.CLEAR) { w.x[i] = w.px[i] = w.sx + sdx * 0.55; w.z[i] = w.pz[i] = w.sz + sdz * 0.55; continue; }
    if (i % 6 === ph) {
      const j = ty === E.ASSASSIN ? (w.idleT > 0.3 ? nearest(w, w.x[i], w.z[i], 1.0, 1, 0, 0, 0) : -1) : nearest(w, w.x[i], w.z[i], ty === E.CASTER ? 8.5 : ty === E.EXORCIST ? d.range : 4.6, 1, 0, 0, 0);
      w.target[i] = j; if (j >= 0) w.tgen[i] = w.gen[j];
    }
    let j = w.target[i]; if (j >= 0 && (!w.alive[j] || w.gen[j] !== w.tgen[i] || w.state[j] === S.GONE)) j = w.target[i] = -1;
    // 召喚師靠得更近就改打召喚師
    let tx = w.sx, tz = w.sz, tr = 0.35, hitS = true;
    if (j >= 0) { const jd = Math.hypot(w.x[j] - w.x[i], w.z[j] - w.z[i]) - w.r[j]; if (jd < sd - 0.5 || ty === E.BOMBER) { tx = w.x[j]; tz = w.z[j]; tr = w.r[j]; hitS = false; } }
    const dx = tx - w.x[i], dz = tz - w.z[i], dist = Math.hypot(dx, dz) || 1; let gx = dx / dist, gz = dz / dist, sp = d.speed * (w.slow[i] > 0 ? 0.55 : 1);
    if (st === S.CAST) { // 術士 / 退靈師施法
      w.yaw[i] = turn(w.yaw[i], Math.atan2(dx, dz), 0.1); integrate(w, i, 0, 0, 0.3);
      if (w.stT[i] >= d.tele) {
        w.state[i] = S.FREE; w.stT[i] = 0;
        if (ty === E.EXORCIST) charmBurst(w, i, d);
      }
      continue;
    }
    if (st === S.FUSE) { integrate(w, i, gx * sp * 0.5, gz * sp * 0.5, 0.2); if (w.stT[i] >= d.tele) { w.hp[i] = 0; killEnemy(w, i, 0, 0); } continue; }
    if (st === S.ATK) {
      if (!w.struck[i] && w.stT[i] >= 0.28) {
        w.struck[i] = 1; w.emit(T.SWING, w.x[i], w.z[i], w.yaw[i], 10 + ty, 0, i);
        const reach = d.range + w.r[i] + tr + 0.35;
        if (dist < reach) { if (hitS) w.hurtSummoner(enemies.summonerDmg[ty], w.x[i], w.z[i]); else hurt(w, j, w.atk[i], gx, gz, 0.8, 0, 0); }
      }
      if (w.stT[i] > 0.55) { w.state[i] = S.FREE; w.stT[i] = 0; } integrate(w, i, 0, 0, 0.35); continue;
    }
    const reach = d.range + w.r[i] + tr;
    if (ty === E.CASTER) {
      if (dist < d.range && w.cd[i] <= 0) {
        w.cd[i] = d.cd; w.state[i] = S.CAST; w.stT[i] = 0; w.replay(i, C.ATK);
        const onS = w.rnd() < 0.4 && sd < d.range + 2; zone(w, 0, (onS ? w.sx : tx) + (w.rnd() - 0.5) * 1.4, (onS ? w.sz : tz) + (w.rnd() - 0.5) * 1.4, d.blast, d.tele, w.atk[i], i); continue;
      }
      if (dist < d.range * 0.72) { gx *= -0.6; gz *= -0.6; } else if (dist < d.range * 0.92) { gx = -gz * 0.4 * w.side[i]; gz = dx / dist * 0.4 * w.side[i]; }
    } else if (ty === E.EXORCIST) {
      if (j >= 0 && dist < d.range && w.cd[i] <= 0) {
        w.cd[i] = d.cd; w.state[i] = S.CAST; w.stT[i] = 0; w.replay(i, C.ATK); let n = 0;
        for (let k = 0; k < MA && n < d.grab; k++) if (w.alive[k] && w.tier[k] <= 3 && w.charm[k] <= 0 && w.state[k] === S.FREE && Math.hypot(w.x[k] - w.x[i], w.z[k] - w.z[i]) < d.range) { w.state[k] = S.ROOT; w.stT[k] = 0; w.lk[k] = 2.2; w.target[k] = i; n++; w.emit(T.ROOT, w.x[k], w.z[k], w.x[i], w.z[i], 0, k); }
        continue;
      }
      if (dist < d.range * 0.8) { gx *= -0.4; gz *= -0.4; }
    } else if (ty === E.ASSASSIN) {
      // 從側面繞過軍團
      if (sd > w.armyR + 0.8 && w.stT[i] < 9) { const k = Math.min(1, (sd - w.armyR) / 7) * 1.1 + 0.25; const ox = -gz * w.side[i], oz = gx * w.side[i]; gx += ox * k; gz += oz * k; const m = Math.hypot(gx, gz); gx /= m; gz /= m; }
      if (sd < reach && w.cd[i] <= 0) { w.cd[i] = d.cd; w.state[i] = S.ATK; w.stT[i] = 0; w.struck[i] = 0; w.replay(i, C.ATK); continue; }
    } else if (ty === E.BOMBER) {
      if (dist < reach + 0.4) { w.state[i] = S.FUSE; w.stT[i] = 0; w.replay(i, C.ATK); zone(w, 2, w.x[i], w.z[i], d.blast, d.tele, w.atk[i], i); continue; }
    }
    if (ty !== E.CASTER && ty !== E.EXORCIST && ty !== E.BOMBER && dist < reach) {
      if (w.cd[i] <= 0) { w.cd[i] = d.cd * (0.85 + w.spin[i] * 0.3); w.state[i] = S.ATK; w.stT[i] = 0; w.struck[i] = 0; w.replay(i, C.ATK); continue; }
      gx *= 0.1; gz *= 0.1;
    }
    integrate(w, i, gx * sp, gz * sp, ty === E.ASSASSIN ? 0.3 : 0.16);
    const v = Math.hypot(w.vx[i], w.vz[i]);
    if (v > 0.3) { w.yaw[i] = turn(w.yaw[i], ty === E.CASTER || ty === E.EXORCIST || ty === E.SHIELD ? Math.atan2(dx, dz) : Math.atan2(w.vx[i], w.vz[i]), ty === E.SHIELD ? 0.05 : 0.2); w.setClip(i, C.WALK); }
    else { w.yaw[i] = turn(w.yaw[i], Math.atan2(dx, dz), 0.15); w.setClip(i, C.IDLE); }
  }
}
function charmBurst(w, i, d) {
  w.emit(T.CHARM, w.x[i], w.z[i], 0, 0, 0, i);
  for (let k = 0; k < MA; k++) if (w.alive[k] && w.state[k] === S.ROOT && w.lk[k] > 0) { w.state[k] = S.FREE; w.stT[k] = 0; w.charm[k] = d.charm; w.slotx[k] = w.slotx[k]; w.ax[k] = i; w.target[k] = -1; }
}

// 位置式分離，一步一次
export function separate(w) {
  const hy = w.hyT > 0;
  for (let gz = 0; gz < GH; gz++) for (let gx = 0; gx < GW; gx++) {
    const c = gz * GW + gx, a0 = start[c], a1 = start[c + 1]; if (a0 === a1) continue;
    for (let n = 0; n < 5; n++) { // 自己和右、左下、下、右下
      const nx = gx + (n === 0 ? 0 : n === 1 ? 1 : n - 3), nz = gz + (n > 1 ? 1 : 0); if (nx < 0 || nx >= GW || nz >= GH) continue;
      const c2 = nz * GW + nx, b0 = start[c2], b1 = start[c2 + 1];
      for (let p = a0; p < a1; p++) {
        const i = items[p]; if (!solid(w, i)) continue;
        for (let q = n === 0 ? p + 1 : b0; q < b1; q++) {
          const j = items[q]; if (!solid(w, j)) continue;
          const same = (i < MA) === (j < MA); if (hy && !same) continue;
          const fi = w.y[i] > 0.8, fj = w.y[j] > 0.8; if (fi !== fj) continue;
          const ee = i >= MA && j < BOSS && i < BOSS && j >= MA, bb = i < MA && j < MA && w.tier[i] > 2 && w.tier[j] > 2; let dx = w.x[j] - w.x[i], dz = (w.z[j] - w.z[i]) * (ee ? 0.74 : bb ? 0.60 : same ? 0.86 : 1); /* 敵人前後排拉得比左右開：斜俯視時後排的身體才不會被前排整個蓋住 */ const R = (w.r[i] + w.r[j]) * (same ? (ee ? 1.40 + 0.55 * Math.min(1, Math.max(0, (Math.hypot(w.x[i] - w.sx, w.z[i] - w.sz) - 6.5) / 5)) /* 前線緊、後排疏：畫面兩側才數得出隻數 */ : i >= MA && j < BOSS ? 1.40 : bb ? (w.tier[i] > 3 && w.tier[j] > 3 ? 1.46 : 1.62) /* 白階、金階彼此隔半個身位，才不會黏成一條 */ : 1.26 /* 小靈體之間留一條縫：一隻一隻數得出來 */) : 0.9), d2 = dx * dx + dz * dz;
          if (d2 >= R * R) continue;
          let d = Math.sqrt(d2); if (d < 1e-3) { dx = 0.01 * (i & 1 ? 1 : -1); dz = 0.01; d = 0.0141; }
          const mi = w.r[i] ** 3 * (i < MA && w.kind[i] === F.LION ? 2.5 : 1), mj = w.r[j] ** 3 * (j < MA && w.kind[j] === F.LION ? 2.5 : 1);
          const push = (R - d) / d * (same ? 0.42 : 0.5), wi = mj / (mi + mj), wj = 1 - wi;
          w.x[i] -= dx * push * wi; w.z[i] -= dz * push * wi; w.x[j] += dx * push * wj; w.z[j] += dz * push * wj;
        }
      }
    }
  }
  // 白階、金階不貼著召喚師：大隻的尾巴和塔身會把主角整個包住，畫面上就找不到自己
  if (!hy && w.chargeT <= 0) for (let i = 0; i < MA; i++) {
    if (!w.alive[i] || w.tier[i] < 3 || w.state[i] !== S.FREE) continue; const dx = w.x[i] - w.sx, dz = w.z[i] - w.sz + 0.7 /* 燈在身前，圓心往燈那邊挪 */, R = w.r[i] * 1.3 + (w.tier[i] === 4 ? (w.kind[i] === F.FOX ? 2.7 : 2.0) : 1.1), d = Math.hypot(dx, dz); if (d >= R || d < 0.05) continue;
    const k = (w.bossOn ? Math.min(0.10, (R - d) * 0.22) : Math.min(0.17, (R - d) * 0.30)) / d; /* 頭目戰要能擠上前線，只輕輕讓 */ w.x[i] += dx * k; w.z[i] += dz * k;
  }
  // 衝鋒像犁一樣把箭頭範圍裡的敵人撥到兩側，隊伍裡不夾著敵人
  if (w.chargeT > 0 && w.chargeT < CHARGE_T - 0.15 && w.moving && !w.bossOn) {
    const A = w.armyR, um = Math.hypot(w.mdx, w.mdz) || 1, ux = w.mdx / um, uz = w.mdz / um;
    for (let i = MA; i < BOSS; i++) {
      if (!w.alive[i] || w.y[i] > 0.8) continue; const x = w.x[i] - w.sx, z = w.z[i] - w.sz, f = x * ux + z * uz, l = z * ux - x * uz, tip = A * WT + 1.8; if (f > tip || f < -A * 1.2) continue;
      const g = Math.min(A * WC + 1.0, 0.8 + 0.80 * (tip - f)) + w.r[i] - Math.abs(l); if (g > 0) { const k = Math.min(0.27, g * 0.4) /* 往兩側撞開，敵我之間留一條空隙 */ * (Math.abs(l) < 0.05 ? (i & 1 ? 1 : -1) : Math.sign(l)); w.x[i] += -uz * k + ux * 0.05; w.z[i] += ux * k + uz * 0.05; if (g > 0.2 && Math.abs(w.kx[i]) + Math.abs(w.kz[i]) < 1.6) { const s = k < 0 ? -1 : 1, v = 5.6 + 2.4 * (w.spin[i] * 7.7 % 1); w.kx[i] += -uz * s * v + ux * 2.4; w.kz[i] += ux * s * v + uz * 2.4; } /* 碰到陣邊的成排拋出去，不是貼著邊滑開 */ }
    }
  }
  // Boss 四周留一圈空地：小怪自己讓開，Boss 的輪廓才看得清楚
  if (w.bossOn && w.alive[BOSS]) { const R = w.r[BOSS] + 1.5, bx = w.x[BOSS], bz = w.z[BOSS]; for (let i = MA; i < BOSS; i++) { if (!w.alive[i]) continue; const dx = w.x[i] - bx, dz = w.z[i] - bz, d2 = dx * dx + dz * dz; if (d2 < R * R) { const d = Math.sqrt(d2) || 0.01, k = Math.min(0.10, (R - d) * 0.08) / d; w.x[i] += dx * k; w.z[i] += dz * k; } } }
  // 不要踩到召喚師
  for (let i = 0; i < NU; i++) {
    if (!w.alive[i] || w.y[i] > 0.8 || w.state[i] === S.HY) continue; const R = w.r[i] + 0.42, dx = w.x[i] - w.sx, dz = w.z[i] - w.sz, d2 = dx * dx + dz * dz;
    if (d2 < R * R) { const d = Math.sqrt(d2) || 0.01, k = (R - d) / d * (i < MA ? 0.6 : 1); w.x[i] += dx * k; w.z[i] += dz * k; }
  }
}
