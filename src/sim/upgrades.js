// 升級三選一
import { PH, T, MA } from './const.js';
import data from '../../data/upgrades.json';
import waves from '../../data/waves.json';
const G = data.gain, IT = data.items;

function weightOk(w, k) {
  const u = IT[k]; let own = 0; for (let f = 0; f < 5; f++) own += w.famOwn[f];
  if (u.type === 'new') return !w.famOwn[u.fam] && own < 3;
  if (u.type === 'fam') return !!w.famOwn[u.fam] && w.taken[k] < 3;
  return w.taken[k] < (u.max || 3);
}
export function stepUpgrades(w) {
  if (w.choosing) {
    const p = w.input.pick; if (p < 0 || p > 2 || w.opts[p] < 0) return;
    w.input.pick = -1; apply(w, w.opts[p]); w.choosing = 0; w.emit(T.CHOSEN, p, w.opts[p], 0, 0, 0, 0); return;
  }
  if (w.kills < w.upNext || w.phase === PH.CLEAR || w.phase >= PH.DEAD || w.hyT > 0 || w.sacN > 0 || w.stress) return;
  w.upN++; w.upNext += waves.upgradeBase + waves.upgradeStep * w.upN;
  let own = 0; for (let f = 0; f < 5; f++) own += w.famOwn[f];
  w.opts[0] = w.opts[1] = w.opts[2] = -1; let n = 0;
  const has = k => w.opts[0] === k || w.opts[1] === k || w.opts[2] === k;
  const draw = ok => { let c = 0; for (let k = 0; k < IT.length; k++) if (weightOk(w, k) && !has(k) && ok(IT[k])) c++; if (!c) return; let r = Math.floor(w.rnd() * c); for (let k = 0; k < IT.length; k++) if (weightOk(w, k) && !has(k) && ok(IT[k]) && r-- === 0) { w.opts[n++] = k; return; } };
  // 第一次必出新族；還沒滿 3 族時每次都給一張新族
  if (own < 3) draw(u => u.type === 'new'); if (w.upN === 1) draw(u => u.type === 'new');
  if (n < 3) draw(u => u.type === 'fam'); if (n < 3) draw(u => u.type === 'cmd'); while (n < 3) { const b = n; draw(() => true); if (n === b) break; }
  w.choosing = 1; w.input.pick = -1; w.emit(T.UPG, w.upN, 0, 0, 0, 0, 0);
}
// 選卡上的數字：選了之後，這一項比現在多幾成
export function gain(w, k) {
  const u = IT[k], f = u.fam, pc = v => `+${Math.round(v * 100)}%`; let own = 0; for (let i = 0; i < 5; i++) own += w.famOwn[i]; if (u.type === 'new') return ['全軍', pc(G * 0.5 / w.dmgAll)]; // 新族加入時全軍傷害也會提高（見 apply）
  if (u.type === 'fam') return u.stat === 'dmg' ? ['傷害', pc(G * own / (w.dmgAll + w.famDmg[f]))] : u.stat === 'area' ? ['範圍', pc(0.25 / w.famArea[f])] : u.stat === 'rate' ? ['出手', pc(0.22 / w.famRate[f])] : ['耐打', pc(0.5)];
  return u.stat === 'all' ? ['傷害', pc(G / w.dmgAll)] : u.stat === 'charge' ? ['衝鋒', pc(0.35 / w.chargeUp)] : u.stat === 'sac' ? ['獻祭', pc(0.5 / w.sacUp)] : u.stat === 'ward' ? ['護身', pc(0.3 / w.wardUp)] : ['出手', pc(0.12 / w.rateAll)];
}
function apply(w, k) {
  const u = IT[k]; w.taken[k]++; let own = 0; for (let f = 0; f < 5; f++) own += w.famOwn[f];
  if (u.type === 'new') { w.famOwn[u.fam] = 1; w.dmgAll += G * 0.5; return; }
  if (u.type === 'fam') {
    const f = u.fam, g = G * own; // 只強化一族，幅度依族數補足
    if (u.stat === 'dmg') w.famDmg[f] += g; else if (u.stat === 'area') { w.famArea[f] += 0.25; w.famDmg[f] += g * 0.6; } else if (u.stat === 'rate') { w.famRate[f] += 0.22; w.famDmg[f] += g * 0.5; } else { w.famHp[f] += 0.6; w.famDmg[f] += g * 0.7; for (let i = 0; i < MA; i++) if (w.alive[i] && w.kind[i] === f) { w.maxhp[i] *= 1.5; w.hp[i] *= 1.5; } }
    return;
  }
  if (u.stat === 'all') w.dmgAll += G; else if (u.stat === 'charge') { w.chargeUp += 0.35; w.dmgAll += G * 0.65; } else if (u.stat === 'sac') { w.sacUp += 0.5; w.dmgAll += G * 0.65; } else if (u.stat === 'ward') { w.wardUp += 0.3; w.shp = Math.min(w.shpMax, w.shp + 30); w.dmgAll += G * 0.65; } else { w.rateAll += 0.12; w.dmgAll += G * 0.5; }
}
