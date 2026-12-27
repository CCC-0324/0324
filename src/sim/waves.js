// 波次、敵人生成、關卡流程
import { DT, MA, ME, BOSS, S, C, PH, T, E } from './const.js';
import waves from '../../data/waves.json';
import enemies from '../../data/enemies.json';
import { spawnBoss } from './boss.js';

export const bounds = s => waves.stages[Math.min(2, s)];
export const CLEAR_T = 7.2, CLEAR_SWAP = 3.6;

export function spawnEnemy(w, type, x, z, rise = 0.5) {
  let i = -1;
  for (let k = 0; k < ME; k++) if (!w.alive[MA + k]) { i = MA + k; break; }
  if (i < 0) return -1;
  const d = enemies.types[type];
  w.alive[i] = 1; w.gen[i]++; w.kind[i] = type; w.tier[i] = 0; w.nE++;
  w.x[i] = w.px[i] = x; w.z[i] = w.pz[i] = z; w.y[i] = w.py[i] = 0;
  w.yaw[i] = w.pyaw[i] = Math.atan2(w.sx - x, w.sz - z);
  w.vx[i] = w.vz[i] = w.kx[i] = w.kz[i] = 0;
  w.r[i] = d.r; w.maxhp[i] = w.hp[i] = d.hp * w.growth() * enemies.stageHp[w.stage] * (0.92 + w.rnd() * 0.16); w.atk[i] = d.atk * w.dgrowth();
  w.cd[i] = 0.4 + w.rnd() * d.cd; w.sig[i] = 0; w.stT[i] = 0; w.flash[i] = -9; w.born[i] = w.time; w.slow[i] = w.haste[i] = w.charm[i] = w.brk[i] = 0; w.spin[i] = w.rnd();
  w.target[i] = -1; w.hyHit[i] = 0; w.side[i] = w.rnd() < 0.5 ? -1 : 1; w.struck[i] = 0;
  w.state[i] = rise > 0 ? S.RISE : S.FREE; w.replay(i, rise > 0 ? C.RISE : C.WALK);
  return i;
}

export function spawnPoint(w, out) {
  // 從畫面長軸兩端湧入；直式時上方看得比較遠
  const long = w.axis === 1, up = w.rnd() < (long ? 0.62 : 0.5), k = w.span / 21;
  const b = bounds(w.stage);
  let x, z;
  if (long) {
    const d = up ? Math.max(11, 25 * k) : Math.max(8.5, 21 * k);
    x = w.sx + (w.rnd() - 0.5) * w.span * 0.95; z = w.sz + (up ? -d : d) + (w.rnd() - 0.5) * 3;
  } else {
    const d = Math.max(9.5, 19 * k);
    x = w.sx + (up ? -d : d) + (w.rnd() - 0.5) * 3; z = w.sz + (w.rnd() - 0.5) * w.span * 0.9;
  }
  const lx = b.hw + 1.5, lz = b.hl + 1.5;
  // 超出場地就換到另一端，避免敵人從空氣中冒出來
  if (long && Math.abs(z) > lz) z = w.sz + (z > w.sz ? -1 : 1) * Math.max(9, 23 * k) + (w.rnd() - 0.5) * 3;
  if (!long && lx < 12) { // 窄橋橫看：多數從畫面上下兩端的橋面來，少數從橋緣的雲裡爬上來
    if (w.rnd() < 0.68) { x = (w.rnd() - 0.5) * 2 * (lx - 1); z = w.sz + (up ? -1 : 1) * Math.max(9, 15 * k) + (w.rnd() - 0.5) * 3; if (Math.abs(z) > lz) z = 2 * w.sz - z; } else x = (x > w.sx ? 1 : -1) * lx;
  } else if (!long && Math.abs(x) > lx) x = w.sx + (x > w.sx ? -1 : 1) * Math.max(9, 19 * k);
  out[0] = Math.max(-lx, Math.min(lx, x)); out[1] = Math.max(-lz, Math.min(lz, z));
}
const pt = [0, 0];
// 楔形小隊：同一隊從同一處出發，隊長在前、兩翼往後拉開；隊與隊之間留空，遠看是一股一股湧上來
export function wedge(k, out) { const r = Math.floor(Math.sqrt(k)), c = k - r * r - r; out[0] = c * 0.92; out[1] = r * 0.95; return out; }
const wd = [0, 0];
function squadPoint(w, out) {
  if (w.sqN <= 0) { spawnPoint(w, out); w.sqX = out[0]; w.sqZ = out[1]; w.sqK = 0; w.sqN = w.time < 15 ? 3 : 7 + Math.floor(w.rnd() * 7); }
  wedge(w.sqK++, wd); w.sqN--; const b = bounds(w.stage), dx = w.sx - w.sqX, dz = w.sz - w.sqZ, d = Math.hypot(dx, dz) || 1, fx = dx / d, fz = dz / d, lx = b.hw + 1.5, lz = b.hl + 1.5, back = wd[1] * 0.45; // 後排較晚出生，本來就落在後面
  out[0] = Math.max(-lx, Math.min(lx, w.sqX - fx * back - fz * wd[0] + (w.rnd() - 0.5) * 0.4)); out[1] = Math.max(-lz, Math.min(lz, w.sqZ - fz * back + fx * wd[0] + (w.rnd() - 0.5) * 0.4));
}

