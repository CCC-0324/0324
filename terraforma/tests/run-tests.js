// Milestone verification: node tests/run-tests.js [P1|P2|P3|all]
// - opens index.html in headless Chromium (three.js served locally)
// - fails on console errors / page errors
// - saves screenshots/<milestone>.png
const path = require('path');
const fs = require('fs');
const { launch, fileUrl, ROOT } = require('./harness');

const which = (process.argv[2] || 'all').toUpperCase();
const results = [];
function check(name, ok, info) { results.push({ name, ok: !!ok, info }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${info !== undefined ? '  — ' + (typeof info === 'string' ? info : JSON.stringify(info)) : ''}`); }
function errorsOf(logs) { return logs.filter(l => l.type === 'error' || l.type === 'pageerror'); }

async function openGame(query = '') {
  const env = await launch();
  await env.page.goto(fileUrl(query));
  await env.page.waitForFunction(() => window.__tf && window.__tf.ready && __tf.state.renderPos && __tf.state.renderPos.size > 0, null, { timeout: 45000 });
  return env;
}

async function testP1() {
  const { browser, page, logs } = await openGame();
  // camera keyboard controls
  const cam0 = await page.evaluate(() => ({ x: __tf.cam.tx, z: __tf.cam.tz, yaw: __tf.cam.tyaw, d: __tf.cam.tdist }));
  await page.keyboard.down('KeyW'); await page.waitForTimeout(400); await page.keyboard.up('KeyW');
  await page.keyboard.down('KeyQ'); await page.waitForTimeout(300); await page.keyboard.up('KeyQ');
  await page.mouse.move(640, 360); await page.mouse.wheel(0, 300); await page.waitForTimeout(300);
  const cam1 = await page.evaluate(() => ({ x: __tf.cam.tx, z: __tf.cam.tz, yaw: __tf.cam.tyaw, d: __tf.cam.tdist }));
  check('camera WASD pans', Math.hypot(cam1.x - cam0.x, cam1.z - cam0.z) > 1, { cam0, cam1 });
  check('camera Q rotates', Math.abs(cam1.yaw - cam0.yaw) > 0.2);
  check('wheel zooms', cam1.d > cam0.d);
  // shaman click-move via real mouse events
  const r = await page.evaluate(async () => {
    const G = __tf.state; __tf.selectShaman(true); await new Promise(r => setTimeout(r, 600));
    const id = G.tribes[0].shaman; const p0 = G.renderPos.get(id).slice(0, 2);
    return { id, p0 };
  });
  await page.mouse.click(820, 470, { button: 'right' });
  await page.evaluate(() => __tf.step(160));
  const p1 = await page.evaluate((id) => __tf.state.renderPos.get(id).slice(0, 2), r.id);
  await page.waitForTimeout(200);
  const p1b = await page.evaluate((id) => { const u = __tf.state.curr.units; for (let k = 0; k < u.length; k += 9) if (u[k + 1] === id) return [u[k + 4], u[k + 5]]; }, r.id);
  check('shaman moves on right-click', Math.hypot(p1b[0] - r.p0[0], p1b[1] - r.p0[1]) > 1.5, { from: r.p0, to: p1b });
  // braves wander
  const wander = await page.evaluate(async () => {
    const G = __tf.state; const snap = (s) => { const m = new Map(); const u = s.units; for (let k = 0; k < u.length; k += 9) if (u[k + 2] === 0) m.set(u[k + 1], [u[k + 4], u[k + 5]]); return m; };
    const a = snap(G.curr); await __tf.step(200); const b = snap(G.curr);
    let moved = 0; for (const [id, p] of a) { const q = b.get(id); if (q && Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.3) moved++; }
    return { moved, total: a.size };
  });
  check('braves wander on their own', wander.moved > wander.total * 0.3, wander);
  // raise land turns sea into land
  const terra = await page.evaluate(async () => {
    const G = __tf.state, N = 128; const tr = G.tribes[0];
    const sh = (() => { const u = G.curr.units; for (let k = 0; k < u.length; k += 9) if (u[k + 1] === tr.shaman) return [u[k + 4], u[k + 5]]; })();
    let sea = null, bd = 1e9;
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) { const h = G.H[z * N + x]; if (h > -0.6 || h < -2.2) continue;
      let dx = x - sh[0], dz = z - sh[1]; dx -= N * Math.round(dx / N); dz -= N * Math.round(dz / N); const d = dx * dx + dz * dz; if (d < bd && d > 25) { bd = d; sea = [x, z]; } }
    const before = G.H[sea[1] * N + sea[0]];
    for (let i = 0; i < 4; i++) { __tf.cmd({ c: 'cast', spell: 0, x: sea[0], z: sea[1] }); await __tf.step(8); }
    const after = G.H[sea[1] * N + sea[0]];
    const lowBefore = after;
    __tf.cmd({ c: 'cast', spell: 1, x: sea[0] + 0.5, z: sea[1] }); await __tf.step(8);
    const lowered = G.H[sea[1] * N + sea[0]];
    __tf.cmd({ c: 'cast', spell: 0, x: sea[0] + 0.5, z: sea[1] }); await __tf.step(8);
    return { sea, before, after, lowered, dist: Math.sqrt(bd) };
  });
  check('raise land turns sea into land', terra.before < 0 && terra.after > 0.3, terra);
  check('lower land lowers terrain', terra.lowered < terra.after - 0.4, terra);
  // screenshot with the raise spell armed near the new land
  await page.evaluate((t) => { __tf.centerOn(t.sea[0], t.sea[1] + 4); __tf.cam.tdist = 26; }, terra);
  await page.keyboard.press('Digit1');
  await page.mouse.move(640, 330);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(ROOT, 'screenshots', 'P1.png') });
  const errs = errorsOf(logs);
  check('no console errors (P1)', errs.length === 0, errs.slice(0, 5));
  await browser.close();
}

(async () => {
  fs.mkdirSync(path.join(ROOT, 'screenshots'), { recursive: true });
  try {
    if (which === 'P1' || which === 'ALL') await testP1();
    if ((which === 'P2' || which === 'ALL') && typeof testP2 === 'function') await testP2();
  } catch (e) { check('test run threw', false, String(e && e.stack || e)); }
  const failed = results.filter(r => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  process.exit(failed ? 1 : 0);
})();
