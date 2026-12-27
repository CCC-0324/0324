// 召喚師：骨架動作＋斗篷、圍巾、杖頭燈的即時擺動
import * as THREE from 'three';
import { Skin, VERT } from './skin.js';
import { G, PAL, mat } from './glsl.js';
import { PH, T, EV, SAC_STEP } from '../sim/const.js';
const CC = 7, CR = 3, SCALE = 1.42;
export class Hero {
  constructor(R) {
    const g = R.models.summoner, k = this.k = new Skin(g, R.scene, 0, { uHero: { value: 1 } }); k.u.uEm.value.set(PAL.lamp.r * 1.9, PAL.lamp.g * 1.45, PAL.lamp.b * 1.0, 0); k.play('idle'); this.x = 0; this.z = 0; this.spd = 0; this.lean = 0; this.roll = 0; this.py = 0; this.act = 0; this.o = new Float32Array(3); this.o2 = new Float32Array(3); this.fresh = true; k.leg = 0; k.legT = 0; k.legs = ['legL', 'shinL', 'legR', 'shinR'].map(n => k.id[n]);
    // 被別的單位擋住的部分，透出燈橙色的輪廓：同一個網格再畫一次，只畫比前景更遠的地方
    this.ghost = new THREE.Mesh(k.mesh.geometry, mat({ vertexShader: VERT(k.n), transparent: true, depthWrite: false, depthFunc: THREE.GreaterDepth, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: k.u, fragmentShader: `uniform sampler2D tTex; in vec2 vUv; in vec4 vCol; in vec3 vN,vW; in vec4 vM; in vec4 vX; in vec3 vE; out vec4 o; void main(){ if(uDebug>.5){ o=vec4(1./64.,0.,0.,0.); return; } vec3 V=normalize(uCam-vW); float e=1.-abs(dot(normalize(vN),V)); if(uFlip>.5){ vec3 al=pow(texture(tTex,vec2(vUv.x*.5,vUv.y)).rgb,vec3(2.)); al*=mix(.55,1.30,smoothstep(-.35,.75,dot(normalize(vN),normalize(vec3(-.4,.8,.3))))); o=vec4(uFlip>1.5?mix(vec3(.014,.010,.012),vec3(.40,.35,.27),smoothstep(.42,.80,e)):mix(al,vec3(1.15,.36,.05),smoothstep(.62,.90,e)*.85),1.); return; } /* 反白格：主角永遠在最上面，用本色加一圈燈橙 */ float a=.80*smoothstep(.62,.90,e)*mix(.45,1.,smoothstep(.62,.95,uDim)); /* 被擋住時只描一道細輪廓，不塗滿：塗滿會把前面的狐尾染成膚色；演出變暗時更淡 */ o=vec4(uLampCol*vec3(1.,.92,1.)*a*1.15*uDim,a*.62); }` })); this.ghost.frustumCulled = false; this.ghost.renderOrder = 3; R.scene.add(this.ghost); const hm = k.mesh.material; hm.transparent = true; hm.blending = THREE.NoBlending; k.mesh.renderOrder = 4; // 本體排在輪廓之後畫，輪廓才不會疊到自己身上
    // 燈的光暈：不受遮擋，玩家永遠找得到自己
    this.halo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: {}, vertexShader: 'uniform mat4 viewMatrix,projectionMatrix; in vec3 position; out vec2 q; void main(){ q=position.xy; vec4 v=viewMatrix*vec4(uLamp.xyz,1.); v.xy+=q*1.55*(.75+.25*min(uLamp.w,1.6)); gl_Position=projectionMatrix*v; }', fragmentShader: 'in vec2 q; out vec4 o; void main(){ if(uDebug>.5){ o=vec4(1./64.,0.,0.,0.); return; } float r=length(q); float g=exp(-r*r*7.)*.62+exp(-r*r*46.)*.9; float a=atan(q.y,q.x); g+=exp(-r*5.2)*.16*(.5+.5*cos(a*6.+uT*.35)); g*=smoothstep(1.,.72,r); o=vec4(uLampCol*vec3(1.,1.,1.)*g*uLamp.w*uDim,0.); }' })); this.halo.frustumCulled = false; this.halo.renderOrder = 23; R.scene.add(this.halo);
    // 鏈：每條 [骨, 骨, 骨]，端點 = 末節再延伸一段
    this.ch = []; for (let c = 0; c < CC; c++) this.ch.push([0, 1, 2].map(r => k.id[`c${c}${r}`])); this.ch.push([0, 1, 2].map(r => k.id[`s${r}`])); const n = this.ch.length;
    this.P = new Float32Array(n * 4 * 3); this.Q = new Float32Array(n * 4 * 3); this.rest = new Float32Array(n * 4 * 3); this.len = new Float32Array(n * 3);
    this.ch.forEach((b, c) => { const R0 = this.rest; for (let r = 0; r < 3; r++) for (let a = 0; a < 3; a++) R0[(c * 4 + r) * 3 + a] = k.hd[b[r] * 3 + a]; for (let a = 0; a < 3; a++) R0[(c * 4 + 3) * 3 + a] = 2 * k.hd[b[2] * 3 + a] - k.hd[b[1] * 3 + a]; for (let r = 0; r < 3; r++) this.len[c * 3 + r] = Math.hypot(R0[(c * 4 + r + 1) * 3] - R0[(c * 4 + r) * 3], R0[(c * 4 + r + 1) * 3 + 1] - R0[(c * 4 + r) * 3 + 1], R0[(c * 4 + r + 1) * 3 + 2] - R0[(c * 4 + r) * 3 + 2]) * SCALE; });
    this.lp = new Float32Array([0, 0]); this.lv = new Float32Array([0, 0]); this.lw = new Float32Array([0, 0, 0]); this.lpv = new Float32Array(3); this.pvx = 0; this.pvz = 0; this.tw = new Float32Array(3);
  }
  on(t) { const k = this.k; if (t === T.CHARGE) { k.play('charge', 0, 0.06); this.act = 0.62; } else if (t === T.SAC) { k.play('sac', 0, 0.06); this.act = 0.72; } else if (t === T.PHURT && this.act <= 0) { k.play('hit', 0, 0.04); this.act = 0.34; } }
  update(R, w, dt) {
    const k = this.k, vx = R.vx, vz = R.vz, sp = Math.hypot(vx, vz); this.spd += (sp - this.spd) * (1 - Math.exp(-dt * 14)); this.act -= dt;
    if (w.phase === PH.DEAD) k.set('die', 0.2); else if (w.hyT > 0.35) { k.set('hy', 0.35); this.act = 0; } else if (this.act <= 0) k.set(sp > 0.6 ? 'walk' : 'idle', sp > 0.6 ? 0.10 : 0.16);
    // 獻祭：舉燈撐住整段連爆，最後一發落下的同時頓杖
    if (k.clip === 'sac' && w.sacN > 0) { this.act = 0.46; const rem = (w.sacN - 1) * SAC_STEP - w.sacT; if (rem > 0.10) k.t = Math.min(k.t, 0.228 - dt + 0.006 * Math.sin(G.uT.value * 46)); }
    { const mv = sp > 0.6 && (k.clip === 'sac' || k.clip === 'charge') ? 1 : 0; k.leg += (mv - k.leg) * (1 - Math.exp(-dt * 14)); k.legT += dt * (0.62 + 0.38 * Math.min(1.35, sp / 4.7)); }
    const rate = k.clip === 'walk' ? 0.62 + 0.38 * Math.min(1.35, sp / 4.7) : 1; this.lean += (Math.min(1, this.spd / 5) * (w.chargeT > 0 ? 0.20 : 0.07) - this.lean) * (1 - Math.exp(-dt * 8));
    { const e = 1 - 0.55 * R.cam.fk; k.u.uEm.value.set(PAL.lamp.r * 2.0 * e, PAL.lamp.g * 1.12 * e, PAL.lamp.b * 0.8 * e, 0); } k.world(R.rx, 0, R.rz, R.ryaw, SCALE, SCALE, this.lean); const f = k.u.uFx.value; f.x = R.dir.hurt * R.dir.hurt * 0.55; k.update(dt * rate); this.swing(R, dt); k.upload(); this.ghost.visible = this.halo.visible = k.mesh.visible;
  }
  swing(R, dt) {
    const k = this.k, P = this.P, Q = this.Q, o = this.o, N = this.ch.length, t = G.uT.value; let h = Math.min(dt, 1 / 30); const steps = 2; h /= steps; const chest = k.id.chest;
    const jump = this.fresh || Math.hypot(R.rx - this.x, R.rz - this.z) > 2.5; if (jump) { const dx = this.fresh ? 0 : R.rx - this.x, dz = this.fresh ? 0 : R.rz - this.z; if (this.fresh) for (let c = 0; c < N; c++) for (let r = 0; r < 4; r++) { const i = (c * 4 + r) * 3; k.pt3(chest, this.rest[i], this.rest[i + 1], this.rest[i + 2], o); for (let a = 0; a < 3; a++) P[i + a] = Q[i + a] = o[a]; } else for (let i = 0; i < N * 12; i += 3) { P[i] += dx; Q[i] += dx; P[i + 2] += dz; Q[i + 2] += dz; } this.fresh = false; } this.x = R.rx; this.z = R.rz;
    const cx = R.rx, cz = R.rz, damp = Math.pow(0.05, h), wx = G.uWind.value.x, wz = G.uWind.value.y, up = R.dir.dim < 0.7 ? 5 : 0;
    for (let s = 0; s < steps; s++) for (let c = 0; c < N; c++) {
      const scarf = c === N - 1; for (let r = 0; r < 4; r++) {
        const i = (c * 4 + r) * 3; k.pt3(chest, this.rest[i], this.rest[i + 1], this.rest[i + 2], o);
        if (r === 0) { P[i] = o[0]; P[i + 1] = o[1]; P[i + 2] = o[2]; Q[i] = o[0]; Q[i + 1] = o[1]; Q[i + 2] = o[2]; continue; }
        const gust = 0.5 + 0.5 * Math.sin(t * 1.7 + c * 0.9) * Math.sin(t * 0.61 + r), kr = scarf ? 3 : [0, 55, 26, 15][r]; // 回到布料原形的力，越下面越鬆
        for (let a = 0; a < 3; a++) { let ac = (o[a] - P[i + a]) * kr; if (a === 1) ac += -9 * (scarf ? 0.35 : 0.8) + up; else ac += (a ? wz : wx) * (scarf ? 7 : 2.2) * gust; const v = (P[i + a] - Q[i + a]) * damp; Q[i + a] = P[i + a]; P[i + a] += v + ac * h * h; }
        // 不穿進身體、不拖進地裡
        if (!scarf) { const dx = P[i] - cx, dz = P[i + 2] - cz, d = Math.hypot(dx, dz) || 1, m = [0, 0.275, 0.335, 0.40][r] * SCALE; if (d < m) { P[i] = cx + dx / d * m; P[i + 2] = cz + dz / d * m; } } else { const s0 = Math.sin(R.ryaw), c0 = Math.cos(R.ryaw), bk = -((P[i] - cx) * s0 + (P[i + 2] - cz) * c0), m = [0, 0.44, 0.60, 0.72][r] * SCALE; if (bk < m && bk > -0.2) { P[i] -= s0 * (m - bk); P[i + 2] -= c0 * (m - bk); } } /* 圍巾一直掛在斗篷外面 */ if (P[i + 1] < 0.05) P[i + 1] = 0.05;
        const j = i - 3, L = this.len[c * 3 + r - 1], dx = P[i] - P[j], dy = P[i + 1] - P[j + 1], dz = P[i + 2] - P[j + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, e = L / d; P[i] = P[j] + dx * e; P[i + 1] = P[j + 1] + dy * e; P[i + 2] = P[j + 2] + dz * e;
      }
      if (c > 0 && !scarf) for (let r = 1; r < 4; r++) { const i = (c * 4 + r) * 3, j = i - 12, rx = this.rest[i] - this.rest[j], ry = this.rest[i + 1] - this.rest[j + 1], rz = this.rest[i + 2] - this.rest[j + 2], L = Math.sqrt(rx * rx + ry * ry + rz * rz) * SCALE; const dx = P[i] - P[j], dy = P[i + 1] - P[j + 1], dz = P[i + 2] - P[j + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1; if (d > L * 1.15 || d < L * 0.72) { const e = (d - (d > L ? L * 1.15 : L * 0.72)) / d * 0.5; P[i] -= dx * e; P[i + 1] -= dy * e; P[i + 2] -= dz * e; P[j] += dx * e; P[j + 1] += dy * e; P[j + 2] += dz * e; } }
    }
    for (let c = 0; c < N; c++) for (let r = 0; r < 3; r++) this.aim(this.ch[c][r], (c * 4 + r) * 3, (c * 4 + r + 1) * 3);
    // 杖頭燈：兩軸單擺，受杖頭加速度驅動
    const li = k.id.lamp, hd = k.hd; k.head(li, o); const L = this.lw, V = this.lpv; if (jump) { L.set(o); V.fill(0); } const id = 1 / Math.max(1e-3, dt); let nvx = (o[0] - L[0]) * id, nvz = (o[2] - L[2]) * id; nvx = Math.max(-12, Math.min(12, nvx)); nvz = Math.max(-12, Math.min(12, nvz)); const ax = (nvx - V[0]), az = (nvz - V[2]); V[0] = nvx; V[2] = nvz; L.set(o); const p = this.lp, v = this.lv;
    for (let a = 0; a < 2; a++) { v[a] += -(a ? az : ax) * 0.95; v[a] += (-46 * p[a] - 2.6 * v[a] + (a ? wz : wx) * 1.4 * Math.sin(t * 1.3 + a)) * dt; p[a] = Math.max(-1.25, Math.min(1.25, p[a] + v[a] * dt)); if (Math.abs(p[a]) >= 1.25) v[a] *= 0.3; }
    const M = k.M, m = li * 12, sx = Math.sin(p[0]), sz = Math.sin(p[1]), cy = Math.sqrt(Math.max(0.05, 1 - sx * sx - sz * sz)), c0 = Math.cos(R.ryaw), s0 = Math.sin(R.ryaw); // 燈的「下」= (sx,-cy,sz)
    this.basis(M, m, sx, -cy, sz, c0, s0, hd[li * 3], hd[li * 3 + 1], hd[li * 3 + 2], o, 0, -1, 0); this.k.pt3(li, hd[li * 3], hd[li * 3 + 1] - 0.36, hd[li * 3 + 2], o); const u = G.uLamp.value; u.x = o[0]; u.y = o[1]; u.z = o[2];
  }
  // 骨頭由 (靜止方向 → 目前方向) 的最短旋轉接在轉身上
  aim(b, i, j) { const P = this.P, r = this.rest; let dx = P[j] - P[i], dy = P[j + 1] - P[i + 1], dz = P[j + 2] - P[i + 2]; const d = 1 / (Math.sqrt(dx * dx + dy * dy + dz * dz) || 1); const o = this.o2; o[0] = P[i]; o[1] = P[i + 1]; o[2] = P[i + 2]; let ex = r[j] - r[i], ey = r[j + 1] - r[i + 1], ez = r[j + 2] - r[i + 2]; const e = 1 / (Math.sqrt(ex * ex + ey * ey + ez * ez) || 1); const W = this.k.W, s = 1 / SCALE; this.basis(this.k.M, b * 12, dx * d, dy * d, dz * d, W[0] * s, W[2] * s, r[i], r[i + 1], r[i + 2], o, ex * e, ey * e, ez * e); }
  basis(M, m, dx, dy, dz, c, s, hx, hy, hz, at, ex, ey, ez) { // R = 最短旋轉(yaw·e → d) · yaw
    const fx = c * ex + s * ez, fy = ey, fz = -s * ex + c * ez; const vx = fy * dz - fz * dy, vy = fz * dx - fx * dz, vz = fx * dy - fy * dx, q = 1 / Math.max(0.08, 1 + fx * dx + fy * dy + fz * dz);
    const a00 = 1 - (vy * vy + vz * vz) * q, a01 = -vz + vx * vy * q, a02 = vy + vx * vz * q, a10 = vz + vx * vy * q, a11 = 1 - (vx * vx + vz * vz) * q, a12 = -vx + vy * vz * q, a20 = -vy + vx * vz * q, a21 = vx + vy * vz * q, a22 = 1 - (vx * vx + vy * vy) * q, S = SCALE;
    const R0 = (a00 * c - a02 * s) * S, R1 = a01 * S, R2 = (a00 * s + a02 * c) * S, R3 = (a10 * c - a12 * s) * S, R4 = a11 * S, R5 = (a10 * s + a12 * c) * S, R6 = (a20 * c - a22 * s) * S, R7 = a21 * S, R8 = (a20 * s + a22 * c) * S;
    M[m] = R0; M[m + 1] = R1; M[m + 2] = R2; M[m + 3] = at[0] - R0 * hx - R1 * hy - R2 * hz; M[m + 4] = R3; M[m + 5] = R4; M[m + 6] = R5; M[m + 7] = at[1] - R3 * hx - R4 * hy - R5 * hz; M[m + 8] = R6; M[m + 9] = R7; M[m + 10] = R8; M[m + 11] = at[2] - R6 * hx - R7 * hy - R8 * hz;
  }
}
