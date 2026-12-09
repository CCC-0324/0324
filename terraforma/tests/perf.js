// Performance test: >= 800 units across 4 tribes; measures render FPS, main-thread
// CPU time per frame and worker tick time. node tests/perf.js [width height]
const path = require('path');
const { launch, fileUrl, ROOT } = require('./harness');
(async () => {
  const W = +process.argv[2] || 1280, H = +process.argv[3] || 720, Q = process.argv[4] || '';
  const { browser, page, logs } = await launch({ viewport: { width: W, height: H } });
  await page.goto(fileUrl(Q));
  await page.waitForFunction(() => window.__tf && window.__tf.ready && __tf.state.rp.size > 0, null, { timeout: 45000 });
  const made = await page.evaluate(async () => { const r = await __tf.spawnTest(760); return r.made; });
  await page.evaluate(() => __tf.step(20 * 20));     // let units spread & start working/fighting
  const total = await page.evaluate(() => __tf.state.curr.units.length / 10);
  // camera over a busy base
  await page.evaluate(() => { const b = __tf.state.bases[0]; __tf.centerOn(b[0] + 2, b[1] + 2, true); __tf.cam.tdist = 34; });
  await page.waitForTimeout(1500);
  const samples = [];
  for (let i = 0; i < 6; i++) { await page.waitForTimeout(1000); samples.push(await page.evaluate(() => ({ fps: __tf.fps(), cpu: __tf.cpuMs(), tick: __tf.state.perf.tickMs, tickMax: __tf.state.perf.tickMax, units: __tf.state.perf.units, drawn: __tf.state.drawn }))); }
  // frame-time budget measured directly: time spent in our JS per frame (update + render submit)
  const avg = (k) => samples.reduce((s, x) => s + x[k], 0) / samples.length;
  const res = { viewport: `${W}x${H}`, query: Q, spawned: made, totalUnits: total, fps: +avg('fps').toFixed(1), mainCpuMsPerFrame: +avg('cpu').toFixed(2), workerTickMs: +avg('tick').toFixed(2), workerTickMaxMs: +Math.max(...samples.map(s => s.tickMax)).toFixed(2) };
  const gl = await page.evaluate(() => { const c = document.createElement('canvas').getContext('webgl2'); const d = c.getExtension('WEBGL_debug_renderer_info'); return d ? c.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'unknown'; });
  res.gpu = gl;
  await page.screenshot({ path: path.join(ROOT, 'screenshots', 'perf-800.png') });
  console.log(JSON.stringify(res, null, 1));
  const errs = logs.filter(l => l.type === 'error' || l.type === 'pageerror');
  if (errs.length) console.log('errors', errs.slice(0, 5));
  await browser.close();
})();
