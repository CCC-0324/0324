// 沉鐘｜造形工具：把基本形合成單一幾何，附頂點色與 aux
{
  const W = window.W, M4 = THREE.Matrix4, E = THREE.Euler, Q = THREE.Quaternion, V = THREE.Vector3;
  class Geo {
    constructor() { this.p = []; this.n = []; this.c = []; this.a = []; this.i = []; }
    // o: at, rot, scale, color(hex 或 fn(x,y,z)), em, sway(數或 fn), ir, ph
    add(g, o = {}) {
      const m = new M4().compose(new V(...(o.at || [0, 0, 0])), new Q().setFromEuler(new E(...(o.rot || [0, 0, 0]), o.order || 'XYZ')), typeof o.scale === 'number' ? new V(o.scale, o.scale, o.scale) : new V(...(o.scale || [1, 1, 1])));
      if (o.m) m.premultiply(o.m);
      const P = g.attributes.position, N = g.attributes.normal, nm = new THREE.Matrix3().getNormalMatrix(m), v = new V(), b = this.p.length / 3;
      const col = typeof o.color === 'function' ? null : W.col(o.color || 'cccccc');
      for (let k = 0; k < P.count; k++) {
        v.fromBufferAttribute(P, k); const lx = v.x, ly = v.y, lz = v.z; v.applyMatrix4(m); this.p.push(v.x, v.y, v.z); const wy = v.y, wx = v.x, wz = v.z;
        v.fromBufferAttribute(N, k).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
        this.c.push(...(col || o.color(lx, ly, lz)));
        const f = (q, d) => typeof q === 'function' ? q(lx, ly, lz, wx, wy, wz) : q ?? d;
        this.a.push(f(o.em, 0), f(o.sway, 0), f(o.ir, 1), f(o.ph, 0));
      }
      if (g.index) for (let k = 0; k < g.index.count; k++) this.i.push(b + g.index.getX(k)); else for (let k = 0; k < P.count; k++) this.i.push(b + k);
      return this;
    }
    box(w, h, d, o) { return this.add(new THREE.BoxGeometry(w, h, d), o); }
    cyl(a, b, h, s, o = {}) { return this.add(new THREE.CylinderGeometry(a, b, h, s, o.hs || 1, !!o.open), o); }
    cone(r, h, s, o) { return this.cyl(0, r, h, s, o); }
    ball(r, o = {}) { return this.add(new THREE.SphereGeometry(r, o.s || 10, o.t || 7), o); }
    ico(r, d, o) { return this.add(new THREE.IcosahedronGeometry(r, d), o); }
    lathe(pts, s, o) { return this.add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), s), o); }
    torus(r, t, a, b, o = {}) { return this.add(new THREE.TorusGeometry(r, t, a, b, o.arc || Math.PI * 2), o); }
    tube(pts, r, s, o = {}) {
      const c = new THREE.CatmullRomCurve3(pts.map(p => new V(...p))), n = o.n || pts.length * 3, F = c.computeFrenetFrames(n, false), P = [], N = [], I = [];
      for (let i = 0; i <= n; i++) { const q = c.getPointAt(i / n), rr = typeof r === 'function' ? r(i / n) : r; for (let k = 0; k <= s; k++) { const a = k / s * Math.PI * 2, d = new V().addScaledVector(F.normals[i], Math.cos(a)).addScaledVector(F.binormals[i], Math.sin(a)); N.push(d.x, d.y, d.z); P.push(q.x + d.x * rr, q.y + d.y * rr, q.z + d.z * rr); } }
      for (let i = 0; i < n; i++) for (let k = 0; k < s; k++) { const a = i * (s + 1) + k, b = a + s + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return this.add(g, o);
    }
    build() {
      const g = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute;
      g.setAttribute('position', new F(this.p, 3)); g.setAttribute('normal', new F(this.n, 3)); g.setAttribute('color', new F(this.c, 3)); g.setAttribute('aux', new F(this.a, 4)); g.setIndex(this.i); g.computeBoundingSphere(); return g;
    }
  }
  W.Geo = Geo;
  // list: [{p:[x,y,z], ry, s:[x,y,z]|n, ph, k, c:[r,g,b], rx, rz}]
  W.instances = (geo, mat, list, o = {}) => {
    const g = geo.clone(), m = new THREE.InstancedMesh(g, mat, list.length), M = new M4(), q = new Q(), e = new E(), v = new V(), s = new V(), A = new Float32Array(list.length * 4), C = list[0] && list[0].c ? new Float32Array(list.length * 3) : null;
    list.forEach((d, i) => {
      if (d.q) q.copy(d.q); else q.setFromEuler(e.set(d.rx || 0, d.ry || 0, d.rz || 0, 'YXZ'));
      Array.isArray(d.s) ? s.set(...d.s) : s.setScalar(d.s ?? 1); m.setMatrixAt(i, M.compose(v.set(...d.p), q, s));
      A.set([d.k || 0, d.ph ?? (i * .618) % 1, d.u || 0, d.v || 0], i * 4); if (C) C.set(d.c, i * 3);
    });
    g.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 4)); if (C) m.instanceColor = new THREE.InstancedBufferAttribute(C, 3);
    m.computeBoundingSphere(); if (o.nocull) m.frustumCulled = false; m.matrixAutoUpdate = false; return m;
  };
  // 遠景簡化：把靠在一起、朝向與部位相同的頂點併成一個，只換索引、不增加頂點
  W.simplify = geo => {
    if (geo.userData.low !== undefined) return geo.userData.low; const I = geo.index.array, p = geo.attributes.position.array, n = geo.attributes.normal.array, a = geo.attributes.aux.array, r = geo.boundingSphere.radius / 9, rep = new Map(), to = new Uint32Array(p.length / 3);
    for (let i = 0; i < to.length; i++) { const k = i * 3, key = [Math.round(p[k] / r), Math.round(p[k + 1] / r), Math.round(p[k + 2] / r), Math.round(n[k + 1] * .8), Math.round(a[i * 4 + 3] * 2), a[i * 4] > .3].join(); const v = rep.get(key); if (v === undefined) { rep.set(key, i); to[i] = i; } else to[i] = v; }
    const out = [], seen = new Set(); for (let i = 0; i < I.length; i += 3) { const x = to[I[i]], y = to[I[i + 1]], z = to[I[i + 2]]; if (x === y || y === z || x === z) continue; const k = [x, y, z].sort((q, w) => q - w).join(); if (seen.has(k)) continue; seen.add(k); out.push(x, y, z); }
    return geo.userData.low = out.length < I.length * .75 ? new THREE.BufferAttribute(new (to.length > 65535 ? Uint32Array : Uint16Array)(out), 1) : null;
  };
  // 依階與扇區切塊，讓遠處可以被剔除
  W.scatter = (parent, geo, mat, list, o = {}) => {
    const map = new Map(), sec = (o.far || 1e9) < 600 ? 36 : (o.far || 1e9) < 1e4 ? 14 : 8; for (const d of list) { const k = Math.round(-d.p[1] / 240) * 64 + Math.floor((Math.atan2(d.p[2], d.p[0]) / Math.PI + 1) * sec * .4999); (map.get(k) || map.set(k, []).get(k)).push(d); }
    const out = []; const rs = W.rng(9); for (const l of map.values()) { if ((o.far || 1e9) < 600 && !o.keep) for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rs() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } const m = W.instances(geo, mat, l, o); m.userData.far = o.far || 1e9; if ((o.far || 1e9) >= 800 && geo.index && geo.index.count > 900) { const w = W.simplify(geo); if (w) { m.userData.idx = [m.geometry.index, w]; m.userData.lodD = Math.max(260, geo.boundingSphere.radius * (o.s || 1) * 28); } } m.userData.full = (o.far || 1e9) < 600 && !o.keep ? l.length : 0; parent.add(m); out.push(m); (W.lod = W.lod || []).push(m); } return out;
  };
}
