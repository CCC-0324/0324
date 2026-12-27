// 無畫面模擬：node tools/sim.mjs [種子數] [--v]。用 worker 平行跑。
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
export async function runSeeds(seeds, { from = 1, axis = null, sac = false } = {}) {
  const { loadSim } = await import('./bundle-sim.mjs'); const mod = path.resolve(await loadSim());
  const N = Math.min(os.cpus().length, seeds), out = []; let next = 0;
  await Promise.all(Array.from({ length: N }, () => new Promise((ok, no) => {
    const wk = new Worker(new URL(import.meta.url), { workerData: { mod } });
    const give = () => next < seeds ? wk.postMessage({ seed: from + next, axis: axis ?? (next % 2), sac, i: next++ }) : wk.terminate().then(ok);
    wk.on('message', r => { out[r.i] = r; give(); }); wk.on('error', no); give();
  })));
  return out;
}
export const med = a => { const b = a.filter(x => x > 0).sort((x, y) => x - y); return b.length ? b[b.length >> 1] : NaN; };
export function summarize(rs) {
  const boss = [0, 1, 2].map(k => med(rs.map(r => r.boss[k])));
  return { full: med(rs.map(r => r.full)), quota: med(rs.map(r => r.quota)), boss, win: rs.filter(r => r.win).length / rs.length, kills: med(rs.filter(r => r.win).map(r => r.kills)), msAvg: rs.reduce((a, r) => a + r.msAvg, 0) / rs.length, msMax: Math.max(...rs.map(r => r.msP999)), hy: med(rs.filter(r => r.win).map(r => r.hy)), ups: med(rs.filter(r => r.win).map(r => r.ups)) };
}
if (!isMainThread) {
  const { World, Bot, PH } = await import(pathToFileURL(workerData.mod));
  parentPort.on('message', ({ seed, axis, sac, i }) => { // sac：冷卻一好就按「祭」的玩家
    const w = new World(seed, { axis }), b = new Bot(seed); const ts = []; let n = 0, dead = null; const tl = [], tier = [0, 0, 0, 0, 0]; let gold = 0;
    while (w.phase < PH.DEAD && w.time < 1100 && n++ < 60000) { b.act(w); if (sac && !w.choosing) w.input.sac = w.sacCd <= 0 && b.near > 4; if (n % 30 === 0) { let g = 0; for (let k = 0; k < 100; k++) if (w.alive[k]) { if (!tier[w.tier[k]]) tier[w.tier[k]] = w.time; if (w.tier[k] === 4) g++; } gold = Math.max(gold, g); } const t = performance.now(); w.step(); ts.push(performance.now() - t); if (n % 900 === 0) tl.push(`${Math.round(w.time)}s A${w.nA} E${w.nE} hp${Math.round(w.shp)} k${w.kills} lost${w.lost}`); }
    const s = ts.slice(300).sort((a, b) => a - b);
    parentPort.postMessage({ i, seed, axis, win: w.phase === PH.WIN, stage: w.stage + 1, time: w.time, full: w.fullT, quota: w.quotaT, boss: [...w.bossLog], bossLeft: w.bossOn ? w.hp[300] / w.maxhp[300] : 0, kills: w.kills, tier, gold, hy: w.hyN, ups: w.upN, dmgAll: w.dmgAll, lost: w.lost, hash: w.hash(), msAvg: s.reduce((a, b) => a + b, 0) / s.length, msP999: s[Math.floor(s.length * 0.999)], msMax: s[s.length - 1], tl });
  });
} else if (process.argv[1]?.endsWith('sim.mjs')) {
  const n = +(process.argv[2] || 20), t = Date.now(), rs = await runSeeds(n);
  for (const r of rs) { console.log(`#${r.seed} ax${r.axis} ${r.win ? '通關' : `倒在 ${r.stage}`} t=${r.time.toFixed(0)} 滿編=${r.full.toFixed(0)} 名額=${r.quota.toFixed(0)} boss=${r.boss.map(x => x.toFixed(0))} 剩${(r.bossLeft * 100).toFixed(0)}% 擊倒=${r.kills} 夜行=${r.hy} 升級=${r.ups} 損失=${r.lost} ms=${r.msAvg.toFixed(2)}/${r.msMax.toFixed(1)}`); if (process.argv.includes('--v')) console.log('   ' + r.tl.join(' | ')); }
  console.log(summarize(rs), `${((Date.now() - t) / 1000).toFixed(1)}s`);
}
