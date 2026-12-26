// 俯視 3/4 鏡頭：俯角 52°，FOV 32°，短邊決定距離
import * as THREE from 'three';
import { G } from './glsl.js';
const PITCH = 52 * Math.PI / 180, FOV = 32, TAN = Math.tan(FOV * Math.PI / 360);
export class Cam {
  constructor() { this.c = new THREE.PerspectiveCamera(FOV, 1, 1, 300); this.x = 0; this.z = 0; this.lx = 0; this.lz = 0; this.span = 8.6; this.kick = 0; this.sh = 0; this.sx = this.sz = 0; this.asp = 1; this.box = { x0: 0, x1: 0, z0: 0, z1: 0 }; this.zoom = 1; this.t = 0; this.pull = 0; this.v = new THREE.Vector3(); }
  snap(x, z, span) { this.x = x; this.z = z; this.lx = this.lz = 0; this.span = span; }
  shake(a) { this.sh = Math.min(0.5, Math.max(this.sh, a)); }
  update(dt, x, z, vx, vz, span, w, h) {
    this.t += dt; const k = 1 - Math.exp(-dt * 2.6), kp = 1 - Math.exp(-dt * 9); this.lx += (vx * 0.34 - this.lx) * k; this.lz += (vz * 0.34 - this.lz) * k; this.x += (x - this.x) * kp; this.z += (z - this.z) * kp; this.span += (span * (1 + this.pull) - this.span) * (1 - Math.exp(-dt * 3.2)); this.sh *= Math.exp(-dt * 7); if (this.fix) { this.x = this.fix.x; this.z = this.fix.z; this.lx = this.lz = 0; this.span = this.fix.span; }
    this.place(w, h);
  }
  place(w, h) {
    this.asp = w / h; const s = this.span * this.zoom, short = Math.min(1, this.asp), d = s / 2 / (TAN * short), S = this.sh, sx = Math.sin(this.t * 71) * S, sz = Math.cos(this.t * 83) * S; const fx = this.x + this.lx + sx, fz = this.z + this.lz + sz;
    const c = this.c; c.aspect = this.asp; c.near = Math.max(0.5, d - 40); c.far = d + 95; c.position.set(fx, Math.sin(PITCH) * d, fz + Math.cos(PITCH) * d); c.lookAt(fx, 0, fz); c.updateProjectionMatrix(); c.updateMatrixWorld(); G.uCam.value.copy(c.position); G.uFocus.value.set(fx, 0, fz);
    // 地面可視範圍（光照圖與場景裁切用）
    const H = c.position.y, B = this.box; const zAt = a => H / Math.tan(PITCH + a) , half = FOV * Math.PI / 360; B.z0 = c.position.z - zAt(-half); B.z1 = c.position.z - zAt(half); const far = Math.hypot(H, c.position.z - B.z0) * Math.cos(0) * TAN * this.asp * 1.02; B.x0 = fx - far; B.x1 = fx + far; this.d = d;
  }
  toScreen(x, y, z, w, h, o) { this.v.set(x, y, z).project(this.c); o.x = (this.v.x * 0.5 + 0.5) * w; o.y = (0.5 - this.v.y * 0.5) * h; o.z = this.v.z; return o; }
}
