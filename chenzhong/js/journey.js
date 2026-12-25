// 沉鐘｜一只風箏的旅程：十階十個人接力，而緣上的朵芮會照緣的時鐘長大、變老
{
  const W = window.W, C = Math.cos, S = Math.sin; W.builders = W.builders || []; const KEY = 'chenzhong.kite';
  let st = { step: 0, y0: null, seen: 0 }; try { const q = JSON.parse(localStorage.getItem(KEY)); if (q && q.step >= 0 && q.step <= 11) st = q; } catch (e) { }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { } };
  // 朵芮的年紀：第一次見面是九歲，之後每過一個緣年長一歲
  const age = () => { const y = W.rimYear(); if (st.y0 == null) return 9; if (y < st.y0) { st.y0 = y - (st.last || 0); save(); } const d = y - st.y0; if (d - (st.last || 0) > .2) { st.last = d; save(); } return 9 + d; };
  const LIFE = 78, gone = () => age() >= LIFE;
  const P = [
    { n: 0, name: '朵芮' },
    { n: 1, name: '芮梭', add: '一根弦', say: '「她用麻繩？難怪會抖。」芮梭把繩子換成一根很細的弦，撥了一下。「放得太高，它自己會唱歌，她就知道該收線了。」', why: '晝人靠聲音判斷距離。線繃得越緊音越高，看不清楚風箏時，聽就夠了。', idle: '「弦鬆了可以再調，耳朵鬆了就麻煩了。」' },
    { n: 2, name: '嵐米', add: '一束稻穗', say: '「太輕了，會打轉。」嵐米紮了一小束稻穗當尾巴。「餓的時候也可以吃。我是說真的。」', why: '尾巴要有重量，風箏才不會翻。選稻穗，是因為田人送人東西，一定送能吃的。', idle: '「第十一排今天有鳥，你走路輕一點。」' },
    { n: 3, name: '法蜜', add: '一個洞', say: '法蜜把它舉到光下，拿起剪刀，在正中央剪了一個圓洞。「你別這個表情。有洞，風才過得去，才飛得穩。」', why: '布面開洞能讓氣流通過，減少晃動，真的風箏也這樣做。紡人的規矩「留洞」不只是法律，也是手藝。', idle: '「學徒問我洞要多大。我說，大到你會心疼。」' },
    { n: 4, name: '蜜朵', add: '一個紅結', say: '蜜朵繫上一個紅色的結。「籠夫看到這個，就知道是有人在等的東西，會讓你先走。」他想了想。「不過你好像不用搭籠子。那就當作好看。」', why: '青綠的霧裡紅色最顯眼。索人用紅結標記「有人在等」的貨物，它們優先上籠，不看價錢。', idle: '「三種年齡裡我最喜歡沉歲。它是我替別人跑腿跑出來的。」' },
    { n: 5, name: '汐嵐', add: '一層傘油', say: '汐嵐沒有說話，用兩根手指沾了傘木的油，慢慢把整面布抹過一遍，然後指指下面，又指指自己的心口。', why: '沒有上油，紙做的風箏過不了第 5 階的雨。她的手勢意思是：「下面有我的人。」傘人在雨裡不說話，所以手勢比話多。', idle: '汐嵐指指天上，再把手掌翻過來：雨，還有兩響。' },
    { n: 6, name: '梭法', add: '一小撮塵', say: '梭法先把沾上的塵刷乾淨，再從罐子裡捏了一小撮，封進尾巴的紙袋。「這是緣市去年的塵。她掃地掃出來的，也說不定。」', why: '掃塵人相信東西要回到它該去的地方。初人八年沒有聞過家鄉的味道，這一撮就是。', idle: '「你站的地方我剛掃過。沒關係，站吧，本來就會再髒。」' },
    { n: 7, name: '米汐', add: '一塊候牌', say: '米汐掛上一塊小木牌，上面只有一個字：「等。」她說：「我們替每一位沉睡的人寫這塊牌子。它不是催人醒，是告訴他，外面有人。」', why: '候牌記的是「等什麼」，不是「等多久」。在時間不一樣的地方，只有前一種約定守得住。', idle: '「今天又暗了一扇窗。有人回家了。」' },
    { n: 8, name: '芮汐', add: '一盞小燈', say: '「落到這裡的燈，都是送別人的。」芮汐挑了最小的一盞，綁在尾巴末端。「這一盞沒有名字，是我自己做的。讓它送一個還活著的人，一次就好。」', why: '拾燈人一輩子都在接告別的燈。她想知道，燈如果不是為了告別，會是什麼樣子。', idle: '「名字念三遍，就不會忘。第三遍通常是哭著念的。」' },
    { n: 9, name: '朵汐' }
  ];
  const give = '「這只最小，也沒有寫版次，因為我只做一只。」她把風箏塞進你手裡。「我家每個人都會這個結，奶奶說是最早的奶奶教的。最早的奶奶有個爸爸，下去以後就沒有回來。你去問問他，結有沒有綁錯？」';
  const last = '他接過去，翻到背面，看見那個結，就沒有再動。鐘響了兩聲。「……沒有綁錯，」他說，「這是我教她的。我走的那天早上教的。她那時候老是綁反。」';
  const lastWhy = '初人裡有一位把女兒留在緣上。對他是八年前的早晨，對她的後代是四千年、一百四十多代。名字會變、話會變、臉會變，只有手上的動作原封不動傳了下來，因為教打結的時候，兩個人必須待在同一個時刻。';
  const home = a => a < 14 ? ['「你回來了！」她還是那麼高。「他說沒有綁錯？真的？」她馬上把自己鞋帶上的結拆開，又綁了一次，綁給你看。', '你走得夠快，她還是孩子。這是最幸運的一種結局，也是搭索籠的人每次都在賭的事。']
    : a < 35 ? [`她長大了，手上都是工坊的繭。她認出你的那一刻，用手比了一個小孩的高度。「我那時候才這麼高。你一點都沒變。」你把話帶到。她笑著笑著，坐到地上去了。`, `對你只是一趟來回，對她是 ${Math.round(a - 9)} 年。緣人不怪下潛的人，他們只是把要說的話練習很多次。`]
    : a < LIFE ? [`工坊門口坐著一位老人，旁邊有個孩子在綁結，綁反了。她沒有抬頭：「我聽腳步聲就知道是你。這裡沒有人走得這麼慢。」你把話帶到。她拉過孩子的手：「看好。沒有錯，再綁一次。」`, `你離開了 ${Math.round(a - 9)} 年。她把一輩子都過完了大半，等的不是你，是那句「沒有綁錯」。她等到了。`]
    : ['來應門的是個九歲的女孩，和當年一樣高。「你是帶風箏的人嗎？奶奶說你一定會來，叫我不可以說你遲到。」你把話帶到。她低頭看自己的鞋帶，上面是同一個結。', `你離開了 ${Math.round(a - 9)} 年，朵芮已經不在了。她的燈落在第 8 階，你可以去看它。話還是送到了：在這個世界，送話的對象常常不是一個人，而是一條一直有人接手的線。`];
  const A = []; let mark, flyer; const pos = i => A[i];
  const go = i => { const q = A[i], D = 5.5; W.unsay(); const x = q.p[0] + S(q.ry) * D, z = q.p[2] + C(q.ry) * D; W.travel({ p: [x, Math.max(i === 4 ? q.p[1] : W.H(x, z), W.SEA) + 2.1, z], yaw: Math.atan2(x - q.p[0], z - q.p[2]), pitch: -.06 }); };
  const chime = k => [0, 4, 7, 12].slice(0, k).forEach((s, i) => W.audio.tone(392 * Math.pow(2, s / 12), .06, 1.8, 'triangle', i * .16));
  const tail = () => st.step < 2 ? '風箏還光著尾巴' : `尾巴上有：${P.slice(1, Math.min(st.step, 9)).map(q => q.add).join('、')}`;
  const act = i => {
    const q = P[i], F = W.folk[q.n].n, a = age();
    if (i === 0) {
      const who = gone() ? '朵芮的孫女' : '朵芮', ag = gone() ? '9 歲' : `${Math.floor(a)} 歲`;
      if (st.step === 0) { st.step = 1; st.y0 = W.rimYear(); st.last = 0; save(); chime(2); W.tell('朵芮', '緣人　9 歲', give, '這是一個跨過全部十階的託付。你在下面待多久，她就會在這裡長大多少；她的年紀照緣的時鐘計算，不是劇本。', () => go(1), '帶我去第 1 階', 'journey'); }
      else if (st.step === 10) { const h = home(a); st.step = 11; st.end = Math.round(a); save(); chime(4); W.tell(who, `緣人　${ag}`, h[0], h[1], gone() ? () => { W.unsay(); const l = lampP; W.travel({ p: [l[0] + 4.5, l[1] + 2.6, l[2] + 4.5], yaw: Math.PI / 4, pitch: -.22 }); } : null, '去看她的燈', 'journey'); }
      else if (st.step === 11) W.tell(who, `緣人　${ag}`, gone() ? '「我也會綁了。你看。」' : a < 14 ? '「我在做第二只。這只要給你。你什麼時候會老？我想算一下尺寸。」' : a < 35 ? '「工坊的人問我為什麼不標版次。我說，有些東西不會有第二版。」' : '「你下次來，我大概不在了。沒關係，你認得這個結。」', '你每次下潛再回來，她都會更老一點。你可以在深處靜坐一會兒，再上來看她。', null, null, 'journey');
      else W.tell(who, `緣人　${ag}`, gone() ? '「奶奶的風箏還在你那裡嗎？她說不急。她說你那邊比較慢。」' : a < 14 ? '「你還沒去嗎？沒關係，慢慢來，我有很多時間。」她想了一下。「好像也沒有很多。」' : `「它還在路上，對吧。」她說。「我 ${Math.floor(a)} 歲了，已經不急了。」`, '她在這裡一天一天地過。你在第 9 階待一天，她就過了一年。', () => go(Math.min(st.step, 9)), `帶我去第 ${Math.min(st.step, 9)} 階`, 'journey');
      return 1;
    }
    if (i === 9) {
      if (st.step === 9) { st.step = 10; save(); chime(4); flyer.visible = true; W.tell('朵汐', '初人　沉歲 4,088 年', last, lastWhy, () => W.tell('朵汐', '他把風箏放了起來', '靜海沒有風。他等鐘響，鐘聲推開空氣的那一下，風箏正好浮起來一點。落下去，再等下一響。「跟她說，」他沒有回頭，「我今天早上才出門。」', '鐘的壓力波是這裡唯一的風。所以這只風箏只在緣上又過了一天的那一刻才飛得起來。', () => go(0), '回緣上告訴她', 'journey'), '然後呢', 'journey'); }
      else W.tell('朵汐', '初人　沉歲 4,088 年', st.step > 9 ? '「飛得不高，」他說，「可是每一天都有飛。」' : '他在火邊聽鐘。每響一聲，他的手指就在膝蓋上打一個看不見的結。', st.step > 9 ? '每 2.8 秒一次，每一次都是她的一天。' : '他在數日子。數的不是自己的，是上面的。', st.step > 9 ? null : null, null, 'journey');
      return 1;
    }
    if (st.step === i) { st.step = i + 1; save(); chime(3); W.tell(q.name, `${F}　加上了${q.add}`, q.say, q.why, () => go(i + 1), `帶我去第 ${i + 1} 階`, 'journey'); }
    else W.tell(q.name, st.step > i && st.step > 0 ? tail() : F, st.step > i ? q.idle : st.step === 0 ? `${q.idle}　接著看了看你的手。「你要是見到緣市的朵芮，替我問聲好。她做的風箏很小，可是飛得很直。」` : q.idle, st.step > i ? q.why : '每一階都有一個人在等同一只風箏。從第 0 階的朵芮開始，一階一階往下帶。', st.step > 0 && st.step < i ? () => go(st.step) : st.step > i && st.step < 10 ? () => go(st.step) : null, `帶我去第 ${Math.min(st.step, 9)} 階`, 'journey');
    return 1;
  };
  let lampP = [0, 0, 0]; W.journey = { st, age, go, act };
  W.builders.push(['託付一只風箏', scene => {
    const K = (g, m = 1) => { const f = (pts, c, e) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat().map(v => v * m), 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); q.setIndex([0, 1, 2]); g.add(q, { color: c, em: e }); }; f([[0, 1, 0], [-.7, .25, 0], [0, .25, .05]], 'fff0d8', .5); f([[0, 1, 0], [0, .25, .05], [.7, .25, 0]], 'ffc070', .5); f([[0, -.9, 0], [0, .25, .05], [-.7, .25, 0]], 'ffb060', .6); f([[0, -.9, 0], [.7, .25, 0], [0, .25, .05]], 'fff0d8', .5); g.tube([[0, -.9 * m, 0], [.2 * m, -1.6 * m, 0], [-.15 * m, -2.3 * m, 0], [.1 * m, -3 * m, 0]], .025 * m, 4, { n: 12, color: 'ffe0b0', em: .5 }); for (let i = 0; i < 4; i++) g.box(.3 * m, .12 * m, .02, { at: [(i % 2 ? .12 : -.08) * m, (-1.3 - i * .45) * m, 0], rot: [0, 0, i], color: ['e0503a', '70c0e0', 'e8c060', 'ffffff'][i], em: .5 }); };
    W.halls.forEach(h => { const i = h.n, p = h.w3([5.4, 0, 14.2]); p[1] = W.H(p[0], p[2]) - .04; A[i] = { p, ry: h.ry }; });
    { const a = -Math.PI / 2 + .3, r = 32; A[4] = { p: [C(a) * r, W.HANG + 26, S(a) * r], ry: Math.atan2(C(a), S(a)) }; } { const f = W.fireP, x = f[0] * 1.09, z = f[2] * 1.09, k = Math.hypot(f[0], f[2]); A[9] = { p: [x, W.H(x, z) - .02, z], ry: Math.atan2(f[0] / k, f[2] / k) }; }
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), V = (a, b, c) => new THREE.Vector3(a, b, c); let dor; const ims = [];
    W.late.push(() => { P.forEach((q, i) => { ims[i] = W.actor(scene, q.n, { p: A[i].p, ry: A[i].ry, c: i % 3, pose: i === 9 ? 3 : i === 5 ? 1 : 0, ph: .13 * i + .05 }); }); dor = ims[0]; });
    P.forEach((q, i) => { const p = A[i].p; W.things.push({ id: 'journey', verb: '交談', n: () => (i === 0 && gone() ? '朵芮的孫女' : q.name) + (st.step === i || i === 0 && st.step === 10 ? '（在等你）' : ''), p: () => [p[0], p[1] + (i === 0 ? 1.1 : 1.6), p[2]], r: 1.4, far: 40, act: () => act(i) }); W.solids.push({ x: p[0], z: p[2], r: .4, y: p[1] }); });
    W.things.push({ id: 'journey', p: [A[0].p[0], A[0].p[1] + 1.2, A[0].p[2]], r: .4, far: .1 });
    // 下一位要找的人頭上，飄著一只小風箏的影子
    const g = new W.Geo(); K(g, .42); mark = new THREE.Mesh(g.build(), W.mat({ side: THREE.DoubleSide })); scene.add(mark);
    const g2 = new W.Geo(); K(g2, 1.1); flyer = new THREE.Mesh(g2.build(), W.mat({ side: THREE.DoubleSide })); scene.add(flyer); flyer.visible = st.step >= 10; const fp = A[9].p, lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3)); const line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0xb09878 })); line.frustumCulled = false; scene.add(line);
    // 朵芮的燈：她過世後，落在名錄堂外
    lampP = W.halls.find(h => h.n === 8).w3([-7, 0, 17]); lampP[1] = W.H(lampP[0], lampP[2]); const lamp = new THREE.Mesh(W.houses.grave, W.mat({ side: THREE.DoubleSide })); lamp.position.set(...lampP); lamp.scale.setScalar(1.3); scene.add(lamp); W.things.push({ id: 'journey', verb: '落燈', n: '朵芮', p: () => gone() && st.step > 0 ? [lampP[0], lampP[1] + 1, lampP[2]] : null, r: 1, far: 30, act: () => (W.tell('一盞落燈', '名條：朵芮', '芮汐替她寫的那句好話是：「她只做了一只，而它到了。」', '每人只記一句好話。你認識她，所以你知道這一句是對的。', null, null, 'journey'), 1) });
    let h = 0, shown = -1; W.systems.push((ld, tau, L, dt) => {
      const i = st.step === 10 ? 0 : st.step > 10 ? -1 : st.step, t = performance.now() / 1000; mark.visible = i >= 0 && Math.abs(L - i) < 1.2; if (mark.visible) { const p = A[i].p; mark.position.set(p[0], p[1] + (i === 0 && !gone() && age() < 16 ? 2.5 : 3.5) + .12 * S(t * 1.6), p[2]); mark.rotation.y = A[i].ry + .5 * S(t * .7); }
      const a = gone() ? 9 : age(), s = a < 20 ? W.lerp(.62, 1.04, W.ss(8, 20, a)) : 1.04 - .1 * W.ss(50, 78, a), key = Math.round(s * 200); if (dor && key !== shown) { shown = key; dor.setMatrixAt(0, M.compose(V(...A[0].p), Q.setFromAxisAngle(Y, A[0].ry), V(s, s, s))); dor.instanceMatrix.needsUpdate = true; }
      ims.forEach((m, k) => { m.visible = Math.abs(L - k) < 1.3 && W.time.warp < 90; }); lamp.visible = gone() && st.step > 0;
      const u = (performance.now() - (W.bellAt || -1e9)) / 1000, up = Math.exp(-u * .5) * W.ss(0, .5, u); h += ((L > 8.2 ? .25 + up : .3) - h) * Math.min(1, dt * 1.5); line.visible = flyer.visible = st.step >= 10 && L > 8; if (flyer.visible) { flyer.position.set(fp[0] + S(A[9].ry) * -3, fp[1] + 4.6 + h * 5, fp[2] + C(A[9].ry) * -3); flyer.rotation.set(-.35, A[9].ry + .25 * S(t * .6), .12 * S(t * 1.1)); const q = lg.attributes.position; q.setXYZ(0, fp[0], fp[1] + 1.2, fp[2]); q.setXYZ(1, flyer.position.x, flyer.position.y, flyer.position.z); q.needsUpdate = true; }
    });
  }]);
  W.C('journey', 'folk', '一只風箏的旅程', { from: ['l-age', 'l-family', 'kites', 'meal'], what: '緣市的朵芮託你帶一只風箏到最底下。每一階有一個人替它加上一樣東西，而她會照緣的時間長大。', why: ['規則講得再清楚，都不如認識一個人，然後發現自己回來時她已經老了。所以我讓你有一個會想回去看的人。', '她的年紀沒有寫死：從你們見面那一刻起，緣上每過一年她就長一歲。你走得快，她還是孩子；你在深處多坐一會兒，她可能已經是老人，或者只留下一盞燈。四種結局都算完成，沒有哪一種是失敗。', '每一階加上的東西，剛好是那一階的人最懂的事：聲音、重量、留洞、紅結、防水、塵、等待、燈。', '選「打結」當作四千年不變的東西，因為手藝只能面對面教。它是少數一定要兩個人在同一時刻才能傳下去的事。'], fact: '4096 年約是一百四十六代（每代 28 年）。手勢和手藝的流傳，有時確實比文字更久。', rej: '原本想讓朵芮永遠停在九歲等你。那樣很溫馨，但等於宣布這個世界的規則是假的。' });
}
