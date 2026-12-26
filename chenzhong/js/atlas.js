// 沉鐘｜世界剖面圖與理由書搜尋
{
  const W = window.W, css = a => `rgb(${a.map(v => Math.round(255 * Math.pow(Math.min(1, Math.max(0, v)), 1 / 2.2))).join()})`, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // 剖面：沿著一條直徑切開，直接取用世界本身的高度函數，所以圖和地形不會不一致
  const A = 1.72, RM = 2150, TOP = -430, BOT = 2290, X = r => r + RM, Y = y => -y - TOP; let base = null;
  const what = ['風箏塔城，每 28 年重建一次', '第一次看見藍天，學音程的地方', '全淵的糧倉', '織霧的人，也是「沉」的守護者', '掛在主索上的城市，替上下仲裁', '傘林擋下幾乎所有的水', '以掃塵為信仰', '沉睡的病人與種子', '每一盞落燈都在這裡著地', '三十一個初人，才過了八年'];
  const build = () => {
    let L = [], R = []; for (let r = 1; r <= RM; r += 5) { L.push([X(-r), Y(W.H(Math.cos(A + Math.PI) * r, Math.sin(A + Math.PI) * r))]); R.push([X(r), Y(W.H(Math.cos(A) * r, Math.sin(A) * r))]); }
    const line = [...L.reverse(), ...R.slice(1)].map(p => p.map(Math.round).join()).join(' '), H = BOT - TOP, W2 = RM * 2; let s = '';
    s += '<defs><linearGradient id="gA" x1="0" y1="0" x2="0" y2="1">' + Array.from({ length: 10 }, (_, n) => `<stop offset="${((240 * n - TOP) / H).toFixed(3)}" stop-color="${css(W.pal.mist[n].map(v => v * .55))}"/>`).join('') + '</linearGradient><linearGradient id="gR" x1="0" y1="0" x2="0" y2="1">' + Array.from({ length: 10 }, (_, n) => `<stop offset="${((240 * n - TOP) / H).toFixed(3)}" stop-color="${css(W.pal.rock[n].map(v => v * .8))}"/>`).join('') + '</linearGradient></defs>';
    s += `<rect width="${W2}" height="${H}" fill="url(#gA)"/><rect x="0" y="${Y(W.SEA)}" width="${W2}" height="${H}" fill="${css([.1, .3, .4])}"/>`;
    s += `<polygon points="0,${H} ${line} ${W2},${H}" fill="url(#gR)"/><polyline points="${line}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="7"/>`;
    s += `<path d="M${X(0)} ${Y(60)}V${Y(-2136)}" stroke="#ffe2b8" stroke-width="16"/><path d="M${X(-95)} ${Y(-30)}Q${X(-80)} ${Y(130)} ${X(0)} ${Y(150)}Q${X(80)} ${Y(130)} ${X(95)} ${Y(-30)}Z" fill="#e8c890"/><path d="M${X(-1560)} ${Y(170)}Q${X(-700)} ${Y(70)} ${X(0)} ${Y(140)}Q${X(700)} ${Y(70)} ${X(1560)} ${Y(170)}" fill="none" stroke="#ffe2b8" stroke-width="9"/>`;
    for (const d of W.decks || []) s += `<rect x="${X(-d[1])}" y="${Y(W.HANG + d[2])}" width="${2 * d[1]}" height="16" fill="#ffd9a0"/>`;
    for (let n = 0; n < 10; n++) { const y = Y(-240 * n); s += `<g data-n="${n}"><rect x="0" y="${y - 120}" width="${W2}" height="240" fill="#fff" fill-opacity="0"/><text x="60" y="${y - (n === 9 ? 30 : 28)}" font-size="104" fill="#fff" stroke="#14060a" stroke-width="20" paint-order="stroke">${n}　${W.names[n]}</text></g>`; }
    base = `<svg id="atlas" viewBox="0 0 ${W2} ${H}" role="img" aria-label="世界剖面圖：十階由上到下">${s}<g id="me"><circle r="58" fill="none" stroke="#fff" stroke-width="18"/><circle r="26" fill="#ff8a3c"/></g></svg>`;
  };
  W.atlas = () => {
    if (!base) build(); const go = (id, t) => `<button data-see="${id}">${t}</button>`;
    return `<p class="mapnote">高度與寬度同比例。橘點是你。每一條橫帶是一階，往下一階，時間慢一半。</p>${base}<h3>慢慢走</h3><p class="l"><button data-ride="1">搭索籠往下</button><button data-ride="0">搭索籠往上</button><button data-see="journey">找朵芮，帶一只風箏下去</button></p><h3>直接前往</h3><p class="l">${go('bell', '母鐘')}${go('flat', '平崖')}${go('whale', '縱鯨')}${go('hang', '懸城')}${go('court', '仲裁廳')}${W.halls.map(h => go(h.id, h.name)).join('')}${go('tent', '初城')}${go('well', '無聲井')}</p><h3>十階對照</h3><div id="rows">${W.names.map((nm, n) => `<button data-lv="${n}"><i style="background:${css(W.pal.mist[n])}"></i><b>${n}　${nm}</b><span>此處 1 日＝緣上 ${2 ** n} 日。${what[n]}。</span></button>`).join('')}</div>`;
  };
  W.atlasMe = () => { const g = document.getElementById('me'); if (!g) return; const p = W.me.p, r = Math.hypot(p.x, p.z), side = Math.cos(Math.atan2(p.z, p.x) - A) < 0 ? -1 : 1; g.setAttribute('transform', `translate(${X(Math.min(r, RM - 60) * side)} ${Y(Math.max(-2200, Math.min(370, p.y)))})`); };

  // 搜尋：把問句拆成兩字一組去比對，問整句話也找得到
  const stop = /為什麼|為何|怎麼|什麼|是不是|可以|哪裡|這個|那個|你們|他們|我們|的|了|嗎|呢|會|是|要|在|有|都|很|？|\?|，|。|\s/g;
  const syn = [[/死|喪|葬/, ' 墜燈 落燈'], [/錢|貨幣|經濟|買|賣/, ' 時間的買賣 市集'], [/1[01]格|十一格/, ' 第十一格 留洞'], [/王|政府|統治|政治|國家/, ' 沒有王 慢否決'], [/神|宗教|拜/, ' 三種信仰'], [/男|女|懷孕|生小孩|性別/, ' 性別 生育'], [/時間/, ' 沉'], [/吃|食物/, ' 吃什麼'], [/戰爭|打仗|武器/, ' 戰爭'], [/動物/, ' 獸 鯨'], [/顏色|彩虹/, ' 八度'], [/睡/, ' 睡覺 夜晚'], [/音樂|歌/, ' 鐘歌'], [/電|科技|機器/, ' 沒有電'], [/衣服|穿/, ' 衣著'], [/愛|結婚|婚/, ' 同沉'], [/角|頭上/, ' 共鳴冠']];
  W.searchCodex = q => {
    for (const [r, a] of syn) if (r.test(q)) q += a;
    const cl = q.trim().replace(stop, ' ').split(' ').filter(Boolean), g = []; for (const w of cl) { if (w.length < 3) g.push(w); else for (let i = 0; i < w.length - 1; i++) g.push(w.slice(i, i + 2)); if (w.length === 2) g.push(w[0], w[1]); } if (!g.length) return [];
    const cnt = (t, w) => t.split(w).length - 1; return W.codex.map(c => { let s = 0; const why = c.why.join('') + (c.rej || '') + (c.fact || ''); for (const w of g) { const k = w.length > 1 ? 1 : .22; s += k * (9 * Math.min(1, cnt(c.n, w)) + 4 * Math.min(2, cnt(c.what, w)) + 1.6 * Math.min(3, cnt(why, w))); } return [s, c]; }).filter(x => x[0] > 1.2).sort((a, b) => b[0] - a[0]).slice(0, 14).map(x => x[1]);
  };
}
