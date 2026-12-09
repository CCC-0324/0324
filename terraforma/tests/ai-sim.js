// Utility-AI behaviour checks, run headless on the worker code in a Node VM.
// node tests/ai-sim.js
const { loadSim } = require('./simnode');
const results = [];
function check(name, ok, info) { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${info !== undefined ? '  — ' + JSON.stringify(info) : ''}`); }
function fresh(opts) { const s = loadSim(); s.self.onmessage({ data: Object.assign({ t: 'init', seed: 20261209, difficulty: 1 }, opts) }); return s; }
function run(api, n) { for (let i = 0; i < n; i++) { api.tick(); api.events.length = 0; } }
const logOf = (tr) => tr.ai.log.join(' | ');

// 1. economy and army over five minutes (normal)
{
  const { api } = fresh();
  const seen = { attack: false, build: [0, 0, 0, 0], trained: [0, 0, 0, 0] };
  for (let k = 0; k < 10; k++) {
    run(api, 600);
    for (const tr of api.tribes) if (tr.ai) { const l = logOf(tr); if (l.includes('attack #')) seen.attack = true; }
  }
  const ai = api.tribes.slice(1);
  check('AI builds new huts and training buildings', ai.every(t => t.nbuild >= 8 && t.hasTrain[2] + t.hasTrain[3] + t.hasTrain[4] >= 2), ai.map(t => ({ b: t.nbuild, train: t.hasTrain.slice(2) })));
  check('AI population grows', ai.every(t => t.pop + t.inside > 60), ai.map(t => t.pop + t.inside));
  check('AI trains warriors, fire mages and preachers', ai.some(t => t.counts[1] > 0 && t.counts[2] > 0) && ai.some(t => t.counts[3] > 0 || t.converted > 0), ai.map(t => t.counts.slice(1, 4)));
  check('AI launches attack waves', seen.attack, ai.map(t => t.ai.waveNo));
}

// 2. defence and spell response: enemy warriors appear next to an AI base
{
  const { api } = fresh();
  run(api, 20 * 30);
  const tr = api.tribes[1]; tr.mana = 400;
  const b = api.buildings.find(x => x.owner === 1 && x.type === 1);
  const intruders = [];
  for (let i = 0; i < 6; i++) { const u = api.spawnUnit(1, 0, b.x + 4 + (i % 3) * 0.5, b.z + 3 + Math.floor(i / 3) * 0.5); u.hold = 99; intruders.push(u); }
  const casts0 = tr.casts;
  run(api, 20 * 12);
  const l = logOf(tr);
  check('AI shaman casts at intruders near its base', tr.casts > casts0, { casts: tr.casts - casts0, log: tr.ai.log.slice(-6) });
  run(api, 20 * 20);
  const dead = intruders.filter(u => u.dead || u.owner !== 0).length;
  check('AI defends its base (intruders killed or converted)', dead >= 4, { dead, of: intruders.length, log: tr.ai.log.filter(s => /defend/.test(s)).slice(-2) });
}

// 3. target choice and difficulty: hard AIs think faster, aim better and attack earlier than easy
{
  const e = fresh({ difficulty: 0 }).api, h = fresh({ difficulty: 2 }).api;
  check('difficulty changes AI parameters', e.DIFF[0].think > h.DIFF[2].think && e.DIFF[0].firstAttack > h.DIFF[2].firstAttack && e.DIFF[0].aim > h.DIFF[2].aim && e.tribes[1].ai.nextAttack > h.tribes[1].ai.nextAttack,
    { easy: e.tribes[1].ai.nextAttack, hard: h.tribes[1].ai.nextAttack });
}

// 4. land bridge: the player's island is cut off by a moat, the attacking shaman raises land
{
  const { api } = fresh({ difficulty: 2 });
  const p = api.tribes[0];
  // carve a moat ring (radius 15-18) around the player base
  for (let dz = -20; dz <= 20; dz++) for (let dx = -20; dx <= 20; dx++) {
    const r = Math.hypot(dx, dz); if (r < 15 || r > 18.5) continue;
    const n = api.I(p.bx + dx, p.bz + dz); api.H[n] = -2.5; api.markDirtyNode(n);
  }
  api.flushTerrain();
  const tr = api.tribes[1];
  check('moat cuts the land route', !api.findPath(tr.bx, tr.bz, p.bx, p.bz));
  // make tribe 1 ready to attack tribe 0 right now
  for (let i = 0; i < 12; i++) api.spawnUnit(1, 1, tr.bx + 3 + (i % 4) * 0.6, tr.bz + 3 + Math.floor(i / 4) * 0.6);
  for (const o of api.tribes) if (o.id > 1) o.ai.nextAttack = 1e9;   // keep the others out of it
  tr.ai.nextAttack = 0; tr.ai.grudge[0] = 5000; tr.mana = 1000;
  let bridged = false, raised = 0;
  for (let k = 0; k < 60 && !bridged; k++) {
    tr.mana = Math.max(tr.mana, 200);
    run(api, 40);
    raised = tr.ai.log.filter(s => /raise land/.test(s)).length;
    bridged = !!api.findPath(tr.bx, tr.bz, p.bx, p.bz);
  }
  check('AI shaman raises a land bridge across the moat', bridged, { raised, stage: tr.ai.wave && tr.ai.wave.stage, log: tr.ai.log.filter(s => /bridge|raise|attack|march/.test(s)).slice(-5) });
}

const ok = results.filter(Boolean).length;
console.log(`\n${ok}/${results.length} AI checks passed`);
process.exit(ok === results.length ? 0 : 1);
