// 百鬼夜行：全軍化為光河，沿畫面長軸來回橫掃三次
import * as THREE from 'three';
import { mat, G, PAL } from './glsl.js';
import { hyFront, hyPhase } from '../sim/commands.js';
import { HY_IN, HY_OUT, HY_T, MA, F, S } from '../sim/const.js';
import { TIERC } from './units.js';
const NS = 64, SEG = 30;
// 三掃的河寬（占視野）、斜度（平板走對角線、手機走 S 形）
export const WID = [0.22, 0.34, 0.50], SLP = [[0.20, -0.24, 0.30], [0.05, -0.07, 0.04]], LAN = [2.9, 3.9, 5.6];
export const wind = (al, t, span) => Math.sin(al * 0.27 + t * 1.5) * span * 0.17 + Math.sin(al * 0.11 - t * 0.9) * span * 0.10;
const WIND = `float wind(float al){ return sin(al*.27+uFk.w*1.5)*uFr2.x*.17+sin(al*.11-uFk.w*.9)*uFr2.x*.10; }`;
export const h1 = i => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
export class Hyakki {
  constructor(R) {
    this.R = R; const g = new THREE.InstancedBufferGeometry(), pos = [], idx = []; for (let i = 0; i <= SEG; i++) pos.push(-1, i / SEG, 0, 1, i / SEG, 0); for (let i = 0; i < SEG; i++) { const a = i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx);
    const A = new Float32Array(NS * 4), B = new Float32Array(NS * 4), Cc = new Float32Array(NS * 3); for (let i = 0; i < NS; i++) { A[i * 4] = (h1(i) - 0.5) * 2; A[i * 4 + 1] = h1(i + 50) * 6.28; A[i * 4 + 2] = 14 + h1(i + 90) * 20; A[i * 4 + 3] = 0.07 + Math.pow(h1(i + 130), 2.5) * 0.55; B[i * 4] = 0.15 + h1(i + 170) * 2.6; B[i * 4 + 1] = h1(i + 210) * 3.5; B[i * 4 + 2] = 0.3 + h1(i + 250) * 0.9; B[i * 4 + 3] = h1(i + 290); const c = [PAL.cyan, PAL.cyan, PAL.blue, PAL.frost, PAL.gold][Math.floor(h1(i + 330) * 5)]; Cc.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('a', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('b', new THREE.InstancedBufferAttribute(B, 4)); g.setAttribute('cc', new THREE.InstancedBufferAttribute(Cc, 3)); g.instanceCount = NS;
    this.u = { uFr: { value: new THREE.Vector4() }, uFk: { value: new THREE.Vector4() }, uFr2: { value: new THREE.Vector4() } };
    this.mesh = new THREE.Mesh(g, mat({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: `in vec3 position; in vec4 a,b; in vec3 cc; uniform mat4 viewMatrix,projectionMatrix; uniform vec4 uFr,uFk,uFr2; out vec2 q; out vec3 col; ${WIND}
      vec3 P(float y){ float lag=b.y+y*a.z; float al=uFr.w+uFk.x*lag; float lat=a.x*uFk.y*(.80-.45*y)+al*uFr2.y+wind(al)*smoothstep(0.,6.,lag)+sin(y*5.+a.y+uT*2.6)*b.z*(.25+y)*.8+sin(y*13.+a.y*2.-uT*7.)*.10; float h=b.x*(1.-.35*y)+.35*sin(y*8.+uT*5.+a.y); return uFr.z>.5?vec3(uFr.x+lat,max(.06,h),uFr.y+al):vec3(uFr.x+al,max(.06,h),uFr.y+lat); }
      void main(){ vec3 p=P(position.y), d=normalize(P(position.y+.02)-p); vec3 V=normalize(uCam-p), S=normalize(cross(d,V)); float w=a.w*(1.-position.y*.75)*smoothstep(0.,.035,position.y); p+=S*position.x*w; q=position.xy; col=cc*uFk.z*(.65+.5*b.w); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `in vec2 q; in vec3 col; out vec4 o; void main(){ if(uDebug>.5){ o=vec4(1./64.,0.,0.,0.); return; } float e=1.-abs(q.x); float f=(1.-q.y); f*=f; float hd=smoothstep(.12,0.,q.y); o=vec4(col*(e*e*f*.9)+(col*.6+.35)*pow(e,5.)*f*(.35+1.4*hd),0.); }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 21; this.mesh.visible = false; R.scene.add(this.mesh);
    // 河床：一條寬而柔的流動光帶
    const bp = [], bi = [], BN = 40; for (let i = 0; i <= BN; i++) for (let k = 0; k < 5; k++) bp.push(k / 2 - 1, i / BN, 0); for (let i = 0; i < BN; i++) for (let k = 0; k < 4; k++) { const a = i * 5 + k; bi.push(a, a + 1, a + 6, a, a + 6, a + 5); } const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bp), 3)); bg.setIndex(bi);
    this.bed = new THREE.Mesh(bg, mat({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: `in vec3 position; uniform mat4 viewMatrix,projectionMatrix; uniform vec4 uFr,uFk,uFr2; out vec2 q; out vec2 f; ${WIND} void main(){ float y=position.y,lag=-1.5+y*34.; float al=uFr.w+uFk.x*lag; float wd=uFk.y*(.95-.55*y)*smoothstep(-1.6,5.,lag+.8*(1.-position.x*position.x)*2.); float lat=position.x*wd+al*uFr2.y+wind(al)*smoothstep(0.,6.,lag); vec3 p=uFr.z>.5?vec3(uFr.x+lat,.35,uFr.y+al):vec3(uFr.x+al,.35,uFr.y+lat); q=vec2(position.x,y); f=vec2(lat-wind(al)-al*uFr2.y,lag); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `uniform vec4 uFk; in vec2 q; in vec2 f; out vec4 o; void main(){ if(uDebug>.5){ o=vec4(1./64.,0.,0.,0.); return; } float e=1.-q.x*q.x; float fl=f.y*.030-uFk.w*.55; vec2 wv=vec2(sin(f.y*.35+uFk.w*3.)*.03,0.); float n=noi(vec2(f.x*.055,fl)+wv).r, n2=noi(vec2(f.x*.16+.3,fl*2.1)+wv*2.).g; float st=smoothstep(.42,.78,n*.6+n2*.5); float hd=exp(-max(0.,f.y+.5)*.16); float a=pow(e,1.4)*(1.-smoothstep(.55,1.,q.y))*uFk.z; vec3 c=mix(vec3(.02,.20,.42),vec3(.05,.72,.66),st)*(.35+1.1*st)+vec3(.85,1.,.98)*smoothstep(.72,.95,n2+hd*.25)*.55*(.3+hd)+vec3(1.,.62,.16)*hd*hd*.55; o=vec4(c*a*.62,0.); }` })); this.bed.frustumCulled = false; this.bed.renderOrder = 19; this.bed.visible = false; R.scene.add(this.bed); this.o = [0, 0, 0, 0]; this.k = 0;
  }
  // 單位 i 在時間 t 的位置（x,z,yaw,y）；上升段回傳 null
  pos(w, i, t, o = this.o) {
    const u = hyPhase(t); if (u < 0) return null; const s = Math.floor(u), p = hyFront(w, t), sg = s % 2 === 0 ? 1 : -1, k = w.kind[i], big = w.tier[i] === 4, crow = k === F.CROW; const lag = big ? 1.6 + h1(i) * 3 : 2.6 + h1(i + 7) * 13, al = p + sg * lag, lat = (h1(i + 19) - 0.5) * w.span * WID[s] * (big ? 1.0 : 1.7) + al * SLP[w.axis][s] + wind(al, t, w.span) * Math.min(1, lag / 6) + Math.sin(t * 3.1 + i) * 0.35, y = crow ? 4.0 + h1(i) * 1.8 + s * 0.6 + Math.sin(t * 5 + i) * 0.3 : 0.25 + Math.abs(Math.sin(t * 7 + i * 1.7)) * 0.8;
    if (w.axis === 1) { o[0] = w.sx + lat; o[1] = w.sz + al; o[2] = sg > 0 ? Math.PI : 0; } else { o[0] = w.sx + al; o[1] = w.sz + lat; o[2] = sg > 0 ? -Math.PI / 2 : Math.PI / 2; } o[3] = y; return o;
  }
  // 落回地面：由內往外錯開。回傳 -1 還沒開始、0–1 下墜中、>1 落地後經過的比例
  land(w, i, t) { const d = Math.min(1, Math.hypot(w.slotx[i], w.slotz[i]) / (w.armyR + 0.1)), t0 = HY_OUT - 0.10 + d * 0.60 + h1(i + 5) * 0.18; return (t - t0) / 0.40; }
  pull(w) { const t = w.hyT; if (t <= 0) return 0; if (t < HY_IN) return -0.05 + 0.13 * Math.max(0, (t - 0.4) / 0.7); const u = hyPhase(t); return u < 0 ? (t > HY_OUT ? 0.04 : 0.08) : [0.10, 0.10, 0.17][Math.floor(u)]; }
  update(w, dt, a) {
    const t = w.hyT > 0 ? w.hyT - (1 - a) / 30 : 0, p = t > 0 ? hyFront(w, t) : null; if (p === null) { this.mesh.visible = this.bed.visible = false; this.k = 0; return; }
    const u = hyPhase(t), s = Math.floor(u), f = u - s, sg = s % 2 === 0 ? 1 : -1, sl = SLP[w.axis][s], W = WID[s]; this.k = Math.min(1, f * 9) * Math.min(1, (1 - f) * 6) * [0.62, 0.85, 1.12][s]; this.p = p; this.sg = sg; this.s = s; this.mesh.visible = this.bed.visible = true; this.u.uFr2.value.set(w.span, sl, s, 0); this.u.uFr.value.set(w.sx, w.sz, w.axis, p); this.u.uFk.value.set(sg, w.span * W, this.k, t);
    const P = this.R.part, n = Math.round((3 + s * 3) * P.k); for (let i = 0; i < n; i++) { const al = p + sg * Math.random() * 6, lat = (Math.random() - 0.5) * w.span * W * 1.9 + al * sl + wind(al, t, w.span), vx = w.axis ? (Math.random() - 0.5) * 3 : -sg * 7, vz = w.axis ? -sg * 7 : (Math.random() - 0.5) * 3; P.put(w.axis ? w.sx + lat : w.sx + al, 0.2 + Math.random() * 1.5, w.axis ? w.sz + al : w.sz + lat, vx, 1.5 + Math.random() * 3, vz, 0.7 + Math.random() * 0.7, 0.24, 0.05, i % 3 ? 15 : 3, s === 2 ? (i % 2 ? PAL.gold : PAL.cyan) : i % 5 ? PAL.cyan : PAL.gold, 1.2, 1, -1, 1, 0, 2); }
    // 巨燈籠的暖光暈與灑下的火星
    const lx = p - sg * 0.2, ll = lx * sl, gx = w.axis ? w.sx + ll : w.sx + lx, gz = w.axis ? w.sz + lx : w.sz + ll, H = LAN[s]; this.gx = gx; this.gz = gz; if (f > 0.06 && f < 0.97) { P.put(gx, H * 0.55, gz - 0.6, 0, 0, 0, 0.09, H * 0.95, H * 0.95, 0, PAL.lamp, 0.30, 1); for (let i = 0; i < 2 + s; i++) P.put(gx + (Math.random() - 0.5) * H * 0.7, H * (0.2 + Math.random() * 0.7), gz + (Math.random() - 0.5) * H * 0.4, w.axis ? 0 : sg * 2, 0.6, w.axis ? sg * 2 : 0, 0.9, 0.14 + s * 0.05, 0.04, i % 2 ? 1 : 3, PAL.gold, 1.6, 1, 1.5, 0.6, 0, 2); }
  }
  lights(L, w) {
    if (!this.mesh.visible) return; const sl = SLP[w.axis][this.s], W = WID[this.s] * 0.5; for (let i = 0; i < 9; i++) { const al = this.p + this.sg * (0.5 + i * 2.2), lat = al * sl + wind(al, w.hyT, w.span) * Math.min(1, i / 3) + (i % 3 - 1) * w.span * W; L.add(w.axis ? w.sx + lat : w.sx + al, w.axis ? w.sz + al : w.sz + lat, 5.5, this.s === 2 && i % 3 === 1 ? PAL.gold : PAL.cyan, 1.25 * this.k); }
    L.add(this.gx, this.gz, 4 + LAN[this.s] * 1.5, PAL.lamp, 1.5 * Math.min(1, this.k * 1.4)); // 巨燈籠把地面照暖
  }
}
