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
  await env.page.waitForFunction(() => window.__tf && window.__tf.ready && __tf.state.rp && __tf.state.rp.size > 0, null, { timeout: 45000 });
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
    const id = G.tribes[0].shaman; const p0 = __tf.unitPos(id).slice(0, 2);
    return { id, p0 };
  });
  await page.mouse.click(820, 470, { button: 'right' });
  await page.evaluate(() => __tf.step(160));
    await page.waitForTimeout(200);
  const p1b = await page.evaluate((id) => { const u = __tf.state.curr.units; for (let k = 0; k < u.length; k += 10) if (u[k + 1] === id) return [u[k + 4], u[k + 5]]; }, r.id);
  check('shaman moves on right-click', Math.hypot(p1b[0] - r.p0[0], p1b[1] - r.p0[1]) > 1.5, { from: r.p0, to: p1b });
  // braves wander
  const wander = await page.evaluate(async () => {
    const G = __tf.state; const snap = (s) => { const m = new Map(); const u = s.units; for (let k = 0; k < u.length; k += 10) if (u[k + 2] === 0) m.set(u[k + 1], [u[k + 4], u[k + 5]]); return m; };
    const a = snap(G.curr); await __tf.step(200); const b = snap(G.curr);
    let moved = 0; for (const [id, p] of a) { const q = b.get(id); if (q && Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.3) moved++; }
    return { moved, total: a.size };
  });
  check('braves wander on their own', wander.moved > wander.total * 0.3, wander);
  // raise land turns sea into land
  const terra = await page.evaluate(async () => {
    const G = __tf.state, N = 128; const tr = G.tribes[0];
    const sh = (() => { const u = G.curr.units; for (let k = 0; k < u.length; k += 10) if (u[k + 1] === tr.shaman) return [u[k + 4], u[k + 5]]; })();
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


async function testP2() {
  const { browser, page, logs } = await openGame("?noai=1");   // player mechanics only; the AI has its own P3 checks
  // wait for the first HUD refresh instead of a fixed 400 ms: in software WebGL the first frames after 'ready' compile
  // the shaders (~0.4 s before the art passes, ~0.65 s after), so a fixed delay made this check flaky
  await page.waitForFunction(() => document.getElementById('popTxt').textContent.includes('／'), null, { timeout: 10000 }).catch(() => {});
  // HUD present
  const hud = await page.evaluate(() => ({
    spells: document.querySelectorAll('#spellbar .btn').length,
    builds: document.querySelectorAll('#buildbar .btn').length,
    minimap: !!document.getElementById('minimap') && getComputedStyle(document.getElementById('minimapwrap')).display !== 'none',
    mana: document.getElementById('manaTxt').textContent, pop: document.getElementById('popTxt').textContent,
  }));
  check('HUD: 7 spells, 4 buildings, minimap, mana & population', hud.spells === 7 && hud.builds === 4 && hud.minimap && hud.pop.includes('／'), hud);
  // build a hut through the UI: press Z, hover valid ground, click
  await page.evaluate(() => { __tf.cmd({ c: 'dbgMana', owner: 0, v: 300, wood: 80 }); const b = __tf.state.bases[0]; __tf.centerOn(b[0] + 6, b[1] + 6, true); __tf.cam.tdist = 22; });
  await page.waitForTimeout(600);
  const target = await page.evaluate(() => {
    // search the screen for a point where the local placement check passes
    for (let y = 300; y < 560; y += 20) for (let x = 360; x < 920; x += 20) { const p = __tf.pickGround(x, y); if (!p) continue;
      const X = Math.round(p.x), Z = Math.round(p.z); let lo = 1e9, hi = -1e9, ok = true;
      for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) { const h = __tf.state.H[(((Z + dz) & 127) << 7) | ((X + dx) & 127)]; if (h < 0.4) ok = false; lo = Math.min(lo, h); hi = Math.max(hi, h); }
      for (const b of __tf.state.buildings.values()) { let dx = b.x - X, dz = b.z - Z; if (Math.abs(dx) <= 4 && Math.abs(dz) <= 4) ok = false; }
      if (ok && hi - lo < 1.0) return [x, y]; }
    return null; });
  const nb0 = await page.evaluate(() => [...__tf.state.buildings.values()].filter(b => b.owner === 0).length);
  await page.keyboard.press('KeyZ');
  await page.mouse.move(target[0], target[1]); await page.waitForTimeout(200);
  await page.mouse.click(target[0], target[1]);
  await page.evaluate(() => __tf.step(4));
  const nb1 = await page.evaluate(() => [...__tf.state.buildings.values()].filter(b => b.owner === 0).length);
  check('place a hut via build button + click', nb1 === nb0 + 1, { nb0, nb1, target });
  await page.evaluate(() => __tf.step(20 * 45));
  const built = await page.evaluate(() => [...__tf.state.buildings.values()].filter(b => b.owner === 0 && b.type === 1 && b.progress >= 1).length);
  check('braves finish the hut', built >= 3, { completedHuts: built });
  // minimap click moves the camera
  const before = await page.evaluate(() => [__tf.cam.tx, __tf.cam.tz]);
  const box = await page.locator('#minimap').boundingBox();
  await page.mouse.click(box.x + box.width * 0.75, box.y + box.height * 0.75);
  const after = await page.evaluate(() => [__tf.cam.tx, __tf.cam.tz]);
  check('minimap click moves the camera', Math.hypot(after[0] - before[0], after[1] - before[1]) > 10, { before, after });
  // selecting a unit and issuing an attack order through right-click
  const battle = await page.evaluate(async () => {
    const G = __tf.state; const E = G.bases[1];
    const hut = [...G.buildings.values()].find(b => b.owner === 1 && b.type === 1);
    __tf.cmd({ c: 'dbgSpawn', type: 1, owner: 0, n: 10, x: hut.x - 7, z: hut.z - 4, r: 2 });
    __tf.cmd({ c: 'dbgSpawn', type: 2, owner: 0, n: 6, x: hut.x - 9, z: hut.z - 6, r: 2 });
    __tf.cmd({ c: 'dbgSpawn', type: 3, owner: 0, n: 2, x: hut.x - 8, z: hut.z - 2, r: 1 });
    __tf.cmd({ c: 'dbgTeleport', id: G.tribes[0].shaman, x: hut.x - 10, z: hut.z - 8 });
    await __tf.step(2);
    __tf.centerOn(hut.x - 4, hut.z - 3, true); __tf.cam.tdist = 20; __tf.cam.tyaw = 0.9;
    return { hut: hut.id, hx: hut.x, hz: hut.z };
  });
  await page.waitForTimeout(500);
  // box-select everything around the screen centre then right-click the enemy hut
  await page.mouse.move(200, 150); await page.mouse.down(); await page.mouse.move(1100, 650, { steps: 5 }); await page.mouse.up();
  const nsel = await page.evaluate(() => __tf.state.selected.size);
  check('box selection selects own units', nsel >= 10, { selected: nsel });
  const hutScreen = await page.evaluate((b) => __tf.project(b.hx, b.hz, 0.9), battle);
  await page.mouse.click(hutScreen[0], hutScreen[1], { button: 'right' });
  const hp0 = await page.evaluate((id) => __tf.state.buildings.get(id).hp, battle.hut);
  await page.evaluate(() => __tf.step(20 * 6));
  const hp1 = await page.evaluate((id) => (__tf.state.buildings.get(id) || { hp: 0 }).hp, battle.hut);
  check('right-click attack damages an enemy building', hp1 < hp0, { hp0, hp1 });
  // let it run in real time with spells for the screenshot
  await page.evaluate((b) => { __tf.cmd({ c: 'dbgSpawn', type: 1, owner: 1, n: 5, x: b.hx - 3, z: b.hz - 3, r: 1.5 }); __tf.cmd({ c: 'dbgSpawn', type: 0, owner: 1, n: 6, x: b.hx - 2, z: b.hz - 4, r: 2 }); __tf.cmd({ c: 'dbgCast', owner: 0, spell: 3, x: b.hx + 3, z: b.hz + 2 }); __tf.cmd({ c: 'dbgCast', owner: 0, spell: 4, x: b.hx + 5, z: b.hz - 3 }); }, battle);
  await page.waitForTimeout(1500);
  await page.evaluate((b) => { __tf.cmd({ c: 'dbgCast', owner: 0, spell: 2, x: b.hx + 1, z: b.hz + 4 }); }, battle);
  await page.waitForTimeout(120);
  await page.screenshot({ path: path.join(ROOT, 'screenshots', 'P2.png') });
  // volcano and earthquake visuals
  await page.evaluate(() => { const b = __tf.state.bases[2]; __tf.centerOn(b[0], b[1] + 3, true); __tf.cam.tdist = 30; __tf.cmd({ c: 'dbgCast', owner: 0, spell: 6, x: b[0] + 2, z: b[1] + 2 }); __tf.cmd({ c: 'dbgCast', owner: 0, spell: 5, x: b[0] - 6, z: b[1] + 6 }); });
  await page.waitForTimeout(3500);
  await page.screenshot({ path: path.join(ROOT, 'screenshots', 'P2-volcano.png') });
  const fps = await page.evaluate(() => ({ fps: __tf.fps(), cpuMs: __tf.cpuMs(), tick: __tf.state.perf }));
  check('frame loop running', fps.fps > 5, fps);
  const errs = errorsOf(logs);
  check('no console errors (P2)', errs.length === 0, errs.slice(0, 5));
  await browser.close();
}

// centre the camera on the largest AI army cluster and let it play in real time for a screenshot
async function shotBattle(page) {
  await page.evaluate(() => {
    const G = __tf.state; let best = null, bn = 0;
    const pts = []; for (const [, r] of G.rp) { const o = r * 6; const t = G.rpData[o + 2], ow = G.rpData[o + 3]; if (t >= 1 && t <= 4) pts.push([G.rpData[o], G.rpData[o + 1], ow]); }
    for (const p of pts) { if (p[2] === 0) continue; let n = 0; for (const q of pts) if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 9) n++; if (n > bn) { bn = n; best = p; } }
    if (best) { __tf.centerOn(best[0], best[1], true); __tf.cam.tdist = 32; }
  });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: path.join(ROOT, 'screenshots', 'P3.png') });
}

