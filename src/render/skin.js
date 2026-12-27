// 骨架模型：動作逐格取樣 → 階層矩陣 → GPU 蒙皮。骨頭可被外部接管（斗篷、燈、Boss 崩解）。
import * as THREE from 'three';
import { mat } from './glsl.js';
import { staticAttrs } from './assets.js';
import { FRAG } from './units.js';

export const VERT = N => /* glsl */`
uniform vec4 uBone[${N * 3}]; uniform vec4 uFx; uniform vec4 uEm; uniform float uFoe; uniform mat4 viewMatrix,projectionMatrix;
in vec3 position,normal; in vec2 uv; in vec4 aCol,aMisc,aJ,aW; out vec2 vUv; out vec4 vCol; out vec3 vN,vW; out vec4 vM; out vec4 vX; out vec3 vE; out vec3 vC; flat out float vHy,vSd,vSq,vWn;
void main(){ vC=vec3(0.,1.,0.); vHy=0.; vSd=.5; vSq=0.; vWn=0.;
  vec4 bw=uFx.y>.5?vec4(1.,0.,0.,0.):aW; ivec4 j=ivec4(aJ+.5)*3; vec4 r0=uBone[j.x]*bw.x+uBone[j.y]*bw.y+uBone[j.z]*bw.z+uBone[j.w]*bw.w, r1=uBone[j.x+1]*bw.x+uBone[j.y+1]*bw.y+uBone[j.z+1]*bw.z+uBone[j.w+1]*bw.w, r2=uBone[j.x+2]*bw.x+uBone[j.y+2]*bw.y+uBone[j.z+2]*bw.z+uBone[j.w+2]*bw.w;
  float fl=aMisc.y,T=uT*2.2; vec4 p=vec4(position+fl*fl*vec3(sin(T*1.7+position.y*7.),.35*sin(T*2.3+position.x*5.),cos(T*1.3+position.y*6.))*.06,1.);
  vec3 w=vec3(dot(r0,p),dot(r1,p),dot(r2,p)); vN=vec3(dot(r0.xyz,normal),dot(r1.xyz,normal),dot(r2.xyz,normal)); vUv=uv; vCol=aCol; vM=aMisc; vW=w; vE=uEm.rgb; vX=vec4(0.,99.,uFx.x,uEm.a); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); if(uFoe<.5) { float A=projectionMatrix[2][2]/projectionMatrix[2][3]; gl_Position.z=gl_Position.w*(A+(projectionMatrix[3][2]-A*projectionMatrix[3][3])/(gl_Position.w-1.45)); } /* 主角跟著靠前，永遠比靈體多一點 */
}`;
export class Skin {
  constructor(g, scene, foe, uni = {}, frag = FRAG) {
    this.g = g; const n = this.n = g.bones.length; this.par = g.bones.map(b => b[2]); this.id = Object.fromEntries(g.bones.map((b, i) => [b[0], i])); this.hd = new Float32Array(n * 3); g.bones.forEach((b, i) => this.hd.set(b[1], i * 3));
    const geo = this.geo = staticAttrs(new THREE.BufferGeometry(), g); geo.setAttribute('position', new THREE.BufferAttribute(g.position, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(g.normal, 4, true)); geo.setAttribute('aJ', new THREE.BufferAttribute(g.ji, 4)); geo.setAttribute('aW', new THREE.BufferAttribute(g.jw, 4, true));
    this.up = new Float32Array(n * 12); this.L = new Float32Array(n * 8); this.L2 = new Float32Array(n * 8); this.M = new Float32Array(n * 12); // 世界矩陣 3x4，列優先
    this.u = { uBone: { value: this.up }, uFx: { value: new THREE.Vector4() }, uEm: { value: new THREE.Vector4(1, 1, 1, 0) }, uFoe: { value: foe ? 1 : 0 }, uHd: { value: new THREE.Vector3(0, 1, 1) }, uLb: { value: -0.7 }, tTex: { value: g.tex || null }, ...uni };
    this.mesh = new THREE.Mesh(geo, mat({ vertexShader: VERT(n), fragmentShader: frag, baked: !!g.tex, side: THREE.DoubleSide, uniforms: this.u })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 0; scene.add(this.mesh);
    this.clip = null; this.t = 0; this.prev = null; this.pt = 0; this.bl = 1; this.blT = 0.12; this.W = new Float32Array(12); this.sc = new Float32Array(n).fill(1);
  }
  play(name, t = 0, blend = 0.12) { if (this.clip) { this.prev = this.clip; this.pt = this.t; this.bl = 0; this.blT = blend; } this.clip = name; this.t = t; }
  set(name, blend) { if (this.clip !== name) this.play(name, 0, blend); }
  sample(name, t, out) {
    const [cnt, dur, loop, A] = this.g.clips[name], n = this.n; let f, a, b; if (loop) { f = t / dur; f = (f - Math.floor(f)) * cnt; a = Math.floor(f) % cnt; b = (a + 1) % cnt; } else { f = Math.min(1, Math.max(0, t / dur)) * (cnt - 1); a = Math.floor(f); b = Math.min(cnt - 1, a + 1); } const k = f - Math.floor(f);
    for (let i = 0; i < n; i++) { const p = (a * n + i) * 8, q = (b * n + i) * 8, o = i * 8; const s = A[p] * A[q] + A[p + 1] * A[q + 1] + A[p + 2] * A[q + 2] + A[p + 3] * A[q + 3] < 0 ? -k : k; for (let c = 0; c < 4; c++) out[o + c] = A[p + c] * (1 - k) + A[q + c] * s; for (let c = 4; c < 8; c++) out[o + c] = A[p + c] * (1 - k) + A[q + c] * k; }
  }
  world(x, y, z, yaw, s, sy = s, tilt = 0) { const c = Math.cos(yaw), n = Math.sin(yaw), W = this.W, ct = Math.cos(tilt), st = Math.sin(tilt); W[0] = c * s; W[1] = n * st * sy; W[2] = n * ct * s; W[3] = x; W[4] = 0; W[5] = ct * sy; W[6] = -st * s; W[7] = y; W[8] = -n * s; W[9] = c * st * sy; W[10] = c * ct * s; W[11] = z; }
  update(dt) {
    this.t += dt; this.sample(this.clip, this.t, this.L); if (this.bl < 1) { this.bl = Math.min(1, this.bl + dt / this.blT); this.pt += dt; this.sample(this.prev, this.pt, this.L2); const k = this.bl * this.bl * (3 - 2 * this.bl), L = this.L, P = this.L2; for (let i = 0; i < this.n * 8; i += 8) { const s = L[i] * P[i] + L[i + 1] * P[i + 1] + L[i + 2] * P[i + 2] + L[i + 3] * P[i + 3] < 0 ? -1 : 1; for (let c = 0; c < 4; c++) L[i + c] = L[i + c] * k + P[i + c] * s * (1 - k); for (let c = 4; c < 8; c++) L[i + c] = L[i + c] * k + P[i + c] * (1 - k); } }
    if (this.leg > 0.01) { this.sample('walk', this.legT, this.L2); const L = this.L, P = this.L2, q = this.leg; for (const b of this.legs) { const i = b * 8, s = (L[i] * P[i] + L[i + 1] * P[i + 1] + L[i + 2] * P[i + 2] + L[i + 3] * P[i + 3] < 0 ? -1 : 1) * q; for (let c = 0; c < 4; c++) L[i + c] = L[i + c] * (1 - q) + P[i + c] * s; for (let c = 4; c < 8; c++) L[i + c] = L[i + c] * (1 - q) + P[i + c] * q; } } // 上身施法、兩條腿照走
    for (let i = 0; i < this.n; i++) this.bone(i);
  }
  bone(i) { // M = 父 × T(t) T(h) R S T(-h)
    const L = this.L, o = i * 8, h = this.hd, a = i * 3, P = this.par[i] < 0 ? this.W : this.M, p = this.par[i] < 0 ? 0 : this.par[i] * 12, M = this.M, m = i * 12; let x = L[o], y = L[o + 1], z = L[o + 2], w = L[o + 3]; const q = 1 / Math.sqrt(x * x + y * y + z * z + w * w || 1); x *= q; y *= q; z *= q; w *= q; const s = L[o + 7] * this.sc[i];
    const r00 = (1 - 2 * (y * y + z * z)) * s, r01 = 2 * (x * y - w * z) * s, r02 = 2 * (x * z + w * y) * s, r10 = 2 * (x * y + w * z) * s, r11 = (1 - 2 * (x * x + z * z)) * s, r12 = 2 * (y * z - w * x) * s, r20 = 2 * (x * z - w * y) * s, r21 = 2 * (y * z + w * x) * s, r22 = (1 - 2 * (x * x + y * y)) * s, hx = h[a], hy = h[a + 1], hz = h[a + 2];
    const tx = L[o + 4] + hx - r00 * hx - r01 * hy - r02 * hz, ty = L[o + 5] + hy - r10 * hx - r11 * hy - r12 * hz, tz = L[o + 6] + hz - r20 * hx - r21 * hy - r22 * hz;
    for (let r = 0; r < 3; r++) { const A = P[p + r * 4], B = P[p + r * 4 + 1], C = P[p + r * 4 + 2]; M[m + r * 4] = A * r00 + B * r10 + C * r20; M[m + r * 4 + 1] = A * r01 + B * r11 + C * r21; M[m + r * 4 + 2] = A * r02 + B * r12 + C * r22; M[m + r * 4 + 3] = A * tx + B * ty + C * tz + P[p + r * 4 + 3]; }
  }
  // 骨頭在世界中的位置：把靜止時的點 (x,y,z) 乘上矩陣
  pt3(i, x, y, z, o) { const M = this.M, m = i * 12; o[0] = M[m] * x + M[m + 1] * y + M[m + 2] * z + M[m + 3]; o[1] = M[m + 4] * x + M[m + 5] * y + M[m + 6] * z + M[m + 7]; o[2] = M[m + 8] * x + M[m + 9] * y + M[m + 10] * z + M[m + 11]; return o; }
  head(i, o) { return this.pt3(i, this.hd[i * 3], this.hd[i * 3 + 1], this.hd[i * 3 + 2], o); }
  upload() { this.up.set(this.M); }
}
