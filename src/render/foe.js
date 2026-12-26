// Boss：骨架動作、面具脫落、肚裡的光、分段崩解
import { Skin } from './skin.js';
import { FRAG } from './units.js';
import { G, PAL } from './glsl.js';
import { D } from './fx.js';
import * as THREE from 'three';
import { BOSS, S, C, T, DT } from '../sim/const.js';
const NAMES = ['colossus', 'splitter', 'devourer'], SC = [2.72, 3.25, 2.62], N8 = 40;
// Boss 專用打光：比小怪多一道左上方的月光輪廓、一道由地面往上的怨火；明暗拉到整個身高
// 找不到要替換的片段就直接報錯，免得改了共用著色器後 Boss 悄悄少掉效果
class Src { constructor(s) { this.s = s; } sub(a, b) { if (!this.s.includes(a)) throw new Error('Boss 著色器替換失敗：' + a.slice(0, 60)); this.s = this.s.replace(a, b); return this; } }
const BIG = new Src(FRAG).sub('float z=min(1.,vX.z); c=c*(1.+.35*z)+(vec3(.50,.030,.045)*(.30+.55*nv)', 'float z=min(1.,vX.z)*.55; c=c*(1.+.35*z)+(vec3(.10,.008,.012)').sub('if(uFoe>.5&&uBz.w>0.)', 'if(false)').sub('c*=mix(.42,1.18,smoothstep(.05,1.25,vW.y));', '{ float lu=dot(c,vec3(.3,.55,.15)); c=mix(c,c*c*2.6,.35); c*=mix(.40,1.28,smoothstep(.1,4.6,vW.y)); }').sub('c=fogMix(c,vW);', `
  { float f=1.-sat(dot(N,V)); float mr=pow(f,2.2)*smoothstep(-.15,.75,dot(N,normalize(vec3(-.55,.62,-.56)))); c+=vec3(.50,.70,.98)*mr*.50; float gr=pow(f,1.6)*smoothstep(.35,-.65,N.y)+.22*smoothstep(1.6,.0,vW.y)*sat(.4-N.y); c+=uEm2*gr*.42*(.85+.15*sin(uT*5.+vW.y*3.)); c*=1.+.10*uWd; c+=uEm2*uWd*(.48*pow(f,3.)+.34*smoothstep(1.8,.0,vW.y)*(.4+.6*sat(-N.y+.4))); float hi=max(c.r,max(c.g,c.b)); if(hi>.62) c*=(.62+(hi-.62)*.42)/hi; }
  c=fogMix(c,vW);`).sub('uniform float uFoe,uHero;', 'uniform float uFoe,uHero,uWd; uniform vec3 uEm2;').s;
const BELLY = new Src(BIG).sub('c=fogMix(c,vW);', `
  { vec4 ta=texture(tTex,vec2(vUv.x*.5,vUv.y)), tb=texture(tTex,vec2(vUv.x*.5+.5,vUv.y)); float th=ta.a*smoothstep(.115,.14,tb.a)*(1.-smoothstep(.21,.27,tb.a)); // 半透肚皮：沿視線往肚裡找被吞的光點
    if(uBel.w>0.&&th>.02){ vec3 acc=vec3(0.); for(int i=0;i<7;i++){ float f=float(i); vec3 s=uBel.xyz+uBR*vec3(sin(uT*.9+f*2.1)*.52,sin(uT*.7+f*1.3)*.34-.12,cos(uT*.8+f*1.7)*.52); vec3 q=s-vW; float b=max(0.,dot(q,-V)); float d2=dot(q,q)-b*b; acc+=(f>4.5?vec3(1.,.55,.12):vec3(.06,.75,.62))*.10/(d2*1.1+.05)*exp(-b*.32); }
      float vein=smoothstep(.13,.36,dot(ta.rgb,vec3(.4,.4,.2))); c=mix(c,c*.40,th)+acc*uBel.w*smoothstep(.02,.45,th)*(.12+.88*vein)*sat(dot(N,V)*1.25)+vec3(.04,.42,.38)*uBel.w*th*vein*.30; } }
  c=fogMix(c,vW);`).sub('uniform float uFoe,uHero,uWd;', 'uniform float uFoe,uHero,uWd; uniform vec4 uBel; uniform float uBR;').s;
