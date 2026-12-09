// Simulates 5 minutes of game time (fast-forwarded in the real Web Worker) and checks
// that nothing crashes, unit counts stay sane and AI tribes expand.
// node tests/sim-5min.js [difficulty 0|1|2] [seed] [--autoplay]
const { launch, fileUrl } = require('./harness');
(async () => {
  const diff = +(process.argv[2] ?? 1), seed = +(process.argv[3] || 20261209), autoplay = process.argv.includes('--autoplay');
  const { browser, page, logs } = await launch({ viewport: { width: 800, height: 450 } });
  await page.goto(fileUrl(`?seed=${seed}&difficulty=${diff}${autoplay ? '&autoplay=1' : ''}`));
  await page.waitForFunction(() => window.__tf && window.__tf.ready && __tf.state.rp.size > 0, null, { timeout: 45000 });
  const t0 = Date.now();
  const timeline = [];
  let ok = true; const fail = (m) => { ok = false; console.log('FAIL', m); };
  for (let k = 0; k < 10; k++) {          // 10 x 30 s = 300 s
    const r = await page.evaluate(() => __tf.step(600));
    const s = r.stats;
    timeline.push(s);
    const row = s.tribes.map((t, i) => `T${i}:${t.alive ? '' : '✗'}pop${t.pop}/b${t.buildings}/w${t.wood}/[${t.counts.join(',')}]`).join(' ');
    console.log(`t=${s.time.toFixed(0)}s units=${s.units} bld=${s.buildings} trees=${s.trees} tick=${s.tickMsAvg.toFixed(2)}ms max=${s.tickMsMax.toFixed(1)}ms  ${row}`);
    if (!(s.units >= 0 && s.units <= 2600)) fail('unit count out of range ' + s.units);
    for (const t of s.tribes) if (t.pop > 330) fail('tribe pop above cap ' + t.pop);
  }
  const last = timeline[timeline.length - 1], first = timeline[0];
  if (last.time < 299) fail('simulated time too short ' + last.time);
  if (last.units < 20) fail('too few units left ' + last.units);
  // AI expansion: compare building counts / population with the start
  const hasAI = await page.evaluate(() => __tf.state.hasAI);
  const ai = last.tribes.map((t, i) => ({ i, b0: first.tribes[i].buildings, b1: t.buildings, p0: first.tribes[i].pop, p1: t.pop, alive: t.alive, log: t.ai }));
  console.log('expansion', JSON.stringify(ai.map(a => ({ tribe: a.i, buildings: `${a.b0}->${a.b1}`, pop: `${a.p0}->${a.p1}`, alive: a.alive }))));
  if (hasAI) {
    const expanded = ai.filter(a => a.i > 0 || autoplay).filter(a => a.b1 > 3 || a.p1 > 20);
    if (expanded.length < 2) fail('AI tribes did not expand');
    for (const a of ai) if (a.i > 0 && a.log) console.log(`AI${a.i} recent decisions: ${a.log.join(' | ')}`);
  }
  const errs = logs.filter(l => l.type === 'error' || l.type === 'pageerror');
  if (errs.length) fail('console errors: ' + JSON.stringify(errs.slice(0, 3)));
  console.log(`wall time ${(Date.now() - t0) / 1000}s  ->  ${ok ? 'PASS' : 'FAIL'}`);
  await browser.close();
  process.exit(ok ? 0 : 1);
})();
