// 完整驗證（PROMPT.md 第 11 節）。npm run verify；只跑部分：node tools/verify.mjs --only sim,perf
// 項目：build 打包、logic 邏輯耗時、sim 完整對局、same 同種子一致、view 三種尺寸與斷網、budget S03/S06 預算、soak 自動玩 10 分鐘、save 存檔與繪圖環境重建、touch 觸控
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { pathToFileURL } from 'node:url';
import { ARGS } from './shot1.mjs'; import { runSeeds, summarize } from './sim.mjs'; import { loadSim } from './bundle-sim.mjs';
const { chromium } = createRequire(import.meta.url)('playwright'), only = (process.argv[process.argv.indexOf('--only') + 1] || '').split(',').filter(x => x && process.argv.includes('--only')), on = k => !only.length || only.includes(k);
const fails = [], T0 = Date.now(), URL_ = 'file://' + path.resolve('dist/index.html'); let total = 0;
const ok = (name, pass, info = '') => { total++; console.log(`${pass ? '  通過' : '✗ 失敗'}  ${name}${info ? `　${info}` : ''}`); if (!pass) fails.push(`${name}　${info}`); };
const inR = (v, a, b) => v >= a && v <= b, f1 = v => (+v).toFixed(1), sec = () => ((Date.now() - T0) / 1000).toFixed(0) + 's';
let simP; const simMod = () => simP ||= loadSim('.tmp/sim_v.mjs').then(f => import(pathToFileURL(path.resolve(f)))); // 開頭就打包一次，全程用同一份：中途改原始碼不會讓模擬和 dist 對不起來
const run = async (k, fn) => { if (!on(k)) return; try { await fn(); } catch (e) { ok(`${k} 執行完成`, false, String(e.stack || e).slice(0, 400)); } };

