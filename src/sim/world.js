// 世界狀態：全部放在同一塊 ArrayBuffer，存檔直接複製。
import { DT, MA, ME, NU, BOSS, MP, MC, MZ, MM, EV, S, C, PH, T, HY_T } from './const.js';
import units from '../../data/units.json';
import enemies from '../../data/enemies.json';
import waves from '../../data/waves.json';
import upgrades from '../../data/upgrades.json';
import { stepAllies, stepEnemies, separate, buildGrid } from './combat.js';
import { stepWaves, bounds } from './waves.js';
import { stepSouls, spawnAlly } from './souls.js';
import { stepBoss } from './boss.js';
import { stepProjectiles, stepZones } from './shots.js';
import { stepCommands } from './commands.js';
import { stepUpgrades } from './upgrades.js';

export const DATA = { units, enemies, waves, upgrades };

const LAYOUT = [
  // 單位
  ['alive', Uint8Array, NU], ['kind', Uint8Array, NU], ['tier', Uint8Array, NU], ['state', Uint8Array, NU], ['clip', Uint8Array, NU], ['hyHit', Uint8Array, NU], ['side', Int8Array, NU], ['struck', Uint8Array, NU],
  ['gen', Uint16Array, NU], ['tgen', Uint16Array, NU], ['target', Int16Array, NU], ['rank', Int16Array, NU],
  ['x', Float32Array, NU], ['z', Float32Array, NU], ['px', Float32Array, NU], ['pz', Float32Array, NU], ['y', Float32Array, NU], ['py', Float32Array, NU],
  ['yaw', Float32Array, NU], ['pyaw', Float32Array, NU], ['vx', Float32Array, NU], ['vz', Float32Array, NU], ['kx', Float32Array, NU], ['kz', Float32Array, NU],
  ['hp', Float32Array, NU], ['maxhp', Float32Array, NU], ['r', Float32Array, NU], ['atk', Float32Array, NU], ['cd', Float32Array, NU], ['sig', Float32Array, NU],
  ['stT', Float32Array, NU], ['clipT', Float32Array, NU], ['flash', Float32Array, NU], ['born', Float32Array, NU], ['slow', Float32Array, NU], ['haste', Float32Array, NU], ['charm', Float32Array, NU], ['brk', Float32Array, NU], ['spin', Float32Array, NU],
  ['ax', Float32Array, NU], ['az', Float32Array, NU], ['slotx', Float32Array, NU], ['slotz', Float32Array, NU], ['lk', Float32Array, NU],
  // 飛行物
  ['pAlive', Uint8Array, MP], ['pType', Uint8Array, MP], ['pTier', Uint8Array, MP], ['pTeam', Uint8Array, MP], ['pTgt', Int16Array, MP], ['pGen', Uint16Array, MP],
  ['pX', Float32Array, MP], ['pZ', Float32Array, MP], ['pY', Float32Array, MP], ['ppX', Float32Array, MP], ['ppZ', Float32Array, MP], ['ppY', Float32Array, MP], ['pVx', Float32Array, MP], ['pVz', Float32Array, MP], ['pDmg', Float32Array, MP], ['pSpl', Float32Array, MP], ['pLife', Float32Array, MP], ['pAge', Float32Array, MP],
  // 屍體
  ['cAlive', Uint8Array, MC], ['cKind', Uint8Array, MC], ['cState', Uint8Array, MC], ['cFam', Uint8Array, MC], ['cX', Float32Array, MC], ['cZ', Float32Array, MC], ['cYaw', Float32Array, MC], ['cT', Float32Array, MC], ['cConv', Float32Array, MC], ['cKx', Float32Array, MC], ['cKz', Float32Array, MC],
  // 警示區
  ['zAlive', Uint8Array, MZ], ['zType', Uint8Array, MZ], ['zX', Float32Array, MZ], ['zZ', Float32Array, MZ], ['zR', Float32Array, MZ], ['zT', Float32Array, MZ], ['zDur', Float32Array, MZ], ['zDmg', Float32Array, MZ], ['zSrc', Int16Array, MZ], ['zGen', Uint16Array, MZ], ['zYaw', Float32Array, MZ], ['zLen', Float32Array, MZ],
  // 合成
  ['mAlive', Uint8Array, MM], ['mTier', Uint8Array, MM], ['mFam', Uint8Array, MM], ['mA', Int16Array, MM], ['mB', Int16Array, MM], ['mC', Int16Array, MM], ['mX', Float32Array, MM], ['mZ', Float32Array, MM], ['mT', Float32Array, MM],
  // 獻祭佇列
  ['sacQ', Int16Array, 24],
  ['famOwn', Uint8Array, 8], ['famDmg', Float32Array, 8], ['famArea', Float32Array, 8], ['famRate', Float32Array, 8], ['famHp', Float32Array, 8], ['taken', Uint8Array, 32], ['opts', Int8Array, 4],
];
let BYTES = 0;
for (const [, A, n] of LAYOUT) { BYTES = Math.ceil(BYTES / 4) * 4 + A.BYTES_PER_ELEMENT * n; }
BYTES = Math.ceil(BYTES / 4) * 4;

