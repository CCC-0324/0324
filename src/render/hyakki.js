// 百鬼夜行：全軍化為光河，沿畫面長軸來回橫掃三次
import * as THREE from 'three';
import { mat, G, PAL } from './glsl.js';
import { hyFront } from '../sim/commands.js';
import { HY_IN, HY_SWEEP, MA, F, S } from '../sim/const.js';
import { TIERC } from './units.js';
const NS = 84, SEG = 22;
const h1 = i => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
export class Hyakki {
  constructor(R) {
    this.R = R; const g = new THREE.InstancedBufferGeometry(), pos = [], idx = []; for (let i = 0; i <= SEG; i++) pos.push(-1, i / SEG, 0, 1, i / SEG, 0); for (let i = 0; i < SEG; i++) { const a = i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx);
    const A = new Float32Array(NS * 4), B = new Float32Array(NS * 4), Cc = new Float32Array(NS * 3); for (let i = 0; i < NS; i++) { A[i * 4] = (h1(i) - 0.5) * 2; A[i * 4 + 1] = h1(i + 50) * 6.28; A[i * 4 + 2] = 9 + h1(i + 90) * 15; A[i * 4 + 3] = 0.05 + Math.pow(h1(i + 130), 3) * 0.42; B[i * 4] = 0.15 + h1(i + 170) * 2.6; B[i * 4 + 1] = h1(i + 210) * 3.5; B[i * 4 + 2] = 0.3 + h1(i + 250) * 0.9; B[i * 4 + 3] = h1(i + 290); const c = [PAL.cyan, PAL.cyan, PAL.blue, PAL.frost, PAL.gold][Math.floor(h1(i + 330) * 5)]; Cc.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('a', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('b', new THREE.InstancedBufferAttribute(B, 4)); g.setAttribute('cc', new THREE.InstancedBufferAttribute(Cc, 3)); g.instanceCount = NS;
    this.u = { uFr: { value: new THREE.Vector4() }, uFk: { value: new THREE.Vector4() } };
    this.mesh = new THREE.Mesh(g, mat({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: `in vec3 position; in vec4 a,b; in vec3 cc; uniform mat4 viewMatrix,projectionMatrix; uniform vec4 uFr,uFk; out vec2 q; out vec3 col;
      vec3 P(float y){ float lag=b.y+y*a.z; float al=uFr.w+uFk.x*lag; float lat=a.x*uFk.y+sin(y*5.+a.y+uT*2.6)*b.z*(.25+y)+sin(y*13.+a.y*2.-uT*7.)*.10; float h=b.x*(1.-.35*y)+.35*sin(y*8.+uT*5.+a.y); return uFr.z>.5?vec3(uFr.x+lat,max(.06,h),uFr.y+al):vec3(uFr.x+al,max(.06,h),uFr.y+lat); }
      void main(){ vec3 p=P(position.y), d=normalize(P(position.y+.02)-p); vec3 V=normalize(uCam-p), S=normalize(cross(d,V)); float w=a.w*(1.-position.y*.75)*smoothstep(0.,.035,position.y); p+=S*position.x*w; q=position.xy; col=cc*uFk.z*(.65+.5*b.w); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `in vec2 q; in vec3 col; out vec4 o; void main(){ if(uDebug>.5){ o=vec4(1./64.,0.,0.,0.); return; } float e=1.-abs(q.x); float f=(1.-q.y); f*=f; float hd=smoothstep(.12,0.,q.y); o=vec4(col*(e*e*f*.9)+(col*.6+.35)*pow(e,5.)*f*(.35+1.4*hd),0.); }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 21; this.mesh.visible = false; R.scene.add(this.mesh); this.o = [0, 0, 0, 0]; this.k = 0;
  }
  // 單位 i 在時間 t 的位置（x,z,yaw,y）；上升段回傳 null
  pos(w, i, t, o = this.o) {
    const u = (t - HY_IN) / HY_SWEEP; if (u < 0 || u >= 3) return null; const s = Math.floor(u), p = hyFront(w, t), sg = s % 2 === 0 ? 1 : -1, k = w.kind[i], big = w.tier[i] === 4, crow = k === F.CROW; const lag = big ? 1.6 + h1(i) * 3 : 2.6 + h1(i + 7) * 13, lat = (h1(i + 19) - 0.5) * w.span * (big ? 0.55 : 0.92) + Math.sin(t * 3.1 + i) * 0.35, al = p + sg * lag, y = crow ? 2.4 + h1(i) * 1.2 + Math.sin(t * 5 + i) * 0.25 : 0.25 + Math.abs(Math.sin(t * 7 + i * 1.7)) * 0.8;
    if (w.axis === 1) { o[0] = w.sx + lat; o[1] = w.sz + al; o[2] = sg > 0 ? Math.PI : 0; } else { o[0] = w.sx + al; o[1] = w.sz + lat; o[2] = sg > 0 ? -Math.PI / 2 : Math.PI / 2; } o[3] = y; return o;
  }
  update(w, dt, a) {
    const t = w.hyT > 0 ? w.hyT - (1 - a) / 30 : 0, p = t > 0 ? hyFront(w, t) : null; if (p === null) { this.mesh.visible = false; this.k = 0; return; }
    const u = (t - HY_IN) / HY_SWEEP, f = u - Math.floor(u), sg = Math.floor(u) % 2 === 0 ? 1 : -1; this.k = Math.min(1, f * 9) * Math.min(1, (1 - f) * 7); this.p = p; this.sg = sg; this.mesh.visible = true; this.u.uFr.value.set(w.sx, w.sz, w.axis, p); this.u.uFk.value.set(sg, w.span * 0.56, this.k, 0);
    const P = this.R.part, n = Math.round(5 * P.k); for (let i = 0; i < n; i++) { const lat = (Math.random() - 0.5) * w.span * 1.05, al = p + sg * Math.random() * 3, vx = w.axis ? (Math.random() - 0.5) * 3 : -sg * 7, vz = w.axis ? -sg * 7 : (Math.random() - 0.5) * 3; P.put(w.axis ? w.sx + lat : w.sx + al, 0.2 + Math.random() * 1.5, w.axis ? w.sz + al : w.sz + lat, vx, 1.5 + Math.random() * 3, vz, 0.7 + Math.random() * 0.7, 0.24, 0.05, i % 3 ? 15 : 3, i % 4 ? PAL.cyan : PAL.gold, 1.2, 1, -1, 1, 0, 2); }
  }
  lights(L, w) { if (!this.mesh.visible) return; for (let i = 0; i < 9; i++) { const lat = (i / 8 - 0.5) * w.span, al = this.p + this.sg * (0.5 + (i % 3) * 1.4); L.add(w.axis ? w.sx + lat : w.sx + al, w.axis ? w.sz + al : w.sz + lat, 5.5, i % 3 === 1 ? PAL.gold : PAL.cyan, 1.25 * this.k); L.add(w.axis ? w.sx + lat : w.sx + al + this.sg * 7, w.axis ? w.sz + al + this.sg * 7 : w.sz + lat, 6, i % 2 ? PAL.blue : PAL.cyan, 0.65 * this.k); } }
}
