// 小工具：node tools/set.mjs data/enemies.json types.0.atk=0.4 dmgGrowth=1.2
import fs from 'node:fs'; const [f, ...kv] = process.argv.slice(2); let s = fs.readFileSync(f, 'utf8');
const o = JSON.parse(s); for (const p of kv) { const [k, v] = p.split('='); const ks = k.split('.'); let t = o; while (ks.length > 1) t = t[ks.shift()]; t[ks[0]] = JSON.parse(v); }
const keep = JSON.stringify(o, null, 2).replace(/\[\s+([\d.,\s-]+?)\s+\]/g, (m, a) => '[' + a.replace(/\s+/g, ' ') + ']').replace(/\{\n\s+("id"[\s\S]*?)\n\s+\}/g, (m, a) => '{ ' + a.replace(/\n\s+/g, ' ') + ' }'); fs.writeFileSync(f, keep + '\n');
