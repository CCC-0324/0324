// 俯視 3/4 鏡頭：俯角 52°，FOV 32°，短邊決定距離
import * as THREE from 'three';
import { G } from './glsl.js';
// 俯視作弊：有高度的東西往畫面深處斜 TILT 倍，等於從約 42° 看角色，地面仍是 52°。放進投影矩陣，所有東西一致
const TILT = 0.34, M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4();
const PITCH = 52 * Math.PI / 180, FOV = 32, TAN = Math.tan(FOV * Math.PI / 360);
export const VIEW_MIN = 0.75, VIEW_MAX = 1.8;
export class Cam {
  constructor() { this.c = new THREE.PerspectiveCamera(FOV, 1, 1, 300); this.x = 0; this.z = 0; this.lx = 0; this.lz = 0; this.span = this.base = 8.6; this.view = this.vw = 1; /* 玩家自己調的視野倍率；只影響畫面，不影響規則 */ this.kick = 0; this.sh = 0; this.sx = this.sz = 0; this.asp = 1; this.box = { x0: 0, x1: 0, z0: 0, z1: 0 }; this.zoom = 1; this.t = 0; this.pull = 0; this.v = new THREE.Vector3(); this.ox = this.oz = 0; this.fk = 0; this.kx = this.kz = this.kvx = this.kvz = 0; this.zp = this.zv = 0; this.cl = 0; this.free = { p: new THREE.Vector3(1.5, 1.8, 7), l: new THREE.Vector3(0, 2.4, -4), fov: 46 }; this.fv = new THREE.Vector3(); }
  snap(x, z, span) { this.ox = this.oz = this.kx = this.kz = this.kvx = this.kvz = this.zp = this.zv = 0; this.x = x; this.z = z; this.lx = this.lz = 0; this.base = span; this.vw = this.view; this.span = span * this.vw; }
  // 順著受力方向頂一下，單位是公尺；punch 是縮放，負值推近。兩者都是欠阻尼彈簧，約 0.3 秒回正
  push(dx, dz) { const v = 24; this.kvx += dx * v; this.kvz += dz * v; }
  punch(a) { this.zv += a * 17; }
  spring(dt) {
    for (let n = Math.max(1, Math.ceil(dt * 120)), h = Math.min(dt, 0.1) / n; n > 0; n--) { this.kvx += (-190 * this.kx - 15 * this.kvx) * h; this.kvz += (-190 * this.kz - 15 * this.kvz) * h; this.zv += (-100 * this.zp - 12 * this.zv) * h; this.kx += this.kvx * h; this.kz += this.kvz * h; this.zp += this.zv * h; }
    const m = Math.hypot(this.kx, this.kz), M = 0.9; if (m > M) { this.kx *= M / m; this.kz *= M / m; } this.zp = Math.max(-0.14, Math.min(0.14, this.zp));
  }
  shake(a) { this.sh = Math.min(0.5, Math.max(this.sh, a)); }
  // 焦點偏移：on 時往 (bx,bz) 靠，lead 0–1 是登場特寫；畫面上緣要多留一個 Boss 的高度
  aim(dt, on, x, z, bx, bz, lead, w, h, top = 8.4) {
    let tx = 0, tz = 0; if (on) { const s = this.span, asp = w / h, half = s * 0.63 / Math.min(1, asp), dx = bx - x, dz = bz - z, k = 0.44 + 0.30 * lead, up = dz < 0 ? top : 0; tx = Math.max(-s * 0.26, Math.min(s * 0.26, dx * k)); tz = Math.max(-half * (asp < 1 ? 0.78 : 0.65), Math.min(half * 0.34, (dz - up) * k)); if (asp < 1) tz *= 0.72; }
    const e = 1 - Math.exp(-dt * (lead > 0.01 ? 3.2 : 1.9)); this.ox += (tx - this.ox) * e; this.oz += (tz - this.oz) * e;
  }
  update(dt, x, z, vx, vz, span, w, h) {
    this.t += dt; const k = 1 - Math.exp(-dt * 2.6), kp = 1 - Math.exp(-dt * 9); this.lx += (vx * 0.34 - this.lx) * k; this.lz += (vz * 0.34 - this.lz) * k; this.x += (x + this.ox - this.x) * kp; this.z += (z + this.oz - this.z) * kp; this.base += (span - this.base) * (1 - Math.exp(-dt * 3.2)); this.pl = (this.pl || 0) + (this.pull - (this.pl || 0)) * (1 - Math.exp(-dt * 3.2)); this.vw += ((this.hold ? Math.min(1, this.view) : this.view) - this.vw) * (1 - Math.exp(-dt * (this.hold ? 3.2 : 11))); { const v = this.vw - 1, q = this.pl; this.span = this.base * (v > 0 ? 1 + (q > 0 ? Math.hypot(v, q) : v + q) : (1 + v) * (1 + q)); } /* 已經拉遠時，頭目戰和衝鋒就不必再退那麼多 */ this.sh *= Math.exp(-dt * 7); this.spring(dt); if (this.fix) { this.x = this.fix.x; this.z = this.fix.z; this.lx = this.lz = 0; this.span = this.fix.span; }
    this.place(w, h);
  }
  place(w, h) {
    this.asp = w / h; const s = this.span * this.zoom * (1 + this.zp) * (1 - this.cl), short = Math.min(1, this.asp), d = s / 2 / (TAN * short), S = this.sh, sx = Math.sin(this.t * 71) * S, sz = Math.cos(this.t * 83) * S; const fx = this.x + this.lx + this.kx + sx, fz = this.z + this.lz + this.kz + sz;
    const c = this.c; c.aspect = this.asp; c.near = Math.max(0.5, d - 40); c.far = d + 95; c.position.set(fx, Math.sin(PITCH) * d, fz + Math.cos(PITCH) * d); c.lookAt(fx, 0, fz); c.updateProjectionMatrix(); c.updateMatrixWorld(); this.shear(1); G.uFocus.value.set(fx, 0, fz);
    // 地面可視範圍（光照圖與場景裁切用）
    const H = c.position.y, B = this.box; const zAt = a => H / Math.tan(PITCH + a) , half = FOV * Math.PI / 360; B.z0 = c.position.z - zAt(-half); B.z1 = c.position.z - zAt(half); const far = Math.hypot(H, c.position.z - B.z0) * Math.cos(0) * TAN * this.asp * 1.02; B.x0 = fx - far; B.x1 = fx + far; this.d = d;
    // 低角度鏡頭（開始、結算）；fk 由 1 退到 0 就是升回俯視
    if (this.fk > 0.0005) { const k = this.fk, e = k * k * (3 - 2 * k), f = this.free, v = this.fv; c.position.lerp(v.set(this.x + f.p.x, f.p.y, this.z + f.p.z), e); v.set(this.x + f.l.x, f.l.y, this.z + f.l.z); v.x = fx + (v.x - fx) * e; v.y *= e; v.z = fz + (v.z - fz) * e; c.fov = FOV + (f.fov - FOV) * e; c.near = 0.4 + (c.near - 0.4) * (1 - e); c.far = 150; c.lookAt(v); c.updateProjectionMatrix(); c.updateMatrixWorld(); this.shear(1 - e); G.uFocus.value.z -= 9 * e; if (e > 0.02) { B.x0 = Math.min(B.x0, this.x - 13); B.x1 = Math.max(B.x1, this.x + 13); B.z0 = Math.min(B.z0, this.z - 34); B.z1 = Math.max(B.z1, this.z + 8); } } else if (c.fov !== FOV) { c.fov = FOV; c.updateProjectionMatrix(); }
  }
  shear(k) {
    const c = this.c, t = TILT * k; M1.identity().elements[6] = -t; M2.copy(c.matrixWorldInverse).multiply(M1).multiply(c.matrixWorld); c.projectionMatrix.multiply(M2); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); G.uCam.value.copy(c.position); G.uCam.value.z += c.position.y * t;
  }
  toScreen(x, y, z, w, h, o) { this.v.set(x, y, z).project(this.c); o.x = (this.v.x * 0.5 + 0.5) * w; o.y = (0.5 - this.v.y * 0.5) * h; o.z = this.v.z; return o; }
}
