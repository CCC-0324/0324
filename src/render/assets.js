// 解包 assets/models.bin → three 幾何與貼圖
import * as THREE from 'three';
import { inflateSync } from 'fflate';

export function b64(id) { const el = document.getElementById(id); if (!el) return null; const s = atob(el.textContent.trim()); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
export async function loadImage(id, opt = {}) {
  const u = b64(id), url = URL.createObjectURL(new Blob([u], { type: 'image/webp' })); const im = new Image(); im.src = url; await im.decode(); URL.revokeObjectURL(url);
  const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = opt.aniso ?? 2; if (opt.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t;
}
export function unpack(z) {
  const raw = inflateSync(z), dv = new DataView(raw.buffer, raw.byteOffset), hl = dv.getUint32(0, true); const h = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + hl))); const base = raw.byteOffset + 4 + hl, out = {};
  const get = (A, r) => new A(raw.buffer.slice(base + r[0], base + r[0] + r[1]));
  for (const [name, m] of Object.entries(h)) {
    const g = { ...m, name }, st = get(Uint8Array, m.st), n = m.nv; g.uv = new Uint16Array(st.buffer.slice(0, n * 4)); g.col = new Uint8Array(st.buffer.slice(n * 4, n * 8)); g.misc = new Uint8Array(st.buffer.slice(n * 8, n * 12)); const IT = m.i32 ? Uint32Array : Uint16Array, ia = get(IT, m.ix), ib = m.ix2 ? get(IT, m.ix2) : null; g.n0 = ia.length; g.n1 = ib ? ib.length : 0; if (ib) { g.index = new IT(ia.length + ib.length); g.index.set(ia); g.index.set(ib, ia.length); } else g.index = ia;
    if (m.k === 'vat') { // 骨頭矩陣逐格展開成頂點貼圖（位置 half float，每格一列）
      const P = get(Float32Array, m.pos), Nr = get(Int8Array, m.nor), J = get(Uint8Array, m.ji), W = get(Uint8Array, m.jw), B = get(Float32Array, m.bm), c = n * m.rows, pos = new Uint16Array(c * 4), nor = new Uint8Array(c * 4), nb = m.nb * 12, H = THREE.DataUtils.toHalfFloat, X = new Float32Array(12);
      for (let r = 0; r < m.rows; r++) for (let v = 0; v < n; v++) {
        X.fill(0); for (let k = 0; k < 4; k++) { const q = W[v * 4 + k]; if (!q) continue; const f = q / 255, o = r * nb + J[v * 4 + k] * 12; for (let e = 0; e < 12; e++) X[e] += B[o + e] * f; }
        const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], a = Nr[v * 4], b = Nr[v * 4 + 1], d = Nr[v * 4 + 2], o = (r * n + v) * 4, nx = X[0] * a + X[1] * b + X[2] * d, ny = X[4] * a + X[5] * b + X[6] * d, nz = X[8] * a + X[9] * b + X[10] * d, l = 127 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
        pos[o] = H(X[0] * x + X[1] * y + X[2] * z + X[3]); pos[o + 1] = H(X[4] * x + X[5] * y + X[6] * z + X[7]); pos[o + 2] = H(X[8] * x + X[9] * y + X[10] * z + X[11]); nor[o] = Math.round(nx * l + 128); nor[o + 1] = Math.round(ny * l + 128); nor[o + 2] = Math.round(nz * l + 128);
      }
      g.posTex = new THREE.DataTexture(pos, n, m.rows, THREE.RGBAFormat, THREE.HalfFloatType); g.norTex = new THREE.DataTexture(nor, n, m.rows, THREE.RGBAFormat, THREE.UnsignedByteType);
      for (const t of [g.posTex, g.norTex]) { t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; }
    } else {
      g.position = get(Float32Array, m.pos); g.normal = get(Int8Array, m.nor);
      if (m.k === 'skin') { g.ji = get(Uint8Array, m.ji); g.jw = get(Uint8Array, m.jw); for (const c of Object.values(m.clips)) c[3] = get(Float32Array, c[3]); }
    }
    out[name] = g;
  }
  return out;
}
export function staticAttrs(geo, g) {
  geo.setIndex(new THREE.BufferAttribute(g.index, 1)); geo.setAttribute('uv', new THREE.BufferAttribute(g.uv, 2, true)); geo.setAttribute('aCol', new THREE.BufferAttribute(g.col, 4, true)); geo.setAttribute('aMisc', new THREE.BufferAttribute(g.misc, 4, true)); return geo;
}
// 遠近兩份索引放在同一個緩衝區，切換只改繪製範圍
export const lod = (geo, g, far) => { if (far && g.n1) geo.setDrawRange(g.n0, g.n1); else geo.setDrawRange(0, g.n0); };
