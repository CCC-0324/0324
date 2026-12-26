// 本機存檔。讀寫都可能被瀏覽器擋掉，一律 try/catch。
const K = 'hyakki.v1', KS = 'hyakki.set', KB = 'hyakki.best';
const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }, del = k => { try { localStorage.removeItem(k); } catch { /* 無法存取就算了 */ } };
export const Save = { snap: (w, stage0) => put(K, { t: Date.now(), now: w.snapshot(), stage0 }), load: () => get(K), clear: () => del(K), settings: () => get(KS) || {}, setSettings: s => put(KS, s), best: () => get(KB) || {}, setBest: b => put(KB, b) };
