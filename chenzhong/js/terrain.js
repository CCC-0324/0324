// 沉鐘｜地形：十階的淵。解析高度場（碰撞與網格共用同一公式）
{
  const W = window.W, NT = 4096, CW = 36;           // CW：崖壁水平寬度
  W.CLIFF = CW;
  const edges = [];                                  // edges[n][k]：第 n 階平台的內緣半徑
  for (let n = 0; n < 9; n++) {
    const a = new Float32Array(NT + 1);
    for (let k = 0; k <= NT; k++) {
      const t = k / NT * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
      const macro = 95 * W.fbm(c * 1.5 + 3, s * 1.5 + 8, 1, 2) * (1 - n * .055);
      const own = 30 * W.noise(c * 3.1 + n * 9, s * 3.1, n * 3.7);
      const butt = 9 * (1 - 2 * Math.abs(W.noise(c * 26, s * 26, n * .6))) + 3.2 * W.noise(c * 90, s * 90, n);
      a[k] = 1700 - 130 * n + macro + own + butt;
    }
    edges.push(a);
  }
  W.edge = (n, t) => { t = t / (Math.PI * 2); t = (t - Math.floor(t)) * NT; const i = Math.floor(t), f = t - i, a = edges[n]; return a[i] * (1 - f) + a[i + 1] * f; };
  const ss = W.ss;
  const prof = x => .5 * ss(0, .36, x) + .05 * ss(.3, .7, x) + .45 * ss(.62, 1, x);
  W.cliffProf = prof;
  const inv = u => { let a = 0, b = 1; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; prof(m) < u ? a = m : b = m; } return (a + b) / 2; };
  const invT = Array.from({ length: 65 }, (_, i) => inv(i / 64));
  const invF = u => { u = W.clamp(u, 0, 1) * 64; const i = Math.min(63, Math.floor(u)); return W.lerp(invT[i], invT[i + 1], u - i); };

  // 螺道：每階一條沿崖下行的階梯，弧長約 640 公尺
  const RA = [1.17, 2.52, 3.72, 4.92, 6.15, 1.15, 2.5, 3.72, 4.9];
  W.ramp = n => ({ a: RA[n], span: 640 / (1700 - 130 * n) });
  const ramps = Array.from({ length: 9 }, (_, n) => W.ramp(n));
  W.rampPoint = (n, u) => { const R = ramps[n], t = R.a + R.span * u, r = W.edge(n, t) - CW * invF(u); return [Math.cos(t) * r, -240 * n - 240 * u, Math.sin(t) * r]; };

  const TAU = Math.PI * 2;
  // 五條河：從山脈流過平原，逐階跌落到靜海
  W.rivers = [1.02, 2.42, 3.62, 4.82, 6.05];
  W.riverT = (k, r) => W.rivers[k] + .018 * Math.sin(r * .021 + k * 2) + .012 * Math.sin(r * .0067 + k);
  W.riverW = r => 11 + 15 * ss(1700, 1050, r);
  W.riverD = (r, t) => { let d = 1e9; for (let k = 0; k < 5; k++) { let q = t - W.riverT(k, r); q = Math.abs(Math.atan2(Math.sin(q), Math.cos(q))) * r; if (q < d) d = q; } return d; };
  // 聚落範圍（起訖角）
  W.va = [.55, 1.9, 3.1, 4.3, 5.5, .2, 1.5, 2.8, 4.1, 5.2];
  W.inTown = (n, t) => { let q = t - W.va[n]; q = Math.atan2(Math.sin(q), Math.cos(q)); return q > .03 && q < .4 && n !== 4 && n !== 9; };
  W.H = (x, z) => {
    const r = Math.hypot(x, z), t = Math.atan2(z, x), E8 = W.edge(8, t);
    if (r < E8 - CW) {                               // 第九階：靜海的盆地與初城之島
      const d = E8 - CW - r;
      let y = -2158 - 44 * ss(10, 190, d) + 3 * W.fbm(x * .02, z * .02, 4, 3) * ss(0, 30, d);
      const isl = 150 + 16 * W.noise(x / r * 2 + 5, z / r * 2, 2);
      y += (44 + 7) * ss(isl + 46, isl - 26, r) + 13 * ss(78, 52, r);
      return y;
    }
    let n = 0; while (n < 8 && r < W.edge(n + 1, t)) n++;
    // 此時 r 落在第 n 階的崖或其外側平台
    const En = W.edge(n, t), x01 = (En - r) / CW;
    let y;
    if (x01 <= 0) {                                   // n=0：緣上的平原
      const d = r - En;
      y = 26 * W.fbm(x * .0022, z * .0022, 1, 4) * ss(20, 260, d) + 2.2 * W.fbm(x * .02, z * .02, 2, 2) * ss(0, 40, d);
      y += 420 * Math.pow(ss(900, 2300, d), 1.6) * (1 - Math.abs(W.fbm(x * .0011 + 4, z * .0011, 7, 4)) * 1.7);
    } else if (x01 < 1) {
      y = -240 * n - 240 * prof(x01);
      for (let k = -1; k <= 0; k++) {
        const R = ramps[n], u = ((t - R.a) % TAU + TAU) % TAU / R.span + k * TAU / R.span;
        if (u > -.01 && u < 1.01) {
          const rp = En - CW * invF(u), w = 1 - ss(3.2, 6.5, Math.abs(r - rp));
          y = W.lerp(y, -240 * n - 240 * W.clamp(u, 0, 1), w);
        }
      }
    } else {                                          // 第 n+1 階的平台
      const d = En - CW - r, m = n + 1;
      const amp = m === 2 || m === 3 ? 7 : m === 6 ? 7 : 5;
      let f = amp * W.fbm(x * .013, z * .013, m * 2.3, 3) + 1.1 * W.noise(x * .07, z * .07, m);
      if (m === 2 || m === 3) { const q = 1.6, g = f / q, fl = Math.floor(g); f = q * (fl + ss(.72, 1, g - fl)); } // 梯田
      const rq = W.riverD(r, t), talus = ss(W.riverW(r), W.riverW(r) * 2.6, rq) * 13 * Math.pow(1 - W.clamp(d / 34, 0, 1), 2) * (.6 + .5 * W.noise(x * .03, z * .03, m + 9));
      y = -240 * m + (f + talus) * ss(0, 6, d);
      if (m < 9) y = W.lerp(-240 * m, y, ss(0, 14, r - W.edge(m, t)));
    }
    if ((x01 <= 0 && r < 3300) || x01 >= 1) { const w = W.riverW(r), q = W.riverD(r, t); if (q < w * 1.6) y -= 3 * (1 - ss(w * .55, w * 1.5, q)); }
    return y;
  };
  W.floorPoint = (n, t, f) => {                       // 第 n 階平台上，角度 t、寬度比例 f（0 內緣→1 崖腳）
    const a = n > 8 ? 210 : W.edge(n, t), b = n === 0 ? a + 260 : W.edge(n - 1, t) - CW, r = W.lerp(a, b, f), x = Math.cos(t) * r, z = Math.sin(t) * r;
    return [x, W.H(x, z), z, r];
  };
  W.SEA = -2166;

  W.buildTerrain = q => {
    const seg = q.high ? 1280 : 704, rows = [];
    // 每一列：t → 半徑
    [2300, 1700, 1300, 1050, 900, 780, 670, 570, 480, 400, 330, 270, 215, 170, 130, 98, 72, 50, 34, 20, 10, 4, 0].forEach(d => rows.push(t => W.edge(0, t) + d));
    const cl = q.high ? 17 : 11, fl = q.high ? 10 : 7;
    for (let n = 0; n < 9; n++) {
      for (let i = 1; i <= cl; i++) rows.push(t => W.edge(n, t) - CW * i / cl);
      if (n < 8) for (let i = 1; i <= fl; i++) { const f = i / fl, g = f < .5 ? f * f * 1.7 : 1 - (1 - f) * (1 - f) * 2.3 + (f - .5) * .15; const G = i === fl ? 1 : Math.min(.985, g); rows.push(t => W.lerp(W.edge(n, t) - CW, W.edge(n + 1, t), G)); }
    }
    const sl = q.high ? 66 : 44; for (let i = 1; i <= sl; i++) { const f = i / sl; rows.push(t => W.lerp(W.edge(8, t) - CW, 0, Math.pow(f, .9))); }
    const NR = rows.length, pos = new Float32Array(NR * (seg + 1) * 3), nor = new Float32Array(pos.length);
    for (let i = 0; i < NR; i++) for (let k = 0; k <= seg; k++) {
      const t = (k % seg) / seg * TAU, r = Math.max(.01, rows[i](t)), o = (i * (seg + 1) + k) * 3, x = Math.cos(t) * r, z = Math.sin(t) * r;
      pos[o] = x; pos[o + 1] = W.H(x, z); pos[o + 2] = z;
    }
    const at = (i, k, c) => pos[(i * (seg + 1) + k) * 3 + c];
    for (let i = 0; i < NR; i++) for (let k = 0; k <= seg; k++) {
      const i0 = Math.max(0, i - 1), i1 = Math.min(NR - 1, i + 1), k0 = (k - 1 + seg) % seg, k1 = (k + 1) % seg;
      const ax = at(i1, k, 0) - at(i0, k, 0), ay = at(i1, k, 1) - at(i0, k, 1), az = at(i1, k, 2) - at(i0, k, 2);
      const bx = at(i, k1, 0) - at(i, k0, 0), by = at(i, k1, 1) - at(i, k0, 1), bz = at(i, k1, 2) - at(i, k0, 2);
      let nx = by * az - bz * ay, ny = bz * ax - bx * az, nz = bx * ay - by * ax, l = Math.hypot(nx, ny, nz) || 1;
      if (ny < 0) l = -l; const o = (i * (seg + 1) + k) * 3; nor[o] = nx / l; nor[o + 1] = ny / l; nor[o + 2] = nz / l;
    }
    const g = new THREE.Group(), mat = W.terrainMat(), SEC = 16, bands = [0, 23, 23 + 3 * (cl + fl), 23 + 6 * (cl + fl), NR - 1];
    const pa = new THREE.BufferAttribute(pos, 3), na = new THREE.BufferAttribute(nor, 3);
    for (let b = 0; b < 4; b++) for (let s = 0; s < SEC; s++) {
      const id = [], k0 = Math.floor(seg * s / SEC), k1 = Math.floor(seg * (s + 1) / SEC), box = new THREE.Box3(), v = new THREE.Vector3();
      for (let i = bands[b]; i < bands[b + 1]; i++) for (let k = k0; k < k1; k++) {
        const a = i * (seg + 1) + k, c = a + seg + 1; id.push(a, c, a + 1, a + 1, c, c + 1); box.expandByPoint(v.fromArray(pos, a * 3)); box.expandByPoint(v.fromArray(pos, (c + 1) * 3));
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', pa); geo.setAttribute('normal', na); geo.setIndex(id);
      geo.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); geo.boundingBox = box;
      const m = new THREE.Mesh(geo, mat); m.matrixAutoUpdate = false; g.add(m);
    }
    return g;
  };
}
