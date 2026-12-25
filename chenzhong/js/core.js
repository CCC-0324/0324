// 沉鐘｜核心：世界常數、時鐘、噪聲
// 唯一的根規則：每往下一階（240 公尺），時間慢一半 —— 等價於所有頻率降一個八度。
window.W = window.W || {};
{
  const W = window.W;
  W.systems = [];
  W.STEP = 240;            // 一階的高度（公尺）
  W.LEVELS = 10;           // 第 0 階（緣）到第 9 階（底）
  W.DAY = 1440;            // 緣上一日＝現實 1440 秒（在緣上感受到的）
  W.YEAR = 512;            // 一年＝512 響鐘＝512 緣日
  W.G = 3.4;               // 重力（公尺／秒平方）
  W.lerp = (a, b, t) => a + (b - a) * t;
  W.clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  W.ss = (a, b, x) => { x = W.clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  W.levelOf = y => W.clamp(-y / W.STEP, -2, 10);
  W.rate = L => Math.pow(2, -L);      // 該處時鐘相對於緣上時鐘的速率

  // 可重現的亂數
  W.rng = seed => { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const h3 = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  W.noise = (x, y, z = 0) => {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); x -= X; y -= Y; z -= Z;
    x = x * x * (3 - 2 * x); y = y * y * (3 - 2 * y); z = z * z * (3 - 2 * z);
    const l = W.lerp;
    return l(l(l(h3(X, Y, Z), h3(X + 1, Y, Z), x), l(h3(X, Y + 1, Z), h3(X + 1, Y + 1, Z), x), y),
      l(l(h3(X, Y, Z + 1), h3(X + 1, Y, Z + 1), x), l(h3(X, Y + 1, Z + 1), h3(X + 1, Y + 1, Z + 1), x), y), z) * 2 - 1;
  };
  W.fbm = (x, y, z, o) => { let a = .5, s = 0; for (let i = 0; i < o; i++) { s += a * W.noise(x, y, z); x = x * 2.03 + 11.3; y = y * 2.03 + 5.7; z = z * 2.03 + 3.1; a *= .5; } return s; };

  // ---- 時鐘 ----
  // tau 是緣上經過的秒數；任何高度的本地時間 = tau × 2^(−階)。
  // 每 1/4 階保存一個時鐘（雙精度累積、取餘數後送進著色器），避免大數精度崩壞。
  W.NCLOCK = 44;                    // 索引 0 = 階 −1，每格 1/4 階，到階 9.75
  W.clockIdx = L => W.clamp(Math.round((L + 1) * 4), 0, W.NCLOCK - 1);
  W.time = { tau: W.DAY * .395, year0: 4096, warp: 1, body: 0, rimSpent: 0 };
  W.clocks = new Float32Array(W.NCLOCK);
  W.tick = (dt, camL) => {
    const T = W.time, k = Math.pow(2, camL), d = dt * T.warp;
    T.body += d; T.tau += d * k; T.rimSpent += d * k;
    for (let i = 0; i < W.NCLOCK; i++) W.clocks[i] = (T.tau * Math.pow(2, -(i / 4 - 1))) % 4096;
    return d;
  };
  W.localTime = L => W.time.tau * Math.pow(2, -L);
  W.rimDays = () => W.time.tau / W.DAY;
  W.rimYear = () => W.time.year0 + W.rimDays() / W.YEAR;

  // 第 L 階看到的白晝亮度。光塵會把吃下的光慢慢吐回來（本地時間常數約 70 秒），
  // 所以是一個一階低通濾波；越深一天越短，日夜就被抹平成恆晝 —— 也因此永遠不會閃爍。
  W.dayAt = L => {
    const w = 2 * Math.PI / (W.DAY * Math.pow(2, -L)), c = 70, ph = W.time.tau / W.DAY * 2 * Math.PI - Math.PI / 2;
    const f = n => Math.sin(n * ph - Math.atan(n * w * c)) / Math.sqrt(1 + n * n * w * w * c * c);
    const real = W.DAY * Math.pow(2, -Math.max(0, W.U ? W.U.uCamL.value : 0)) / W.time.warp, damp = W.ss(2.5, 10, real); // 你感受到的一日短於幾秒時改用平均亮度，避免閃爍
    return W.clamp(.52 + (.56 * f(1) + .1 * f(3)) * damp, 0, 1);
  };

  // ---- 每階的色盤 ----
  // 恆星約 2900K（餘燼紅）。往下每階頻率翻倍，黑體色溫也翻倍：2900→5800→11600K…
  // 第三階以下陽光已成紫外，被光塵吃掉再以螢光吐出，所以顏色由當階的光塵族群決定。
  const c = h => { const n = parseInt(h, 16), f = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return [f(n >> 16), f(n >> 8 & 255), f(n & 255)]; };
  W.col = c;
  const P = (a, m) => a.map(h => c(h).map(v => v * m));
  W.pal = {
    //        0緣        1晝階      2青階      3紡霧      4懸城      5落雨      6積塵      7長眠      8燈野      9靜海
    mist: P(['b5654c', 'aed3e4', '94bdf2', 'b09cf0', '4fc9cd', '2f9c80', '9f82e6', 'e8bd78', '3f51b8', 'cfe6f2'], 1),
    amb: P(['c98a78', 'a9d3f0', 'a3c4ff', 'b3b4ff', '7ce6e2', '63c9a4', 'b49cff', 'ffdca4', '6678e0', 'dcefff'], .95),
    ground: P(['5a2f2a', '6b6a4a', '5a6a8a', '6a5590', '2f6f78', '1f5a4a', '58408f', '8a6236', '242c70', '7f9bb0'], .55),
    sun: [[1.9, .74, .36], [1.75, 1.45, 1.05], [.75, .95, 1.6], [.18, .2, .5], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]],
    rock: P(['c9a58c', 'b3a287', '8b93a6', '9a8bb0', '6f98a0', '4f6f68', 'b9aed0', 'c7ab84', '5b5f8c', 'dfe3e6'], .62),
    floor: P(['4a2024', '4f6d2c', 'a5552c', '7a4d86', '1f7f7a', '1d5b3f', 'd8d2ea', 'd9b06a', '59639c', 'eef0ee'], .8),
    uv: [.05, .5, .9, .5, .35, .3, .5, .3, .4, .5],
    ir: [1.5, 1.1, .8, .7, .6, .6, .7, .9, .6, .7],
    dens: [.00007, .00016, .00024, .00040, .00048, .00056, .00050, .00044, .00050, .00036]
  };
  W.palAt = (name, L) => { const A = W.pal[name]; L = W.clamp(L, 0, 9); const i = Math.min(8, Math.floor(L)), t = L - i, a = A[i], b = A[i + 1]; return typeof a === 'number' ? W.lerp(a, b, t) : a.map((v, j) => W.lerp(v, b[j], t)); };
  W.names = ['緣', '晝階', '青階', '紡霧', '懸城', '落雨', '積塵', '長眠', '燈野', '靜海'];

  // ---- 八度偏移（與著色器同一套公式） ----
  // 可見光剛好約一個八度寬，所以相差一階＝整段可見光移出視野。
  // d = 觀者的階 − 光源的階；d>0 表示光從上方落下，頻率升高。
  const spec = (c, ir, uv, p) => {
    if (p < -2.2) return 0; if (p < -.4) return ir * (p + 2.2) / 1.8;
    if (p < 0) return W.lerp(ir, c[0], (p + .4) / .4); if (p < .2) return W.lerp(c[0], c[1], p / .2);
    if (p < .45) return W.lerp(c[1], c[2], (p - .2) / .25); if (p < .8) return W.lerp(c[2], uv, (p - .45) / .35);
    if (p < 2) return uv * (2 - p) / 1.2; return 0;
  };
  W.adapt = d => d * W.ss(0, .55, Math.abs(d)); // 小幅階差被眼睛的白平衡抵消
  W.octave = (c, ir, uv, d) => { const g = Math.pow(2, W.clamp(d, -4, 1.2) * .7); return [spec(c, ir, uv, -d) * g, spec(c, ir, uv, .2 - d) * g, spec(c, ir, uv, .45 - d) * g]; };
}
