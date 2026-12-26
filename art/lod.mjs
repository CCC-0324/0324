// 收尾：把超出面數預算的模型簡化到上限，並做一份遠距版索引（ix2）。只刪索引、不動頂點，所以頂點貼圖的順序不變。
import fs from 'node:fs'; import { inflateSync, deflateSync } from 'fflate'; import { MeshoptSimplifier as MS } from 'meshoptimizer';
await MS.ready; const F = process.argv[2] || 'assets/models.bin'; const raw = inflateSync(fs.readFileSync(F)), dv = new DataView(raw.buffer, raw.byteOffset), hl = dv.getUint32(0, true), h = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + hl))), base = raw.byteOffset + 4 + hl;
const get = (A, r) => new A(raw.buffer.slice(base + r[0], base + r[0] + r[1])); const half = x => { const s = x & 0x8000 ? -1 : 1, e = (x >> 10) & 31, f = x & 1023; return e ? s * 2 ** (e - 15) * (1 + f / 1024) : s * 2 ** -14 * (f / 1024); };
const FOE = ['grunt', 'shield', 'caster', 'assassin', 'bomber', 'exorcist'], MAX = n => FOE.includes(n) ? 450 : n.endsWith('_s') ? 800 : n.endsWith('_l') ? 2000 : 1e9, chunks = []; let len = raw.length - 4 - hl; chunks.push(raw.slice(4 + hl)); const rep = [];
const put = u8 => { const p = -len & 3; if (p) { chunks.push(new Uint8Array(p)); len += p; } const o = len; chunks.push(u8); len += u8.length; return [o, u8.length]; };
for (const [n, m] of Object.entries(h)) {
  if (m.k === 'skin') continue; const ix = Uint32Array.from(get(m.i32 ? Uint32Array : Uint16Array, m.ix)), nv = m.nv; let pos = new Float32Array(nv * 3);
  if (m.k === 'vat') { const pb = get(Uint8Array, m.vp), c = nv * m.rows, tot = c * 3; for (let a = 0; a < 3; a++) for (let v = 0; v < nv; v++) pos[v * 3 + a] = half(pb[a * c + v] + (pb[tot + a * c + v] << 8)); } else pos = get(Float32Array, m.pos);
  const st = get(Uint8Array, m.st), at = new Float32Array(nv * 4); for (let i = 0; i < nv * 4; i++) at[i] = st[nv * 4 + i] / 255; const ext = MS.getScale(pos, 3);
  const go = (src, tri) => { let r = src, best = src; for (const fl of [['LockBorder'], [], ['Prune'], ['Permissive', 'Prune']]) { const [o] = MS.simplifyWithAttributes(src, pos, 3, at, 4, [.25, .25, .25, .6], null, tri * 3, .35, fl); if (o.length < best.length) best = o; r = o; if (o.length <= tri * 3 * 1.02) return o; } return best; };
  const n0 = ix.length / 3; let a = ix; if (n0 > MAX(n)) a = go(ix, MAX(n) - 4); const lim = FOE.includes(n) ? 290 : n.endsWith('_s') ? 520 : n.endsWith('_l') ? 1350 : Math.max(60, Math.round(n0 * .6)); const b = a.length / 3 <= lim ? a : go(a, lim); const T = m.i32 ? Uint32Array : Uint16Array, u = x => { const t = T.from(x); return new Uint8Array(t.buffer); };
  if (a !== ix) m.ix = put(u(a)); m.ix2 = put(u(b)); rep.push(`${n} ${n0}→${a.length / 3}/${b.length / 3}`);
}
const hj = Buffer.from(JSON.stringify(h)), pad = -(hj.length + 4) & 3, H = Buffer.concat([hj, Buffer.alloc(pad, 32)]), hd = Buffer.alloc(4); hd.writeUInt32LE(H.length); const out = deflateSync(Buffer.concat([hd, H, ...chunks]), { level: 9 }); fs.writeFileSync(F, out); console.log(rep.join('  ')); console.log('models.bin', out.length);
