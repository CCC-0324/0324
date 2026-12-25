// 沉鐘｜天氣與祭典：每一階的偶發變化都掛在母鐘的響數上，沒有隨機天氣
{
  const W = window.W, C = Math.cos, S = Math.sin, TAU = Math.PI * 2; W.builders = W.builders || [];
  // 第 n 階每隔 2^(n−2) 響變一次天。換成當地時間，每一階都剛好是六分鐘。
  // 目標粒子量：種絮、雨、塵、光塵；風；提示語
  const P = 360, w = [
    { n: '絮風', to: [1, .02, 0, 0], wind: 7, d: 80, say: '絮風來了。帆樹等的就是這一陣，把種子全放出去。' },
    { n: '太陽雨', to: [.06, .75, 0, .02], wind: 1, d: 70, say: '太陽雨。瀑布濺起的水被上升的風推回來，又落了一次。' },
    { n: '收燈蟲', to: [0, .02, 0, 1], wind: .5, d: 80, say: '田裡的光塵一起浮上來了。農人說，這時候插秧不用點燈。' },
    { n: '霧湧', to: [0, .3, 0, 1], wind: 3, d: 80, say: '霧湧上來了。紡人會先數十一次呼吸，才准拉網。' },
    { n: '翻雨', to: [0, .85, 0, .5], wind: 4, d: 70, say: '翻雨：水不是從上面來的，是下面的雨霧被風翻了上來。' },
    { n: '雨縫', to: [0, .05, 0, .55], wind: .4, d: 90, rain: .08, say: '雨停了。上面四階一起關了水閘，每八響一次，讓傘林透口氣。' },
    { n: '塵霽', to: [0, 0, .1, .35], wind: .2, d: 80, say: '塵停了一會兒。掃塵人放下掃帚，抬頭看平常看不到的對岸。' },
    { n: '醒息', to: [0, 0, .05, 1], wind: .6, d: 80, say: '眠獸呼出一口氣，整階的光塵都跟著亮了一下。' },
    { n: '燈靜', to: [0, 0, 0, .15], wind: 0, d: 70, say: '光塵暗下來，只剩落燈。拾燈人說，這是上面有人在一起想念。' },
    null
  ];
  W.weather = L => { const n = W.clamp(Math.round(L), 0, 9), q = w[n]; if (!q) return { n, k: 0 }; const u = (W.time.tau * Math.pow(2, -n) + 250) % P; return { n, q, k: W.ss(0, 14, u) * (1 - W.ss(q.d - 14, q.d, u)) }; };
  const base = [], heard = new Set(); W.rainK = 1; let gust = 0;
  W.builders.push(['把天氣掛上鐘', scene => {
    const M = W.rainMix; M.forEach(v => base.push(v.clone())); const a = new THREE.Vector4();
    W.systems.push((ld, tau, L) => { const e = W.time.warp > 20 ? { k: 0, n: 0 } : W.weather(L), k = e.k; for (let i = 0; i < 10; i++) { M[i].copy(base[i]); if (i === e.n && k > 0) M[i].lerp(a.set(...e.q.to), k); } W.rainK = e.n === 5 && e.q ? 1 - .9 * k : 1; gust = k > 0 ? e.q.wind * k : 0; W.rainFall.z = (W.rainFall.z + Math.min(ld, .4) * gust * 4) % 60000; if (k > .3 && !heard.has(e.n) && W.started && !W.riding && !W.tripping() && !document.getElementById('say').classList.contains('on')) { heard.add(e.n); W.toast(e.q.say, 7); } });

    // ---- 升燈：4096 年的祭典。每一階在鐘響之後把燈往上放 ----
    const R = W.rng(4096), L = [], per = W.q.high ? 130 : 55;
    for (let n = 0; n < 10; n++) for (let i = 0; i < per; i++) { let p; if (n === 9) { const t = R() * TAU; p = W.islandP(60 + R() * 60, t); } else if (n === 4) { const q = W.spots[4][Math.floor(R() * W.spots[4].length)]; p = [C(q[0]) * (q[1] + 3), q[2], S(q[0]) * (q[1] + 3)]; } else { const q = W.spots[n][Math.floor(R() * W.spots[n].length)]; p = W.floorPoint(n, q[0] + (R() - .5) * .09, W.clamp(q[1] + (R() - .5) * .5, .04, .9)); } L.push({ p: [p[0], p[1] + 1.5, p[2]], ph: Math.floor(R() * 6) / 6 + R() * .07, k: 90 + R() * 80, s: 1.7 + R() * 1.1, ry: R() * TAU }); }
    const g = new W.Geo(); g.lathe([[.34, 0], [.5, .5], [.52, .95], [.3, 1.35], [0, 1.45]].reverse(), 8, { color: "ffb868", em: 3.4 }); g.cyl(.35, .35, .06, 9, { at: [0, 0, 0], color: '8a4a2a' }); g.tube([[0, -.02, 0], [0, -.9, 0]], .025, 4, { n: 2, color: 'fff0d8', em: .6 }); g.box(.34, .5, .02, { at: [0, -1.05, 0], color: 'fff0d8', em: .5 });
    const m = W.instances(g.build(), W.mat({ side: THREE.DoubleSide, vert: 'float u=fract(t/64.0+iA.y); float grow=smoothstep(0.0,.04,u)*(1.0-smoothstep(.86,1.0,u)); p*=grow; M[3].y+=u*iA.x; M[3].x+=sin(u*9.0+iA.y*40.0)*5.0*u; M[3].z+=cos(u*7.0+iA.y*61.0)*5.0*u;' }), L, { nocull: true }); scene.add(m); W.fest = m; W.systems.push(() => { m.visible = W.time.warp < 90; });
    for (let n = 0; n < 10; n++) L.filter((_, i) => Math.floor(i / per) === n).slice(0, 10).forEach(q => W.things.push({ id: 'fest', p: [q.p[0], q.p[1] + 9, q.p[2]], r: 2.4, far: 70 }));
  }]);

  W.C('fest', 'soc', '升燈（4096 年大祭）', { from: ['l-funeral', 'octave', 'h6', 'a-year'], what: '今年是鐘曆 4096 年。每一階的人都把燈往上放，你走到哪裡都看得到。', why: ['平常的燈只往下落，那是給走了的人。這一年反過來：燈往上升，給還在的人。', '往下看的燈會變紅、變暗；往上升的燈，下面的人看它會越來越藍。同一條規則，方向反過來就從告別變成問候。', '燈下掛的紙條寫著「我們還在」。這是第一口鐘最初想說的話。', '燈升到一百多公尺就熄滅，不會飄到上一階。上面的人看不見它，卻知道下面正在放，因為鐘響的時候他們也在放。'], fact: '4096 是 2 的 12 次方，對以減半計數的人來說是最圓的一個數字。', rej: '本來想做煙火。但煙火一眨眼就沒了，深處的人看緣上的煙火連一瞬都不到，沒有辦法一起看。' });
  W.C('weather', 'law', '天氣跟著鐘走', { from: ['bell', 'flux', 'a-air'], what: '每一階都有一種自己的天氣變化：絮風、太陽雨、霧湧、翻雨、雨縫、塵霽……，在當地大約每六分鐘來一次。', why: ['這個世界沒有季節，也沒有海上來的鋒面。能推動天氣的只有兩件事：每天的日照，和每響一次、往下傳的鐘聲。所以天氣是有節拍的。', '越深的階，隔越多響才變一次天。響數每階加倍、時間每階減半，兩邊抵銷，因此每個人感覺到的間隔都一樣長。', '居民不問「明天會不會下雨」，而是問「第幾響下雨」。', '每一階只給一種變化，是為了讓你記得住，而且每一種都改變當地人正在做的事：紡人收網、農人插秧、掃塵人休息。'], fact: '第 n 階每 2 的 (n−2) 次方響變一次，換成當地時間都是 360 秒。', rej: '隨機天氣比較像地球，但你問「為什麼現在下雨」時，我只能回答「因為亂數」。' });
  W.C('raingap', 'soc', '雨縫', { from: ['weather', 'umbrella', 'l-veto'], what: '第 5 階的大雨每八響會停一次，大約持續兩響。', why: ['這不是自然現象，是約定：上面四階同時關上水閘，讓傘林曬乾葉背、換掉老根。傘木一直泡在水裡會爛，爛了下面四階就淹了。', '對緣人來說是兩天不能用水。對傘人來說只是一分多鐘的安靜。付出的人和得到的人感覺到的長短差了三十二倍，所以傘人每次都會朝上面敲一聲盤冠道謝。', '全世界最大的聲音突然停下來，是我想讓你記住第 5 階的方式。'], fact: '第 5 階的一響是 45 秒，兩響就是 90 秒。', rej: '' });
}
