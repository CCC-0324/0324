// 邏輯亂數測試：node tools/fuzz.mjs 局數 起始種子 [從第幾局開始]。隨機搖桿與技能，每一步檢查不變量
import { build } from 'esbuild'; import path from 'node:path'; import fs from 'node:fs';
const N = +(process.argv[2] || 20), S0 = +(process.argv[3] || 1), I0 = +(process.argv[4] || 0); fs.mkdirSync('.tmp', { recursive: true }); const out = path.resolve(`.tmp/fuzz.${process.pid}.mjs`);
await build({ stdin: { contents: "export { World } from './src/sim/world.js'; export * as K from './src/sim/const.js'; export { quota } from './src/sim/souls.js';", resolveDir: process.cwd() }, bundle: true, format: 'esm', outfile: out, loader: { '.json': 'json' }, logLevel: 'error' });
const { World, K, quota } = await import(out); fs.unlinkSync(out); const { MA, NU, BOSS, PH } = K, bad = new Map(), note = (k, i, w) => { if (!bad.has(k)) bad.set(k, `局 ${i} 秒 ${w.time.toFixed(1)} 關 ${w.stage + 1}`); };
const res = { 走到關: [0, 0, 0], 破關: 0, 倒下: 0, 步: 0, 最多: 0, 金階最多: 0 };
for (let i = I0; i < I0 + N; i++) {
  let s = (S0 + i) * 48271 % 2147483647; const r = () => (s = s * 16807 % 2147483647) / 2147483647, god = i % 2; const w = new World(S0 + i, { axis: i % 3 ? 1 : 0 }); let mx = 0, mz = 0, hold = 0;
  for (let k = 0; k < 60 * 900; k++) {
    if (--hold < 0) { hold = r() * 90 | 0; const a = r() * 6.283, m = r() < 0.2 ? 0 : r(); mx = Math.cos(a) * m; mz = Math.sin(a) * m; } w.input.x = mx; w.input.z = mz; if (r() < 0.004) w.input.charge = true; if (r() < (i % 4 < 2 ? 0.002 : 0.0002)) w.input.sac = true; if (r() < 0.01) w.input.hy = true; if (w.choosing && r() < 0.05) w.input.pick = r() * 3 | 0; if (god) { w.shp = w.shpMax; }
    w.step(); res.步++;
    if (k % 10 === 0) {
      let a = 0, e = 0; const t = [0, 0, 0, 0, 0]; for (let j = 0; j < NU; j++) if (w.alive[j]) { if (j < MA) { a++; t[w.tier[j]]++; } else if (j !== BOSS) e++; if (!Number.isFinite(w.x[j] + w.z[j] + w.vx[j] + w.vz[j] + w.hp[j] + w.yaw[j])) note('單位有壞掉的數值', i, w); if (Math.abs(w.x[j]) > 90 || Math.abs(w.z[j]) > 90) note('單位跑出場外', i, w); if (w.hp[j] > w.maxhp[j] * 1.001) note('血量超過上限', i, w); }
      if (a !== w.nA) note('我方隻數和計數器不符', i, w); if (e !== w.nE && e + w.alive[BOSS] !== w.nE) note('敵方隻數和計數器不符', i, w); if (a > 100) note('超過一百隻', i, w); for (let q = 2; q <= 4; q++) if (t[q] > quota(w, q)) note(`第 ${q} 階超過名額 ${t[q]}`, i, w);
      for (const q of ['sx', 'sz', 'shp', 'souls', 'gauge', 'time']) if (!Number.isFinite(w[q])) note(q + ' 壞掉', i, w); if (w.gauge < 0 || w.souls < 0) note('魂或計量變負', i, w); res.最多 = Math.max(res.最多, a); res.金階最多 = Math.max(res.金階最多, t[4]);
    }
    if (w.phase === PH.DEAD || w.phase === PH.WIN) break;
  }
  res.走到關[w.stage]++; if (w.phase === PH.WIN) res.破關++; if (w.phase === PH.DEAD) res.倒下++;
}
console.log(JSON.stringify(res)); process.exitCode = bad.size ? 1 : 0; console.log(bad.size ? [...bad].map(([k, v]) => `壞：${k}（${v}）`).join('\n') : '不變量全部成立');
