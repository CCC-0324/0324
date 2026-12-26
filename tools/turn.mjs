// 轉台：node tools/turn.mjs 族編號:大小(0小1大)[:階] ... → .tmp/turn.png，每個模型一列（四個角度＋俯視＋實際大小）
import { createRequire } from 'node:module'; import path from 'node:path'; import fs from 'node:fs'; import { execFileSync } from 'node:child_process'; import { ARGS } from './shot1.mjs'; const { chromium } = createRequire(import.meta.url)('playwright');
fs.mkdirSync('.tmp/turn', { recursive: true }); const b = await chromium.launch({ args: ARGS }), list = process.argv.slice(2), files = [];
await Promise.all(list.map(async (it, i) => {
  const [f, k, clip = 'idle', T = '0.3'] = it.split(':'), p = await b.newPage({ viewport: { width: 380, height: 400 }, deviceScaleFactor: 1 }); p.on('pageerror', e => console.log(String(e.stack).slice(0, 400))); p.on('console', m => { if (m.type() === 'error' && !p.er) { p.er = 1; console.log(m.text().slice(0, 700)); } });
  await p.goto(`file://${path.resolve(process.env.HTML || 'dist/index.html')}?shot=S10&q=0&debug=1`); await p.waitForFunction('window.__ready', null, { timeout: 60000 }); await p.evaluate(() => { document.getElementById('ui').style.display = 'none'; });
  let n = 0; const snap = async () => { const o = `.tmp/turn/${i}_${n++}.png`; files.push(o); await p.screenshot({ path: o }); };
  const big = +k, names = ['lantern', 'fox', 'lion', 'crow', 'bell'], nm = isNaN(+f) ? f : names[+f];
  if (!isNaN(+f)) for (const yaw of [0.45, -0.7, 2.6]) { await p.evaluate(([f, k, yaw]) => window.__X.portrait(f, k, { yaw, d: k ? 6.6 : 6.0, h: k ? 1.15 : 1.1 }), [+f, big, yaw]); await snap(); }
  for (const yaw of isNaN(+f) ? [0.45, -0.7, 2.6, 0.45] : [0.45]) { await p.evaluate(([nm, clip, T, yaw, sp, t]) => window.__X.view(nm, clip, T, yaw, sp, t), [nm, clip, +T, yaw, isNaN(+f) ? (big ? 9 : 2.7) : big ? 3.6 : 1.5, big ? 4 : 1]); await snap(); }
})); await b.close(); files.sort(); execFileSync('.venv/bin/python', ['-c', `
from PIL import Image
import sys
fs=sys.argv[1:]; W=4; H=(len(fs)+3)//4; o=Image.new('RGB',(W*384,H*404))
for i,f in enumerate(fs): o.paste(Image.open(f).convert('RGB'),((i%W)*384,(i//W)*404))
o.save('.tmp/turn.png')`, ...files]);