function pickType(w) {
  const mix = waves.stages[w.stage].mix;
  // 新關卡開頭 12 秒只有雜兵，讓玩家喘口氣
  if (w.stageT < 12) return 0;
  let r = w.rnd();
  for (let t = 5; t > 0; t--) { r -= mix[t]; if (r < 0) return t; }
  return 0;
}

export function stepWaves(w) {
  if (w.phase === PH.CLEAR) return stepClear(w);
  const hush = w.hyT > 0 || (w.alive[BOSS] && w.state[BOSS] === S.DIE); // 大招與 Boss 倒下時先不補怪，讓場面真的空下來；欠的份之後再來
  if (hush && w.stress) return;
  if (w.stress) return stepStress(w);
  const boss = w.phase === PH.BOSS;
  const cyc = w.stageT % waves.cycle;
  let rate = (waves.rateBase + waves.rateAdd * Math.min(1, w.time / waves.rateRamp));
  rate *= boss ? waves.bossMul : cyc < waves.calm ? waves.calmMul : waves.rushMul;
  if (w.time < 8) rate = Math.max(rate, 2.2); // 開場馬上有東西打
  w.spawnAcc = Math.min(36, w.spawnAcc + rate * DT);
  if (hush) return;
  let n = 0, exo = 0, cst = 0;
  while (w.spawnAcc >= 1 && w.nE < ME - 6 && n < 5) {
    squadPoint(w, pt); w.spawnAcc--; n++;
    let t = pickType(w);
    if (t === E.EXORCIST || t === E.CASTER) {
      exo = cst = 0;
      for (let i = MA; i < BOSS; i++) if (w.alive[i]) { if (w.kind[i] === E.EXORCIST) exo++; else if (w.kind[i] === E.CASTER) cst++; }
      if (exo >= 2 && t === E.EXORCIST) t = 0;
      if (cst >= 6 && t === E.CASTER) t = 0;
    }
    spawnEnemy(w, t, pt[0], pt[1]); if (n === 1) w.lookYaw = Math.atan2(pt[0] - w.sx, pt[1] - w.sz); // 待命的軍團看向這裡
  }
  if (w.phase === PH.PLAY && w.stageT >= waves.stageSpawn) { w.phase = PH.BOSS; w.phaseT = 0; spawnBoss(w, w.stage); }
}

export function bossDown(w) {
  w.bossLog[w.stage] = w.time - w.bossStart; w.bossOn = 0;
  if (w.stage === 2) { w.phase = PH.WIN; w.phaseT = 0; w.emit(T.WIN, w.sx, w.sz, 0, 0, 0, 0); return; }
  w.phase = PH.CLEAR; w.phaseT = -2.4; w.emit(T.CLEAR, w.stage, 0, 0, 0, 0, 0);
}

function stepClear(w) {
  if (w.phaseT < CLEAR_SWAP && w.phaseT + DT >= CLEAR_SWAP) {
    // 全軍平移到下一關入口，隊形不變
    w.stage++; const b = bounds(w.stage), dx = -w.sx, dz = b.hl + 9 - w.sz;
    for (let i = 0; i < MA; i++) if (w.alive[i]) { w.x[i] += dx; w.z[i] += dz; w.px[i] += dx; w.pz[i] += dz; }
    w.sx += dx; w.sz += dz; w.spx += dx; w.spz += dz;
    w.cAlive.fill(0); w.zAlive.fill(0); w.pAlive.fill(0); w.pending = 0;
    w.emit(T.STAGE, w.stage, dx, dz, 0, 0, 0);
  }
  if (w.phaseT >= CLEAR_T) {
    w.phase = PH.PLAY; w.phaseT = 0; w.stageT = 0; w.spawnAcc = 0; w.shp = Math.min(w.shpMax, w.shp + w.shpMax * 0.45); w.stageKills = w.kills;
    w.clampPos(); w.saveReq = 1;
  }
}

function stepStress(w) {
  let n = 0;
  while (w.nE < ME && n++ < 12) { spawnPoint(w, pt); const r = w.rnd(); spawnEnemy(w, r < 0.7 ? 0 : 1 + Math.floor(w.rnd() * 5), pt[0], pt[1]); }
}
