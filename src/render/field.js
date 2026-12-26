// 擾動場：跟著鏡頭的 256² 貼圖。R 霧被推開的程度、G 水面高度、B 水面速度、A 掀動（落葉、塵）
import * as THREE from 'three';
import { QUAD, G } from './glsl.js';
import { MA, BOSS, S, C, F } from '../sim/const.js';
const N = 256, CAP = 420;
export class Field {
  constructor(type) {
    const mk = () => new THREE.WebGLRenderTarget(N, N, { type, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: false }); this.a = mk(); this.b = mk(); this.cam = new THREE.Camera(); this.s1 = new THREE.Scene(); this.s2 = new THREE.Scene(); this.size = 40; this.cx = this.cz = 0; this.first = true; this.kick = []; for (let i = 0; i < 24; i++) this.kick.push(0, 0, 0, 0); this.kn = 0;
    this.u = { t: { value: null }, uOff: { value: new THREE.Vector2() }, uDt: { value: 0.016 }, uFirst: { value: 1 } };
    const q = new THREE.Mesh(QUAD, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: this.u, vertexShader: 'in vec3 position; out vec2 u; void main(){ u=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `precision highp float; precision highp sampler2D; in vec2 u; out vec4 o; uniform sampler2D t; uniform vec2 uOff; uniform float uDt,uFirst; const float e=1./256.; void main(){ vec2 p=u+uOff; if(uFirst>.5||p.x<0.||p.y<0.||p.x>1.||p.y>1.){ o=vec4(0.); return; } vec4 c=texture(t,p); vec4 l=texture(t,p-vec2(e,0.)),r=texture(t,p+vec2(e,0.)),d=texture(t,p-vec2(0.,e)),w=texture(t,p+vec2(0.,e)); float av=(l.g+r.g+d.g+w.g)*.25; float v=c.b+(av-c.g)*.62; v*=.972; float h=(c.g+v)*.992; float bl=(l.r+r.r+d.r+w.r)*.25; float cut=mix(c.r,bl,.10); cut=min(1.6,cut)*exp(-uDt*.62); float k=min(1.5,mix(c.a,(l.a+r.a+d.a+w.a)*.25,.12))*exp(-uDt*2.4); vec2 b=smoothstep(vec2(0.),vec2(.03),u)*smoothstep(vec2(1.),vec2(.97),u); float bd=b.x*b.y; o=vec4(cut,clamp(h,-2.,2.)*bd,clamp(v,-2.,2.)*bd,k); }` })); q.frustumCulled = false; this.s1.add(q);
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.d = new Float32Array(CAP * 8); this.ib = new THREE.InstancedInterleavedBuffer(this.d, 8, 1).setUsage(THREE.DynamicDrawUsage); g.setAttribute('a', new THREE.InterleavedBufferAttribute(this.ib, 4, 0)); g.setAttribute('b', new THREE.InterleavedBufferAttribute(this.ib, 4, 4)); this.geo = g; this.n = 0;
    const m = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { uField: G.uField }, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, vertexShader: 'in vec3 position; in vec4 a,b; uniform vec4 uField; out vec2 q; out vec4 v; void main(){ q=position.xy; v=b; vec2 w=a.xy+q*a.z; gl_Position=vec4((w-uField.xy)*uField.zw*2.,0.,1.); }', fragmentShader: 'precision highp float; in vec2 q; in vec4 v; out vec4 o; void main(){ float d=dot(q,q); float f=max(0.,1.-d); f*=f; o=vec4(v.x*f,0.,v.y*f,v.z*f); }' })); m.frustumCulled = false; this.s2.add(m);
  }
  add(x, z, r, cut, wave, stir) { if (this.n >= CAP) return; const o = this.n++ * 8, d = this.d; d[o] = x; d[o + 1] = z; d[o + 2] = r; d[o + 4] = cut; d[o + 5] = wave; d[o + 6] = stir; }
  // 單次衝擊（爆炸、落地、Boss 重踏），下一幀寫入
  hit(x, z, r, k) { if (this.kn < 24) { const o = this.kn++ * 4; this.kick[o] = x; this.kick[o + 1] = z; this.kick[o + 2] = r; this.kick[o + 3] = k; } }
  fill(R, w, dt, a) {
    this.n = 0; const k = Math.min(2, dt * 60), L = (p, c) => p + (c - p) * a, t = G.uT.value; this.add(R.rx, R.rz, 1.25, 0.09 * k, -0.02 * k * Math.min(1, Math.hypot(R.vx, R.vz) / 3), 0.05 * k * Math.min(1, Math.hypot(R.vx, R.vz) / 3));
    for (let i = 0; i < BOSS + 1; i++) { if (!w.alive[i]) continue; const st = w.state[i]; if (st === S.GONE || st === S.HY || (w.y[i] > 0.6 && w.kind[i] === F.CROW && i < MA)) continue; const dx = w.x[i] - w.px[i], dz = w.z[i] - w.pz[i], sp = Math.min(1, Math.hypot(dx, dz) * 30 / 4), r = w.r[i]; const step = Math.max(0, Math.sin(t * 13 + i * 1.9)); this.add(L(w.px[i], w.x[i]), L(w.pz[i], w.z[i]), r * 1.4 + 0.55, (0.03 + 0.05 * sp) * k, (i === BOSS ? -0.03 : -0.016) * step * sp * k, 0.045 * sp * k); }
    for (let i = 0; i < this.kn; i++) { const o = i * 4, q = this.kick; this.add(q[o], q[o + 1], q[o + 2], 0.9 * q[o + 3], -0.35 * q[o + 3], 1.0 * q[o + 3]); } this.kn = 0;
  }
  render(r, dt, fx, fz, span) {
    const s = span, tx = s / N, nx = Math.round(fx / tx) * tx, nz = Math.round(fz / tx) * tx; this.u.uOff.value.set((nx - this.cx) / s, (nz - this.cz) / s); this.cx = nx; this.cz = nz; this.u.uDt.value = dt; this.u.uFirst.value = this.first ? 1 : 0; this.first = false; this.u.t.value = this.a.texture; r.setRenderTarget(this.b); r.render(this.s1, this.cam); G.uField.value.set(nx, nz, 1 / s, 1 / s); this.geo.instanceCount = this.n; if (this.n) { this.ib.clearUpdateRanges(); this.ib.addUpdateRange(0, this.n * 8); this.ib.needsUpdate = true; r.render(this.s2, this.cam); } const q = this.a; this.a = this.b; this.b = q; G.tField.value = this.a.texture;
  }
}
