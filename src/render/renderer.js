// 繪圖總管：一幀的順序、資源、畫質
import * as THREE from 'three';
import { G, PAL } from './glsl.js';
import { b64, loadImage, unpack } from './assets.js';
import { Units, TIERC } from './units.js';
import { LightMap } from './lightmap.js';
import { Post } from './post.js';
import { Cam } from './camera.js';
import { Particles, Decals, Warnings, Ribbons, Wake, Digits, HOLD, P } from './fx.js';
import { Director } from './director.js';
import { Stage } from './scene.js';
import { Hero } from './hero.js';
import { Foe } from './foe.js';
import { Hyakki } from './hyakki.js';
import { Field } from './field.js';
import { Bolts } from './bolts.js';
import { Flock, Slabs } from './life.js';
import { Quality } from './quality.js';
import { loadBaked, BossTex, loadRG, redoRG } from './baked.js';
import { Parade } from './parade.js';
import { MA, MZ, PH, BOSS, S } from '../sim/const.js';
import { CLEAR_SWAP } from '../sim/waves.js';

export class Renderer {
  constructor(canvas, opt = {}) {
    this.cv = canvas; this.keep = !!opt.keep; this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, depth: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.keep }); this.gl.outputColorSpace = THREE.LinearSRGBColorSpace; this.gl.toneMapping = THREE.NoToneMapping; this.gl.info.autoReset = false; this.gl.autoClear = false; this.gl.debug.checkShaderErrors = !!opt.debug;
    this.scene = new THREE.Scene(); this.cam = new Cam(); this.q = new Quality(opt.q ?? 2, opt.lock); this.q.onChange = () => this.resize(); this.zi = new Float32Array(MZ); this.rx = 0; this.rz = 0; this.ryaw = Math.PI; this.stats = { calls: 0, tris: 0 }; this.cw = this.ch = 0; this.lampK = 0.4; this.timeScale = 1; this.vx = this.vz = 0;
  }
  async load(onP = () => {}) {
    const img = async (id, r) => loadImage(id, { repeat: r }); onP(0.1); G.tAtlas.value = await img('a-atlas'); const sp = await loadRG(this.gl, 'a-sprites'), dc = await loadRG(this.gl, 'a-decals'); G.tNoise.value = await img('a-noise', true); onP(0.3); await tick();
    this.models = unpack(b64('a-models')); await loadBaked(this.gl, this.models); this.boss = new BossTex(this.gl, this.models, this.keep); if (this.keep) for (const i of [1, 2]) await this.boss.decode(i); await this.boss.redo(); onP(0.6); await tick();
    this.post = new Post(this.gl); this.lm = new LightMap(this.post.type); this.units = new Units(this.models, this.scene); this.warn = new Warnings(dc, this.scene); this.decal = new Decals(dc, this.scene, this.warn); this.part = new Particles(sp, this.scene); this.flock = new Flock(this.scene); this.slabs = new Slabs(this.scene); this.ribbon = new Ribbons(this.scene); this.wake = new Wake(this.scene); this.digits = new Digits(this.scene, 'HY'); this.stage = new Stage(this); this.field = new Field(this.post.type); await this.stage.load(); this.dir = new Director(this); this.hero = new Hero(this); this.foe = new Foe(this); this.hy = new Hyakki(this); this.units.hy = this.hy; this.bolts = new Bolts(sp, this.scene); this.parade = new Parade(this); onP(0.8); await tick();
  }
  setStage(i) { this.stage.set(i); this.boss.use(i); this.slabs?.clear(); }
  // 繪圖環境被收回後重建：three 會自己重傳幾何與圖片，用 GPU 畫出來的貼圖要重畫一次
  async restore(w) { await loadBaked(this.gl, this.models); await redoRG(this.gl); await this.boss.redo(); await this.stage.redo(); this.field.first = true; this.post.rt.dispose(); this.resize(); await this.warm(w); }
  onShift(dx, dz) { this.rx += dx; this.rz += dz; this.cam.x += dx; this.cam.z += dz; }
  // 墨水轉場：過關時淹滿畫面換場景，倒下時暈到一半，重新點燈時退開
  inkOf(w, dt) { const s = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }; this.inkIn = Math.max(0, (this.inkIn || 0) - dt / 1.5); if (!this.keep && this.stage && !this.stage.tex[this.stage.want ?? 0]) this.inkIn = 1; /* 新關卡的地面還沒解完就先蓋著墨 */ this.deadT = w.phase === PH.DEAD ? (this.deadT || 0) + dt : 0; let k = s(0, 1, this.inkIn); const wk = w.phase === PH.CLEAR ? s(CLEAR_SWAP - 1.2, CLEAR_SWAP - 0.12, w.phaseT) * (1 - s(CLEAR_SWAP + 0.10, CLEAR_SWAP + 2.1, w.phaseT)) : 0; G.uInkW.value.set(wk, this.cw / this.ch, 1 / this.w, 1 / this.h); if (this.deadT) k = Math.max(k, 0.62 * s(0.3, 3.2, this.deadT)); this.inkP = k; return Math.max(k, wk); }
  resize(cw = this.cw, ch = this.ch) {
    this.cw = cw; this.ch = ch; if (!this.post) return; /* 載入途中轉向：先記尺寸，建好後 main 會再叫一次 */ const [w, h] = this.q.size(cw, ch, this.dpr || Math.min(3, devicePixelRatio || 1)); this.w = w; this.h = h; this.gl.setPixelRatio(1); this.gl.setSize(w, h, false); this.post.resize(w, h, this.q.L.msaa, this.q.L.bloom); this.stage?.size(w, h); this.part.r.setLimit(this.q.L.parts); this.part.k = this.q.L.parts >= 2000 ? 1 : 0.5;
  }
  snap(w) { if (this.stage) this.stage.snapE = 1; this.rx = w.sx; this.rz = w.sz; this.ryaw = w.syaw; this.cam.snap(w.sx, w.sz, w.span); }
  sync(w) { this.units.span = this.cam.span; this.units.wide = this.cam.vw > 1.03; this.units.sync(w); this.bolts.sync(w); } // 每個邏輯步一次
  // dt 為畫面時間（已乘時間縮放），a 為內插係數，vx/vz 為搖桿即時速度
  frame(w, dt, a, vx, vz, acc) {
    G.uT.value += dt; G.uA.value = a; G.uSim.value = w.time - (1 - a) / 30;
    // 召喚師：直接跟著搖桿走，再慢慢修正到邏輯位置
    const tx = w.sx + vx * acc, tz = w.sz + vz * acc; this.rx += vx * dt; this.rz += vz * dt; const kc = 1 - Math.exp(-dt * 22); this.rx += (tx - this.rx) * kc; this.rz += (tz - this.rz) * kc; if (Math.hypot(tx - this.rx, tz - this.rz) > 3) { this.rx = tx; this.rz = tz; }
    let dy = w.syaw - this.ryaw; while (dy > Math.PI) dy -= 6.2832; while (dy < -Math.PI) dy += 6.2832; this.ryaw += dy * (1 - Math.exp(-dt * 18)); this.vx = vx; this.vz = vz;
    if (this.riseT > 0) { this.riseT = Math.max(0, this.riseT - dt / 1.6); this.cam.fk = this.riseT; if (this.riseT === 0) this.parade.sky.mesh.visible = false; } const D = this.dir; D.run(w); D.update(dt); G.uDim.value = D.dim; G.uDimF.value = D.sacK > 0 ? Math.max(D.dim, Math.min(1, D.sacK * 4)) : D.dim; { if (D.stop <= 0) D.flipT = 0; const f = D.flipT > 0; G.uFlip.value = f ? (w.state[BOSS] === S.DIE ? 2 + Math.max(0, Math.min(1, 1 - D.stop / 0.36)) : 1) : 0; /* 2–3：頭目倒下的反白，小數是裂縫長開的程度 */ if (f) G.uDim.value = G.uDimF.value = 1; for (const m of [this.part.mesh, this.decal.mesh, this.ribbon.mesh, this.digits.mesh]) m.visible = !f; this.flip = f; } const bo = w.bossOn && w.alive[BOSS] && this.cam.fk < 0.02 && w.hyT <= 0, ba = w.time - w.bossStart; this.cam.hold = w.hyT > 0; /* 大招的構圖固定 */ this.cam.pull = Math.max(w.chargeT > 0 ? 0.08 : this.hy.pull(w), bo ? (this.ch > this.cw ? 0.09 : w.bossKind === 0 ? 0.40 : 0.32) * (w.state[BOSS] === S.RISE && w.stT[BOSS] < 1 ? 0.45 : 1) : 0); this.cam.aim(dt, bo, this.rx, this.rz, w.x[BOSS], w.z[BOSS], ba < 1.9 || w.state[BOSS] === S.DIE ? 1 : 0, this.cw, this.ch, w.bossKind === 0 ? 12 : 8.4 /* 巨像最高，舉起的手也不能被血條切到 */); { const s = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }; const p = w.phaseT; this.cam.cl = w.phase === PH.DEAD ? 0.30 * s(0, 2.2, this.deadT || 0) : w.phase === PH.CLEAR ? (p < CLEAR_SWAP ? 0.06 * s(CLEAR_SWAP - 1.7, CLEAR_SWAP, p) : 0.14 * (1 - s(CLEAR_SWAP + 0.3, CLEAR_SWAP + 2.6, p))) : this.cam.cl * Math.exp(-dt * 4); } /* 墨蓋上來時推近燈，化開時由近拉遠 */ this.cam.update(dt, this.rx, this.rz, vx, vz, w.span, this.cw, this.ch);
    this.ink = this.inkOf(w, dt); this.hero?.update(this, w, dt); this.foe?.update(this, w, dt, a); this.hy.update(w, dt, a); if (this.flip) this.hy.mesh.visible = false; this.stage.update(dt, w); this.flock.update(this, w, dt, !!this.parade?.on); this.slabs.sink(w, G.uT.value); this.slabs.update(G.uT.value, w.stage); this.fdt = (this.fdt || 0) + dt; this.field.fill(this, w, dt, a);
    // 杖頭燈：亮度就是魂量表
    const need = w.need(), sf = Math.min(1, w.souls / need); this.lampK += (0.55 + 0.45 * sf - this.lampK) * (1 - Math.exp(-dt * 8)); let li = this.lampK * (0.92 + 0.08 * Math.sin(G.uT.value * 9)) + D.lampPulse * 0.9; { const o = this.deadT ? Math.min(1, this.deadT / 0.45) : 0; if (o) { li *= (1 - o) * (0.7 + 0.3 * Math.sin(this.deadT * 60)); if (o >= 1 && Math.random() < dt * 14) this.part.put(G.uLamp.value.x, G.uLamp.value.y + 0.15, G.uLamp.value.z, 0.1, 0.8, -0.1, 1.8, 0.16, 0.5, P.SMOKE, PAL.fog, 0.5, 0, -0.1, 0.6, 1, 0); } this.des = o * 0.55; } /* 倒下：燈閃兩下就滅，留一縷煙 */ li *= 1 - 0.42 * this.cam.fk; /* 低角度鏡頭離燈很近，光要收，燈紙的紋樣才看得見 */ if (!this.hero) G.uLamp.value.set(this.rx + 0.45, 1.9, this.rz, li); else G.uLamp.value.w = li;
    const L = this.lm, B = this.cam.box, m = 3; L.begin((B.x0 + B.x1) / 2, (B.z0 + B.z1) / 2, B.x1 - B.x0 + m * 2, B.z1 - B.z0 + m * 2); L.units(w, a, w.hyT > 0.9); L.add(this.rx, this.rz, 1.2, PAL.lamp, 0, 0.62); D.lights(L); this.stage.lights?.(L, w); this.foe?.lights(L, w); this.hy.lights(L, w);
    const W = this.warn; W.begin(); W.quiet.value = D.boomK > 0 ? 1 + 0.65 * Math.min(1, D.boomK * 3) : W.quiet.value + ((D.sacK > 0 ? 0.80 : 1) - W.quiet.value) * Math.min(1, dt * 12); W.me.value.set(this.rx, this.rz); G.uHp.value.copy(W.me.value); for (let i = 0; i < MZ; i++) if (w.zAlive[i]) W.add(w.zX[i], w.zZ[i], w.zYaw[i], w.zR[i], Math.min(1, (w.zT[i] + a / 30) / w.zDur[i]), w.zLen[i], w.zType[i], w.zSrc[i] === BOSS ? 1 : -(this.zi[i] = w.zT[i] < 0.05 ? (this.idle_(w, i) ? 1 : 0) : this.zi[i] + ((this.idle_(w, i) ? 1 : 0) - this.zi[i]) * Math.min(1, dt * 7))); this.extraWarn?.(W, w); { let n = 0; if (w.bossOn && w.alive[BOSS]) W.big.value[n++].set(w.px[BOSS] + (w.x[BOSS] - w.px[BOSS]) * a, w.pz[BOSS] + (w.z[BOSS] - w.pz[BOSS]) * a, w.r[BOSS] * 1.45); /* 頭目也擋得住圈：框不貼到臉上 */ for (let i = 0; i < MA && n < 14; i++) if (w.alive[i] && w.tier[i] > 2 && w.state[i] !== S.GONE) W.big.value[n++].set(w.px[i] + (w.x[i] - w.px[i]) * a, w.pz[i] + (w.z[i] - w.pz[i]) * a, w.r[i]); W.bigN.value = n; } W.end();
    const t = G.uT.value; HOLD.on = !!this.skip; this.wake.update(w, this.rx, this.rz, D.rx0 || 0, D.rz0 || 0, dt); if (this.flip) this.wake.mesh.visible = false; { const F = this.digits.fade, on = D.sacK > 0 || D.boomK > 0.3 ? 0 : 1; F.value += (on - F.value) * Math.min(1, dt * (on ? 5 : 16)); } /* 獻祭是主秀：舊數字 0.15 秒退場，衝擊波過了再回來 */ this.digits.mesh.visible = this.digits.fade.value > 0.02 && !(w.alive[BOSS] && w.state[BOSS] === S.DIE); /* 頭目倒下，數字立刻清掉 */ this.part.r.flush(t, 4); this.decal.r.flush(t, 7); this.ribbon.r.flush(t, 3); this.digits.update(TIERC, this.digitSize());
    if (!this.skip) this.draw(); else { this.field.render(this.gl, this.fdt, this.cam.x, this.cam.z - this.cam.span * 0.12, 46); this.fdt = 0; }
  }
  // 開始與結算畫面。回傳 true 表示已畫
  // 圈裡沒有自己人：威脅低，只留細邊，別和真正要躲的圈搶
  idle_(w, i) { const x = w.zX[i], z = w.zZ[i], r = w.zR[i] + 0.9; if ((w.sx - x) ** 2 + (w.sz - z) ** 2 < (r + 1.6) ** 2) return false; if (w.zType[i] > 5) return false; for (let k = 0; k < MA; k++) if (w.alive[k] && (w.x[k] - x) ** 2 + (w.z[k] - z) ** 2 < r * r) return false; return true; }
  idle(w, dt, mode) { if (mode !== 'title' && mode !== 'win') return undefined; this.parade.update(w, dt, mode); return true; }
  // 離開行進畫面，鏡頭在 1.5 秒內升回俯視
  rise() { this.parade.leave(); this.riseT = 1; }
  digitSize() { return this.cam.d * (this.cw > this.ch ? 0.0065 : 0.0054) / Math.pow(Math.max(1, this.cam.vw), 0.6); }
  draw() {
    const r = this.gl; r.info.reset(); this.field.render(r, this.fdt || 0, this.cam.x, this.cam.z - this.cam.span * 0.12, 46); this.fdt = 0; this.lm.render(r); this.stage.under(r, this.cam.c); r.setRenderTarget(this.post.rt); r.setClearColor(0x03060c, 1); r.clear(true, true, false); r.render(this.scene, this.cam.c); const f = this.post.fin.uniforms; f.uHurt.value = this.dir.hurt; f.uDes.value = this.des || 0; f.uInk.value = this.inkP || 0; { /* 紙紋黏在地面上：鏡頭移多少，紋路就反向移多少 */ const C = this.cam, asp = this.cw / this.ch, k = 1.25 / Math.max(1, asp) / (asp > 1 ? C.span : C.span / asp), dx = C.x - (this.pcx ?? C.x), dz = C.z - (this.pcz ?? C.z); this.pcx = C.x; this.pcz = C.z; if (Math.abs(dx) + Math.abs(dz) < 3) { const p = f.uPan.value; p.x = (p.x + dx * k) % 64; p.y = (p.y - dz * 0.79 * k) % 64; } f.uPap.value = C.fk > 0.5 ? 0.55 : 1; } { const L = G.uLamp.value, v = this.cam.v.set(L.x, L.y, L.z).project(this.cam.c); f.uWick.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, this.deadT ? 0 : 1 - (this.inkIn > 0 && !this.swapInk ? 0.4 : 0)); } this.post.render(null); this.stats.calls = r.info.render.calls; this.stats.tris = r.info.render.triangles;
  }
  // 開場前把每個 shader 編譯、每種特效畫一次，避免第一次出現時卡頓
  async warm(w) { const v = []; this.scene.traverse(o => { if (o.isMesh) { v.push([o, o.visible, o.geometry.instanceCount]); o.visible = true; if (o.geometry.isInstancedBufferGeometry) o.geometry.instanceCount = 1; } }); this.cam.place(this.cw, this.ch); await this.gl.compileAsync?.(this.scene, this.cam.c); if (!this.post.bl) this.resize(); for (const i of [1, 2]) this.stage.under(this.gl, this.cam.c, i); this.draw(); for (const [o, a, n] of v) { o.visible = a; if (o.geometry.isInstancedBufferGeometry) o.geometry.instanceCount = n; } }
}
const tick = () => new Promise(r => setTimeout(r));
