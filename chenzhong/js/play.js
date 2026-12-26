// 沉鐘｜互動：投燈、敲鐘、平崖、導覽、歸來
{
  const W = window.W, C = Math.cos, S = Math.sin, TAU = Math.PI * 2, $ = id => document.getElementById(id); W.builders = W.builders || [];

  // ---- 平崖：時間坡度被抽乾的地方 ----
  W.FLAT = { a: 5.74, w: .17, y0: -590, y1: -1040, L: 3.4 };
  W.flatMask = (x, y, z) => { const F = W.FLAT, r = Math.hypot(x, z); let d = Math.atan2(z, x) - F.a; d = Math.abs(Math.atan2(S(d), C(d))); return (1 - W.ss(F.w * .72, F.w, d)) * W.ss(F.y0 + 45, F.y0 - 15, y) * W.ss(F.y1 - 45, F.y1 + 15, y) * W.ss(620, 760, r); };
  W.builders.push(['留下平崖的疤', scene => {
    const g = new W.Geo(), R = W.rng(1212), F = W.FLAT, gray = '8a8784', dark = '4a4644', at = (n, a, f) => W.floorPoint(n, a, f), T = p => new THREE.Matrix4().makeRotationY(Math.PI / 2 - Math.atan2(p[2], p[0]) + Math.PI).setPosition(p[0], p[1], p[2]);
    const p = at(3, F.a, .42), m = T(p); // 平時機的殘骸：一座橫倒的巨環
    g.torus(26, 3.2, 8, 40, { m, at: [0, 8, 0], rot: [.42, .2, 0], arc: 4.4, color: gray }); g.torus(17, 1.6, 7, 34, { m, at: [2, 6, 3], rot: [1.2, .5, .2], arc: 3.6, color: dark }); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, l = 5 + R() * 14; g.box(1.4 + R() * 2, l, 1.2 + R(), { m, at: [C(a) * (30 + R() * 14), l * .3, S(a) * (14 + R() * 12)], rot: [R() - .5, R() * 3, R() * 1.2 - .6], color: R() < .5 ? gray : dark }); } g.ball(5, { m, at: [0, 3, 0], scale: [1, .5, 1], color: dark });
    for (let i = 0; i < 64; i++) { const n = i % 2 ? 3 : 4, a = F.a + (R() - .5) * F.w * 1.6, q = at(n, a, .08 + R() * .85), h = 4 + R() * 9; if (Math.hypot(q[0] - p[0], q[2] - p[2]) < 34) continue; g.tube([[q[0], q[1] - 1, q[2]], [q[0] + R() - .5, q[1] + h * .6, q[2] + R() - .5], [q[0] + R() * 4 - 2, q[1] + h, q[2] + R() * 4 - 2]], f => .4 - .32 * f, 5, { color: 'b0aca8', n: 6 }); for (let k = 0; k < 3; k++) { const y = h * (.5 + k * .15), b = R() * TAU; g.tube([[q[0], q[1] + y, q[2]], [q[0] + C(b) * 2.4, q[1] + y + 1.4, q[2] + S(b) * 2.4]], .09, 4, { color: 'b0aca8', n: 2 }); } }
    const M = new THREE.Mesh(g.build(), W.mat()); M.matrixAutoUpdate = false; scene.add(M); W.things.push({ id: 'flat', p: [p[0], p[1] + 10, p[2]], r: 28, far: 700 });
  }]);
  W.C('flat', 'land', '平崖', { from: ['field', 'l-flat'], what: '第 3 階與第 4 階之間的一段灰色崖壁。這裡的顏色不隨高度改變，時間也不變。', why: ['鐘曆 1124 年，平時派在這裡啟動「平時機」，抽走這一小段的時間坡度，想證明大家可以同時老去。實驗成功了，坡度也沒有再回來。', '別處的崖因為八度偏移而像彩虹，只有這裡是一片灰。走進去時，請看左下角：無論升降，時間比例都停在同一個數字。', '沒有坡度，光塵就沒有立足之地；沒有光塵，樹就枯了。', '我需要一個能親眼看見的反例。規則被拿掉的地方，才讓你明白規則給了什麼。'], fact: '', rej: '' });

  // ---- 投燈 ----
  const L = []; const V = 7; let im, glow;
  W.builders.push(['點好你的燈', scene => {
    im = W.instances(W.houses.grave, W.mat({ side: THREE.DoubleSide }), Array.from({ length: 12 }, () => ({ p: [0, -9999, 0], s: 1.6 })), { nocull: true }); scene.add(im);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(36), 3)); g.setAttribute('c', new THREE.BufferAttribute(new Float32Array(36), 3));
    glow = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { h: { value: 600 } }, vertexShader: 'attribute vec3 c; varying vec3 v; uniform float h; void main(){ v=c; vec4 m=viewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*(m+vec4(0.0,0.0,min(1.5,-m.z*.3),0.0)); gl_PointSize=clamp(h*4.0/-m.z,14.0,h*.22); }', fragmentShader: 'varying vec3 v; void main(){ float d=length(gl_PointCoord-.5)*2.0; float a=max(1.0-d,0.0); gl_FragColor=vec4(v*(a*a*.55+smoothstep(.22,.1,d)*3.0),1.0); }' })); glow.frustumCulled = false; glow.renderOrder = 40; scene.add(glow);
  }]);
  W.drop = () => { if (W.deep) return; const f = new THREE.Vector3(0, 0, -1).applyQuaternion(W.cam.quaternion), p = W.cam.position; const q = { x: p.x + f.x * 3, y: p.y - .6, z: p.z + f.z * 3, vx: f.x * 9, vz: f.z * 9, L0: W.levelOf(p.y), last: 9 }; L.push(q); if (L.length > 12) L.shift(); W.lastLamp = q; $('watch').hidden = false; W.toast('燈落下去了。留在原地看它變色，或按「跟著燈」一起下潛。', 7); W.audio.tone(523.25, .08, 3, 'triangle'); W.audio.tone(784, .05, 3, 'triangle', .2); };
  const M = new THREE.Matrix4(); let follow = null;
  W.follow = () => { const q = W.lastLamp; if (!q) return; follow = follow ? null : q; $('watch').textContent = follow ? '停止跟隨' : '跟著燈'; if (follow) W.setWalk(false); };
  W.systems.push((ld, tau, Lp, dt) => {
    if (!im) return; const dtau = ld * Math.pow(2, Lp), P = glow.geometry.attributes.position, K = glow.geometry.attributes.c;
    for (let i = 0; i < 12; i++) { const q = L[i]; if (!q) { P.setXYZ(i, 0, -99999, 0); continue; } if (!q.down) { let rem = Math.min(dtau * Math.pow(2, -W.levelOf(q.y)), 400); const dl = rem; q.vx *= Math.exp(-dl * .5); q.vz *= Math.exp(-dl * .5); q.x += q.vx * Math.min(dl, 1); q.z += q.vz * Math.min(dl, 1); const r = Math.hypot(q.x, q.z), h = Math.max(W.H(q.x, q.z), W.SEA - .2); q.y -= V * dl; const inn = W.edge(W.clamp(Math.floor(-q.y / 240) + 1, 0, 8), Math.atan2(q.z, q.x)); if (q.y < h) { q.y = h; q.down = 1; if (q === W.lastLamp) W.toast(`燈在第 ${W.clamp(Math.round(-q.y / 240), 0, 9)} 階落地了。它還亮著。`, 6); if (follow === q) W.follow(); } }
      im.setMatrixAt(i, M.makeScale(1.6, 1.6, 1.6).setPosition(q.x, q.y, q.z)); const d = Lp - W.levelOf(q.y), I = x => x < 0 ? .9 : x < .45 ? 1 : Math.exp(-(x - .45) * 4.6), gn = d < 0 ? 1.7 : 1, c = [I(-d) * gn, I(.2 - d) * .82 * gn, I(.45 - d) * .62 * gn]; const D = Math.hypot(q.x - W.cam.position.x, q.y - W.cam.position.y, q.z - W.cam.position.z), at = Math.exp(-D * .0006); P.setXYZ(i, q.x, q.y + 1, q.z); K.setXYZ(i, c[0] * at * 1.6, c[1] * at * 1.6, c[2] * at * 1.6);
      if (q === W.lastLamp && !q.down && !follow) { const s = d < -1.75 ? 3 : d < -.85 ? 2 : d < -.3 ? 1 : 0; if (s !== q.last) { if (s === 1) W.toast('它開始偏紅了。', 4); if (s === 2) W.toast('只剩暗紅。它已經離開你一個八度。', 5); if (s === 3) W.toast('看不見了。緣人說：他走出了我聽得見的八度。', 7); q.last = s; } } }
    P.needsUpdate = K.needsUpdate = true; im.instanceMatrix.needsUpdate = true; glow.material.uniforms.h.value = W.post.rt.height;
    if (follow && !W.tripping()) { const q = follow, me = W.me.p, a = Math.atan2(q.z, q.x), r = Math.hypot(q.x, q.z) - 9, k = 1 - Math.exp(-dt * 2.5); me.x += (C(a) * r - me.x) * k; me.y += (q.y + 2.2 - me.y) * k; me.z += (S(a) * r - me.z) * k; const wy = Math.atan2(-(q.x - me.x), -(q.z - me.z)); let dy = wy - W.me.yaw; W.me.yaw += Math.atan2(S(dy), C(dy)) * k * .6; W.me.v.set(0, 0, 0); if (W.keys.KeyW || W.keys.KeyS || W.joy[1]) W.follow(); }
  });

  // ---- 地標登記 ----
  W.builders.push(['替萬物掛上名牌', () => {
    W.things.push({ id: 'bell', n: '敲響母鐘', verb: '靠近', p: [0, 140, 0], r: 20, far: 160, act: () => (W.ringBell(1.4), W.card('bell'), 1) }, { id: 'bell', p: [0, 40, 0], r: 110, far: 2600 }, { id: 'sea', p: [430, W.SEA, 60], r: 40, far: 420 }, { id: 'sea', p: [-380, W.SEA, -200], r: 40, far: 420 });
    for (let k = 0; k < 9; k++) W.things.push({ id: 'cord', p: [0, -120 - 240 * k, 0], r: 26, far: 330 }); W.pylons.forEach(p => W.things.push({ id: 'pylon', p: [p[0], p[1] + 130, p[2]], r: 60, far: 700 }));
    for (let n = 0; n < 9; n++) { for (let u = .1; u < 1; u += .2) W.things.push({ id: 'road', p: W.rampPoint(n, u), r: 9, far: 150 }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + n, r = W.edge(n, a) - 14; W.things.push({ id: 'strata', p: [C(a) * r, -240 * n - 100, S(a) * r], r: 26, far: 190 }); } }
    W.things.push({ id: 'sun', p: () => { const d = W.U.uSunDir.value, c = W.cam.position; return W.U.uCamL.value < .3 && W.U.uSunUp.value > .3 ? [c.x + d.x * 900, c.y + d.y * 900, c.z + d.z * 900] : null; }, r: 40, far: 2000 }, { id: 'eye', p: () => { const c = W.cam.position; return W.U.uCamL.value > .8 ? [c.x + .1, c.y + 500, c.z] : null; }, r: 130, far: 2000 });
  }]);
  W.C('pylon', 'craft', '繫纜塔', { from: ['bell'], what: '繞著淵口的八座白塔，拉住鐘冠的十六條纜。', why: ['八座，是因為居民以二的次方計數：一階是二分之一，三次減半就是八分之一。八個方位也剛好報八個時辰。', '塔身三道收腰，讓風在不同高度以不同頻率脫離，避免整座塔共振，因為有母鐘在，共振是真實的危險。', '纜用弦木的根編成。塔是緣上唯一不許拆的建築，也是緣人對深處的承諾。'], fact: '高塔確實會改變截面來避免渦流共振。', rej: '' });

  // ---- 歸來 ----
  let away = 0, base = 0; W.systems.push((ld, tau, Lp) => { const y = tau / W.DAY / W.YEAR; if (Lp > 1.5) { if (!away) { away = 1; base = y; } } else if (Lp < .35 && away) { away = 0; const d = y - base; if (d > 1.5) W.toast(d > 28 ? `你離開期間，緣上過了 ${Math.round(d)} 年。這座城多半已不是你認識的那一座。` : `你離開期間，緣上過了 ${d.toFixed(0)} 年。`, 9); } });

  // ---- 導覽 ----
  const at = (n, t, f, h, turn, pitch) => { const q = W.floorPoint(n, t, f); return { p: [q[0], Math.max(q[1], W.SEA) + h, q[2]], yaw: Math.atan2(q[0], q[2]) + turn, pitch }; }, look = (p, to) => { const d = [to[0] - p[0], to[1] - p[1], to[2] - p[2]]; return { p, yaw: Math.atan2(-d[0], -d[2]), pitch: Math.atan2(d[1], Math.hypot(d[0], d[2])) }; };
  const stops = [
    ['第 0 階・緣', '你站在世界最快的地方。往下看，淵是黑的。先記住這個黑色。', 'light', () => at(0, .42, .12, 26, .75, -.2)],
    ['母鐘與鐘冠', '十六赫茲的鐘，每天響一次。它是所有人唯一共有的「現在」。', 'bell', () => look([330, 60, 190], [0, 30, 0])],
    ['第 1 階・晝階', '只往下 240 公尺，紅色的太陽就變成你熟悉的樣子。', 'daystep', () => W.view(1)],
    ['第 2 階・青階', '崖壁的彩虹不是顏料。每一道顏色，都是同一種岩石在不同時間裡的樣子。', 'octave', () => W.view(2)],
    ['十一席食堂', '走進門。十一個座位，最後一席永遠空著，留給走得比較慢的人。', 'h-green', () => W.halls.find(h => h.id === 'h-green').inside()],
    ['縱鯨', '兩百公尺長，頭的時間比腹部快將近一倍。看牠身側的光往下傳。', 'whale', () => { const w = W.whales[2]; return look([w[0] * .62, w[1] - 60, w[2] * .62], [w[0], w[1] - 95, w[2]]); }],
    ['平崖', '這裡的時間被抽平了。沒有彩虹，沒有霧，也沒有活著的樹。', 'flat', () => at(3, 5.6, .06, 30, 1.0, -.06)],
    ['第 4 階・懸城', '不屬於任何一岸的城市，替快的人與慢的人仲裁。', 'hang', () => W.view(4)],
    ['第 5 階・落雨', '這片傘林擋下了幾乎所有的水。沒有它，下面四階早已淹沒。', 'umbrella', () => at(5, .235, .08, 26, 1.0, .02)],
    ['第 6 階・積塵', '落下的不是雪，是上面所有生命的碎屑。', 'flux', () => W.view(6)],
    ['第 7 階・長眠', '亮著的窗裡睡著人。暗掉的窗是好消息。', 'dome', () => W.view(7)],
    ['第 8 階・燈野', '每一盞落下的燈，都是緣上的一次告別。', 'l-funeral', () => W.view(8)],
    ['名錄堂', '牆上每一盞小燈是一個人。你可以走進去，翻開桌上的名錄。', 'h-lamp', () => W.halls.find(h => h.id === 'h-lamp').inside()],
    ['第 9 階・初城', '四千年前的傳說，在這裡是第八年的露營。', 'tent', () => look([C(5.2) * 185, W.SEA + 40, S(5.2) * 185], [0, -2100, 0])]
  ]; W.stops = stops;
  let si = -1; W.tour = i => { si = i ?? si + 1; if (si >= stops.length) { W.tourEnd(); return; } const [n, t, why, v] = stops[si]; $('book').classList.remove('on'); document.body.classList.remove('reading'); W.travel(v(), si === 0 ? 4 : 8); W.say(n, `${si + 1} / ${stops.length}`, t, why, () => W.tour(), null, si === stops.length - 1 ? '結束導覽' : '下一站'); };
  W.tourEnd = () => { si = -1; W.unsay(); W.toast('導覽結束。每座廳堂門外都有信架，你可以替人送一封信。想認識一個人，去緣市的未完工坊門口找朵芮。', 7); };

  // ---- 歷史 ----
  const H = (id, n, what, why, from = ['sink']) => W.C(id, 'hist', n, { from, what, why });
  W.groups.hist = '歷史';
  H('h0', '鐘曆元年：下潛', '三十一人的探勘隊沿崖下潛，打算十年後回來。', ['紀元從下潛開始，而不是從某位王登基開始，因為這是所有階第一次有了關係。', '他們在底部過了八年，緣上過了 4096 年。整部人類歷史，發生在他們拆行李的期間。'], ['tent']);
  H('h1', '約 300 年：第一口鐘', '緣上的後代鑄鐘，想告訴下面的人「我們還在」。', ['鐘最初不是用來計時的，而是一封信。', '後來每一階都發現自己聽到的音高不同，才弄懂時間與高度的關係。科學從思念開始，這是我刻意的安排。'], ['bell']);
  H('h2', '1124 年：平時機', '平時派抽平了一段坡度，造成平崖。', ['實驗者全都有家人在別階。他們成功的那一天，也殺死了一整座森林。', '此後「收霧留洞」成為所有階共同的法律。'], ['flat']);
  H('h3', '約 1500 年：三個月的戰爭', '第 1 階與第 3 階為了霧水開戰。', ['第 3 階的軍隊每睡一覺，對手就多準備三天。他們很快發現，低處永遠打不贏高處，高處也永遠等不到低處投降。', '之後再也沒有跨階戰爭。不是因為善良，而是因為時間差讓勝利沒有意義。'], ['l-crown']);
  H('h4', '1880 年：懸城落成', '信使在主索上搭的休息站，長成了一座城。', ['它一開始只是一片讓籠夫睡覺的木板。因為兩邊的人都會在這裡停下來等，所以糾紛也在這裡被講開。', '最重要的機構常常是這樣長出來的，而不是被設計出來的。'], ['hang']);
  H('h5', '2611 年：慢否決', '初人第一次對緣上說「不」。', ['緣上曾決定砍掉傘林造船。初人花了自己的半天讀完提案，回了一個字。', '那個「不」花了大半年才傳回緣上，剛好趕在第一把斧頭落下之前。從此制度化。'], ['l-veto', 'umbrella']);
  H('h6', '4096 年：你來了', '現在。', ['4096 是二的十二次方，對用減半計數的鐘民而言是一個整數大年，每一階都在準備慶典。', '你沒有被賦予任務。我不想讓你成為救世主，只想讓你成為見過這裡的人。'], ['ten']);
}