const SCALARS = ['seed', 'rs', 'stepN', 'time', 'stage', 'stageT', 'phase', 'phaseT', 'axis', 'span', 'sx', 'sz', 'spx', 'spz', 'svx', 'svz', 'syaw', 'spyaw', 'shp', 'shpMax', 'sInv', 'moving', 'idleT', 'mdx', 'mdz',
  'supT', 'supX', 'supZ', 'husT', 'husX', 'husZ', 'sqN', 'sqK', 'sqX', 'sqZ', 'nA', 'nE', 'pending', 'kills', 'souls', 'soulsTotal', 'gauge', 'chargeT', 'chargeCd', 'cdx', 'cdz', 'sacCd', 'sacN', 'sacI', 'sacT', 'sacD', 'wvT', 'wvD', 'hyT', 'hyN', 'hySweep', 'spawnAcc', 'upN', 'upNext', 'choosing', 'dmgAll', 'rateAll', 'chargeUp', 'sacUp', 'wardUp', 'bossOn', 'bossKind', 'bossT', 'bossCount', 'bossSplit', 'bossHold', 'bossStun', 'bossStart', 'belly', 'bellyMax', 'bellyN', 'fullT', 'quotaT', 'stageKills', 'saveReq', 'armyR', 'dmgDealt', 'charmN', 'mode', 'stress', 'slowT', 'merges', 'recruits', 'lost', 'fullSeen', 'seenWarn', 'lookYaw'];