export class Foe {
  constructor(R) {
    this.R = R; this.wd = { value: 0 }; this.bel = { uBel: { value: new THREE.Vector4() }, uBR: { value: 2 } };
    this.s = NAMES.map((n, i) => { const c = i === 2 ? PAL.poison : PAL.blood, k = new Skin(R.models[n], R.scene, 1, { uWd: this.wd, uEm2: { value: new THREE.Vector3(c.r, c.g, c.b) }, ...(i === 2 ? this.bel : {}) }, i === 2 ? BELLY : BIG); k.mesh.visible = false; k.play('idle'); k.cen = this.centroids(k); k.order = this.breakOrder(k); return k; });
    this.on_ = -1; this.t = 0; this.sh = new Float32Array(N8 * 13); this.det = new Float32Array(N8).fill(-1); this.shT = -1; this.o = new Float32Array(3); this.lastClip = -1; this.lastT = 0; this.step = 0; this.mk = new Float32Array(9).fill(1); this.pos = new Float32Array(4); this.bk = 0.35;
  }
  centroids(k) { const g = k.g, n = k.n, c = new Float32Array(n * 3), q = new Float32Array(n); for (let v = 0; v < g.nv; v++) { const b = g.ji[v * 4]; for (let a = 0; a < 3; a++) c[b * 3 + a] += g.position[v * 3 + a]; q[b]++; } for (let b = 0; b < n; b++) for (let a = 0; a < 3; a++) c[b * 3 + a] = q[b] ? c[b * 3 + a] / q[b] : k.hd[b * 3 + a]; k.has = q; return c; }
  breakOrder(k) { const d = k.par.map((p, i) => { let n = 0, j = i; while (k.par[j] >= 0) { j = k.par[j]; n++; } return n; }); const o = d.map((_, i) => i).sort((a, b) => d[b] - d[a] || a - b); return o; }
  on(t, a, b, c) { if (t === T.BOSSIN) { this.shT = -1; this.det.fill(-1); this.mk.fill(1); this.lastClip = -1; } }
  update(R, w, dt, a) {
    if (this.bossKind !== w.bossKind) this.bossKind = w.bossKind; const k = this.s[w.bossKind]; for (const s of this.s) if (s !== k) s.mesh.visible = false; if (!k) return; const i = BOSS, live = w.alive[i];
    if (!live && this.shT < 0) { k.mesh.visible = false; G.uBz.value.w = 0; return; } if (live) { this.pos[0] = w.px[i] + (w.x[i] - w.px[i]) * a; this.pos[1] = w.pz[i] + (w.z[i] - w.pz[i]) * a; let dy = w.yaw[i] - w.pyaw[i]; while (dy > Math.PI) dy -= 6.2832; while (dy < -Math.PI) dy += 6.2832; this.pos[2] = w.pyaw[i] + dy * a; }
    k.mesh.visible = true; const x = this.pos[0], z = this.pos[1], sc = SC[w.bossKind]; const st = live ? w.state[i] : S.DIE;
    // 動作
    const alt = w.bossKind === 0 ? w.lk[i] > 2.2 : w.bossKind === 1 ? w.bossHold === 2 : w.bossT === -1; let cl = 'idle'; if (st === S.DIE) cl = 'die'; else if (st === S.RISE) cl = 'rise'; else if (w.bossStun > 0) cl = 'hit'; else if (st === S.SPECIAL) cl = alt ? 'alt' : 'atk'; else if (w.clip[i] === C.WALK) cl = 'walk';
    if (cl !== k.clip || (st === S.SPECIAL && w.bossCount !== this.lastClip)) { k.play(cl, 0, cl === 'rise' ? 0.001 : 0.18); this.lastClip = w.bossCount; }
    const fl = Math.max(0, 1 - (w.time - w.flash[i]) / 0.09); this.fl = Math.max((this.fl || 0) - dt * 5, fl > 0.5 && (this.fl || 0) <= -0.6 ? 1 : -1); k.u.uFx.value.x = live ? Math.max(0, this.fl) * 0.30 : 0; k.u.uFx.value.y = this.shT > 0.74 ? 1 : 0; const e = k.u.uEm.value, col = w.bossKind === 2 ? PAL.poison : PAL.blood; e.set(col.r, col.g, col.b, st === S.SPECIAL ? 0.5 + 0.9 * Math.min(1, w.stT[i]) : st === S.RISE ? 1.2 : w.bossStun > 0 ? -0.45 : w.hp[i] < w.maxhp[i] * 0.5 ? 0.35 : 0.05);
    if (w.bossKind === 1) { const n = Math.floor((1 - w.hp[i] / w.maxhp[i]) * 9.01); for (let m = 0; m < 9; m++) { const id = k.id[`m${m}`]; if (live && 8 - m < n && this.mk[m] === 1) { this.mk[m] = 0; this.detach(k, id, x, z, 3.4); } } }
    if (w.bossKind === 2) { this.bk += ((live ? (w.bellyN > 0 ? 0.75 + w.bellyN * 0.06 : 0.34) : 0) - this.bk) * (1 - Math.exp(-dt * 4)); this.bel.uBel.value.set(x, 0.95 * sc, z, this.bk); this.bel.uBR.value = 0.9 * sc; }
    k.world(x, 0, z, this.pos[2], sc); k.update(live || this.shT >= 0 ? dt : 0);
    { const wu = st === S.SPECIAL && live ? Math.min(1, w.stT[i] / 0.55) * (1 - Math.max(0, Math.min(1, (w.stT[i] - 1.15) / 0.3))) : 0; this.wd.value += (wu * (0.8 + 0.2 * Math.sin(w.time * 26)) - this.wd.value) * (1 - Math.exp(-dt * 14)); const bz = G.uBz.value; bz.set(x, z, w.r[i] * 1.25 + 0.5, bz.w + ((live ? 1 : 0) - bz.w) * (1 - Math.exp(-dt * 3))); }
    // 腳下的怨墨與裂縫：Boss 站的地方一直是黑的
    if (live && dt > 0 && (this.pool = (this.pool || 0) - dt) < 0) { this.pool = 0.55; const r = w.r[i] * 1.5 + 0.9; R.decal.put(x, z, w.time * 0.7, r * 0.94, r * 1.06, 1.5, D.INK, PAL.ink, 1.0, 0, 0, 0.4, 1); if ((this.pn = (this.pn || 0) + 1) % 3 === 0) R.decal.put(x, z, w.time * 2.3, r * 1.1, r * 1.25, 1.9, D.CRACK, col, 0.42, 1, 0, 0.35, 1); R.part.burst(3, x, 0.3, z, r * 0.7, 1.4, 1.5, 0.5, 2, PAL.ink, 1.4, 0, -0.6, 1, 0.6, 0); }
    // 重踏
    if (live && w.bossKind !== 1 && cl === 'walk') { const p = (k.t / k.g.clips.walk[1] * 2 + 0.35) | 0; if (p !== this.step) { this.step = p; R.cam.shake(0.07); const s = p % 2 ? 1 : -1, c = Math.cos(this.pos[2]), n = Math.sin(this.pos[2]); R.part.burst(5, x + c * s * 0.8 * sc * 0.45, 0.1, z - n * s * 0.8 * sc * 0.45, 1.8, 0.9, 0.9, 0.5, 13, PAL.fog, 0.6, 0, 0.2, 2, 1, 0); } }
    // 崩解：末端先掉，最後是軀幹
    if (st === S.DIE) { if (this.shT < 0) this.shT = 0; this.shT += dt; const n = k.n, o = k.order; for (let q = 0; q < n; q++) { const b = o[q]; if (this.det[b] < 0 && this.shT > 0.75 + 1.5 * (q / n)) { this.detach(k, b, x, z, 4.5); if (k.has[b] > 20) { k.pt3(b, k.cen[b * 3], k.cen[b * 3 + 1], k.cen[b * 3 + 2], this.o); R.part.burst(5, this.o[0], this.o[1], this.o[2], 3, 3.5, 0.8, 0.26, 4, PAL.ink, 2.2, 0, 11, 0.4, 9, 0); R.part.burst(6, this.o[0], this.o[1], this.o[2], 1.4, 3.6, 1.7, 0.34, 15, PAL.cyan, 1.2, 1, -2.2, 1, 0, 2); R.dir.flash(this.o[0], this.o[2], 3.4, PAL.cyan, 0.7, 0.7); if (q % 3 === 0) R.cam.shake(0.14); } } } if (this.shT > 5.5) { this.shT = -1; k.mesh.visible = false; } }
    this.fly(k, dt); k.upload();
  }
  detach(k, b, cx, cz, sp) { const D = this.sh, o = b * 13, M = k.M, m = b * 12; this.det[b] = 0.0001; k.pt3(b, k.cen[b * 3], k.cen[b * 3 + 1], k.cen[b * 3 + 2], this.o); const p = this.o; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) this.rot(b)[r * 3 + c] = M[m + r * 4 + c]; D[o] = p[0]; D[o + 1] = p[1]; D[o + 2] = p[2]; const dx = p[0] - cx, dz = p[2] - cz, d = Math.hypot(dx, dz) || 1, v = sp * (0.4 + Math.random() * 0.7); D[o + 3] = dx / d * v; D[o + 4] = 1.5 + Math.random() * 3.5; D[o + 5] = dz / d * v; D[o + 6] = (Math.random() - 0.5) * 5; D[o + 7] = (Math.random() - 0.5) * 4; D[o + 8] = (Math.random() - 0.5) * 5; D[o + 9] = 0.25 + Math.random() * 0.4; }
  rot(b) { if (!this.R_) this.R_ = Array.from({ length: N8 }, () => new Float32Array(9)); return this.R_[b]; }
  fly(k, dt) {
    const D = this.sh, M = k.M; for (let b = 0; b < k.n; b++) { if (this.det[b] < 0) continue; this.det[b] += dt; const o = b * 13, m = b * 12, R = this.rot(b), age = this.det[b]; D[o + 4] -= 17 * dt; D[o] += D[o + 3] * dt; D[o + 1] += D[o + 4] * dt; D[o + 2] += D[o + 5] * dt; const fl = D[o + 9]; if (D[o + 1] < fl) { D[o + 1] = fl; if (D[o + 4] < -2) { D[o + 4] *= -0.28; this.R.part.burst(3, D[o], 0.1, D[o + 2], 1.6, 0.8, 0.8, 0.45, 13, PAL.fog, 0.6, 0, 0.2, 2, 1, 0); } else D[o + 4] = 0; const f = Math.exp(-dt * 6); D[o + 3] *= f; D[o + 5] *= f; D[o + 6] *= f; D[o + 7] *= f; D[o + 8] *= f; }
      const wx = D[o + 6] * dt, wy = D[o + 7] * dt, wz = D[o + 8] * dt; for (let c = 0; c < 3; c++) { const a = R[c], e = R[3 + c], g = R[6 + c]; R[c] = a + wy * g - wz * e; R[3 + c] = e + wz * a - wx * g; R[6 + c] = g + wx * e - wy * a; }
      const s = age > 1.7 ? Math.max(0.001, 1 - (age - 1.7) / 1.2) : 1, y = D[o + 1] - (age > 1.7 ? (age - 1.7) * 0.5 : 0), cx = k.cen[b * 3], cy = k.cen[b * 3 + 1], cz = k.cen[b * 3 + 2]; for (let r = 0; r < 3; r++) { const A = R[r * 3] * s, B = R[r * 3 + 1] * s, E = R[r * 3 + 2] * s; M[m + r * 4] = A; M[m + r * 4 + 1] = B; M[m + r * 4 + 2] = E; M[m + r * 4 + 3] = (r === 0 ? D[o] : r === 1 ? y : D[o + 2]) - A * cx - B * cy - E * cz; } }
  }
  lights(L, w) { if (!w.alive[BOSS]) return; const k = w.bossKind, s = w.state[BOSS] === S.SPECIAL ? 1 : 0.5; L.add(this.pos[0], this.pos[1], [6.5, 5.5, 6.5][k], k === 2 ? PAL.poison : PAL.blood, 0.55 + 0.5 * s); if (k === 2) L.add(this.pos[0] + Math.sin(this.pos[2]) * 1.5, this.pos[1] + Math.cos(this.pos[2]) * 1.5, 5, PAL.cyan, this.bk * 0.8); }
  view(name, clip, t, yaw, w) { const i = NAMES.indexOf(name); if (i >= 0) this.R.boss.use(i); this.s.forEach(s => { s.mesh.visible = false; }); if (i < 0) return; const k = this.s[i]; this.det.fill(-1); this.shT = -1; k.mesh.visible = true; k.clip = clip; k.t = t; k.bl = 1; k.world(0, 0, 0, yaw, SC[i]); k.update(0); k.upload(); const e = k.u.uEm.value, c = i === 2 ? PAL.poison : PAL.blood; e.set(c.r, c.g, c.b, 0.05); this.bel.uBel.value.set(0, 0.95 * SC[i], 0, 0.55); this.bel.uBR.value = 0.9 * SC[i]; }
}