async function testP3() {
  // 1. start menu with a live AI-vs-AI preview behind it
  const { browser, page, logs } = await launch();
  await page.goto(fileUrl('', { menu: true }));
  await page.waitForFunction(() => window.__tf && __tf.state.ready && __tf.state.demo && __tf.state.curr, null, { timeout: 45000 });
  await page.waitForTimeout(1200);
  const menu = await page.evaluate(() => ({
    menu: getComputedStyle(document.getElementById('menu')).display, hud: getComputedStyle(document.getElementById('topbar')).display,
    diffs: document.querySelectorAll('#menu .diff').length, title: document.querySelector('#menu .logo').textContent, demoAI: __tf.state.hasAI,
  }));
  check('start menu shown over a live preview', menu.menu === 'flex' && menu.hud === 'none' && menu.diffs === 3 && menu.demoAI, menu);
  await page.screenshot({ path: path.join(ROOT, 'screenshots', 'P3-menu.png') });
  // 2. choose hard difficulty and start
  await page.click('#menu .diff[data-d="2"]');
  await page.click('#btnStart');
  await page.waitForFunction(() => __tf.ready && !__tf.state.demo && __tf.state.rp.size > 0, null, { timeout: 45000 });
  const started = await page.evaluate(() => ({ diff: __tf.state.difficulty, hasAI: __tf.state.hasAI, menu: getComputedStyle(document.getElementById('menu')).display, hud: getComputedStyle(document.getElementById('topbar')).display }));
  check('game starts with the chosen difficulty and AI opponents', started.diff === 2 && started.hasAI && started.menu === 'none' && started.hud !== 'none', started);
  // 3. procedural audio: context created on the click, every effect synthesises without errors
  const audio = await page.evaluate(async () => { const names = __tf.sfxNames.slice(); for (const n of names) { __tf.sfx(n); await new Promise(r => setTimeout(r, 15)); } return { state: __tf.audioState(), n: names.length, names }; });
  check('WebAudio effects synthesised (no audio files)', audio.state === 'running' && audio.n >= 25, { state: audio.state, n: audio.n });
  // 4. pause overlay freezes the simulation, resume continues
  await page.keyboard.press('KeyP');
  const t0 = await page.evaluate(() => __tf.state.time); await page.waitForTimeout(800);
  const p1 = await page.evaluate(() => ({ t: __tf.state.time, shown: getComputedStyle(document.getElementById('pause')).display }));
  await page.click('#pause .btn >> nth=0');
  await page.waitForTimeout(600);
  const p2 = await page.evaluate(() => ({ t: __tf.state.time, shown: getComputedStyle(document.getElementById('pause')).display }));
  check('pause stops time, resume continues', p1.shown === 'flex' && Math.abs(p1.t - t0) < 0.11 && p2.shown === 'none' && p2.t > p1.t, { t0, p1, p2 });
  // 5. AI behaviour over 5 minutes on hard: builds, trains, attacks, casts
  const tl = [];
  for (let k = 0; k < 3; k++) { const r = await page.evaluate(() => __tf.step(1000)); tl.push(r.stats); }
  await shotBattle(page);
  for (let k = 0; k < 3; k++) { const r = await page.evaluate(() => __tf.step(1000)); tl.push(r.stats); }
  const st = tl[tl.length - 1];
  const ai = st.tribes.slice(1);
  const grew = ai.filter((t, i) => t.buildings > 3 || t.pop > 30).length;
  const mil = ai.reduce((a, t) => a + t.counts[1] + t.counts[2] + t.counts[3], 0);
  const casts = ai.reduce((a, t) => a + t.casts, 0);
  const fights = st.tribes.reduce((a, t) => a + t.kills, 0);
  check('AI tribes expand (huts, population)', grew >= 2, ai.map(t => ({ b: t.buildings, pop: t.pop })));
  check('AI trains an army and fights', mil + fights > 10, { mil, kills: fights });
  check('AI shamans cast spells', casts > 0, { casts });
  // 6. win screen after the other tribes are gone (fresh game), then restart, defeat and back to the menu
  await page.evaluate(() => __ui.restart());
  await page.waitForFunction(() => __tf.ready && __tf.state.rp.size > 0 && __tf.state.time < 5 && __tf.state.over === 0, null, { timeout: 45000 });
  await page.evaluate(async () => { for (let o = 1; o < 4; o++) __tf.cmd({ c: 'dbgEliminate', owner: o }); await __tf.step(40); });
  await page.waitForFunction(() => getComputedStyle(document.getElementById('gameover')).display === 'flex', null, { timeout: 10000 }).catch(() => {});
  const win = await page.evaluate(() => ({ shown: getComputedStyle(document.getElementById('gameover')).display, title: document.getElementById('overTitle').textContent, stats: document.getElementById('overStats').textContent }));
  check('victory screen when all rival tribes are destroyed', win.shown === 'flex' && win.title.includes('勝利'), win);
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(ROOT, 'screenshots', 'P3-win.png') });
  await page.click('#gameover .btn >> nth=0');
  await page.waitForFunction(() => __tf.ready && __tf.state.rp.size > 0 && __tf.state.time < 5, null, { timeout: 45000 });
  const rs = await page.evaluate(() => ({ over: __tf.state.over, shown: getComputedStyle(document.getElementById('gameover')).display, diff: __tf.state.difficulty }));
  check('restart starts a fresh game', rs.over === 0 && rs.shown === 'none' && rs.diff === 2, rs);
  // defeat screen
  await page.evaluate(async () => { __tf.cmd({ c: 'dbgEliminate', owner: 0 }); await __tf.step(40); });
  await page.waitForFunction(() => getComputedStyle(document.getElementById('gameover')).display === 'flex', null, { timeout: 10000 }).catch(() => {});
  const lose = await page.evaluate(() => ({ shown: getComputedStyle(document.getElementById('gameover')).display, title: document.getElementById('overTitle').textContent }));
  check('defeat screen when the player tribe is destroyed', lose.shown === 'flex' && lose.title.includes('敗北'), lose);
  await page.click('#gameover .btn >> nth=1');
  await page.waitForFunction(() => __tf.state.demo && __tf.state.ready, null, { timeout: 45000 });
  const back = await page.evaluate(() => getComputedStyle(document.getElementById('menu')).display);
  check('main menu button returns to the start screen', back === 'flex', { menu: back });
  const errs = errorsOf(logs);
  check('no console errors (P3)', errs.length === 0, errs.slice(0, 5));
  await browser.close();
}

(async () => {
  fs.mkdirSync(path.join(ROOT, 'screenshots'), { recursive: true });
  try {
    if (which === 'P1' || which === 'ALL') await testP1();
    if ((which === 'P2' || which === 'ALL') && typeof testP2 === 'function') await testP2();
    if (which === 'P3' || which === 'ALL') await testP3();
  } catch (e) { check('test run threw', false, String(e && e.stack || e)); }
  const failed = results.filter(r => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  process.exit(failed ? 1 : 0);
})();
