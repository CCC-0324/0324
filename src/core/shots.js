import * as THREE from 'three';
// 標準鏡頭：固定種子、固定時間點重現同一個畫面。由 tools/shots.mjs 呼叫 window.__shot。
import { World } from '../sim/world.js';
import { spawnAlly } from '../sim/souls.js';
import { DT, C, PH, T, S, MA, BOSS } from '../sim/const.js';
import { army, horde, toStage, FULL, spawnBoss, clearArmy } from './scenarios.js';
import { G } from '../render/glsl.js';
const MIX = [0.62, 0.14, 0.08, 0.08, 0.05, 0.03];
export async function runShot(id, X) {
  const { w, R, ui, game, st } = X; let x = 0, z = 0; const hook = {};
  Math.random = (() => { let s = 12345; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();
  const step = () => { w.input.x = x; w.input.z = z; if (hook.f) hook.f(); w.step(); if (w.choosing) { w.input.pick = 0; w.step(); } R.sync(w); R.frameNoDraw ? R.frame(w, DT, 1, x * 4.7, z * 4.7, 0) : R.frame(w, DT, 1, x * 4.7, z * 4.7, 0); };
  const adv = t => { const n = Math.round(t / DT); for (let i = 0; i < n; i++) { R.skip = i < n - 1; step(); } R.skip = false; };
  const init = (seed, stage = 0) => { w.reset(seed, w.axis); R.dir.tail = w.evHead; if (stage) toStage(w, stage); R.setStage(stage); };
  const cut = () => { w.span = 0; for (let i = 0; i < 1; i++); let a = 0; for (let i = 0; i < MA; i++) if (w.alive[i]) a += w.r[i] ** 2 * 3.1416; w.armyR = Math.sqrt(a / 0.7 / 3.1416) + 0.7; w.span = Math.min(21, Math.max(8, w.armyR * 2 / 0.6)); R.snap(w); };
  const D = {
    S01() { init(11); w.stress = 0; cut(); z = -0.8; adv(1.6); }, S02() { init(12); toStage(w, 0, 100); army(w, [100, 0, 0, 0], [0, 1, 2]); cut(); horde(w, 40, MIX, 8, 14, true); z = -0.7; adv(1.2); z = 0; adv(1.0); },
    S03() { init(13); toStage(w, 0, 95); w.time = 330; army(w, FULL, [0, 1, 2]); cut(); horde(w, 195, MIX, 6.5, 17); w.dmgAll = 2.2; w.stress = 1; adv(2.4); },
    S07() { init(17); toStage(w, 0, 211); army(w, [86, 10, 0, 0], [0, 1, 2]); cut(); w.phase = PH.BOSS; spawnBoss(w, 0); horde(w, 30, MIX, 7, 13, true); w.stress = 1; adv(4.6); }, S08() { init(18, 1); w.stageT = 211; army(w, [64, 30, 6, 0], [0, 1, 3]); cut(); w.phase = PH.BOSS; spawnBoss(w, 1); w.stress = 1; adv(4.4); }, S09() { init(19, 2); w.stageT = 211; army(w, FULL, [0, 1, 2]); cut(); w.phase = PH.BOSS; spawnBoss(w, 2); w.stress = 1; adv(4.2); },
    S10() { init(20); army(w, [16, 2, 0, 0], [0, 1]); w.stageT = -99; cut(); w.span = 15; R.snap(w); hook.f = () => { w.span = 15; }; z = -0.7; adv(2.2); }, S11() { init(21, 1); army(w, [16, 2, 0, 0], [0, 1]); w.stageT = -99; cut(); w.span = 15; R.snap(w); hook.f = () => { w.span = 15; }; z = -0.7; adv(2.2); }, S12() { init(22, 2); army(w, [16, 2, 0, 0], [0, 1]); w.stageT = -99; cut(); w.span = 15; R.snap(w); hook.f = () => { w.span = 15; }; z = -0.7; adv(2.2); },
  };
  // 量測（驗證用）：半透明疊加＝除錯模式下每層輸出 1/64，讀回平均；貼圖與動作資料＝逐張累加
  const measure = () => {
    const r = R.gl, N = 256, H = Math.round(N * R.ch / R.cw), rt = new THREE.WebGLRenderTarget(N, H, { type: THREE.HalfFloatType, depthBuffer: true }), buf = new Uint16Array(N * H * 4), old = r.getClearColor(new THREE.Color()).getHex(); G.uDebug.value = 1; r.setRenderTarget(rt); r.setClearColor(0, 1); r.clear(true, true, false); r.render(R.scene, R.cam.c); r.readRenderTargetPixels(rt, 0, 0, N, H, buf); G.uDebug.value = 0; r.setRenderTarget(null); r.setClearColor(old, 1); rt.dispose(); let sum = 0, mx = 0; for (let i = 0; i < N * H; i++) { const v = THREE.DataUtils.fromHalfFloat(buf[i * 4]) * 64; sum += v; mx = Math.max(mx, v); }
    const seen = new Set(), geo = new Set(); let tex = 0, gb = 0; const list = []; const BP = { [THREE.HalfFloatType]: 2, [THREE.FloatType]: 4, [THREE.UnsignedByteType]: 1 }, CH = { [THREE.RGBAFormat]: 4, [THREE.RGFormat]: 2, [THREE.RedFormat]: 1 };
    const add = t => { if (!t?.isTexture || seen.has(t)) return; if (t === R.post.rt.texture || R.post.bl.some(b => b.texture === t)) return; seen.add(t); const m = t.image || {}, w0 = m.width || 0, h0 = m.height || 0, b = w0 * h0 * (BP[t.type] || 1) * (CH[t.format] || 4) * (t.generateMipmaps ? 4 / 3 : 1); tex += b; list.push([(b / 1048576).toFixed(2), w0, h0, t.type, t.format]); };
    const uni = u => { for (const k in u) { const v = u[k]?.value; if (Array.isArray(v)) v.forEach(add); else add(v); } }; uni(G); R.scene.traverse(o => { if (o.material) uni(o.material.uniforms || {}); if (o.geometry && !geo.has(o.geometry)) { geo.add(o.geometry); const bs = new Set(); for (const k in o.geometry.attributes) { const A = o.geometry.attributes[k]; bs.add((A.data || A).array); } if (o.geometry.index) bs.add(o.geometry.index.array); for (const b of bs) gb += b.byteLength; } }); add(R.lm.rt.texture); add(R.field.a.texture); add(R.field.b.texture);
    let parts = 0; const t = G.uT.value, P = R.part.r; if (P.live) parts = P.live(t); return { over: sum / (N * H), overMax: mx, texMB: tex / 1048576, geoMB: gb / 1048576, texN: seen.size, list, parts, calls: R.stats.calls, tris: R.stats.tris, px: R.w * R.h, q: R.q.L.name, A: w.nA, E: w.nE };
  };
  window.__D = D; window.__X = { ...X, measure, adv, init, cut, army, horde, step, hook, set: (a, b) => { x = a; z = b; }, toStage, spawnBoss, clearArmy, FULL, MIX, T, C, S, MA, BOSS, G, World };
  // 近看一個模型：X.view(名稱, 動作, 時間, 角度, 視野)
  window.__X.view = (name, clip = 'idle', t = 0, yaw = 0.5, span = 3, tier = 1) => {
    init(3); w.stress = 1; clearArmy(w); w.zAlive.fill(0); w.syaw = yaw; R.ryaw = yaw; w.sx = w.spx = w.sz = w.spz = 0; R.rx = R.rz = 0; R.vx = R.vz = 0; const U = R.units, own = { lantern: 0, fox: 1, lion: 2, crow: 3, bell: 4 }, foes = ['grunt', 'shield', 'caster', 'assassin', 'bomber', 'exorcist'], ci = ['idle', 'walk', 'atk', 'hit', 'die', 'rise'].indexOf(clip); let i = -1;
    if (name !== 'summoner') { R.rx = 99; w.sx = w.spx = 99; }
    if (own[name] !== undefined) { i = 0; army(w, tier === 1 ? [1, 0, 0, 0] : tier === 2 ? [0, 1, 0, 0] : tier === 3 ? [0, 0, 1, 0] : [0, 0, 0, 1], [own[name]]); } else if (foes.includes(name)) { spawnBoss; i = 100; horde(w, 1, [1, 0, 0, 0, 0, 0], 0, 0); for (let k = MA; k < BOSS; k++) if (w.alive[k]) i = k; w.kind[i] = foes.indexOf(name); }
    if (i >= 0) { w.x[i] = w.px[i] = 0; w.z[i] = w.pz[i] = 0; w.y[i] = w.py[i] = 0; w.yaw[i] = w.pyaw[i] = yaw; w.clip[i] = ci; w.spin[i] = 0; w.time = 50; w.clipT[i] = 50 - t; w.state[i] = 0; U.lc[i] = ci; U.lcT[i] = w.clipT[i]; U.pc[i] = 255; U.gen[i] = w.gen[i]; w.r[i] = w.r[i]; }
    R.cam.snap(0, 0, span); w.span = span; R.sync(w); if (name === 'summoner') { const K = R.hero.k; R.hero.fresh = true; R.hero.act = 99; K.clip = clip; K.t = t; K.bl = 1; for (let q = 0; q < 40; q++) { K.t = t; R.hero.update(R, w, 1 / 60); } } R.foe?.view?.(name, clip, t, yaw, w);
    R.cam.x = 0; R.cam.z = 0; R.skip = true; const h = R.hero, f = R.foe; if (name !== 'summoner') { R.hero = null; G.uLamp.value.set(-1.4, 2.2, 1.6, .8); h.k.mesh.visible = h.ghost.visible = h.halo.visible = false; } else h.k.mesh.visible = true; if (f) R.foe = null; R.frame(w, 0, 1, 0, 0, 0); R.hero = h; R.foe = f; R.skip = false; R.cam.x = 0; R.cam.lx = 0; R.cam.z = -span * 0.32; R.cam.place(R.cw, R.ch); if (h && name === 'summoner') G.uLamp.value.w = 1; R.draw();
  };
  // 卡片肖像：站在月亮前面
  window.__X.portrait = (f, big, o = {}) => {
    stand(() => { w.sx = w.spx = -40; const i = ally(f, big ? 4 : 1, 0, 0, o.yaw ?? 0.45); w.y[i] = w.py[i] = f === 3 ? 0.45 : 0; }, 8, 0); const r = big ? 1.3 : 0.37, c = R.cam; c.fix = null; c.x = 0; c.z = 0; c.lx = c.lz = 0; c.span = 8; c.fk = 1; const d = r * (o.d || 6.6), h = r * (o.h || 1.05), y0 = r * (o.y ?? 0.35); c.free.p.set(0, y0, d); c.free.l.set(0, h, 0); const pit = Math.atan2(h - y0, d); c.free.fov = o.fov || 32; const S = R.parade.sky; S.mesh.visible = true; S.u.uM.value.set(o.mx ?? 0.03, pit + (o.my ?? 0.035), 0.165, 0); R.stage.bake.mesh.visible = false; R.stage.leaves.visible = false; G.uLamp.value.set(-r * 2, r * 3.4, r * 3.2, 0.55); c.place(R.cw, R.ch); G.uFocus.value.z = 0; R.draw(); c.fk = 0;
  };
  // 多格鏡頭：先跑到起點，再依序推進到各時間點
  const F = [], at = (ts, before) => { let t = 0; ts.forEach((q, i) => F.push(() => { if (!i) before?.(); adv(q - t); t = q; })); };
  const stand = (list, span, cz = 0) => { init(3); w.stress = 1; clearArmy(w); w.zAlive.fill(0); w.sx = w.spx = 0; w.sz = w.spz = 0; w.time = 50; w.shp = w.shpMax; list(); R.cam.fix = { x: 0, z: cz, span }; R.rx = w.sx; R.rz = w.sz; R.hero.fresh = true; R.skip = true; for (let k = 0; k < 20; k++) { R.sync(w); R.frame(w, 1 / 60, 1, 0, 0, 0); } R.skip = false; R.sync(w); R.frame(w, 0, 1, 0, 0, 0); };
  const ally = (f, t, x, z, yaw = 0.35) => { const i = spawnAlly(w, f, t, x, z); w.state[i] = S.FREE; w.stT[i] = 0; w.clip[i] = C.IDLE; w.clipT[i] = 49; w.yaw[i] = w.pyaw[i] = yaw; w.y[i] = w.py[i] = f === 3 ? 0.35 : 0; return i; };
  const foe = (k, x, z, yaw = 0.35) => { let i = -1; horde(w, 1, [1, 0, 0, 0, 0, 0], 0, 0); for (let q = MA; q < BOSS; q++) if (w.alive[q]) i = q; w.kind[i] = k; w.x[i] = w.px[i] = x; w.z[i] = w.pz[i] = z; w.yaw[i] = w.pyaw[i] = yaw; w.clip[i] = C.WALK; w.clipT[i] = 49.8; w.gen[i]++; return i; };
  const grid = () => { w.sx = w.spx = -40; for (let f = 0; f < 5; f++) for (let t = 1; t < 5; t++) ally(f, t, (f - 2) * 3.0, [0, -4.2, -2.6, -0.3, 3.0][t]); };
  Object.assign(D, {
    S04() { init(14); army(w, [16, 0, 0, 0], [0]); cut(); const r = 3.2; horde(w, 5, [1, 0, 0, 0, 0, 0], r, r + 1); w.stress = 0; let c = -1; hook.f = () => { w.souls = w.need() - 0.01; }; for (let k = 0; k < 150 && c < 0; k++) { if (k > 40) { hook.f = null; w.souls = Math.max(w.souls, w.need()); } R.skip = true; step(); for (let q = 0; q < 64; q++) if (w.cAlive[q] && w.cState[q] && c < 0) c = q; } R.skip = false; hook.f = () => { w.souls = 0; }; R.cam.fix = { x: w.cX[Math.max(0, c)], z: w.cZ[Math.max(0, c)] - 0.3, span: 4.2 }; at([0.04, 0.3, 0.6, 0.9, 1.3]); },
    S05() { init(15); toStage(w, 0, 150); army(w, [70, 24, 5, 1], [0, 1, 2]); cut(); horde(w, 130, MIX, 5, 12); w.stress = 1; adv(1.2); at([0.1, 0.36, 0.66, 0.95, 1.25], () => { w.sacCd = 0; w.input.sac = true; }); },
    S06() { init(16); toStage(w, 0, 100); w.time = 560; army(w, FULL, [0, 1, 3]); cut(); horde(w, 170, MIX, 6, 16); w.stress = 1; adv(0.8); at([0.7, 1.7, 2.6, 4.1, 6.3, 7.3], () => { w.gauge = 300; w.input.hy = true; }); },
    S13() { const big = R.cw > R.ch; F.push(() => stand(grid, big ? 11.5 : 16.5, -0.6), () => stand(grid, 21, -0.6)); },
    S14() { F.push(() => stand(() => { for (let k = 0; k < 6; k++) foe(k, (k % 3 - 1) * 2.6, k < 3 ? -2.6 : 0.2); w.sx = w.spx = 0; w.sz = w.spz = 3; w.syaw = 0.35; }, 8.6, 0.2)); for (const n of ['colossus', 'splitter', 'devourer']) F.push(() => { R.cam.fix = null; window.__X.view(n, 'idle', 0.4, 0.35, 8.5); }); },
    S15() { F.push(() => { ui.show('title', w, game); R.cam.fix = null; init(2); cut(); for (let k = 0; k < 150; k++) { R.skip = k < 149; R.idle(w, 1 / 15, 'title'); } R.skip = false; }, () => { R.parade.leave(); R.parade.sky.mesh.visible = false; R.cam.fk = 0; init(5); army(w, [30, 3, 0, 0], [0, 1]); cut(); horde(w, 24, MIX, 6, 12); adv(0.6); ui.show('play', w, game); w.opts[0] = 1; w.opts[1] = 6; w.opts[2] = 11; w.upN = 2; ui.choose(w, game); }, () => { init(6); army(w, FULL, [0, 1, 2]); w.kills = 6412; w.time = 748; w.hyN = 5; cut(); adv(0.2); ui.show('win', w, game); for (let k = 0; k < 150; k++) { R.skip = k < 149; R.idle(w, 1 / 15, 'win'); } R.skip = false; }); },
  });
  document.getElementById('ui').style.display = id === 'S13' || id === 'S14' || id === 'S04' ? 'none' : ''; const ids = Object.keys(D).sort(); G.uT.value = 500 + 40 * ids.indexOf(id); R.digits.used.fill(0); R.dir.fl.fill(0); R.dir.dim = R.dir.dimT = 1; R.dir.hurt = 0; R.cam.fix = null; R.cam.sh = 0; R.dir.slow = R.dir.stop = 0; ui.el.word.className = 'word'; ui.close(); R.field.first = true;
  if (id !== 'S15') ui.show('play', w, game); const sg = { S08: 1, S11: 1, S09: 2, S12: 2 }[id] || 0; R.parade.leave(); R.parade.sky.mesh.visible = false; R.cam.fk = 0; R.riseT = 0; if (R.hero) R.hero.k.mesh.visible = true; await R.stage.prepare(sg); if (D[id]) D[id](); if (F.length) F[0]();
  const fin = async () => { if (id !== 'S15') ui.hud(w, R, 0.016); for (let k = 0; k < 9; k++) ui.hud(w, R, 0); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); R.draw(); };
  window.__frames = Math.max(1, F.length); window.__frame = async i => { if (i) { F[i](); await fin(); } }; await fin(); window.__run = k => runShot(k, X); window.__ready = true;
}