export class World {
  constructor(seed = 1, opt = {}) {
    this.buf = new ArrayBuffer(BYTES);
    let o = 0;
    for (const [n, A, len] of LAYOUT) { o = Math.ceil(o / 4) * 4; this[n] = new A(this.buf, o, len); o += A.BYTES_PER_ELEMENT * len; }
    for (const k of SCALARS) this[k] = 0;
    this.bossLog = [0, 0, 0];
    this.input = { x: 0, z: 0, charge: false, sac: false, hy: false, pick: -1 };
    // 事件環：type + 6 個浮點
    this.evT = new Uint8Array(EV); this.ev = new Float32Array(EV * 6); this.evHead = 0;
    this.hist = opt.hist ? [] : null;
    this.reset(seed, opt.axis ?? 1);
  }
  reset(seed, axis = 1) {
    new Uint8Array(this.buf).fill(0);
    for (const k of SCALARS) this[k] = 0;
    this.bossLog[0] = this.bossLog[1] = this.bossLog[2] = 0;
    this.seed = seed >>> 0; this.rs = (seed * 2654435761) >>> 0 || 1; this.axis = axis;
    this.shp = this.shpMax = 100; this.span = 8.6; this.sz = bounds(0).hl * 0.45; this.spz = this.sz; this.syaw = this.spyaw = this.lookYaw = Math.PI; this.mdz = -1;
    this.dmgAll = 1; this.rateAll = 1; this.chargeUp = 1; this.sacUp = 1; this.wardUp = 1; this.sacD = 0; this.wvT = 0; this.wvD = 0;
    for (let f = 0; f < 5; f++) { this.famDmg[f] = 0; this.famArea[f] = 1; this.famRate[f] = 1; this.famHp[f] = 1; }
    this.famOwn[units.start.family] = 1; this.upNext = waves.upgradeBase;
    for (let i = 0; i < units.start.count; i++) {
      const a = i * 2.39996, r = 1.1 + Math.sqrt(i) * 0.42;
      const k = spawnAlly(this, units.start.family, 1, this.sx + Math.cos(a) * r, this.sz + Math.sin(a) * r);
      this.state[k] = S.FREE; this.clip[k] = C.IDLE;
    }
    this.emit(T.STAGE, 0, 0, 0, 0, 0, 0);
  }
  rnd() { // mulberry32
    let t = (this.rs = (this.rs + 0x6D2B79F5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  emit(type, a, b, c, d, e, f) {
    const i = this.evHead++ % EV; this.evT[i] = type; const o = i * 6, v = this.ev;
    v[o] = a; v[o + 1] = b; v[o + 2] = c; v[o + 3] = d; v[o + 4] = e; v[o + 5] = f;
  }
  setClip(i, c) { if (this.clip[i] !== c) { this.clip[i] = c; this.clipT[i] = this.time; } }
  replay(i, c) { this.clip[i] = c; this.clipT[i] = this.time; }
  growth() { return Math.pow(enemies.growth, this.time / 60); }
  dgrowth() { return Math.pow(enemies.dmgGrowth, this.time / 60); }
  need() { return units.soulBase + Math.floor((this.nA + this.pending) / units.soulPer); }

  step() {
    if (this.choosing) { stepUpgrades(this); return; }
    if (this.phase === PH.DEAD || this.phase === PH.WIN) { this.phaseT += DT; return; }
    // 保存上一步給畫面內插
    this.px.set(this.x); this.pz.set(this.z); this.py.set(this.y); this.pyaw.set(this.yaw);
    this.ppX.set(this.pX); this.ppZ.set(this.pZ); this.ppY.set(this.pY);
    this.spx = this.sx; this.spz = this.sz; this.spyaw = this.syaw;
    this.time += DT; this.stageT += DT; this.phaseT += DT; this.stepN++;
    this.stepSummoner();
    buildGrid(this);
    stepCommands(this);
    stepWaves(this);
    stepAllies(this);
    stepEnemies(this);
    stepBoss(this);
    stepProjectiles(this);
    stepZones(this);
    separate(this);
    stepSouls(this);
    stepUpgrades(this);
    this.input.charge = this.input.sac = this.input.hy = false;
  }
  stepSummoner() {
    let ix = this.input.x, iz = this.input.z;
    const m = Math.hypot(ix, iz);
    if (m > 1) { ix /= m; iz /= m; }
    if (this.phase === PH.CLEAR) { ix = 0; iz = -0.82; }
    const mm = Math.hypot(ix, iz);
    const sp = 4.7 * (this.chargeT > 0 ? 1.25 : 1);
    this.svx = ix * sp; this.svz = iz * sp;
    this.moving = mm > 0.12 ? 1 : 0;
    if (this.moving) {
      this.mdx = ix / mm; this.mdz = iz / mm; this.idleT = 0;
      this.sx += this.svx * DT; this.sz += this.svz * DT;
      if (this.phase !== PH.CLEAR) this.clampPos();
      this.syaw = turn(this.syaw, Math.atan2(ix, iz), 0.42);
    } else this.idleT += DT;
    this.shp = Math.min(this.shpMax, this.shp + enemies.summonerRegen * DT);
    if (this.sInv > 0) this.sInv -= DT;
    if (this.slowT > 0) this.slowT -= DT;
    // 鏡頭跨距由軍團大小決定
    let area = 0;
    for (let i = 0; i < MA; i++) if (this.alive[i]) area += this.r[i] * this.r[i] * 3.1416;
    this.armyR = Math.sqrt(area / 0.7 / 3.1416) + 0.7;
    const want = Math.min(21, Math.max(8, this.armyR * 2 / 0.6)) * (this.bossOn ? 1.06 : 1);
    this.span += (Math.min(21, want) - this.span) * 0.02;
  }
  clampPos() {
    const b = bounds(this.stage), kx = this.sx / b.hw, kz = this.sz / b.hl, q = Math.pow(kx * kx * kx * kx + kz * kz * kz * kz, 0.25);
    if (q > 1) { this.sx /= q; this.sz /= q; }
  }
  hurtSummoner(d, x, z) {
    if (this.sInv > 0 || this.phase === PH.CLEAR || this.hyT > 0 || this.stress) return;
    d *= enemies.stageSummonerDmg[this.stage] / this.wardUp; this.shp -= d; this.sInv = 0.35; this.emit(T.PHURT, x, z, d, this.shp, 0, 0);
    if (this.shp <= 0) { this.shp = 0; this.phase = PH.DEAD; this.phaseT = 0; this.emit(T.DEAD, this.sx, this.sz, 0, 0, 0, 0); }
  }
  // ---- 存檔 ----
  snapshot() {
    const s = {}; for (const k of SCALARS) s[k] = this[k];
    s.bossLog = [...this.bossLog];
    const u = new Uint8Array(this.buf); let b = '';
    for (let i = 0; i < u.length; i += 8192) b += String.fromCharCode.apply(null, u.subarray(i, i + 8192));
    return { v: 1, s, b: btoa(b) };
  }
  restore(o) {
    if (!o || o.v !== 1 || !o.s || !o.s.bossLog) return false;
    let b; try { b = atob(o.b); } catch { return false; } if (b.length !== BYTES) return false;
    const u = new Uint8Array(this.buf); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    for (const k of SCALARS) this[k] = o.s[k] ?? 0;
    for (let i = 0; i < 3; i++) this.bossLog[i] = o.s.bossLog[i];
    return true;
  }
  hash() {
    const u = new Uint32Array(this.buf); let h = 2166136261;
    for (let i = 0; i < u.length; i++) h = Math.imul(h ^ u[i], 16777619);
    for (const k of SCALARS) h = Math.imul(h ^ Math.round((this[k] || 0) * 1000), 16777619);
    return h >>> 0;
  }
}
export function turn(a, b, k) {
  let d = b - a; while (d > Math.PI) d -= 6.283185307; while (d < -Math.PI) d += 6.283185307;
  return a + d * k;
}
