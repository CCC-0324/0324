// 地面光照圖：每個單位把一團柔光畫進 256×256，地面、水、霧、物件都讀它。
import * as THREE from 'three';
import { G } from './glsl.js';
import { MA, BOSS, MC, MP, S, F, E as ET } from '../sim/const.js';
import { TIERC } from './units.js';
import { PAL } from './glsl.js';
const CAP = 640;
const MIST = new THREE.Color(0.50, 0.52, 0.66);
export class LightMap {
  constructor(type) {
    this.rt = new THREE.WebGLRenderTarget(256, 256, { type, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: false }); this.scene = new THREE.Scene(); this.cam = new THREE.Camera(); this.d = new Float32Array(CAP * 8); this.n = 0;
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.ib = new THREE.InstancedInterleavedBuffer(this.d, 8, 1).setUsage(THREE.DynamicDrawUsage); g.setAttribute('a', new THREE.InterleavedBufferAttribute(this.ib, 4, 0)); g.setAttribute('b', new THREE.InterleavedBufferAttribute(this.ib, 4, 4)); this.geo = g;
    this.mesh = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { uLm: G.uLm }, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation,
      vertexShader: 'in vec3 position; in vec4 a,b; uniform vec4 uLm; out vec2 q; out vec3 c; out float s; void main(){ q=position.xy; s=a.w>0.?a.z*a.z/(a.w*a.w):1e4; c=b.rgb*b.a; vec2 w=a.xy+q*a.z; gl_Position=vec4((w-uLm.xy)*uLm.zw*2.,0.,1.); }',
      fragmentShader: 'precision highp float; in vec2 q; in vec3 c; in float s; out vec4 o; void main(){ float d=dot(q,q); float f=max(0.,1.-d); f*=f; float k=max(0.,1.-d*s); o=vec4(c*f*(.35+.65*f),k); }' })); this.mesh.frustumCulled = false; this.scene.add(this.mesh); G.tLm.value = this.rt.texture;
  }
  add(x, z, r, col, k, sh = 0) { // sh：腳下接觸陰影的半徑，寫進 alpha
    if (this.n >= CAP) return; const o = this.n++ * 8, d = this.d; d[o] = x; d[o + 1] = z; d[o + 2] = r; d[o + 3] = sh; d[o + 4] = col.r; d[o + 5] = col.g; d[o + 6] = col.b; d[o + 7] = k; }
  begin(cx, cz, sx, sz) { const tx = sx / 256, tz = sz / 256; G.uLm.value.set(Math.round(cx / tx) * tx, Math.round(cz / tz) * tz, 1 / sx, 1 / sz); this.n = 0; }
  units(w, a, hide) {
    const L = (p, c) => p + (c - p) * a;
    let n1 = 0; for (let i = 0; i < MA; i++) if (w.alive[i] && w.tier[i] === 1) n1++; this.d1 = 1 - 0.62 * Math.min(1, Math.max(0, n1 - 20) / 60); // 一階越多，腳下的青光越收：一百盞小燈疊起來地板會和牠們一樣青、一樣亮，就數不出來了
    this.add(w.sx, w.sz, w.armyR * 1.7 + 4.2, PAL.cyan, (0.080 + 0.07 * Math.min(1, w.nA / 90)) * (0.4 + 0.6 * this.d1)); // 整支軍團的底光
    if (w.stage === 1) this.add(w.sx, w.sz + 0.05, 1.3, PAL.ink, 0, 1.02); // 渡口：召喚師站的地方水面也要分開，才有和靈體一樣的水圈
    for (let i = 0; i < BOSS; i++) {
      if (!w.alive[i] || w.state[i] === S.GONE) continue; const x = L(w.px[i], w.x[i]), z = L(w.pz[i], w.z[i]);
      if (i < MA) { if (hide && w.state[i] === S.HY) continue; const t = w.tier[i], fl = 0.88 + 0.12 * Math.sin(w.time * 7 + i * 2.1); const rs = w.state[i] === S.RISE ? 2.4 : 1; this.add(x, z, w.r[i] * 2.3 + 1.35, w.charm[i] > 0 ? PAL.poison : TIERC[t - 1], [0.23 * this.d1, 0.34, 0.46, 0.30][t - 1] * fl * rs /* 金階腳下的暖光收一半：地上的暖光只能是燈 */ * (w.kind[i] === F.CROW ? 0.6 : 1), w.r[i] * (w.kind[i] === F.CROW ? 0.8 : 1.45)); }
      else { const k = w.kind[i], s = w.state[i], hot = s === S.FUSE || s === S.CAST || s === S.ATK; this.add(x, z, hot ? 1.35 : 1.9, hot ? (k === ET.EXORCIST ? PAL.poison : PAL.blood) : MIST, (s === S.FUSE ? 1.1 : s === S.CAST ? 0.6 : s === S.ATK ? 0.3 : 0.32 * (1 - 0.72 * Math.min(1, Math.max(0, (Math.hypot(x - w.sx, z - w.sz) - 7.5) / 6)))), w.r[i] * 1.0); } // 平時腳下墊一層灰白，黑身體才分得出隻數；離燈越遠霧光越收，外圈沉進夜裡只剩紅臉，前線才跳得出來
    }
    for (let i = 0; i < MP; i++) if (w.pAlive[i]) this.add(L(w.ppX[i], w.pX[i]), L(w.ppZ[i], w.pZ[i]), 1.5, w.pTier[i] > 3 ? PAL.gold : PAL.cyan, w.pTier[i] > 3 ? 0.22 : 0.45);
    for (let c = 0; c < MC; c++) if (w.cAlive[c] && w.cState[c]) { const u = w.cConv[c]; this.add(w.cX[c], w.cZ[c], 1.4 + u * 1.3, PAL.cyan, 0.4 + u * 0.9); }
  }
  render(r) { this.geo.instanceCount = this.n; this.ib.clearUpdateRanges(); this.ib.addUpdateRange(0, this.n * 8); this.ib.needsUpdate = true; r.setRenderTarget(this.rt); r.setClearColor(0, 0); r.clear(true, false, false); r.render(this.scene, this.cam); }
}