// ---- 打包 ----
if (!on('build')) execFileSync('node', ['tools/build.mjs']); // 只跑部分項目時也要測現在的程式，不能測到舊檔
await run('build', async () => {
  execFileSync('node', ['tools/build.mjs']); const html = fs.readFileSync('dist/index.html', 'utf8'), mb = fs.statSync('dist/index.html').size / 1048576;
  ok('打包成功，12 MB 以內', mb <= 12, `${mb.toFixed(2)} MB`);
  const ext = [...html.matchAll(/(?:src|href)\s*=\s*["']?(https?:)?\/\/|url\(\s*["']?https?:|@import|(?:fetch|importScripts|WebSocket|EventSource)\(\s*["'`]https?:/g)].map(m => m[0]); ok('沒有指向外部資源的標記', !ext.length, ext.slice(0, 3).join(' '));
const three = fs.readdirSync('src/sim').filter(f => /from ['"](three|\.\.\/render|\.\.\/ui)/.test(fs.readFileSync('src/sim/' + f, 'utf8'))).join(' '); ok('模擬層沒有引用 three', !three, three);
});

await simMod();

// ---- 邏輯耗時：先單獨跑，不和別的工作搶 CPU ----
// 同一段滿編混戰重跑 3 次，逐步取最小值：結果可重現的運算才算進去，作業系統排程與記憶體回收的雜訊會被濾掉
await run('logic', async () => {
  const { World, Bot, PH } = await simMod(); const best = [];
  for (let r = 0; r < 3; r++) { const w = new World(5, { axis: 1 }), b = new Bot(5); let n = 0; while (w.phase < PH.DEAD && n < 24000) { b.act(w); const t = performance.now(); w.step(); const d = performance.now() - t; best[n] = Math.min(best[n] ?? 1e9, d); n++; } }
  const a = best.reduce((x, y) => x + y, 0) / best.length, m = Math.max(...best); ok('邏輯每步平均 2 ms 以內', a <= 2, `${a.toFixed(2)} ms（${best.length} 步）`); ok('邏輯最慢一步 6 ms 以內', m <= 6, `${m.toFixed(2)} ms`);
});

// ---- 20 個種子完整對局 ----
await run('sim', async () => {
  const rs = await runSeeds(20), s = summarize(rs); ok('滿編中位數 150–210 秒', inR(s.full, 150, 210), f1(s.full)); ok('名額全滿 480–600 秒', inR(s.quota, 480, 600), f1(s.quota)); s.boss.forEach((b, i) => ok(`第 ${i + 1} 關 Boss 戰 30–55 秒`, inR(b, 30, 55), f1(b))); ok('通關率 40–70%', inR(s.win, .4, .7), `${(s.win * 100).toFixed(0)}%（20 局）`);
  { const g = rs.filter(r => r.quota && r.hy >= 3 && r.time > r.quota + 150).map(r => r.gold); ok('名額全滿後軍團還會繼續長（金階超過 4 隻）', g.length > 5 && g.every(v => v >= 6), `${g.length} 局，金階最多 ${g.join('、')}`); } // 真機回饋：名額滿了以後數字再也不動
});
await run('sim', async () => { // 真機回饋：一直按「祭」的人玩兩輪都看不到白階。這種玩法也要能長出高階
  const rs = await runSeeds(4, { from: 1, sac: true }), T = t => rs.map(r => r.tier[t] ? r.tier[t].toFixed(0) : '沒有').join('、'), c = t => rs.filter(r => r.tier[t]).length; ok('冷卻好就獻祭，也看得到白階', c(3) === 4, `首次出現（秒）${T(3)}`); ok('冷卻好就獻祭，也看得到金階', c(4) >= 3, `首次出現（秒）${T(4)}`);
});
await run('same', async () => {
  const [a, b] = await Promise.all([runSeeds(4, { from: 41 }), runSeeds(4, { from: 41 })]); ok('同種子跑兩次結果相同', a.every((r, i) => r.hash === b[i].hash && r.kills === b[i].kills), a.map(r => r.hash.toString(16)).join(' '));
  const { World, Bot } = await simMod(); const w = new World(9, { axis: 1 }), bt = new Bot(9); for (let i = 0; i < 9000; i++) { bt.act(w); w.step(); } const s = JSON.parse(JSON.stringify(w.snapshot())), v = new World(1, { axis: 1 }); v.restore(s); const idle = q => { q.input.x = .3; q.input.z = -.6; q.input.pick = q.choosing ? 0 : -1; q.step(); }; for (let i = 0; i < 1500; i++) { idle(w); idle(v); } ok('讀檔後繼續跑，與沒中斷的結果相同', w.hash() === v.hash(), w.hash().toString(16));
});
// 隨機操作 3 局，每一步檢查隻數、名額、數值；第 1011 號種子曾抓到合成中被打死造成隻數少算
await run('fuzz', async () => { let o; try { o = execFileSync('node', ['tools/fuzz.mjs', '3', '1000', '10'], { encoding: 'utf8' }); } catch (e) { o = String(e.stdout || e); } ok('隨機操作 3 局，隻數、名額、數值都沒有壞掉', /不變量全部成立/.test(o), o.trim().split('\n').pop().slice(0, 160)); });

// ---- 發燙：真機回饋（iPad 玩久了會燙、忽冷忽熱）----
await run('heat', async () => {
  const { Quality } = await import('../src/render/quality.js'), go = (q, sec, ms) => { for (let t = 0; t < sec * 1000; t += ms) q.frame(ms); };
  { const q = new Quality(), s = []; for (let i = 0; i < 6; i++) { go(q, 240, 16.7); q.between(); s.push(q.L.px); } ok('標準畫面跑得再順，過關也不加畫素', s.every(v => v === 1.6e6), `${s.map(v => v / 1e4 + ' 萬').join('、')}`); }
  { const q = new Quality(); go(q, 200, 16.7); go(q, 6, 24); const a = q.lv; for (let i = 0; i < 4; i++) { go(q, 240, 16.7); q.between(); } ok('跑久了才變慢（多半是熱降頻）：降一級後不再升回去', a === 3 && q.lv === 3, `${a} → ${q.lv}`); }
  { const q = new Quality(); q.mode('fine'); const a = q.L.px; go(q, 20, 16.7); q.between(); const b = q.L.px; q.mode(''); ok('選「清晰」才會加畫素，切回標準就降回來', a === 2.4e6 && b === 4e6 && q.L.px === 1.6e6, `${a / 1e4} 萬 → ${b / 1e4} 萬 → ${q.L.px / 1e4} 萬`); }
  { const q = new Quality(); q.mode('eco'); go(q, 60, 33.4); ok('省電模式每秒 30 格，不會被當成跑不動而降級', q.lv === 2 && !q.capped, `等級 ${q.lv}`); }
});

// ---- 瀏覽器 ----
let B = null, B2 = null; const need = ['view', 'budget', 'soak', 'save', 'touch', 'pace'].some(on); const launch = () => chromium.launch({ args: [...ARGS, '--enable-precise-memory-info', '--js-flags=--expose-gc'] }); if (need) B = await launch(); if (on('soak')) B2 = await launch(); // 自動玩 10 分鐘用自己的瀏覽器：同一個瀏覽器只有一條繪圖執行緒，會把預算段的開頁餓到逾時
const open = async (q, W, H, { br = B, ...o } = {}) => { const c = await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, ...o }), p = await c.newPage(); p.err = []; p.req = []; p.on('pageerror', e => p.err.push(String(e.stack).slice(0, 300))); p.on('console', m => { if (m.type() === 'error') p.err.push(m.text().slice(0, 300)); }); p.on('request', r => { if (!/^(file|data|blob):/.test(r.url())) p.req.push(r.url()); }); await c.setOffline(true); await p.goto(`${URL_}?${q}`); await p.waitForFunction('window.__ready', null, { timeout: 90000 }); return p; };
const lum = async (p, buf) => p.evaluate(async b => { const im = await createImageBitmap(await (await fetch('data:image/png;base64,' + b)).blob()), c = new OffscreenCanvas(64, 64), x = c.getContext('2d'); x.drawImage(im, 0, 0, 64, 64); const d = x.getImageData(0, 0, 64, 64).data; let s = 0, s2 = 0; for (let i = 0; i < d.length; i += 4) { const l = (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11); s += l; s2 += l * l; } const n = d.length / 4; return [s / n, Math.sqrt(s2 / n - (s / n) ** 2)]; }, buf.toString('base64'));

const view = () => run('view', async () => {
  await Promise.all([['直式手機', 402, 874], ['橫式手機', 874, 402], ['iPad 橫式', 1180, 820], ['iPad 直式', 820, 1180]].map(async ([n, W, H]) => {
    const p = await open('q=5&debug=1', W, H, { hasTouch: true }); await p.waitForTimeout(700); const a = await lum(p, await p.screenshot()); await p.evaluate(() => { __hy.game.start(); }); await p.waitForFunction('window.__hy.w.time>2.5', null, { timeout: 60000 }); const b = await lum(p, await p.screenshot());
    ok(`${n} ${W}×${H} 沒有錯誤`, !p.err.length, [...new Set(p.err)].slice(0, 2).join(' | ')); ok(`${n} 斷網能開、沒有外部請求`, !p.req.length, p.req.slice(0, 2).join(' ')); ok(`${n} 畫面不是全黑或全白`, [a, b].every(([m, d]) => m > 4 && m < 235 && d > 4), `標題 ${f1(a[0])}±${f1(a[1])}、遊戲 ${f1(b[0])}±${f1(b[1])}`); await p.context().close();
  }));
});

const budget = () => run('budget', async () => {
  await Promise.all([['S03', 402, 874, 2], ['S08', 1180, 820, 1.4], ['S09', 1180, 820, 1.4]].map(async ([id, W, H, dsf]) => { const p = await open(`shot=${id}&q=2&debug=1&view=1.8`, W, H, { deviceScaleFactor: dsf }), m = await p.evaluate(() => window.__X.measure()), t = `視野最遠 ${id} ${W}×${H}`; ok(`${t} 繪製 50、三角面 25 萬、半透明 2.5 層、貼圖 60 MB 以內`, m.calls <= 50 && m.tris <= 250000 && m.over <= 2.5 && m.texMB + m.geoMB <= 60, `${m.calls}、${m.tris}、${m.over.toFixed(2)}、${(m.texMB + m.geoMB).toFixed(1)}`); await p.context().close(); }));
  for (const pair of [[['S03', 402, 874, 2], ['S03', 1180, 820, 1.4]], [['S06', 402, 874, 2], ['S06', 1180, 820, 1.4]]]) await Promise.all(pair.map(async ([id, W, H, dsf]) => { // 一次兩頁：四頁同開加上自動玩，軟體繪圖要 90 秒以上才開得完
    const p = await open(`shot=${id}&q=2&debug=1`, W, H, { deviceScaleFactor: dsf }); let m = null, n = 0; const one = async () => { const r = await p.evaluate(() => window.__X.measure()); n++; m = m ? Object.fromEntries(Object.entries(r).map(([k, v]) => [k, typeof v === 'number' ? Math.max(v, m[k]) : v])) : r; };
    await one(); if (id === 'S03') { const s = await p.evaluate(() => window.__X.seen()); for (const [k, v] of Object.entries(s)) if (k !== 'noise') ok(`${id} ${W}×${H} ${k}真的畫在畫面上`, v > 0.2 + s.noise * 2, `佔畫面 ${v.toFixed(2)}%，畫面雜訊 ${s.noise.toFixed(2)}%`); } const F = await p.evaluate(() => window.__frames); for (let i = 1; i < F; i++) { await p.evaluate(k => window.__frame(k), i); await one(); }
    const t = `${id} ${W}×${H}`; ok(`${t} 繪製 50 以內`, m.calls <= 50, `${m.calls}（${n} 格取最大）`); ok(`${t} 三角面 25 萬以內`, m.tris <= 250000, `${m.tris}`); ok(`${t} 粒子 2,000 以內`, m.parts <= 2000, `${m.parts}`); ok(`${t} 半透明平均 2.5 層以內`, m.over <= 2.5, `${m.over.toFixed(2)}（單點最多 ${m.overMax.toFixed(0)}）`); ok(`${t} 貼圖與動作資料 60 MB 以內`, m.texMB + m.geoMB <= 60, `${f1(m.texMB)}＋${f1(m.geoMB)} MB，${m.texN} 張`); ok(`${t} 中畫質 160 萬畫素以內`, m.px <= 1.605e6 && m.q === '中', `${m.px}`); ok(`${t} 沒有錯誤`, !p.err.length, p.err.slice(0, 2).join(' | ')); if (id === 'S03') ok(`${t} 滿編 100 對 200`, m.A >= 97 && m.E >= 180, `${m.A} 對 ${m.E}`); await p.context().close();
  }));
});

// 自動玩 10 分鐘（遊戲時間；軟體繪圖太慢，用快轉跑同樣多的邏輯步與演出）。倒下或通關就再開一局
const soak = () => run('soak', async () => {
  const p = await open('auto=1&seed=5&q=5&fast=10&debug=1', 320, 480, { br: B2 }), cdp = await p.context().newCDPSession(p); let played = 0, last = 0; const S = [];
  await p.evaluate(() => { window.__idle = setInterval(() => { const h = __hy; if (h.st.mode === 'dead' || h.st.mode === 'win') { h.game.start(); } }, 200); }); const t0 = Date.now();
  while (played < 600 && Date.now() - t0 < 420000) {
    await p.waitForTimeout(1500); const s = await p.evaluate(() => { const { w, R, st } = __hy, i = R.gl.info.memory; return { t: w.time, st: w.stage, ph: w.phase, g: i.geometries, x: i.textures, m: st.mode, load: R.stage.job.some(Boolean) }; }); played += s.t >= last ? s.t - last : s.t; last = s.t;
    if (s.m === 'play' && !s.load && s.ph < 2 && (!S.length || played - S[S.length - 1].at > 45)) { await cdp.send('HeapProfiler.collectGarbage'); const h = (await cdp.send('Runtime.getHeapUsage')).usedSize / 1048576; S.push({ at: played, h, g: s.g, x: s.x, st: s.st + 1 }); }
  }
  const q = S.slice(2), n = q.length, k = Math.max(1, n >> 2), mean = a => a.reduce((x, y) => x + y, 0) / a.length, a = mean(q.slice(0, k).map(s => s.h)), b = mean(q.slice(-k).map(s => s.h)); ok('自動玩滿 10 分鐘', played >= 600, `${f1(played / 60)} 分鐘、${S.length} 次取樣`); ok('記憶體沒有持續上升', b - a < 3, `${f1(a)} → ${f1(b)} MB`); ok('geometry 數量不變', new Set(q.map(s => s.g)).size === 1, [...new Set(q.map(s => s.g))].join('/')); ok('texture 數量不變', new Set(q.map(s => s.x)).size === 1, q.map(s => `關${s.st}:${s.x}`).join(' ')); ok('自動玩沒有錯誤', !p.err.length, p.err.slice(0, 2).join(' | ')); await p.context().close();
});

const save = () => run('save', async () => {
  const p = await open('q=5&debug=1&seed=3', 402, 874); await p.evaluate(() => { __hy.game.start(); }); await p.waitForFunction('window.__hy.w.time>4', null, { timeout: 60000 }); const a = await p.evaluate(() => { __hy.Save.snap(__hy.w, __hy.st.stage0); return { k: __hy.w.kills, t: __hy.w.time, n: __hy.w.nA }; });
  await p.evaluate(() => { __hy.game.pause(); }); await p.context().setOffline(false); await p.reload(); await p.waitForFunction('window.__ready', null, { timeout: 60000 }); const btn = await p.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.offsetParent).map(b => b.textContent)); const hit = p.locator('button', { hasText: '接著走' }).first(); const has = await hit.count(); if (has) await hit.click(); await p.waitForFunction('window.__hy.st.mode==="play"', null, { timeout: 15000 }).catch(() => {});
  const b = await p.evaluate(() => ({ k: __hy.w.kills, t: __hy.w.time, n: __hy.w.nA, m: __hy.st.mode })); ok('重新整理後能從原處接續', b.m === 'play' && b.t >= a.t - .1 && b.t < a.t + 6 && b.k >= a.k, `${f1(a.t)}s/${a.k} → ${f1(b.t)}s/${b.k}，按鈕 ${btn.join('、')}`);
  await p.waitForFunction('!(window.__hy.R.inkIn>0)&&!(window.__hy.R.ink>.01)&&window.__hy.R.dir.dim>.95', null, { timeout: 30000 }); /* 等接續遊戲的退墨演完再拍基準照 */
  const m0 = await lum(p, await p.screenshot()); await p.evaluate(() => { const e = __hy.R.gl.getContext().getExtension('WEBGL_lose_context'); window.__lc = e; e.loseContext(); }); await p.waitForTimeout(500); const lost = await p.evaluate(() => __hy.lost); await p.evaluate(() => window.__lc.restoreContext()); await p.waitForFunction('window.__hy.st.restored>0&&!window.__hy.lost', null, { timeout: 30000 }).catch(() => {}); await p.evaluate(() => __hy.game.resume()); const f0 = await p.evaluate(() => __hy.st.frames); await p.waitForFunction(f => window.__hy.st.frames > f + 5, f0, { timeout: 30000 }).catch(() => {}); const m1 = await lum(p, await p.screenshot());
  ok('繪圖環境被收回後自動重建', lost && await p.evaluate(() => __hy.st.restored > 0 && !__hy.lost) && Math.abs(m1[0] - m0[0]) < Math.max(8, m0[0] * .35) && m1[1] > 4, `亮度 ${f1(m0[0])}±${f1(m0[1])} → ${f1(m1[0])}±${f1(m1[1])}`); { const e = await p.evaluate(async () => { const { w, game, st } = __hy, wait = t => new Promise(r => setTimeout(r, t)), out = []; for (const ph of [3, 4]) { game.start(); await wait(300); w.phase = ph; w.phaseT = 0; for (let i = 0; i < 80 && !st.ended; i++) await wait(100); const ended = st.ended; game.pause(); const m = st.mode; dispatchEvent(new Event('pagehide')); const kept = !!game.saved(); game.go('title'); await wait(30); game.start(); await wait(3000); out.push([ended, m, kept, st.mode]); } return out; });
    ok('上一局的結算不會追到新的一局', e.every(x => x[0] && x[1] === 'play' && x[3] === 'play'), JSON.stringify(e)); ok('倒下的那一局不留存檔、破關的留著', !e[0][2] && e[1][2]); }
  ok('存檔與重建沒有錯誤', !p.err.filter(e => !/context lost|CONTEXT_LOST/i.test(e)).length, p.err.slice(0, 2).join(' | ')); await p.context().close();
});

const touch = () => run('touch', async () => {
  const p = await open('q=5&debug=1&seed=3', 402, 874, { hasTouch: true, isMobile: true }), cdp = await p.context().newCDPSession(p), T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id = 1]) => ({ x, y, id })) });
  const go = p.locator('button', { hasText: '點燈' }).first(); const g = await go.boundingBox(); await T('touchStart', [[g.x + g.width / 2, g.y + g.height / 2]]); await T('touchEnd', []); await p.waitForFunction('window.__hy.st.mode==="play"', null, { timeout: 10000 }).catch(() => {}); ok('觸控「點燈」能開始', await p.evaluate(() => __hy.st.mode) === 'play');
  await p.waitForFunction('window.__hy.w.time>1', null, { timeout: 60000 });
  // 每一幀開頭記下搖桿值，結尾記下召喚師位置：搖桿有值的那一幀，位置就要變
  await p.evaluate(() => { const R = __hy.R, f = R.frame.bind(R); window.__log = []; R.frame = (...a) => { const x0 = R.rx, z0 = R.rz; f(...a); window.__log.push([__hy.input.x, __hy.input.z, R.rx - x0, R.rz - z0]); }; });
  await T('touchStart', [[110, 600]]); await T('touchMove', [[150, 600]]); await T('touchMove', [[172, 600]]); await p.waitForFunction('window.__log.filter(l=>Math.abs(l[0])>.5).length>4', null, { timeout: 30000 }); const L = await p.evaluate(() => window.__log), i = L.findIndex(l => Math.abs(l[0]) > .5); ok('搖桿有值的同一幀召喚師就移動', L[i][2] > .01, `該幀位移 ${L[i][2].toFixed(3)} m`);
  await T('touchEnd', []); await p.waitForFunction('window.__log.length>0&&Math.abs(window.__log[window.__log.length-1][0])<.01', null, { timeout: 10000 }); const n = await p.evaluate(() => window.__log.length); await p.waitForFunction(k => window.__log.length > k + 6, n, { timeout: 30000 }); const st = (await p.evaluate(k => window.__log.slice(k + 2, k + 6), n)).reduce((a, l) => a + Math.hypot(l[2], l[3]), 0); ok('放開搖桿立刻停下', st < .25, `之後 4 幀共移動 ${st.toFixed(3)} m`);
  // 視野：兩指開合、三段鈕、記住設定；一手搖桿時另一指碰到畫面不能誤觸
  const V = () => p.evaluate(() => __hy.R.cam.view), v0 = await V(); await T('touchStart', [[120, 420, 5], [290, 420, 6]]); for (const d of [70, 55, 42]) await T('touchMove', [[205 - d, 420, 5], [205 + d, 420, 6]]); await T('touchEnd', []); const v1 = await V(); ok('兩指捏合會拉遠', v0 === 1 && v1 > 1.5, `${v0} → ${v1.toFixed(2)}`);
  await T('touchStart', [[160, 420, 5], [250, 420, 6]]); for (const d of [80, 120, 170]) await T('touchMove', [[205 - d, 420, 5], [205 + d, 420, 6]]); await T('touchEnd', []); const v2 = await V(); ok('兩指張開會拉近，有下限', v2 < v1 && v2 >= 0.75, v2.toFixed(2));
  await T('touchStart', [[110, 600, 1]]); await T('touchMove', [[165, 600, 1]]); await p.waitForTimeout(450); await T('touchStart', [[165, 600, 1], [330, 420, 7]]); await T('touchMove', [[165, 600, 1], [300, 300, 7]]); ok('拖著搖桿時另一指碰畫面不會縮放', await V() === v2 && await p.evaluate(() => __hy.input.jid !== null && Math.abs(__hy.input.x) > .5)); await T('touchEnd', []);
  { const b = await p.locator('.vb').boundingBox(); ok('視野鈕至少 64 pt', b.width >= 64 && b.height >= 64, `${b.width.toFixed(0)}×${b.height.toFixed(0)}`); const s = []; for (let i = 0; i < 4; i++) { await T('touchStart', [[b.x + 32, b.y + 32, 8]]); await T('touchEnd', []); s.push(+(await V()).toFixed(2)); } ok('視野鈕三段輪流', new Set(s).size === 3 && s.includes(1), s.join(' → ')); await p.waitForTimeout(600); const sv = await p.evaluate(() => __hy.Save.settings().view); ok('視野會記住', Math.abs(sv - s[3]) < .01, `${sv}`); await p.evaluate(() => { __hy.R.cam.view = 1; }); }
  // 用無畫面模擬跑出一支 60 隻以上的軍團，讀檔進去再測按鈕
  const { World, Bot } = await simMod(), sw = new World(3, { axis: 1 }), sb = new Bot(3); let q = 0; while (q++ < 12000 && !(sw.nA >= 60 && sw.phase < 2 && !sw.choosing && sw.time > 60)) { sb.act(sw); sw.step(); }
  await p.evaluate(s => { const { w, R } = __hy; w.restore(s); w.gauge = 300; w.sacCd = 0; w.chargeCd = 0; w.chargeT = 0; w.shp = w.shpMax; w.upNext = 1e9; R.dir.tail = w.evHead; R.snap(w); R.sync(w); }, sw.snapshot()); await p.waitForTimeout(500);
  for (const [sel, name, test] of [['.b1', '衝鋒', 'chargeT>0||window.__hy.w.chargeCd>0'], ['.b3', '百鬼夜行', 'hyT>0'], ['.b2', '獻祭', 'sacCd>0']]) {
    if (sel === '.b2') { await p.waitForFunction('window.__hy.w.hyT<=0', null, { timeout: 90000 }).catch(async e => { throw new Error('大招沒有結束：' + await p.evaluate(() => JSON.stringify({ hyT: __hy.w.hyT, time: __hy.w.time, mode: __hy.st.mode, ts: __hy.st.ts, stop: __hy.R.dir.stop, frames: __hy.st.frames, vis: document.visibilityState, phase: __hy.w.phase, choosing: __hy.w.choosing })) + ' ' + p.err.slice(0, 2).join(' | ')); }); await p.evaluate(() => { __hy.w.sacCd = 0; }); await p.waitForTimeout(400); }
    const b = await p.locator(sel).boundingBox(); if (!b) { ok(`按鈕「${name}」`, false, '看不到'); continue; } ok(`按鈕「${name}」至少 64 pt`, b.width >= 64 && b.height >= 64, `${b.width.toFixed(0)}×${b.height.toFixed(0)}`); await T('touchStart', [[b.x + b.width / 2, b.y + b.height / 2, 2]]); await T('touchEnd', []); const r = await p.waitForFunction(`window.__hy.w.${test}`, null, { timeout: 12000 }).then(() => true, () => false); ok(`按下「${name}」有作用`, r);
  }
  ok('觸控沒有錯誤', !p.err.length, p.err.slice(0, 2).join(' | ')); await p.context().close();
});
// 用假的時鐘推每一幀，數實際畫了幾張：120 Hz 的螢幕也只畫 60 張，暫停更少
const pace = () => run('pace', async () => {
  const p = await open('q=5&debug=1&seed=3', 402, 874), r = await p.evaluate(async () => { const { game, st, R, w } = __hy, S = {}; game.start(); window.requestAnimationFrame = f => { S.f = f; return 1; }; await new Promise(k => setTimeout(k, 400)); for (let i = 0; i < 200 && !S.f; i++) await new Promise(k => setTimeout(k, 50)); /* 機器忙的時候第一格來得晚：等到遊戲真的排了下一格再開始推 */ R.draw = () => {}; let t = st.last + 100; const tick = hz => { t += 1000 / hz; const f = S.f; S.f = null; f(t); }, n = hz => { w.upNext = 1e9; tick(hz); const a = st.frames; for (let i = 0; i < hz * 2; i++) tick(hz); return (st.frames - a) / 2; }; const o = {}; R.q.lock = false; o.a = [n(60), n(120)]; game.setSettings({ pow: 'eco' }); o.b = [n(60), n(120)]; game.setSettings({ pow: '' }); game.pause?.(); o.m = st.mode; o.c = [n(60), n(120)]; return o; });
  const near = (v, x) => v.every(k => Math.abs(k - x) <= 1.5); ok('60 與 120 Hz 螢幕都只畫 60 格', near(r.a, 60), r.a.join('、')); ok('省電模式每秒 30 格', near(r.b, 30), r.b.join('、')); ok('暫停時每秒最多 20 格', r.m === 'pause' && near(r.c, 20), `${r.m} ${r.c.join('、')}`); ok('切換畫面模式沒有錯誤', !p.err.length, p.err.slice(0, 2).join(' | ')); await p.context().close();
});
if (need) { await Promise.all([soak(), (async () => { await view(); await Promise.all([save(), touch(), pace()]); await budget(); })()]); await B.close(); await B2?.close(); }
console.log(fails.length ? `\n${fails.length} 項失敗（共 ${total} 項，${sec()}）\n${fails.map(f => '- ' + f).join('\n')}` : `\n共 ${total} 項，${sec()}\n${only.length ? '（只跑部分項目：' + only.join('、') + '）' : 'ALL PASS'}`); process.exit(fails.length ? 1 : 0);
