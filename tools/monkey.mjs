// 亂點測試：node tools/monkey.mjs dist/index.html 種子 秒數 [1＝主角不死、頭目變弱，走得到結局]。隨機搖桿、技能、縮放、轉向、切背景、按按鈕，找例外與壞掉的數值
import { createRequire } from 'node:module'; import path from 'node:path'; import { ARGS } from './shot1.mjs'; const { chromium } = createRequire(import.meta.url)('playwright');
const [, , html, seed0, secs, stage0 = '0'] = process.argv; let s = +seed0 * 7919 + 1; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
const errs = []; const b = await chromium.launch({ args: ARGS }), c = await b.newContext({ viewport: { width: 402, height: 874 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await c.newPage();
p.on('pageerror', e => errs.push('例外 ' + e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error') errs.push('錯誤 ' + m.text()); });
await p.goto(`file://${path.resolve(html)}?q=0&fast=6&seed=${seed0}`); await p.waitForFunction('window.__ready', null, { timeout: 90000 });
await p.evaluate(() => { const R = window.__hy.R; let n = 0; const f = R.frame.bind(R); R.frame = (...a) => { R.skip = (n++ % 12) !== 0; return f(...a); }; });
const cdp = await c.newCDPSession(p), end = Date.now() + secs * 1000, cnt = {}; let modes = {}, maxN = 0, maxStage = 0, dead = 0, up = 0; const add = k => cnt[k] = (cnt[k] || 0) + 1;
const T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
while (Date.now() < end) {
  const a = r(); let q = 'x';
  try {
    if (a < .30) { q = '搖桿'; const x = 60 + r() * 100, y = 500 + r() * 250; await T('touchStart', [{ x, y, id: 1 }]); for (let i = 0; i < 4; i++) await T('touchMove', [{ x: x + (r() - .5) * 160, y: y + (r() - .5) * 160, id: 1 }]); if (r() < .8) await T('touchEnd', []); else await T('touchCancel', []); }
    else if (a < .52) { q = '技能'; await p.evaluate(k => { for (const t of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(t, { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })); }, 'jkl'[Math.floor(r() * 3)]); }
    else if (a < .57) { q = '兩指'; await T('touchStart', [{ x: 120, y: 300, id: 1 }, { x: 260, y: 420, id: 2 }]); const d = r() * 120 - 60; await T('touchMove', [{ x: 120 - d, y: 300 - d, id: 1 }, { x: 260 + d, y: 420 + d, id: 2 }]); await T('touchEnd', []); }
    else if (a < .62) { q = '轉向'; await p.setViewportSize([{ width: 402, height: 874 }, { width: 874, height: 402 }, { width: 820, height: 1180 }, { width: 320, height: 568 }][Math.floor(r() * 4)]); }
    else if (a < .66) { q = '切背景'; await p.evaluate(() => { for (const v of ['hidden', 'visible']) { Object.defineProperty(document, 'visibilityState', { value: v, configurable: true }); Object.defineProperty(document, 'hidden', { value: v === 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); } }); }
    else { q = '點'; const v = await p.evaluate(k => { const L = [...document.querySelectorAll('button,.card,.pb,.pz,[role=button]')].filter(e => { const t = e.getBoundingClientRect(), y = getComputedStyle(e); return !/從頭|回到|重|離開|首頁/.test(e.textContent) && t.width > 8 && y.visibility !== 'hidden' && y.pointerEvents !== 'none' && t.bottom > 0 && t.top < innerHeight; }); if (!L.length) return ''; const e = L[Math.floor(k * L.length)]; e.click(); return e.className + ' ' + (e.textContent || '').trim().slice(0, 6); }, r()); q = '點 ' + v; }
    const g = await p.evaluate(z => { const { w, ui } = window.__hy; let bad = ''; if (z) { w.shp = w.shpMax; if (w.phase === 0 && w.stageT < 200 && w.stageT > 14) w.stageT = 200; if (w.alive[300] && w.phaseT > 6 && w.hp[300] > 30) w.hp[300] = Math.max(20, w.hp[300] * 0.75); if (w.nA < 60 && !w.choosing) w.souls = Math.max(w.souls, w.need()); if (window.__hy.st.mode === 'play') for (let k = 0; k < 24 && !w.choosing && w.phase < 90; k++) w.step(); } for (const k of ['sx', 'sz', 'shp', 'souls', 'gauge', 'time']) if (k in w && !Number.isFinite(w[k])) bad += k + '=' + w[k] + ' '; for (let i = 0; i < 301; i++) if (w.alive[i] && !(Number.isFinite(w.x[i]) && Number.isFinite(w.z[i]) && Number.isFinite(w.hp[i]))) { bad += 'u' + i; break; } let n = 0; for (let i = 0; i < 100; i++) if (w.alive[i]) n++; if (n > 100) bad += 'n' + n; return { bad, mode: window.__hy.st.mode, stage: w.stage, phase: w.phase, up: w.upN, t: w.time, n, kills: w.kills }; }, stage0 === '1');
    if (g.bad) errs.push('數值 ' + g.bad); maxStage = Math.max(maxStage, g.stage); maxN = Math.max(maxN, g.n); modes[g.mode] = (modes[g.mode] || 0) + 1; up = Math.max(up, g.up); if (g.phase >= 99 || g.phase === 90) dead++;
    var last = g;
  } catch (e) { errs.push(q + '：' + e.message.split('\n')[0]); if (/closed|crash/i.test(e.message)) break; }
  add(q.split(' ')[0]);
}
const t0 = await p.evaluate(() => window.__hy.w.time).catch(() => -1);
console.log(`種子 ${seed0}：動作 ${JSON.stringify(cnt)}　最遠關 ${maxStage + 1}　升級 ${up}　最多 ${maxN} 隻　畫面 ${JSON.stringify(modes)}　最後 ${JSON.stringify(last)}　錯誤 ${errs.length}`); for (const e of [...new Set(errs)].slice(0, 8)) console.log('  ', e.slice(0, 260)); await b.close();
