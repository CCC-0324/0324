// 看場景：node tools/scene.mjs 關卡 x,z,span[,角色數] ... [--phone] → .tmp/scene.jpg。把召喚師放到指定位置拍一張，沒有介面
import { createRequire } from 'node:module'; import path from 'node:path'; import fs from 'node:fs'; import { execFileSync } from 'node:child_process'; import { ARGS } from './shot1.mjs'; const { chromium } = createRequire(import.meta.url)('playwright');
const a = process.argv.slice(2), ph = a.includes('--phone'), [st, ...pts] = a.filter(s => !s.startsWith('--')); fs.mkdirSync('.tmp/scene', { recursive: true }); const b = await chromium.launch({ args: ARGS }), files = [];
await Promise.all(pts.map(async (q, i) => {
  const [x, z, span, n = 18] = q.split(',').map(Number), p = await b.newPage({ viewport: ph ? { width: 402, height: 874 } : { width: 900, height: 625 }, deviceScaleFactor: ph ? 1 : 1 }); p.on('pageerror', e => console.log(String(e.stack).slice(0, 300)));
  await p.goto(`file://${path.resolve('dist/index.html')}?shot=S1${+st}&q=3&debug=1`); await p.waitForFunction('window.__ready', null, { timeout: 60000 }); await p.evaluate(([x, z, span, n]) => { document.getElementById('ui').style.display = 'none'; const X = window.__X, { w, R } = window.__hy; X.clearArmy(w); X.army(w, [n - 2, 2, 0, 0], [0, 1]); const dx = x - w.sx, dz = z - w.sz; w.sx += dx; w.sz += dz; w.spx = w.sx; w.spz = w.sz; for (let i = 0; i < 100; i++) if (w.alive[i]) { w.x[i] += dx; w.z[i] += dz; w.px[i] += dx; w.pz[i] += dz; } X.hook.f = () => { w.span = span; w.stageT = -99; }; X.set(0, 0); w.span = span; R.snap(w); X.adv(1.6); }, [x, z, span, n]);
  const o = `.tmp/scene/${i}.png`; files[i] = o; await p.screenshot({ path: o });
})); await b.close();
execFileSync('.venv/bin/python', ['tools/grid.py', '.tmp/scene.jpg', ph ? String(files.length) : files.length > 1 ? '2' : '1', ...files]);
