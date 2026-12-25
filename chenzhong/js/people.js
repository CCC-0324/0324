// 沉鐘｜鐘民：身體、日常、交談
{
  const W = window.W, Geo = W.Geo, C = Math.cos, S = Math.sin, TAU = Math.PI * 2; W.builders = W.builders || [];
  // 部位編碼放在 aux.w：0 身體 1 左腿 2 右腿 3 左臂 4 右臂 5 頭
  const body = (crest, cloak) => { const g = new Geo(), skin = '8a6a5c', skin2 = 'b08a74';
    for (const [s, ph] of [[-1, 1], [1, 2]]) g.tube([[s * .13, .98, 0], [s * .15, .55, .1], [s * .15, .22, -.06], [s * .15, .03, .02], [s * .15, .02, .16]], f => .075 - .035 * f, 6, { color: skin, n: 9, ph });
    g.lathe([[0, 1.62], [.1, 1.6], [.2, 1.5], [.19, 1.25], [.16, 1.05], [.2, .92], [0, .88]].reverse(), 10, { color: skin2, scale: [1, 1, .72] });
    g.lathe([[.1, 1.6], [.24, 1.48], [.3, 1.1], [cloak, .5], [cloak * 1.02, .48]].reverse(), 14, { color: 'ffffff', scale: [1, 1, .8], sway: (x, y) => .02 * W.clamp(1.2 - y, 0, 1) }); g.torus(.23, .035, 5, 14, { at: [0, 1.5, 0], rot: [Math.PI / 2, 0, 0], scale: [1, .75, 1], color: 'ffb060', em: .5 });
    for (const [s, ph] of [[-1, 3], [1, 4]]) g.tube([[s * .22, 1.48, 0], [s * .31, 1.16, .02], [s * .3, .86, .14]], f => .05 - .022 * f, 5, { color: skin, n: 6, ph });
    g.cyl(.055, .07, .18, 7, { at: [0, 1.68, 0], color: skin, ph: 5 }); g.ball(.145, { at: [0, 1.86, .03], scale: [.86, 1.1, 1.05], color: skin2, ph: 5, s: 10, t: 8 }); for (const s of [-1, 1]) g.ball(.032, { at: [s * .07, 1.88, .165], scale: [1.5, .8, .6], color: '1a1018', ph: 5, s: 6, t: 4 });
    crest(g, skin2); return g.build(); };
  const crests = [
    g => { for (const s of [-1, 1]) g.tube([[s * .06, 1.96, 0], [s * .1, 2.1, -.08], [s * .12, 2.2, -.2]], f => .05 - .02 * f, 6, { color: 'd8a888', ph: 5, n: 6 }); },                                               // 緣：短雙角
    g => g.tube([[0, 1.95, .04], [0, 2.18, -.05], [0, 2.26, -.26], [0, 2.14, -.42]], f => .075 - .02 * f, 7, { color: 'd8a888', ph: 5, n: 9 }),                                                                   // 晝青：後彎單冠
    g => { for (const s of [-1, 0, 1]) g.tube([[s * .05, 1.96, -.02], [s * .12, 2.24, -.08], [s * .2, 2.42, -.18]], f => .045 - .02 * f, 5, { color: 'd8a8c8', ph: 5, n: 7 }); },                                 // 紡：三叉
    g => g.lathe([[.05, 1.98], [.07, 2.1], [.16, 2.24], [.26, 2.3], [.24, 2.31], [.05, 2.14]], 12, { color: 'e0b890', ph: 5 }),                                                                                     // 索：喇叭冠
    g => g.lathe([[0, 2.2], [.2, 2.14], [.34, 2.02], [.33, 1.99], [0, 2.06]].reverse(), 14, { color: 'a8c8a8', ph: 5 }),                                                                                         // 傘塵：盤冠
    g => g.tube([[0, 1.95, 0], [0, 2.3, -.12], [.16, 2.5, -.14], [.22, 2.36, -.1], [.08, 2.3, -.12]], f => .08 - .045 * f, 7, { color: 'e8d0a0', ph: 5, n: 14 })                                                   // 深：捲冠
  ];
  W.bodyMat = () => W._bm || (W._bm = W.mat({ side: THREE.DoubleSide, vert: `
 float wk=iA.x,gt=iA.z,ps=iA.w; int pt=int(floor(aux.w+.5)); float sw=sin(gt); ph=0.0;
 if(pt==1||pt==2){ float q=(pt==1?1.0:-1.0); float a=sw*q*.62*wk; float k=max(0.0,-cos(gt)*q)*.7*wk; vec3 h=vec3(p.x,.98,0.0); vec3 d=p-h; if(ps>1.5&&ps<2.5) a=-1.45; float c=cos(a),s_=sin(a); d.yz=vec2(d.y*c-d.z*s_,d.y*s_+d.z*c); p=h+d; if(position.y<.55&&ps<1.5) { p.z-=k*(.55-position.y)*.7; p.y+=k*(.55-position.y)*.5; } }
 if(pt==3||pt==4){ float q=(pt==3?-1.0:1.0); float a=sw*q*.5*wk; if(ps>.5&&ps<1.5) a=-1.0+.5*sin(t*2.6+q); if(ps>2.5) a=-1.25+.35*sin(t*1.7+q*1.5+iA.y*6.0); vec3 h=vec3(p.x,1.48,0.0); vec3 d=p-h; float c=cos(a),s_=sin(a); d.yz=vec2(d.y*c-d.z*s_,d.y*s_+d.z*c); p=h+d; }
 if(pt==5){ float a=.12*sin(t*.7+iA.y*30.0)+(ps>2.5?.14*sin(t*2.3+iA.y*9.0):0.0); vec3 d=p-vec3(0,1.65,0); float c=cos(a),s_=sin(a); d.xz=vec2(d.x*c+d.z*s_,-d.x*s_+d.z*c); p=d+vec3(0,1.65,0); }
 p.y+=abs(cos(gt))*.05*wk; if(ps>1.5&&ps<2.5) p.y-=.62;` }));

  W.folk = [
    { n: '緣人', cr: 0, ck: .34, col: ['f2ece0', 'ffd9a0', 'a8e0e0'], hue: '白與青' }, { n: '晝人', cr: 1, ck: .4, col: ['e0703a', 'f0e0b8', '7a4a8a'] }, { n: '田人', cr: 1, ck: .42, col: ['f0e6d8', 'e8c060', '5a80d0'] },
    { n: '紡人', cr: 2, ck: .38, col: ['f8e8b0', 'ffb060', 'f0f0ff'] }, { n: '索人', cr: 3, ck: .3, col: ['f06a3a', 'f8d8a0', 'fff0e0'] }, { n: '傘人', cr: 4, ck: .46, col: ['f0b050', 'f8f0d0', 'e0603a'] },
    { n: '掃塵人', cr: 4, ck: .44, col: ['e08a3a', '5a3a80', 'f0c060'] }, { n: '守眠人', cr: 5, ck: .48, col: ['5a80b0', 'f8f0e0', '408080'] }, { n: '拾燈人', cr: 5, ck: .5, col: ['f0a060', 'e8e0ff', 'd06a5a'] }, { n: '初人', cr: 5, ck: .34, col: ['e07838', 'd8583a', '3a7a9a'] }
  ];
  const syl = ['ㄉㄨ', 'ㄖㄨㄟ', 'ㄇㄧ', 'ㄈㄚ', 'ㄙㄡ', 'ㄌㄚ', 'ㄒㄧ'], names = ['朵', '芮', '米', '珐', '梭', '岚', '汐'];
  W.folkName = (i) => { const r = W.rng(i * 71 + 5), k = ['朵', '芮', '蜜', '法', '梭', '嵐', '汐']; return k[Math.floor(r() * 7)] + k[Math.floor(r() * 7)] + (r() < .4 ? k[Math.floor(r() * 7)] : ''); };

  W.builders.push(['喚醒鐘民', scene => {
    const R = W.rng(616); W.agents = [];
    for (let n = 0; n < 10; n++) {
      const F = W.folk[n], cnt = Math.round((n === 4 ? 90 : n === 0 ? 70 : n === 9 ? 31 : 38) * (W.q.high || n === 9 ? 1 : .6)), list = [], sp = W.spots[n];
      const at = () => { if (n === 9) { const a = R() * TAU, r = R() < .3 ? 56 + R() * 7 : 80 + R() * 44; return W.islandP(r, a); } if (n === 4) { const q = sp[Math.floor(R() * sp.length)]; return [C(q[0]) * q[1], q[2], S(q[0]) * q[1], q[3]]; } const q = sp[Math.floor(R() * sp.length)], a = q[0] + (R() - .5) * .02, f = W.clamp(q[1] + (R() - .5) * .16, .03, .97), p = W.floorPoint(n, a, f); for (const s of W.solids) { const dx = p[0] - s.x, dz = p[2] - s.z, d = Math.hypot(dx, dz) || 1; if (d < s.r + 1.2 && Math.abs(s.y - p[1]) < 9) { p[0] = s.x + dx / d * (s.r + 1.4); p[2] = s.z + dz / d * (s.r + 1.4); } } return [p[0], W.H(p[0], p[2]), p[2]]; };
      for (let i = 0; i < cnt; i++) {
        const st = []; const deck = n === 4 ? Math.floor(R() * W.decks.length) : -1, pick = () => { for (let k = 0; k < 60; k++) { const p = at(); if (n !== 4 || p[3] === deck) return p; } return at(); };
        const home = pick(), m = 2 + Math.floor(R() * 3); for (let k = 0; k < m; k++) { let p = pick(); for (let q = 0; q < 12 && Math.hypot(p[0] - home[0], p[2] - home[2]) > 75; q++) p = pick(); st.push(p); } st.push(home);
        // 行程：走 → 停留（工作、坐、交談）→ 走
        const legs = []; let t = 0; const sp_ = 1.1 + R() * .7; for (let k = 0; k < st.length; k++) { const a = st[k], b = st[(k + 1) % st.length]; let d = Math.hypot(a[0] - b[0], a[2] - b[2]); if (n === 4) { const r = Math.hypot(a[0], a[2]); let q = Math.atan2(b[2], b[0]) - Math.atan2(a[2], a[0]); d = Math.abs(Math.atan2(S(q), C(q))) * r; } const w = Math.max(.1, d / sp_), stay = 8 + R() * 34; legs.push({ a, b, t, w, stay, pose: [1, 2, 3, 3, 0][Math.floor(R() * 5)], d, face: R() * TAU }); t += w + stay; }
        const kid = n < 9 && R() < .16; W.agents.push({ kid, n, i, legs, T: t, off: R() * t, p: [0, -9999, 0], h: 0, age: kid ? 5 + Math.floor(R() * 6) : 14 + Math.floor(R() * 40), id: W.agents.length, idx: list.length, sp: sp_ }); list.push({ p: [0, -9999, 0], c: W.col(F.col[Math.floor(R() * F.col.length)]).map(v => v * 1.1), ph: R() });
      }
      for (const h of [...(W.halls || []), ...(W.posts || [])]) if (h.n === n) for (const q of h.ppl) { W.agents.push({ n, i: list.length, fix: q, p: q.p.slice(), h: q.face, age: 14 + Math.floor(R() * 40), id: W.agents.length, idx: list.length, sp: 1, off: 0, T: 1 }); list.push({ p: q.p, c: W.col(F.col[Math.floor(R() * F.col.length)]).map(v => v * 1.1), ph: R() }); }
      const im = W.instances(body(crests[F.cr], F.ck), W.bodyMat(), list, { nocull: true }); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.userData.folk = n; scene.add(im); F.im = im;
    }
    const turn = (h, x, z, L) => { const u = (performance.now() - (W.bellAt || -1e9)) / 1000, k = L < 6.5 ? W.ss(0, 1.1, u) * W.ss(8, 6.5, u) : 0; if (!k) return h; const t = Math.atan2(-x, -z) - h; return h + Math.atan2(S(t), C(t)) * k; };
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), O = new THREE.Vector3();
    W.systems.push((ld, tau, L) => {
      const cam = W.cam.position; for (let n = 0; n < 10; n++) { const im = W.folk[n].im, dy = Math.abs(cam.y + 240 * n); im.visible = dy < 330 && W.time.warp < 90; if (!im.visible) continue; const lt = W.localTime(n), A = im.geometry.attributes.iA; let dirty = 0;
        for (const g of W.agents) { if (g.n !== n) continue; if (g.fix) { const q = g.fix, s = 1.02 + .12 * ((g.id * .37) % 1); g.h = g.talk ? Math.atan2(cam.x - q.p[0], cam.z - q.p[2]) : turn(q.face, q.p[0], q.p[2], L); g.pose = q.pose; im.setMatrixAt(g.idx, M.compose(P.set(...q.p), Q.setFromAxisAngle(Y, g.h), O.set(s, s, s))); A.setXYZW(g.idx, 0, (g.id * .618) % 1, 0, q.pose); dirty = 1; continue; } const t = (lt + g.off) % g.T; let k = g.legs.length - 1; while (k > 0 && g.legs[k].t > t) k--; const q = g.legs[k], u = t - q.t, mv = u < q.w, f = mv ? u / q.w : 1; let x, z, y;
          if (n === 4 || n === 9) { const ra = Math.hypot(q.a[0], q.a[2]), rb = Math.hypot(q.b[0], q.b[2]), ta = Math.atan2(q.a[2], q.a[0]); let d = Math.atan2(q.b[2], q.b[0]) - ta; d = Math.atan2(S(d), C(d)); const tt = ta + d * f, r = W.lerp(ra, rb, f); x = C(tt) * r; z = S(tt) * r; if (mv) g.h = Math.atan2(-S(tt) * d * r + C(tt) * (rb - ra), C(tt) * d * r + S(tt) * (rb - ra)); } else { x = W.lerp(q.a[0], q.b[0], f); z = W.lerp(q.a[2], q.b[2], f); if (mv) g.h = Math.atan2(q.b[0] - q.a[0], q.b[2] - q.a[2]); }
          y = n === 4 ? q.a[1] : W.H(x, z); if (!mv) { const near = Math.hypot(cam.x - x, cam.z - z) < 9 && Math.abs(cam.y - y) < 6; g.h = near || g.talk ? Math.atan2(cam.x - x, cam.z - z) : q.face; if (!g.talk) g.h = turn(g.h, x, z, L); } g.pose = mv ? 0 : q.pose; g.p[0] = x; g.p[1] = y; g.p[2] = z; const s = (1.02 + .12 * ((g.id * .37) % 1)) * (g.kid ? .62 : 1); im.setMatrixAt(g.idx, M.compose(P.set(x, y, z), Q.setFromAxisAngle(Y, g.h), O.set(s, s, s))); const ea = mv ? W.ss(0, .6, u) * W.ss(0, .6, q.w - u) : 0; A.setXYZW(g.idx, ea, (g.id * .618) % 1, u * g.sp * 3.1 % (TAU * 100), g.pose); dirty = 1; }
        if (dirty) { im.instanceMatrix.needsUpdate = true; A.needsUpdate = true; } }
    });
    for (const f of W.late || []) f();
    for (const g of W.agents) W.things.push({ id: 'folk' + g.n, verb: '交談', n: () => W.folk[g.n].n + (g.kid ? '孩子 ' : ' ') + W.folkName(g.id), p: () => g.p[1] < -9000 ? null : [g.p[0], g.p[1] + 1.5, g.p[2]], r: 1.3, far: 34, act: () => (W.talk(g), 1) });
  }]);

  // ---- 交談 ----
  // 每則：[話, 對應的理由]
  const T = W.talks = [
    [['你從下面回來的？那你認識的人，大概都換過一輪了。先坐，我給你講這幾年的事。', 'sink'], ['我祖父畫了設計圖，我父親打了地基，我負責拆掉它。這是一棟好房子的一生。', 'kite'], ['小心邊緣。不是怕你掉下去，是怕你掉下去以後，我這輩子都看不到你落地。', 'light'], ['昨天母鐘響的時候，杯裡的水起了紋。聽不見，但杯子知道。', 'bell'], ['我們不欠下面的人時間，是他們先走慢了。……這話你別在懸城說。', 'l-debt'], ['今年放燈，我孫子問為什麼要往上放，上面又沒有人。我說，總要有人先放。', 'fest'], ['絮風一來，全城都得收麵。你猜為什麼這裡的麵包都有種子。', 'weather']],
    [['你也是下來找藍天的吧？很多緣人第一次看到自己的影子不是紅色的，都會哭。', 'daystep'], ['先聽，再看。我家的弦是「朵、梭、嵐」，你在哪一階聽都是「朵、梭、嵐」。', 'l-lang'], ['我姊姊去了第三階紡絲。她是我姊姊，但再過幾年，我就會比她老了。', 'l-age'], ['太陽雨最好了，弦會自己鬆半個音，整條街都在走調。沒有人修，大家等它乾。', 'weather'], ['我女兒在第七階睡著。我每年下去坐一晚，回來菜園就荒了。', 'l-sleep']],
    [['這塊田供八階的人吃。最下面那位吃一天飯，我得種四個月。', 'rice'], ['第十一格不能收，那是留給霧的。田也一樣，每十一排留一排給鳥。', 'loom'], ['風從下面上來的時候，會帶著很低很低的聲音。老人說那是初人在說話，一個字要說一分鐘。', 'octave'], ['燈蟲浮上來的時候插秧最準，秧苗的影子是直的。', 'weather'], ['要不要留下來吃飯？第十一個位子就是給你這種人坐的。', 'h-green']],
    [['看到那個洞了嗎？那不是破洞，是法律。', 'loom'], ['有人說，把霧全收了，時間就會變平，大家就能同時老。可是平了以後，誰來記得呢？', 'l-flat'], ['絲要慢慢乾。你要是趕時間，請往上走。', 'spool'], ['霧湧的時候網會唱歌。唱得太響，表示洞留得不夠。', 'weather'], ['升燈的紙是我們織的。只有這一年，霧絲可以不記帳。', 'fest']],
    [['索人沒有家鄉的時辰。你問我幾歲，我得先問你用哪一口鐘算。', 'l-age'], ['剛裁了一件案子：弟弟告哥哥遲到四十年。判決是，沒有人遲到，只有人走得比較深。', 'court'], ['往下的籠子請靠右。真的，別擋著，後面的人每多等一刻，上面就有人多老一天。', 'cage'], ['緣上催我們快，底下要我們等。中間的人最懂什麼叫耐心。', 'l-veto'], ['仲裁廳今天有三個案子，去坐坐。你不必懂法律，聽得懂人吵架就行。', 'case'], ['我量過了，往上的燈到我頭頂時，正好藍一點點。', 'fest']],
    [['雨每八響停一次，兩響。超過三響還沒下回來，我們就要派人上去問了。', 'raingap'], ['我們的樹比第一聲鐘還老。它記得的雨，比我聽過的話還多。', 'podH'], ['腳抬高點走。這裡的路是水借我們的。', 'rainstep'], ['雨縫的時候別說話。我們一輩子能聽見的安靜，加起來就那麼多。', 'raingap'], ['下面的人從來不謝我們。這樣很好，表示他們忘了會淹水。', 'umbrella']],
    [['掃完了嗎？掃不完的。所以才叫祈禱，不叫工作。', 'dustH'], ['這些塵裡有緣上的花粉、灰燼、紙屑。昨天我掃到一個字，是「等」。', 'flux'], ['我家在我奶奶家上面，她家在她奶奶家上面。你踩著的是七個廚房。', 'buried'], ['今年的燈芯灰落得特別多，我單獨裝一罐。罐子上寫：這是高興的塵。', 'fest'], ['塵霽的時候可以看到對岸的人也在看你。揮個手，他們會記好幾天。', 'weather']],
    [['請小聲。這一格的孩子睡了三十天，他的病昨天剛有了藥。', 'dome'], ['有人問我，把人放在這裡是不是逃避。我說，逃避是不想醒，他們是想醒才睡的。', 'l-sleep'], ['暗掉的窗是好消息。我每天最喜歡數暗窗。', 'dome'], ['祭典？我們把燈放得很低，低到窗戶剛好看得見。醒不來的人也算有參加。', 'fest'], ['有個女兒來陪她母親，把床併在一起。那是仲裁廳送來的。我們多備了一條毯子。', 'case']],
    [['這盞的主人愛笑。你看，底座刻了一道彎。', 'grave'], ['別站在空地中央，燈會落在你頭上。被燈砸到算有福氣，但還是很痛。', 'lampstep'], ['緣上的人以為燈會消失。我真想告訴他們：到了，每一盞都到了。', 'grave'], ['今年第一次，有燈從我們這裡往上走。有人哭了，說原來它也會上去。', 'fest'], ['名字念錯了沒關係，念錯也是念。', 'h-lamp']],
    [['你是從外面來的第四批人。你們說的話又變了一點，可以再說一次嗎？慢一點。', 'l-lang'], ['他們在上面替我立了像？我？我只是負責煮飯的。', 'tent'], ['我們只打算待十年。上面的人好像已經替我們編了四千年的故事。', 'tent'], ['鐘？在這裡它像滴水聲。每滴一下，我女兒就老一天。她應該已經……我不數了。', 'l-family'], ['坐下來吃點東西吧，火在那邊。我們什麼都不知道，但飯是熱的。', 'meal'], ['第十三塊石頭還躺著。不是搬不動，是不知道該刻哪個字。你要不要去看看？', 'stone13']]
  ];
  W.talk = g => {
    const F = W.folk[g.n], L = g.kid ? W.kidTalks : T[g.n], k = (g.said = ((g.said ?? g.id) + 1)) % L.length, [say, why] = L[k], bell = Math.round(g.age * 512 * Math.pow(2, g.n)); g.talk = 1; setTimeout(() => { g.talk = 0; }, 15000);
    const base = 261.6, md = W.modes[g.n]; [0, 1, 2, 3].forEach(i => W.audio.tone && W.audio.tone(base * Math.pow(2, md[(g.id * 3 + i * 2 + k) % md.length] / 12), .06, .7, 'triangle', i * .17, .7));
    W.say(F.n + (g.kid ? '的孩子　' : '　') + W.folkName(g.id), `身歲 ${g.age}　鐘歲 ${bell.toLocaleString('zh-TW')} 響`, say, why, () => W.talk(g), 'folk' + g.n);
  };

  const f = (n, what, why, fact = '', rej = '') => W.C('folk' + n, 'folk', W.folk[n].n + (['（第 0 階）', '（第 1 階）', '（第 2 階）', '（第 3 階）', '（第 4 階）', '（第 5 階）', '（第 6 階）', '（第 7 階）', '（第 8 階）', '（第 9 階）'][n]), { from: ['f-body'], what, why, fact, rej });
  W.C('f-body', 'folk', '鐘民的身體', { from: ['octave', 'bell'], what: '兩足、長肢、頭上有中空的共鳴冠。眼睛小，聽覺極好。', why: ['人眼只有一個八度寬，差一階就看不清對方的顏色；聽覺卻有十個八度，能跨越整個世界。在這裡演化，聽覺一定會勝過視覺，所以冠很大、眼很小。', '冠是中空的管，會與特定的音共振。長成什麼形狀，取決於童年聽到的鐘聲是哪個八度。', '四肢修長，是因為重力只有地球的三分之一。', '保留兩足與臉，是我的取捨：你必須能一眼看出他們在做什麼、對誰說話，才會想靠近。'], fact: '副櫛龍的中空頭冠被認為是發聲用的共鳴器。', rej: '想過做成無臉的漂浮生物，很奇異，但你不會想和它聊天，社會就說不下去。' });
  W.C('f-kin', 'folk', '族，不是血統', { from: ['f-body'], what: '一個人屬於哪一族，看的是他在哪一階長大，不是父母是誰。', why: ['冠在成年前定型，形狀由童年聽到的鐘聲決定，所以兄弟姊妹可能分屬不同族。', '這讓「族群」是一段經歷，而不是一種本質。每一族都是由別族的孩子補充的，沒有哪一族能宣稱純正。', '也因此，跨族衝突永遠同時是家族衝突，這使戰爭極難發動。'], fact: '', rej: '「精靈、矮人」式的天生種族最省事，但那等於說性格由血統決定。我不想讓這個世界建立在那個前提上。' });
  f(0, '住在最快處的人。發明者、商人、風箏手。', ['他們的一生在淵底看來只有兩三個月，所以重視當下、討厭拖延，做的東西輕而可拆。', '衣服以白為主：暗紅的光下，只有白色能被看見，其他顏色都會變成黑色。']);
  f(1, '半農半匠，負責抽水、磨粉和製弦。', ['晝階是緣人下潛的第一站，所以他們習慣接待陌生人，以音代名。', '斗篷用橘與紫，在綠地與藍天之間最醒目。']);
  f(2, '人口最多的一族，養活整個淵。', ['他們的時間剛好夠慢，讓下游吃得到；又剛好夠快，讓收成跟得上。', '他們是世界上最不相信英雄的人，因為每一餐都是許多人一起做出來的。']);
  f(3, '織霧成水、成絲、成燈的人，也是「沉」的守護者。', ['收霧是全世界最容易濫用的權力，所以紡人的規矩最多，學徒的第一課是「留洞」。', '他們的冠有三叉，因為第 3 階聽到的鐘約是 131 赫茲，三支短管最容易共振。']);
  f(4, '在索上生活的人：信使、仲裁者、籠夫。', ['他們經常上下，三種年齡全都對不上，因此乾脆放棄歸屬，成為所有人的中間人。', '喇叭形的冠能朝任意方向收音，在風大的懸城很實用。', '穿紅橘色，因為青綠光裡最容易被看見。信使的首要條件是別被撞到。']);
  f(5, '住在傘木上的人，全淵的水閘。', ['他們掌握下游的安危，所以法律規定傘人不得擁有第 5 階以下的土地，避免以水要脅。', '盤形的冠本身就是一頂小傘，聲音也會被雨聲蓋過，所以他們說話多用手勢與短音。']);
  f(6, '以掃塵為業、也以掃塵為信仰的人。', ['塵是上面所有生命的碎屑。他們相信不能把它當垃圾，只能把它歸位。', '掃起來的塵送到第 2 階當肥料，整個世界的養分循環因此閉合。沒有他們，養分只會不停往下掉。']);
  f(7, '看守種子、檔案與沉睡者的人。', ['守眠人入職時要先安排好緣上的一切，因為任期一年，緣上就過了 128 年。', '所以他們幾乎都是自願離開某些事的人。我讓他們說話溫柔，因為他們都放下過什麼。']);
  f(8, '接住緣上每一盞落燈、記下名字的人。', ['他們一天要登記緣上 256 天份的死亡，所以必須學會不悲傷，也不麻木。', '他們的規矩是每盞燈說一句關於那個人的好話，不多也不少。']);
  f(9, '4096 年前下潛的探勘隊，共 31 人。', ['對世界來說他們是神話，對自己來說他們是同事。', '他們擁有法律上的「慢否決」，卻很少使用，因為大多數問題傳到這裡時早已解決。', '他們最怕的不是死亡，而是語言：再過十年，就沒有人聽得懂他們說話了。']);
}
