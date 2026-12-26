// 聲音檢查：自動打 N 秒，量主輸出的峰值與均方根，統計各音色播放次數 node tools/audio.mjs [秒=20]
import { createRequire } from 'node:module'; import path from 'node:path'; import { ARGS } from './shot1.mjs'; const { chromium } = createRequire(import.meta.url)('playwright');
const SEC = +(process.argv[2] || 20), b = await chromium.launch({ args: [...ARGS, '--autoplay-policy=no-user-gesture-required'] });
await Promise.all([['開場', 0], ['混戰', 330], ['Boss', 455], ['大招', 600]].map(async ([name, t0]) => {
  const p = await b.newPage({ viewport: { width: 300, height: 500 } }), err = []; p.on('pageerror', e => err.push(String(e.stack).slice(0, 300))); p.on('console', m => { if (m.type() === 'error') err.push(m.text().slice(0, 300)); });
  await p.goto(`file://${path.resolve(process.env.HTML || 'dist/index.html')}?auto=1&seed=4&q=5&debug=1`); await p.waitForFunction('window.__ready', null, { timeout: 60000 });
  const r = await p.evaluate(async ([sec, t0]) => {
    const h = window.__hy, w = h.w, a = h.au; if (t0) { const X = h; w.time = t0; w.stageT = t0 % 250; w.stage = Math.floor(t0 / 250); X.R.setStage(w.stage); w.kills = t0 * 9; for (let k = 0; k < 12000 && w.nA < 90; k++) { w.souls = 99; w.shp = 100; h.st.bot.act(w); w.step(); if (w.choosing) { h.st.bot.act(w); w.step(); } } h.R.dir.tail = w.evHead; if (t0 > 590) setTimeout(() => { w.gauge = 300; w.input.hy = true; w.step(); w.input.hy = false; }, 1500); }
    a.log = []; a.unlock(); const c = a.c, an = c.createAnalyser(); an.fftSize = 2048; a.out.connect(an); const d = new Float32Array(2048); let pk = 0, sq = 0, n = 0, clip = 0, vm = 0; const T = performance.now();
    await new Promise(res => { const f = () => { an.getFloatTimeDomainData(d); for (const v of d) { pk = Math.max(pk, Math.abs(v)); sq += v * v; n++; if (Math.abs(v) >= 0.999) clip++; } vm = Math.max(vm, a.v.length); if (performance.now() - T > sec * 1000) res(); else setTimeout(f, 40); }; f(); });
    const cnt = {}; for (const x of a.log) cnt[x] = (cnt[x] || 0) + 1; return { state: c.state, pk: +pk.toFixed(3), rms: +Math.sqrt(sq / n).toFixed(3), clip: +(clip / n * 100).toFixed(3) + '%', vm, t: Math.round(w.time), 大招次數: w.hyN, cnt };
  }, [SEC, t0]); console.log(name, JSON.stringify(r).replace(/"/g, ''), err.length ? '錯誤 ' + [...new Set(err)].join('\n') : '');
})); await b.close();
