// 沉鐘｜親身參與：搭索籠、旁聽一案、在初城吃一頓飯、立一塊石頭
{
  const W = window.W, Geo = W.Geo, C = Math.cos, S = Math.sin, TAU = Math.PI * 2, HP = Math.PI / 2, LAMP = 'ffb060'; W.builders = W.builders || []; W.posts = W.posts || []; W.late = [];
  const mesh = (g, scene, side) => { const m = new THREE.Mesh(g.build(), W.mat(side ? { side: THREE.DoubleSide } : {})); m.matrixAutoUpdate = false; scene.add(m); return m; };
  // 不屬於當地的人（籠客、訴訟雙方）：借用該族的身體，自己擺位置
  const actor = W.actor = (scene, folk, o) => { const F = W.folk[folk], im = W.instances(F.im.geometry, W.bodyMat(), [{ p: o.p || [0, -9999, 0], ry: o.ry || 0, s: 1.06, c: W.col(F.col[o.c || 0]).map(v => v * 1.1), k: 0, ph: o.ph || .3, u: 0, v: o.pose || 0 }], { nocull: true }); scene.add(im); return im; };

  // ---- 一、搭索籠 ----
  const down = [
    [.1, '籠夫', '門關好了。四分鐘到底，上面會過十二天。先想好要跟誰說再見。', 0], [1.15, '抱著布包的晝人', '我去第七階看女兒。她睡下去之後，我過了三年，她那邊才二十四天。', 1], [2.15, '緣市的學徒', '我替師父送圖紙。他說等下面的人看懂，他大概已經是別人師父的師父了。', 2],
    [2.95, '籠夫', '聞到濕味就是第三階。霧從這裡開始發光，因為光塵變多了。', 0], [3.52, '籠夫', '懸城。我們會從仲裁廳中間穿過去，請小聲，裡面可能在開庭。', 0], [5.05, '緣市的學徒', '雨變大了。', 2], [5.3, '籠夫', '雨沒有變大，是你變慢了。', 0], [6.15, '抱著布包的晝人', '剛才那聲鐘，不是才響過嗎？', 1], [6.4, '籠夫', '在這裡，不到二十秒就一聲。', 0],
    [7.05, '抱著布包的晝人', '從現在起，我和她一樣快了。等一下她醒不醒都沒關係，我們在同一個時刻裡。', 1], [8.0, '籠夫', '旁邊的亮點是墜燈，和我們往同一個方向。經過它們的時候，不說話。', 0]
  ], up = [
    [8.6, '籠夫', '往上比較吵。大家都想趕在誰變老之前到家。', 0], [7.7, '抱著布包的晝人', '我陪了她四天。上面已經過了一年。值得。', 1], [6.6, '籠夫', '頭上那些白點是塵雪。我們往上，它們往下，誰也不等誰。', 0], [5.4, '緣市的學徒', '我的耳朵怪怪的，鐘聲變低了。', 2], [5.15, '籠夫', '是你變快了。低一個八度，就是上了一階。', 0],
    [3.9, '籠夫', '要進懸城了。站中間，別探頭。', 0], [2.9, '抱著布包的晝人', '看，天空變大了。剛才它還只是一個洞。', 1], [1.6, '緣市的學徒', '不知道工坊換到第幾版了。', 2], [.7, '籠夫', '快到了。上去以後，不管看到誰老了，先打招呼，再難過。', 0]
  ];
  let ride = null, crew = []; const EYE = 1.98, wrap = x => ((x % 1) + 1) % 1;
  const btn = v => { const b = document.getElementById('off'); if (b) b.hidden = !v; };
  W.ride = dn => {
    if (W.tripping() || !W.cages) return; if (ride) W.rideOff(1); W.unsay(); W.sit(false); const me = W.me, k = Math.atan2(me.p.z, me.p.x);
    const y = W.clamp(me.p.y, dn ? -1900 : -2060, dn ? -34 : -60); let best = -1, bd = 40, far = -1, fd = -1;
    for (let i = dn ? 0 : 1; i < W.cages.length; i += 2) { const d = Math.abs(W.cages[i][1] - y); if (d < bd) { bd = d; best = i; } if (d > fd) { fd = d; far = i; } }
    if (best < 0) { best = far; W.cageTo(best, y); }                    // 附近沒有籠子：把最遠的一座調過來（在霧裡，看不見的地方）
    const go = () => { W.setWalk(false); ride = { i: best, dn, k: 0, from: me.p.clone(), said: new Set(), t: 0 }; W.riding = 1; btn(1); for (const m of crew) m.visible = true; [392, 523.25].forEach((f, i) => W.audio.tone(f, .07, 1.4, 'triangle', i * .2)); };
    const c = W.cages[best]; if (Math.hypot(me.p.x - c[0], me.p.y - c[1], me.p.z - c[2]) < 14) return go();
    const x = dn ? 17 : -17; W.travel({ p: [x, y + 2, 0], yaw: dn ? -HP * .9 : HP * .9, pitch: -.08, dur: W.clamp(1.5 + Math.hypot(me.p.x, me.p.z) / 400, 2, 5), done: () => { W.cageTo(best, y); go(); } });
  };
  W.rideOff = quiet => { if (!ride) return; const r = ride; ride = null; W.riding = 0; btn(0); W.sit(false); for (const m of crew) m.visible = false; const p = W.me.p; p.x += r.dn ? 5 : -5; if (Math.abs(p.y - W.HANG - 28) < 14) { p.set(r.dn ? 17.5 : -17.5, W.HANG + 28, 5); } W.me.v.set(0, 0, 0); if (!quiet) W.toast('籠門開了。任何人說要走，籠子就得開，這是全淵的規矩。', 5); };
  // 由 main.js 的移動程式呼叫：先算出這一格結束時籠子在哪，人和籠才不會互相抖動
  const at = [0, 0, 0]; W.rideMove = dt => {
    const T = W.time, me = W.me, tau = T.tau + dt * T.warp * Math.pow(2, W.levelOf(me.p.y)); W.cageAt(ride.i, tau, at); ride.k = Math.min(1, ride.k + dt * 1.2); const e = W.ss(0, 1, ride.k), x = at[0] + (ride.dn ? 1.1 : -1.1), y = at[1] + EYE, z = at[2] - .5;
    me.p.set(W.lerp(ride.from.x, x, e), W.lerp(ride.from.y, y, e), W.lerp(ride.from.z, z, e)); me.v.set(0, ride.dn ? -9 : 9, 0);
    const L = W.levelOf(me.p.y); ride.t -= dt; for (const q of ride.dn ? down : up) if (!ride.said.has(q) && (ride.dn ? L >= q[0] && L < q[0] + .5 : L <= q[0] && L > q[0] - .5) && ride.k >= 1) { if (ride.t > 0) break; ride.said.add(q); ride.t = 4.5; W.toast(`${q[1]}：「${q[2]}」`, 8); ride.sp = q[3]; [0, 2].forEach(i => W.audio.tone([196, 261.6, 329.6][q[3]] * (1 + i * .06), .04, .3, 'triangle', i * .09)); break; }
    if (ride.dn ? at[1] <= -2100 : at[1] >= 8) { const dn = ride.dn; W.rideOff(1); W.toast(dn ? '籠夫：「到底了。你花了四分鐘，上面過了十二天。要回去，隨時說。」' : '籠夫：「到緣了。先看看左下角，你離開了多久。」', 9); if (!dn) W.travel(Object.assign({ dur: 6 }, W.view(0))); }
  };
  W.builders.push(['讓索籠載客', scene => {
    W.late.push(() => crew = [[4, 1, 0], [1, 2, 0], [0, 0, 3]].map(([f, c, pose], i) => { const m = actor(scene, f, { c, pose, ph: .2 + i * .27 }); m.visible = false; return m; }));
    const spot = [[-1.5, -.9, 1.1], [-.9, 1.5, 2.4], [.9, 1.6, -2.6]], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), O = new THREE.Vector3(1.06, 1.06, 1.06);
    W.systems.push(() => { if (!ride) return; const c = W.cages[ride.i], s = ride.dn ? 1 : -1; crew.forEach((m, i) => { const q = spot[i]; m.setMatrixAt(0, M.compose(P.set(c[0] + q[0] * s, c[1] + .2, c[2] + q[1]), Q.setFromAxisAngle(Y, q[2] * s), O)); m.instanceMatrix.needsUpdate = true; const A = m.geometry.attributes.iA; A.setW(0, ride.t > 0 && ride.sp === i ? 3 : 0); A.needsUpdate = true; }); });
    W.cages.forEach((c, i) => W.things.push({ id: 'cage', verb: '搭上索籠', n: i % 2 ? '往上，回緣' : '往下，到靜海', p: () => ride ? null : [c[0], c[1] + 2.2, c[2]], r: 3, far: 46, act: () => (W.ride(i % 2 === 0), 1) }));
  }]);

  // ---- 二、仲裁廳旁聽 ----
  const cases = [
    { n: '一百年的酒', line: '第 6 階的買家向緣上訂了一百年陳酒，付清全額。釀酒人二十年後過世，孫子接手。第六十年，酒窖那棟屋子照例拆掉重蓋，酒打破一半。買家只等了一年多，要求全數退錢。你怎麼看？',
      o: [['全數退還', '釀酒人的孫子把地契放在桌上。他沒有簽過這份約，卻要賠祖父收的錢。旁聽席很安靜。'], ['退一半', '買家點頭，但問了一句：「那三代人搬酒的工錢，是誰付的？」沒有人答得出來。'], ['一毛不退', '買家收起合約。「那以後，誰還敢向上面訂東西？」']],
      r: '仲裁：退還破掉的那一半，但買家要補付三代人搬窖的工錢。', w: '約定跨過一個人的一輩子，守約本身就成了一份工作。慢的那一方看不見這份工作，所以法律替他記著：誰要求別人等，誰就要付等待的錢。' },
    { n: '誰先滿三十歲', line: '兄弟倆說好，誰先滿三十歲，誰就繼承父親的船。哥哥去第 5 階工作一年，回來時緣上已經過了三十二年。弟弟早就三十歲了，哥哥的身體才二十一。哥哥說：我出生得早，我先滿三十年。船該給誰？',
      o: [['給弟弟', '弟弟摸了摸船舷。「我等他回來再開，」他說，「等了三十二年。」'], ['給哥哥', '哥哥站起來，發現自己不會開這艘船。它在他離開期間改裝過六次。'], ['兩人共有', '兩人互看一眼。他們對「輪流」的想法，差了三十二倍。']],
      r: '仲裁：給弟弟。哥哥保留父親原來的那支槳。', w: '年齡有三種。契約何時到期看鐘歲；一個人能不能勝任，看身歲。「滿三十歲才能掌船」問的是能力，所以看身體過了多久。寫約時沒說清楚是哪一種歲，是仲裁廳最常見的案子。' },
    { n: '叫醒她', line: '母親在第 7 階沉睡，等一種還沒發明的藥。女兒留在緣上，如今八十歲，只剩三十天。她想叫醒母親道別。守眠人不肯：約好的是「治好才醒」，中途叫醒，就再也睡不回去。',
      o: [['叫醒母親', '守眠人把約書攤開。上面有母親自己寫的一行字：「誰來求都別答應，尤其是我女兒。」'], ['拒絕女兒', '女兒說：「我懂。」她沒有起身。全場也沒有人起身。'], ['送女兒下去', '庭上三個人同時抬頭。最年輕的那位已經開始寫了。']],
      r: '仲裁：不叫醒母親，送女兒下去，床擺在母親旁邊。', w: '她剩下三十天，到哪一階都還是三十天。但在第 7 階過三十天，緣上會過七年半，也許藥就在那七年半裡。法庭不能給任何人更多時間，只能決定，讓他們在哪裡用掉。' }
  ];
  let caseI = 0;
  const hear = () => { const q = cases[caseI % cases.length]; W.choose('仲裁廳', `旁聽案　${q.n}`, q.line, q.o.map(([t, r]) => [t, () => { W.tell('仲裁廳', `你的意見：${t}`, r, '旁聽者的意見會被念出來，但不算票。因為旁聽的人不必承擔結果。', () => { caseI++; W.tell('仲裁廳', q.n, q.r, q.w, () => hear(), '聽下一案', 'case'); }, '聽判決', 'case'); }]), q.w, 'case'); return 1; };
  W.builders.push(['仲裁廳開庭', scene => {
    const g = new Geo(), Y = W.HANG + 26, p = (r, a, y = 0) => [C(a) * r, Y + y, S(a) * r], face = a => Math.atan2(-C(a), -S(a)), A0 = HP;
    // 庭：上席低矮、三座等高；左右兩桌分別是快方與慢方
    for (let i = -1; i <= 1; i++) { const a = A0 + i * .13; g.box(2.4, .3, 2.2, { at: p(23.4, a, .15), rot: [0, face(a), 0], color: '7a5238' }); g.cyl(.34, .28, .5, 10, { at: p(23.4, a, .5), color: 'e8b070' }); g.box(2, .1, .7, { at: p(21.9, a, 1.05), rot: [0, face(a), 0], color: 'a86a40' }); for (const s of [-1, 1]) g.cyl(.06, .06, 1, 5, { at: [p(21.9, a)[0] + s * .8, Y + .5, p(21.9, a)[2]], color: '6a4632' }); }
    for (const [s, c, e] of [[-1, 'e8a050', 'ffb060'], [1, '5a90b0', '8ad0e8']]) { const a = A0 + s * .62; g.box(2.6, .12, 1, { at: p(19, a, 1), rot: [0, face(a), 0], color: c }); for (const x of [-1, 1]) g.cyl(.07, .07, .95, 5, { at: p(19, a + x * .055, .48), color: '6a4632' }); g.ball(.2, { at: p(19, a + .04, 1.28), color: e, em: 3 }); }
    for (const r of [17.4, 20.2, 23]) for (let i = 0; i < 26; i++) { const a = -2.75 + i / 25 * 2.36; if (Math.abs(a + HP) < .12) continue; g.box(r * .096, .12, .8, { at: p(r, a, .55), rot: [0, face(a), 0], color: i % 2 ? 'b07a48' : 'a06c40' }); if (i % 2) g.cyl(.08, .1, .52, 5, { at: p(r, a, .26), color: '6a4632' }); }
    for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * TAU; g.lathe([[0, 8.4], [.75, 8.2], [.4, 7], [.32, 1], [.6, .2], [.62, 0]].reverse(), 9, { at: p(26, a), color: '9a6040' }); g.ball(.26, { at: p(25.3, a, 5.6), color: LAMP, em: 4, s: 8, t: 6 }); }
    g.box(9.4, .3, .4, { at: p(25, A0, 8.9), rot: [0, 0, 0], color: '7a5238' }); mesh(g, scene, 1);
    // 兩支擺：左邊照上一階的速度走，右邊照下一階
    const pend = c => { const q = new Geo(); q.cyl(.04, .04, 4.6, 5, { at: [0, -2.3, 0], color: 'd8b080' }); q.ball(.5, { at: [0, -4.8, 0], scale: [1, 1, .45], color: c, em: 1.4 }); const m = new THREE.Mesh(q.build(), W.mat()); scene.add(m); return m; };
    const P = [pend('ffb060'), pend('70c0e0')]; P.forEach((m, i) => m.position.set(i ? -3.4 : 3.4, Y + 8.7, 24.9));
    W.systems.push(() => { const t = W.localTime(4) % (TAU * 1000); P[0].rotation.z = .5 * S(t * 2); P[1].rotation.z = .5 * S(t * .5); });
    W.late.push(() => { actor(scene, 0, { p: p(20.6, A0 - .62), ry: face(A0 - .62) + Math.PI, c: 1, pose: 3, ph: .1 }); actor(scene, 6, { p: p(20.6, A0 + .62), ry: face(A0 + .62) + Math.PI, c: 0, pose: 0, ph: .7 }); });
    const sit = (r, a, y, pose = 2) => ({ p: p(r, a, y), face: face(a), pose }); W.posts.push({ n: 4, ppl: [sit(23.4, A0 - .13, .3), sit(23.4, A0, .3), sit(23.4, A0 + .13, .3), sit(17.4, -2.3, .1), sit(17.4, -1.05, .1), sit(20.2, -2, .1), sit(20.2, -.8, .1), sit(23, -1.35, .1)] });
    W.things.push({ id: 'case', verb: '仲裁廳', n: '旁聽一案', p: p(21.9, A0, 2.2), r: 3, far: 34, act: hear }, { id: 'pend', p: p(24.6, A0, 5), r: 3.4, far: 60 });
    W.courtIn = () => ({ p: p(17.5, -HP + .1, 3.2), yaw: Math.PI - .06, pitch: .03 });
  }]);

  // ---- 三、初城：火邊的一頓飯 ----
  const meal = [
    ['「坐。鍋子不大，但十一個人的份量，我們一向煮三十二份。」他把碗推過來。', '初人有三十一個。多出來的一份留給上面隨時可能下來的人。第十一席的習慣，就是從這口鍋開始的，只是傳上去以後，沒有人記得原因。'],
    ['「你從上面來？那裡現在……房子還是用帆布搭的嗎？」你說是。她鬆了一口氣，好像那是昨天的事。', '對她來說，離開緣市才八年。她問的不是歷史，是近況。四千年只有在別人口中才是四千年。'],
    ['坐在對面的人一直沒說話。鐘響了，他停下筷子。過了一下才繼續吃。', '他把女兒留在緣上。這裡每 2.8 秒聽見一次鐘，每一聲就是她的一天。頭一個月他聽著聽著，她就過完了一生。後來他仍然每次都停一下。'],
    ['「很多人下來問我們世界的祕密，」她說，「我們只是先出發的人。祕密應該在你們那邊，你們比我們多活了四千年。」', '這個世界的長者反而是經驗最少的人。他們受尊敬，不是因為知道得多，而是因為他們願意當那個走得最慢的人。']
  ];
  const eat = (i = 0) => { const q = meal[i]; W.tell('初人', `火邊　第 ${i + 1} 段`, i === 0 && W.lettersDone && W.lettersDone() === 8 ? '「送信的人來了。」有人往旁邊挪了一格。「八封都到了。你坐這裡，飯還是熱的。」' : q[0], q[1], () => i < 3 ? eat(i + 1) : W.unsay(), i < 3 ? '再盛一碗' : '放下碗', 'meal'); W.audio.tone([261.6, 329.6, 392, 523.25][i], .05, 2, 'triangle'); return 1; };

  // ---- 四、第十三塊石頭 ----
  const words = { 等: '「等。我們出發那天，這個字的意思是『站著不動』。現在好像變成『願意』了。」', 聽: '「聽。寫法變了，可是你念出來，我還是知道。那就好。」', 回: '「回。」她把這個字看了很久。「我們那時候沒有這個字。那時候沒有人離開過。」', 在: '「在。八年來第一次，有人刻的是現在式。」' };
  let word = null, rise = 0, stone, sign; try { const w = localStorage.getItem('chenzhong.stone'); if (words[w]) { word = w; rise = 1; } } catch (e) { }
  const paint = () => { const c = sign.material.map.image, x = c.getContext('2d'); x.clearRect(0, 0, 256, 256); x.fillStyle = '#ffb060'; x.font = "200px 'LXGW WenKai TC',serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(word, 128, 136); sign.material.map.needsUpdate = true; };
  const carve = () => { if (word) { W.tell('第十三塊石頭', `刻著「${word}」`, words[word], '前十二塊記的是出發時的語言。你刻的是今天的字，讓以後下來的人能比較，中間變了多少。', null, null, 'stone13'); return 1; }
    W.choose('初人', '石圈　第 13 塊', '「石頭磨好了，繩子也綁了，就差一個字和一個人。前十二塊刻的是我們出發時的話。這一塊，想請你刻一個現在的字。」', Object.keys(words).map(k => [k, () => { word = k; try { localStorage.setItem('chenzhong.stone', k); } catch (e) { } paint(); W.tell('初人', '拉繩！', words[k], '立一塊石頭要八個月，你只推了最後一下。但在這裡，「最後一下」和「第一下」一樣重要，因為中間的人都會換。', null, null, 'stone13'); [130.8, 164.8, 196, 261.6].forEach((f, i) => W.audio.tone(f, .1, 2.6, 'triangle', i * .7)); }]), '石頭只立到第十二塊。讓訪客推第十三塊，是這個世界裡你唯一能永久改變的東西。下次再來，它還會站在那裡。', 'stone13'); return 1; };
  W.builders.push(['在初城生火', scene => {
    const isl = W.islandP; let a0 = 0, bs = 1e9, r0 = 74; for (let i = 0; i < 48; i++) for (const r of [70, 76, 82]) { const a = i / 48 * TAU, q = isl(r, a), v = Math.max(...[0, 1, 2, 3, 4, 5, 6, 7].map(k => Math.abs(W.H(q[0] + 3.4 * C(k * .785), q[2] + 3.4 * S(k * .785)) - q[1]))), d = Math.min(...W.solids.map(s => Math.hypot(s.x - q[0], s.z - q[2]) - s.r)), c = v + (d < 7 ? 9 : 0); if (c < bs) { bs = c; a0 = a; r0 = r; } } const f = isl(r0, a0), g = new Geo(), n = 6; W.fireP = f; f[1] = W.H(f[0], f[2]);
    for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; g.ball(.3, { at: [f[0] + C(a) * 1.15, f[1] + .1, f[2] + S(a) * 1.15], scale: [1, .7, .8], color: i % 2 ? 'c8c4b8' : 'a8a498', s: 7, t: 5 }); } for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.tube([[f[0] + C(a) * .8, f[1] + .08, f[2] + S(a) * .8], [f[0], f[1] + .55, f[2]]], .09, 5, { n: 2, color: '4a3428' }); g.cone(.24, .9 + .3 * (i % 3), 6, { at: [f[0] + C(a + .4) * .3, f[1] + .5, f[2] + S(a + .4) * .3], color: i % 2 ? 'ff8a30' : 'ffc060', em: 4 }); }
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; g.tube([[f[0] + C(a) * 1.5, f[1], f[2] + S(a) * 1.5], [f[0], f[1] + 2.7, f[2]]], .05, 5, { n: 2, color: '6a5040' }); } g.lathe([[0, 0], [.42, .06], [.55, .4], [.5, .62], [.46, .62], [0, .3]].reverse(), 14, { at: [f[0], f[1] + 1.25, f[2]], color: '4a4448' }); g.cyl(.45, .45, .03, 12, { at: [f[0], f[1] + 1.8, f[2]], color: 'e8c878' });
    const ppl = []; for (let i = 0; i < n; i++) { const a = a0 + Math.PI + i / n * TAU, x = f[0] + C(a) * 3, z = f[2] + S(a) * 3, y = W.H(x, z); g.box(1.3, .34, .5, { at: [x, y + .2, z], rot: [0, Math.atan2(-C(a), -S(a)), 0], color: '9a7a58' }); g.lathe([[0, 0], [.14, .03], [.2, .14], [.17, .14], [0, .05]].reverse(), 10, { at: [x - C(a) * .8, y + .02, z - S(a) * .8], color: i ? 'f0e6d8' : LAMP, em: i ? 0 : .6 }); if (i) ppl.push({ p: [x, y + .05, z], face: Math.atan2(-C(a), -S(a)), pose: i === 3 ? 2 : [2, 2, 2, 2, 2][i % 5] }); }
    mesh(g, scene); W.lamps.push([f[0], f[1] + 1.4, f[2], 1, .5, .2, 160]); W.posts.push({ n: 9, ppl }); W.things.push({ id: 'meal', verb: '火邊', n: '坐下來吃飯', p: [f[0], f[1] + 1.4, f[2]], r: 1.6, far: 20, act: () => eat(0) });
    // 第 13 塊：先躺著，刻了字就慢慢立起來
    const a = 8 / 32 * TAU, q = isl(60, a); stone = new THREE.Group(); stone.position.set(q[0], W.H(q[0], q[2]) - .2, q[2]); stone.rotation.y = -a - HP; const b = new Geo(); b.box(1.6, 5, 1.1, { at: [0, 2.3, 0], color: 'f4f2ea' }); const lay = new THREE.Mesh(b.build(), W.mat()), hold = new THREE.Group(); hold.add(lay); stone.add(hold); scene.add(stone);
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; sign = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, side: THREE.DoubleSide })); sign.position.set(0, 3.5, .57); hold.add(sign); const s2 = sign.clone(); s2.position.z = -.57; s2.rotation.y = Math.PI; hold.add(s2); if (word) paint();
    const k = new Geo(); for (const x of [-1.2, 1.2]) k.tube([[x, 0, -.6], [x * .4, 5.4, -1.6]], .09, 5, { n: 2, color: '8a6a4a' }); for (let i = 0; i < 5; i++) k.cyl(.16, .16, 2.4, 8, { at: [0, .16, 1.2 + i * .9], rot: [0, 0, HP], color: '9a7a58' }); k.tube([[0, 5.3, -1.6], [0, 1.4, 4.6]], .04, 4, { n: 2, color: 'd8c090' }); k.tube([[0, 5.3, -1.6], [0, .4, -7]], .04, 4, { n: 2, color: 'd8c090' }); const rig = new THREE.Mesh(k.build(), W.mat()); stone.add(rig);
    W.systems.push((ld, tau, L, dt) => { if (word && rise < 1) rise = Math.min(1, rise + dt / 5); const e = rise * rise * (3 - 2 * rise); hold.rotation.x = (1 - e) * 1.46; hold.position.y = (1 - e) * .85; rig.visible = rise < 1; const near = L > 8.4; stone.visible = near; });
    W.things.push({ id: 'stone13', verb: '石圈', n: () => word ? `第 13 塊：「${word}」` : '替第 13 塊石頭刻一個字', p: () => [stone.position.x, stone.position.y + (rise > .5 ? 2.6 : 1), stone.position.z], r: 1.8, far: 24, act: carve });
  }]);

  W.C('ride', 'craft', '搭索籠', { from: ['cage', 'a-crime', 'sink'], what: '你可以搭上任何一座索籠，從緣坐到靜海。全程四分鐘，和籠裡的人一起聽鐘越敲越快。', why: ['點階尺能一下子到，但那樣只看得到結果。索籠讓你待在一個速度不變的小空間裡，親眼看外面的時間變快。', '籠子的速度一直是每秒九公尺。你從頭到尾感覺不到變慢，這正是重點：慢的人永遠不覺得自己慢。', '四分鐘內緣上會過約十二天，左下角的兩個時鐘不是設定好的數字，是一路累加出來的。', '籠裡有三個人：一個以此為業，一個為了家人，一個為了工作。這是跨階的三種理由。', '隨時可以按「下籠」。能不能離開，不該由別人決定。'], fact: '4 分鐘 × 每秒 9 公尺 ≈ 2160 公尺，約等於九階的高度。', rej: '本來想做成過場動畫。但過場會剝奪你轉頭的自由，也讓「四分鐘」變成一句台詞。' });
  W.C('case', 'soc', '旁聽一案', { from: ['court', 'l-age', 'l-debt', 'l-sleep'], what: '仲裁廳開放任何人旁聽。你可以說出意見，再聽真正的判決。', why: ['法律條文很難記，兩個人吵架卻很好懂。三個案子各測試一條規則：誰替等待付錢、哪一種年齡才算數、時間該花在哪裡。', '你的意見不計分，也沒有正確答案。每個選擇都會讓某個人失望，因為真正的案子就是這樣。', '判決常常不在選項裡。仲裁人的本事是找出大家還沒看見的那條路，而不是在兩邊之間選一個。'], fact: '', rej: '沒有讓你當法官。一個剛下來的訪客握有判決權，才是最不合理的設計。' });
  W.C('pend', 'craft', '兩支擺', { from: ['court', 'sink'], what: '仲裁席後方掛著一快一慢兩支擺。黃色的比本地快一倍，藍色的慢一倍。', why: ['它們分別照著第 3 階和第 5 階的時間擺動，提醒仲裁人：庭上的兩個人不在同一個速度裡。', '三位仲裁人坐在兩支擺中間，正好是本地時間。中立在這裡不是一種態度，是一個高度。', '它不報時。廳裡仍然沒有時鐘，只有響數。'], fact: '', rej: '' });
  W.C('meal', 'folk', '火邊的一頓飯', { from: ['folk9', 'tent', 'h-green'], what: '初城的火堆旁有六個位子，總有一個空著，碗是熱的。', why: ['走到世界的最底，通常會期待寶藏或最終答案。這裡給你的是一頓飯。', '你一路看到的規矩，在這裡都還沒變成規矩，只是幾個人的習慣。多煮一份飯，四千年後成了「第十一席」。', '他們問你近況，而不是告訴你真理。因為對他們來說，你才是從未來來的人。'], fact: '', rej: '沒有設計最終頭目或隱藏寶物。這個世界的盡頭應該讓人想坐下來。' });
  W.C('stone13', 'soc', '第十三塊石頭', { from: ['ston', 'folk9', 'l-lang'], what: '初人請你在第十三塊石頭上刻一個字，然後一起把它立起來。', why: ['這是你唯一能永久改變的東西。其他地方你只是訪客，這裡你留下了痕跡，下次再來它還站著。', '選在最深處，因為這裡的改變維持得最久：緣上的房子二十八年就拆，這塊石頭要過五百一十二年，才老一歲。', '只給一個字，因為一個字才需要想。', '前十二塊刻的是出發時的話，你刻的是今天的話，合起來就是一把量「語言變了多少」的尺。'], fact: '', rej: '' });
}
