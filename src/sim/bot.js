// 簡單走位 bot：朝敵群邊緣走、避開警示圈、有技能就放
import { MA, BOSS, NU, MZ, PH, E } from './const.js';
import units from '../../data/units.json';
import upgrades from '../../data/upgrades.json';
import { bounds } from './waves.js';
export class Bot {
  constructor(seed = 7) { this.s = seed; this.t = 0; this.dx = 0; this.dz = 0; this.picks = 0; }
  rnd() { this.s = (this.s * 1103515245 + 12345) & 0x7fffffff; return this.s / 0x7fffffff; }
  act(w) {
    const I = w.input;
    if (w.choosing) { if (I.pick < 0) { let p = Math.floor(this.rnd() * 3); if (upgrades.items[w.opts[0]].type === 'new') p = Math.floor(this.rnd() * 2); while (w.opts[p] < 0) p--; I.pick = p; } return; }
    if (this.t-- <= 0) {
      this.t = 8; let cx = 0, cz = 0, n = 0, near = 0, ass = 0;
      for (let i = MA; i < NU; i++) if (w.alive[i]) { const dx = w.x[i] - w.sx, dz = w.z[i] - w.sz, d = Math.hypot(dx, dz); if (d < w.armyR + 3) near++; if (w.kind[i] === E.ASSASSIN && i !== BOSS && d < w.armyR + 3) ass++; const k = 1 / (4 + d); cx += dx / (d || 1) * k; cz += dz / (d || 1) * k; n += k; }
      this.near = near; let dx = n ? cx / n : 0, dz = n ? cz / n : 0; const b = bounds(w.stage);
      dx -= w.sx / b.hw * 0.35; dz -= w.sz / b.hl * 0.35; const m = Math.hypot(dx, dz);
      if (m < 0.12 || ass > 1 || near > 26) { dx = dz = 0; } else { dx /= m; dz /= m; }
      if (w.bossOn) { const bx = w.x[BOSS] - w.sx, bz = w.z[BOSS] - w.sz, bd = Math.hypot(bx, bz) || 1; const s = bd > 7.5 ? 1 : bd < 5.5 ? -1 : 0; dx = bx / bd * s - bz / bd * 0.4; dz = bz / bd * s + bx / bd * 0.4; }
      this.dx = dx; this.dz = dz;
    }
    let x = this.dx, z = this.dz;
    // 反應沒那麼快：警示出現 0.5 秒後才閃
    for (let k = 0; k < MZ; k++) if (w.zAlive[k] && w.zT[k] > 0.5) { const dx = w.sx - w.zX[k], dz = w.sz - w.zZ[k], d = Math.hypot(dx, dz) || 1; if (w.zType[k] === 3 || w.zType[k] === 4) { const s = Math.sin(w.zYaw[k]) * dz - Math.cos(w.zYaw[k]) * dx > 0 ? 1 : -1; if (d < w.zLen[k] + 1) { x = -Math.cos(w.zYaw[k]) * s; z = Math.sin(w.zYaw[k]) * s; } } else if (d < w.zR[k] + 0.5) { x = dx / d; z = dz / d; } }
    I.x = x; I.z = z;
    I.charge = w.chargeCd <= 0 && (this.near > 6 || w.bossOn) && (x || z) !== 0;
    I.sac = w.sacCd <= 0 && w.nA > 60 && (this.near > 45 || (w.bossOn && w.nA >= 98 && w.phaseT > 4 && w.stage < 1));
    I.hy = w.gauge >= units.gauge && (this.near > 15 || w.bossOn);
  }
}
