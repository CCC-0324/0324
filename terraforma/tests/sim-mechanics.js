// Headless mechanics checks for the simulation (runs the worker code in a Node VM).
const { loadSim } = require('./simnode');
const results = [];
function check(name, ok, info) { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${info !== undefined ? '  — ' + JSON.stringify(info) : ''}`); }
// AI tribes are switched off here so the scripted scenarios stay deterministic (the AI has its own tests)
function fresh(seed = 20261209) { const s = loadSim(); s.self.onmessage({ data: { t: 'init', seed, noAI: true } }); return s; }
function run(api, n) { for (let i = 0; i < n; i++) api.tick(); }
const cmd = (self, c) => self.onmessage({ data: Object.assign({ t: 'cmd' }, c) });

// 1. economy: gather wood, place hut, braves build it, hut spawns braves
{
  const { self, api } = fresh();
  const tr = api.tribes[0];
  run(api, 20 * 40);
  check('braves gather wood', tr.woodGathered > 10, { gathered: tr.woodGathered, wood: tr.wood });
  // find a valid spot near base
  let spot = null;
  for (let r = 5; r < 14 && !spot; r++) for (let a = 0; a < 16 && !spot; a++) { const x = Math.round(tr.bx + Math.cos(a / 16 * 6.283) * r), z = Math.round(tr.bz + Math.sin(a / 16 * 6.283) * r); if (!api.placementError(1, x, z)) spot = [x, z]; }
  tr.wood = 100;
  const nb0 = api.buildings.length;
  cmd(self, { c: 'build', btype: 1, x: spot[0], z: spot[1] });
  const b = api.buildings[api.buildings.length - 1];
  check('hut placed (wood deducted)', api.buildings.length === nb0 + 1 && tr.wood === 88, { spot, wood: tr.wood });
  const lvl = b.level; let maxDev = 0;
  run(api, 20 * 60);
  api.footprint(b.x, b.z, (n) => { maxDev = Math.max(maxDev, Math.abs(api.H[n] - b.level)); });
  check('braves construct the hut', b.built, { progress: b.progress });
  check('construction flattens the ground', maxDev < 0.05, { maxDev });
  const pop0 = tr.pop; run(api, 20 * 40);
  check('huts produce new braves', tr.pop > pop0, { before: pop0, after: tr.pop, cap: tr.popCap });
  // barracks + training
  let spot2 = null;
  for (let r = 6; r < 16 && !spot2; r++) for (let a = 0; a < 20 && !spot2; a++) { const x = Math.round(tr.bx + Math.cos(a / 20 * 6.283) * r), z = Math.round(tr.bz + Math.sin(a / 20 * 6.283) * r); if (!api.placementError(2, x, z)) spot2 = [x, z]; }
  tr.wood = 200;
  cmd(self, { c: 'build', btype: 2, x: spot2[0], z: spot2[1] });
  const bar = api.buildings[api.buildings.length - 1];
  run(api, 20 * 70);
  check('barracks built', bar.built, { progress: bar.progress });
  cmd(self, { c: 'train', bid: bar.id, n: 3 });
  run(api, 20 * 60);
  check('barracks trains warriors', tr.counts[1] >= 2, { warriors: tr.counts[1], queue: bar.queue });
  // mana grows faster with more followers
  const m0 = tr.mana; tr.mana = 0; run(api, 20 * 10); const rate1 = tr.mana / 10;
  check('mana regenerates with followers', rate1 > 0.6 + 0.08 * 10, { rate: rate1, followers: tr.followers });
}

// 2. combat: warriors kill braves; fire projectile damage; preacher converts
{
  const { self, api } = fresh();
  const A = api.tribes[0], B = api.tribes[1];
  const x = B.bx + 8, z = B.bz + 8;
  const ws = [], es = [];
  for (let i = 0; i < 4; i++) ws.push(api.spawnUnit(1, 0, x + i * 0.3, z));
  for (let i = 0; i < 4; i++) es.push(api.spawnUnit(0, 1, x + i * 0.3, z + 2));
  run(api, 20 * 15);
  check('warriors kill enemy braves', es.every(u => u.dead), { alive: es.filter(u => !u.dead).length, warriorsAlive: ws.filter(u => !u.dead).length });
  const f = api.spawnUnit(2, 0, x, z - 4); const e2 = api.spawnUnit(1, 1, x + 5, z - 4);
  e2.hold = 99; e2.state = 0;
  run(api, 20 * 4);
  check('fire warrior damages at range', e2.hp < e2.maxHp || e2.dead, { hp: e2.hp });
  const p = api.spawnUnit(3, 0, x - 10, z); const tgt = api.spawnUnit(0, 1, x - 7, z);
  run(api, 20 * 6);
  check('preacher converts enemy brave', tgt.owner === 0, { owner: tgt.owner, state: tgt.state });
}

// 3. spells
{
  const { self, api } = fresh();
  const tr = api.tribes[0]; tr.mana = 1000;
  const E = api.tribes[1];
  const sh = tr.shaman; sh.x = E.bx - 6; sh.z = E.bz - 6;
  // lightning
  const v = api.spawnUnit(0, 1, E.bx - 2, E.bz - 6);
  api.castSpell(0, 2, v.x, v.z); run(api, 2);
  check('lightning kills a brave', v.dead);
  // swamp
  const sx = E.bx - 9, sz = E.bz - 2;
  api.castSpell(0, 4, sx, sz); run(api, 1);
  const w = api.spawnUnit(0, 1, sx + 3.5, sz); api.orderMove(w, sx, sz); run(api, 20 * 5);
  check('swamp swallows enemy unit', w.dead, { state: w.state });
  // tornado damages building
  const hut = api.buildings.find(b => b.owner === 1 && b.type === 1);
  const hp0 = hut.hp; api.castSpell(0, 3, hut.x, hut.z); run(api, 20 * 3);
  check('tornado damages buildings', hut.hp < hp0 || hut.dead, { hp0, hp: hut.hp });
  // earthquake changes heightmap
  const qx = E.bx + 2, qz = E.bz - 3; const before = Array.from({ length: 49 }, (_, i) => api.H[api.I(qx - 3 + (i % 7), qz - 3 + Math.floor(i / 7))]);
  api.castSpell(0, 5, qx, qz); run(api, 20 * 2);
  const after = Array.from({ length: 49 }, (_, i) => api.H[api.I(qx - 3 + (i % 7), qz - 3 + Math.floor(i / 7))]);
  const diff = before.reduce((s, h, i) => s + Math.abs(h - after[i]), 0);
  check('earthquake changes the heightmap', diff > 5, { totalChange: diff.toFixed(2) });
  // volcano raises a mountain & places lava, destroys buildings
  const totem = api.buildings.find(b => b.owner === 1 && b.type === 0);
  const h0 = api.H[api.I(totem.x + 2, totem.z + 2)];
  api.castSpell(0, 6, totem.x + 1, totem.z + 1); run(api, 20 * 4);
  const h1 = api.H[api.I(totem.x + 2, totem.z + 2)];
  let lava = 0; for (let i = 0; i < 16384; i++) if (api.SURF[i] === 2) lava++;
  check('volcano raises terrain', h1 > h0 + 2, { h0, h1 });
  check('volcano creates lava', lava > 10, { lava });
  check('volcano destroys buildings', totem.dead);
}

// 3b. lowering land under units drowns them
{
  const { self, api } = fresh();
  const tr = api.tribes[0]; tr.mana = 1000; const E = api.tribes[1];
  const sh = tr.shaman; sh.x = E.bx - 6; sh.z = E.bz - 6;
  const dz = api.spawnUnit(0, 1, E.bx + 10, E.bz + 10); dz.hold = 99; dz.timer = 99;
  for (let i = 0; i < 6; i++) { tr.cd[1] = 0; api.castSpell(0, 1, dz.x, dz.z); run(api, 1); }
  run(api, 20 * 3);
  check('lowering land drowns units', dz.dead, { h: api.heightAt(dz.x, dz.z) });
}

// 4. shaman death and respawn; elimination
{
  const { self, api } = fresh();
  const tr = api.tribes[0];
  const sh = tr.shaman; api.killUnit(sh, 2);
  check('shaman removed on death', !tr.shaman);
  run(api, 20 * 13);
  check('shaman respawns at base', !!tr.shaman && api.dist2(tr.shaman.x, tr.shaman.z, tr.bx, tr.bz) < 16);
  // wipe tribe 3 completely
  const E = api.tribes[3];
  for (const b of api.buildings.filter(b => b.owner === 3)) api.destroyBuilding(b, 0);
  for (const u of api.units.filter(u => u && u.owner === 3)) api.killUnit(u, 2);
  run(api, 20 * 2);
  check('tribe with no units or buildings is eliminated', !E.alive);
  check('shaman does not respawn without buildings', !E.shaman);
  for (const t of [1, 2]) { for (const b of api.buildings.filter(b => b.owner === t)) api.destroyBuilding(b, 0); for (const u of api.units.filter(u => u && u.owner === t)) api.killUnit(u, 2); }
  run(api, 20 * 2);
  check('victory when all enemies eliminated', api.gameOver === 1, { gameOver: api.gameOver });
}

// 5. local flow-field update: terrain change only rebuilds touched sectors
{
  const { self, api } = fresh();
  // (a) a gentle edit that leaves walkability unchanged keeps the cached graph
  const tr0 = api.tribes[0];
  let flat = null;
  for (let r = 6; r < 30 && !flat; r++) for (let a = 0; a < 24 && !flat; a++) {
    const x = Math.round(tr0.bx + Math.cos(a / 24 * 6.283) * r), z = Math.round(tr0.bz + Math.sin(a / 24 * 6.283) * r);
    let ok = true; for (let dz = -5; dz <= 5 && ok; dz++) for (let dx = -5; dx <= 5; dx++) { const n = api.I(x + dx, z + dz); if (!api.walk[n] || api.H[n] < 1) { ok = false; break; } }
    if (ok) flat = [x, z];
  }
  let before = api.pathStats.sectorsRebuilt;
  api.deform(flat[0], flat[1], 2.5, (h, d) => h + 0.05 * (1 - d / 2.5));
  run(api, 1);
  check('cosmetic terrain edit keeps the path graph', api.pathStats.sectorsRebuilt === before, { rebuilt: api.pathStats.sectorsRebuilt - before });
  // (b) an edit that changes walkability rebuilds only the touched sectors and their neighbours
  before = api.pathStats.sectorsRebuilt;
  tr0.mana = 1000;
  for (let i = 0; i < 6; i++) { tr0.cd[1] = 0; api.castSpell(0, 1, flat[0] + 0.5, flat[1] + 0.5); }
  run(api, 1);
  const rebuilt = api.pathStats.sectorsRebuilt - before;
  check('terrain edit rebuilds only nearby sectors', rebuilt > 0 && rebuilt <= 20, { rebuilt, of: 64, h: api.H[api.I(flat[0], flat[1])] });
}

const failed = results.filter(r => !r).length;
console.log(`\n${results.length - failed}/${results.length} mechanics checks passed`);
process.exit(failed ? 1 : 0);
