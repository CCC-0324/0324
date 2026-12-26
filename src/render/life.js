// 天上的活物：偶爾有一小群夜鳥斜斜飛過，影子掠過地面；Boss 破土時驚起一片。只影響畫面，一次繪製。
import * as THREE from 'three';
import { mat } from './glsl.js';
import { BOSS } from '../sim/const.js';
const CAP = 28;
export class Flock {
  constructor(scene) {
    // 鳥：身體一片長菱形，左右翅各兩節。aB＝(翅向 -1/0/1, 離身體多遠)
    const V = [], B = [], I = []; const v = (x, y, z, s, k) => { V.push(x, y, z); B.push(s, k); return V.length / 3 - 1; };
    const n0 = v(0, 0, 0.74, 0, -1), nl = v(-0.022, 0.01, 0.30, 0, 0), nr = v(0.022, 0.01, 0.30, 0, 0), l = v(-0.075, 0.03, 0.05, 0, 0), r = v(0.075, 0.03, 0.05, 0, 0), n = nl; I.push(n0, nl, nr, nr, l, r); const t0 = v(0, 0, -0.20, 0, 0), t1 = v(-0.13, 0, -0.44, 0, 0), t2 = v(0.13, 0, -0.44, 0, 0), t3 = v(0, 0, -0.37, 0, 0); I.push(n, l, r, l, t0, r, t0, t1, t3, t0, t3, t2);
    for (const s of [-1, 1]) { const a = v(s * 0.04, 0.02, 0.17, s, 0), b = v(s * 0.04, 0.02, -0.13, s, 0), c = v(s * 0.36, 0.02, 0.25, s, 0.42), d = v(s * 0.34, 0.02, -0.10, s, 0.42), e = v(s * 0.66, 0.02, 0.16, s, 0.74), f = v(s * 0.60, 0.02, -0.12, s, 0.70), g1 = v(s * 1.0, 0.02, -0.10, s, 1), g2 = v(s * 0.86, 0.02, -0.17, s, 0.92), g3 = v(s * 0.74, 0.02, -0.05, s, 0.8), h = v(s * 0.47, 0.02, -0.03, s, 0.55); I.push(a, b, c, b, d, c, c, d, h, c, h, e, h, f, g3, h, g3, e, e, g3, g1, g3, g2, g1); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V), 3)); g.setAttribute('aB', new THREE.BufferAttribute(new Float32Array(B), 2)); g.setIndex(I);
    this.d = new Float32Array(CAP * 2 * 8); this.ib = new THREE.InstancedInterleavedBuffer(this.d, 8, 1).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', new THREE.InterleavedBufferAttribute(this.ib, 4, 0)); g.setAttribute('iB', new THREE.InterleavedBufferAttribute(this.ib, 4, 4)); g.instanceCount = 0; this.g = g;
    // iA＝位置＋朝向；iB＝(拍翅相位, 大小, 拍翅力度, 影子 0/1)
    this.mesh = new THREE.Mesh(g, mat({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: `in vec3 position; in vec2 aB; in vec4 iA,iB; uniform mat4 viewMatrix,projectionMatrix; out float sh,sd,al,ak; void main(){ float f=sin(iB.x), am=iB.z; vec3 p=position; ak=aB.y; float k=max(aB.y,0.), up=k*(.10+f*.75*am)+k*k*(sin(iB.x-.9)*.35*am); p.y+=up*.62; p.x*=1.-.30*abs(f)*am*k; p.z-=k*.10*(1.-am); p*=iB.y; float c=cos(iA.w), s=sin(iA.w); vec3 w=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c); al=iB.w>.5?iB.w-1.:1.; if(iB.w>.5) w.y=0.; w+=iA.xyz; sh=step(.5,iB.w); sd=aB.x*f; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: `in float sh,sd,al,ak; out vec4 o; void main(){ if(uDebug>.5){ o=vec4(1./64.,0.,0.,0.); return; } if(uFlip>.5){ if(sh>.5) discard; o=vec4(.010,.007,.008,1.); return; } if(sh>.5){ o=vec4(0.,0.,0.,.42*al); return; } float lit=(.125+.085*sd)*(ak<.0?1.25:ak<.42?mix(.72,1.18,ak/.42):mix(.80,1.05,(ak-.42)/.3)); /* 翅膀分兩節折面，像一隻紙鶴，不是一片白紙 */ vec3 c=mix(uMoonCol*lit*vec3(1.05,1.,.95),vec3(.006,.008,.014),max(smoothstep(.66,.78,ak),smoothstep(-.35,-.75,ak))); o=vec4(c*mix(uDim,1.,.75),1.); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 41; scene.add(this.mesh); this.b = Array.from({ length: CAP }, () => ({ on: 0 })); this.next = 7; this.seen = -1;
  }
  // 一群掠過：從畫面一側進、另一側出，避開正中央的召喚師
  pass(R) {
    const s = R.cam.span, a = (Math.random() < 0.5 ? 0 : Math.PI) + (Math.random() - 0.5) * 0.9 + Math.PI / 2, sx = Math.sin(a), cz = Math.cos(a), n = 5 + (Math.random() * 5 | 0), off = (Math.random() < 0.6 ? -1 : 1) * s * (0.30 + Math.random() * 0.12); let k = 0;
    for (const b of this.b) { if (b.on || k >= n) continue; const row = (k + 1) >> 1, side = k % 2 ? 1 : -1, back = row * 1.15 + Math.random() * 0.4, lat = side * row * 0.85 + (Math.random() - 0.5) * 0.4; k++; b.on = 1; b.t = 0; b.life = 12; b.y = 6.5 + Math.random() * 1.3; b.vy = 0; b.v = 5.4; b.a = a; b.x = R.cam.x - sx * (s * 1.5 + back) + cz * lat; b.z = R.cam.z - 1 + off - cz * (s * 1.5 + back) - sx * lat; b.ph = Math.random() * 6.28; b.s = 0.44 + Math.random() * 0.12; b.w = 0; }
  }
  // 驚起：從 (x,z) 周圍往外、往上散開
  scare(x, z, n = 18) { let k = 0; for (const b of this.b) { if (b.on || k >= n) continue; k++; const a = Math.random() * 6.283, r = 3.5 + Math.random() * 5.5; b.on = 1; b.t = -Math.random() * 0.45; b.life = 4.2; b.a = a + (Math.random() - 0.5) * 0.7; b.x = x + Math.sin(a) * r; b.z = z + Math.cos(a) * r; b.y = 0.4 + Math.random() * 1.6; b.vy = 3.0 + Math.random() * 1.6; b.v = 5.5 + Math.random() * 3; b.ph = Math.random() * 6.28; b.s = 0.62 + Math.random() * 0.24; b.w = (Math.random() - 0.5) * 0.9; } }
  update(R, w, dt, title) {
    if (w.bossOn && w.bossStart !== this.seen && w.time - w.bossStart > 0.55) { this.seen = w.bossStart; if (w.time - w.bossStart < 1.5) this.scare(w.x[BOSS], w.z[BOSS], 4); }
    this.next -= dt; if (this.next < 0) { this.next = 15 + Math.random() * 14; if (!title && !w.bossOn && w.hyT <= 0) this.pass(R); }
    let n = 0; const d = this.d, far = R.cam.span * 2.2;
    for (const b of this.b) {
      if (!b.on) continue; b.t += dt; if (b.t < 0) continue; if (b.t > b.life || (b.t > 1 && Math.hypot(b.x - R.cam.x, b.z - R.cam.z) > far)) { b.on = 0; continue; }
      b.a += b.w * dt; b.x += Math.sin(b.a) * b.v * dt; b.z += Math.cos(b.a) * b.v * dt; b.y += b.vy * dt; b.vy *= Math.exp(-dt * 0.5); const glide = b.vy > 0.6 ? 1 : 0.35 + 0.65 * Math.max(0, Math.sin(b.t * 1.3 + b.ph)); b.ph += dt * (b.vy > 0.6 ? 21 : 11) * (0.5 + 0.5 * glide);
      let o = n++ * 8; d[o] = b.x + b.y * 0.58; d[o + 1] = 0.06; d[o + 2] = b.z + b.y * 0.76; d[o + 3] = b.a; d[o + 4] = b.ph; d[o + 5] = b.s * 1.1; d[o + 6] = glide; d[o + 7] = 1 + Math.max(0.12, 1 - b.y / 11);
      o = n++ * 8; d[o] = b.x; d[o + 1] = b.y; d[o + 2] = b.z; d[o + 3] = b.a; d[o + 4] = b.ph; d[o + 5] = b.s; d[o + 6] = glide; d[o + 7] = 0;
    }
    this.g.instanceCount = n; this.mesh.visible = n > 0; if (n) { this.ib.clearUpdateRanges(); this.ib.addUpdateRange(0, n * 8); this.ib.needsUpdate = true; }
  }
}

// 翹起的石板：Boss 落地或重擊時，地面一圈板子被頂起來，內緣高、外緣還卡在地上；停幾秒再沉回去
const SN = 40, SC = [[0.215, 0.240, 0.285], [0.190, 0.145, 0.110], [0.200, 0.215, 0.255]];
export class Slabs {
  constructor(scene) {
    const g = new THREE.InstancedBufferGeometry(), b = new THREE.BoxGeometry(1, 1, 1); g.setAttribute('position', b.getAttribute('position')); g.setAttribute('normal', b.getAttribute('normal')); g.setIndex(b.index); this.d = new Float32Array(SN * 8).fill(-99); this.ib = new THREE.InstancedInterleavedBuffer(this.d, 8, 1).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', new THREE.InterleavedBufferAttribute(this.ib, 4, 0)); g.setAttribute('iB', new THREE.InterleavedBufferAttribute(this.ib, 4, 4)); g.instanceCount = SN; this.i = 0; this.end = -1; this.col = { value: new THREE.Vector3() };
    // iA＝x, z, 朝外的角度, 起始時間；iB＝大小, 翹起角度, 停留秒數, 種子
    this.mesh = new THREE.Mesh(g, mat({ uniforms: { uSt: this.col }, vertexShader: `in vec3 position,normal; in vec4 iA,iB; uniform mat4 viewMatrix,projectionMatrix; out vec3 vN,vW,vL; flat out float vS; void main(){ float t=uT-iA.w, L=iB.z; if(t<0.||t>L){ gl_Position=vec4(2.,2.,2.,1.); return; } float u=min(1.,t/.20), up=1.-pow(1.-u,3.)*(1.-u*1.7); up*=1.-smoothstep(L-.7,L,t); float h1=fract(iB.w*7.31), h2=fract(iB.w*3.17), h3=fract(iB.w*11.7);
      vec3 S=vec3(iB.x*(.85+.5*h1),.17,iB.x*(.62+.4*h2)); vec3 p=position; p.x*=1.+.34*(h3-.5)*p.z*2.; p.z*=1.+.30*(h1-.5)*p.x*2.; p=p*S; vec3 n=normal; p.y-=S.y*.5; p.z-=S.z*.5; float a=iB.y*up, c=cos(a), s=sin(a); p=vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c); n=vec3(n.x,n.y*c-n.z*s,n.y*s+n.z*c); p.z+=S.z*.5; p.y+=.02+.10*up-.24*(1.-up); float r=(h2-.5)*.24*up; p.xy=vec2(p.x*cos(r)-p.y*sin(r),p.x*sin(r)+p.y*cos(r));
      float q=iA.z+(h3-.5)*.5, C=cos(q), Z=sin(q); vec3 w=vec3(p.x*C+p.z*Z,p.y,-p.x*Z+p.z*C); vN=vec3(n.x*C+n.z*Z,n.y,-n.x*Z+n.z*C); vL=position; vS=iB.w; vW=w+vec3(iA.x,0.,iA.y); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`,
      fragmentShader: `uniform vec3 uSt; in vec3 vN,vW,vL; flat in float vS; out vec4 o; void main(){ vec3 N=normalize(vN); float top=smoothstep(.40,.49,vL.y), n1=noi(vL.xz*.55+vS*3.1).r, n2=noi(vL.xz*1.9+vS).g, e=max(abs(vL.x),abs(vL.z)); vec3 alb=uSt*(.55+.9*n1)*(.75+.5*n2)*mix(.42,1.,top); { float ck=abs(noi(vL.xz*.62+vS*5.7).g-.5), bt=noi(vL.xz*2.6+vS*1.3).r*.09; alb*=mix(1.,.10,smoothstep(.026,.008,ck)*top); alb*=.62+.55*smoothstep(.30,.62,noi(vL.xz*1.1+vS*2.9).r); alb*=1.-.94*smoothstep(.425,.465,e+bt-.03)*top; alb*=mix(.30,1.,top); } /* 石板：裂紋、石色濃淡、毛邊的墨線、側面壓黑看得出厚度 */ vec3 c=alb*(uMoonCol*moonVis(vW)*pow(sat(dot(N,uMoonDir)),1.2)*1.15+mix(uAmbB,uAmbT,N.y*.5+.5)*1.5)+alb*light(vW.xz)*(1.4-.4*N.y)+alb*lampLight(vW,N)*2.2;  if(uFlip>.5){ o=vec4(vec3(.010,.007,.008),1.); return; } c=fogMix(c,vW); o=vec4(c*uDim,1.); if(uDebug>.5) o=vec4(0.,0.,0.,1.); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; this.mesh.visible = false; scene.add(this.mesh);
  }
  // 圍著 (x,z) 頂起一圈：r0–r1 是半徑範圍
  burst(x, z, r0, r1, n, size, life, now, hx = 1e9, hz = 0) { const a0 = Math.random() * 6.28; for (let k = 0; k < n; k++) { const o = this.i * 8, d = this.d, a = a0 + (k + (Math.random() - 0.5) * 0.7) / n * 6.283, r = r0 + (r1 - r0) * Math.random(); if ((x + Math.sin(a) * r - hx) ** 2 + (z + Math.cos(a) * r - hz) ** 2 < 22) continue; /* 召喚師身邊不翹，免得擋住人 */ this.i = (this.i + 1) % SN; d[o] = x + Math.sin(a) * r; d[o + 1] = z + Math.cos(a) * r; d[o + 2] = a; d[o + 3] = now + (r - r0) * 0.035 + Math.random() * 0.03; d[o + 4] = size * (0.75 + Math.random() * 0.5); d[o + 5] = 0.22 + Math.random() * 0.34; d[o + 6] = life + Math.random() * 1.5; d[o + 7] = Math.random(); } this.end = Math.max(this.end, now + life + 2); this.ib.needsUpdate = true; }
  // 警示圈壓過來的地方，石板先沉回去，紅底和圈線才完整
  sink(w, now) { if (now > this.end) return; const d = this.d; let ch = 0; for (let k = 0; k < SN; k++) { const o = k * 8, t = now - d[o + 3]; if (t < 0.3 || t > d[o + 6] - 0.75) continue; for (let i = 0; i < w.zAlive.length; i++) if (w.zAlive[i] && (w.zX[i] - d[o]) ** 2 + (w.zZ[i] - d[o + 1]) ** 2 < (Math.max(w.zR[i], w.zType[i] === 3 ? 2 : 0) + 0.7) ** 2) { d[o + 6] = t + 0.7; ch = 1; break; } } if (ch) this.ib.needsUpdate = true; }
  update(now, stage) { if (this.end - now > 60) this.end = now; this.mesh.visible = now < this.end; this.col.value.set(...SC[stage] || SC[0]); }
  clear() { this.d.fill(-99); this.end = -1; this.ib.needsUpdate = true; }
}
