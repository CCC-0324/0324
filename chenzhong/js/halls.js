// 沉鐘｜八座可以走進去的廳堂：每座演示一條制度，並讓訪客親手做一件事
{
  const W = window.W, Geo = W.Geo, C = Math.cos, S = Math.sin, TAU = Math.PI * 2, R0 = 11, H0 = 5.2, GAP = .19; W.builders = W.builders || []; W.halls = []; W.walls = [];
  const at = (r, a, y = 0) => [S(a) * r, y, C(a) * r];              // 角度 0 朝門
  const lampBall = (g, p, r = .24) => { g.ball(r, { at: p, color: 'ffb060', em: 4, s: 8, t: 6 }); };
  const seat = (g, r, a, col, h = .5) => { g.cyl(.3, .24, h * .84, 10, { at: at(r, a, h / 2), color: col }); };
  // 每座廳：牆色、屋頂色、屋頂高、天窗半徑、內裝、人、可做的事
  const D = [
    { n: 0, id: 'h-rim', name: '未完工坊', wall: 'f0e6d8', roof: 'e87a3a', top: 9.5, eye: 0,
      in: (g, R) => {
        for (const [a, r, h] of [[2.3, 6.2, 0], [-2.2, 6.4, 1], [3.14, 7.4, 2]]) { const p = at(r, a); g.box(3.6, .16, 1.7, { at: [p[0], 1, p[2]], rot: [0, a, 0], color: '9a6a48' }); for (const x of [-1.5, 1.5]) for (const z of [-.6, .6]) { const q = [p[0] + C(a) * x + S(a) * z, 0, p[2] - S(a) * x + C(a) * z]; g.cyl(.07, .07, .85, 5, { at: [q[0], .55, q[2]], color: '6a4632' }); g.torus(.13, .05, 5, 10, { at: [q[0], .15, q[2]], color: '3a2a26' }); } for (let i = 0; i < 9; i++) { const x = (R() - .5) * 3, z = (R() - .5) * 1.2; g.box(.15 + R() * .5, .06 + R() * .3, .15 + R() * .3, { at: [p[0] + C(a) * x + S(a) * z, 1.2, p[2] - S(a) * x + C(a) * z], rot: [0, R() * 3, 0], color: ['ffd9a0', 'a8e0e0', 'f4ece0', 'd86a3a'][i % 4] }); } }
        // 中央：做到一半的大風箏骨架，只蒙了半面布
        const k = [[0, 6.6, 0], [2.7, 4.2, .3], [0, 1.4, 0], [-2.7, 4.2, .3]]; for (let i = 0; i < 4; i++) g.tube([k[i], k[(i + 1) % 4]], .07, 5, { n: 2, color: 'b08a58' }); g.tube([k[0], k[2]], .08, 5, { n: 2, color: 'b08a58' }); g.tube([k[1], k[3]], .08, 5, { n: 2, color: 'b08a58' });
        const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([...k[0], ...k[1], ...k[2]], 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); q.setIndex([0, 1, 2]); g.add(q, { color: 'f8ead0', em: .1 });
        for (const x of [-1.2, 1.2]) g.tube([[x, 0, -.8], [x * .3, 2.6, 0], [x, 0, .8]], .08, 5, { n: 8, color: '6a4632' });
        for (let i = 0; i < 22; i++) { const a = .55 + i / 21 * 5.2, p = at(10.45, a, 2.1 + (i % 3) * .75); g.box(.9, .62, .05, { at: p, rot: [0, a, (R() - .5) * .2], color: i % 4 ? 'f8f0e0' : 'ffd9a0' }); g.box(.6, .04, .06, { at: [p[0] * .995, p[1] + .1, p[2] * .995], rot: [0, a, 0], color: '4a3a5a' }); }
      }, ppl: [[2.6, 2.3, 1, 'w'], [4.2, -2.2, 1], [5.3, 3.0, 1], [3, .9, 3], [3.6, .55, 3]], spot: [0, 3.4, 0], verb: '為風箏縫一針', sound: [0, 4, 7],
      say: [['你縫了一針。旁邊的人立刻說：「好，這一針算第三版。」', '東西永遠標版次，不標完成日。緣人的一年只有下面的一天，等到完美才交貨，收貨的人早就不需要了。'], ['有人把你剛縫的線拆了，又衝你笑了一下。', '拆，是這裡的敬意：表示他認真看過，也表示你可以再試一次。工坊的規矩是「誰拆誰教」。'], ['牆上的圖紙，最舊的一張是三十天前的。', '超過三十天沒人動的圖就送下淵，交給時間較多的人。慢的想法有慢的地方可去。']],
      what: '緣市的公共工作坊，所有桌子都裝了輪子。', why: ['規定任何作品不得在這裡停留超過三十天，所以沒有「未完成的遺憾」，只有「還在的版本」。', '桌子裝輪，因為緣上的建築二十多年就重蓋一次，家具得能自己走出去。', '圖紙貼滿牆，是為了讓路過的人也能改。快的地方，最稀少的是第二雙眼睛。'], from: ['kite', 'l-age'] },
    { n: 1, id: 'h-day', name: '定弦堂', wall: 'd8c4a0', roof: '6a9a3a', top: 8.6, eye: 1.6,
      in: (g, R) => {
        g.torus(6.4, .3, 8, 40, { at: [0, 0, -4], arc: Math.PI, color: '8a5230' }); for (let i = 0; i < 25; i++) { const x = -5.8 + i / 24 * 11.6, h = Math.sqrt(Math.max(0, 6.3 * 6.3 - x * x)); g.cyl(.025 + .03 * (1 - i / 24), .025 + .03 * (1 - i / 24), h, 4, { at: [x, h / 2, -4], color: i % 7 === 0 ? 'ffb060' : 'fff0d0', em: i % 7 === 0 ? .9 : .3 }); }
        g.box(13, .4, 1, { at: [0, .2, -4], color: '6a3e28' }); for (let i = 0; i < 14; i++) { const a = .9 + i / 13 * 4.5; if (Math.abs(a - Math.PI) < .9) continue; g.box(.12, 1.8 + .25 * (i % 4), .12, { at: at(10.2, a, 2.2), color: 'c89058' }); g.ball(.34, { at: at(10.1, a, 1.6), scale: [1, 1.25, .5], color: 'a85a30' }); }
        for (let i = 0; i < 11; i++) seat(g, 4.6 + (i % 2) * 1.5, -1.25 + i * .25, i % 3 ? 'b87848' : '7a4a8a');
      }, ppl: [[5.4, 2.9, 1, 'w'], [4.6, -.75, 2], [6.1, -.5, 2], [4.6, .75, 2], [6.1, 1, 2]], spot: [0, 1.6, -3.2], verb: '撥弦', sound: [0, 2, 4, 7, 9, 12],
      say: [['一串音從低走到高。坐著的孩子跟著哼，沒有一個人和你同調，也沒有人在意。', '這裡教的是音與音之間的距離，不是音高。每往下一階所有聲音都會變低，只有距離不會變。'], ['那根最粗的弦幾乎聽不見，卻讓地板微微發抖。', '它調在母鐘的音上。鐘響時它會自己振動，不必有人撥，全堂就知道弦準不準。']],
      what: '晝人教孩子「聽距離」的學堂，中央是一架二十五弦的大琴。', why: ['二十五弦剛好跨兩個八度再多一根。孩子能在同一架琴上，聽到自己這一階、下一階和再下一階的同一句話。', '每十二根裡有顏色不同的弦標出八度，讓聽不清楚的人也能用眼睛學。', '認字之前先學音程，因為文字本身就是樂譜。'], from: ['l-lang', 'octave'] },
    { n: 2, id: 'h-green', name: '十一席食堂', wall: 'e8dcc8', roof: 'c89838', top: 8, eye: 1.2,
      in: (g, R) => {
        g.add(new THREE.RingGeometry(4.6, 6.2, 48, 1, .5, TAU - 1), { at: [0, .95, 0], rot: [-Math.PI / 2, 0, Math.PI / 2], color: 'b07a48' }); g.add(new THREE.RingGeometry(4.6, 6.2, 48, 1, .5, TAU - 1), { at: [0, .82, 0], rot: [-Math.PI / 2, 0, Math.PI / 2], color: '7a5030' });
        for (let i = 0; i < 11; i++) { const a = .75 + i * (TAU - 1.5) / 10, e = i === 10; g.cyl(.14, .2, .85, 6, { at: at(5.4, a, .42), color: '6a4632' }); seat(g, 7.2, a, e ? 'f8f4ec' : 'a86a40'); g.lathe([[0, 0], [.2, .03], [.3, .18], [.27, .18], [0, .06]].reverse(), 12, { at: at(5.5, a, .97), color: e ? 'ffb060' : 'f0e6d8', em: e ? .5 : 0 }); if (!e) g.ball(.22, { at: at(5.5, a, 1.08), scale: [1, .5, 1], color: 'e8c060', s: 8, t: 5 }); }
        g.lathe([[0, .3], [1, .3], [1.5, .9], [1.55, 1.5], [1.4, 1.5], [1.3, 1], [0, .7]].reverse(), 20, { color: '4a4048' }); g.cyl(1.38, 1.38, .05, 20, { at: [0, 1.35, 0], color: 'e8c878' }); for (let i = 0; i < 8; i++) g.cone(.2, .5, 5, { at: at(1, i * .785, .2), color: 'ff9040', em: 3 });
        for (let i = 0; i < 16; i++) { const a = 1 + i / 15 * 4.3, p = at(10.1, a, 1.1); g.lathe([[0, 0], [.42, .1], [.5, .6], [.3, 1], [.34, 1.1]].reverse(), 9, { at: [p[0], .05, p[2]], color: ['b86a40', '5a80a0', 'd8b060'][i % 3] }); }
      }, ppl: [[7.2, .75, 2], [7.2, 1.2, 2], [7.2, 2.1, 2], [7.2, 3.0, 2], [7.2, 3.45, 2], [7.2, 4.35, 2], [2.3, 2.6, 1, 'w']], spot: [...at(5.5, TAU - .75, 1.3)], verb: '在第十一席盛一碗飯', sound: [0, 5, 9],
      say: [['你把碗盛滿。沒有人去動它。明天它會隨索籠往下，後天在燈野被吃掉。', '每十一席留一席，給正在路上、或走得較慢的人。你不知道那是誰，這正是重點。'], ['旁邊的人把自己的飯撥了一半進來。「下面的人一頓，我得種四個月，」他說，「那就別讓他吃冷的。」', '越往下，同樣一餐需要上面越久的勞動。把這件事說出口，而不是藏起來，是田人的禮貌。']],
      what: '一張長桌、十一個座位，最後一席永遠是空的。', why: ['來自田裡「每十一排留一排給鳥」的習慣，也呼應霧網上的第十一格。同一個數字用在各處，規矩就不必另外背。', '空碗用發亮的釉，讓你一進門就看到缺席的人。', '桌子開口朝門，因為留席的對象是還沒進門的人。'], from: ['rice', 'loom', 'l-economy'] },
    { n: 3, id: 'h-mist', name: '留洞堂', wall: 'e8d8e8', roof: '6a4a9a', top: 10, eye: 2.4,
      in: (g, R) => {
        for (const x of [-5, 5]) g.cyl(.24, .3, 7, 8, { at: [x, 3.5, -3.5], color: '5a3a3a' }); g.box(11, .35, .5, { at: [0, 6.8, -3.5], color: '5a3a3a' }); g.box(11, .3, .5, { at: [0, .8, -3.5], color: '5a3a3a' });
        for (let i = 0; i < 40; i++) { const x = -4.7 + i / 39 * 9.4, d = 1.25 * 1.25 - (x - 1.2) ** 2; const yy = d > 0 ? Math.sqrt(d) : 0; if (!yy) g.cyl(.022, .022, 5.8, 4, { at: [x, 3.8, -3.5], color: 'fff4ff', em: .35 }); else { const a = 3.9 + yy, b = 3.9 - yy; g.cyl(.022, .022, 6.7 - a, 4, { at: [x, (6.7 + a) / 2, -3.5], color: 'fff4ff', em: .35 }); g.cyl(.022, .022, b - .9, 4, { at: [x, (b + .9) / 2, -3.5], color: 'fff4ff', em: .35 }); } }
        for (let j = 0; j < 26; j++) { const y = 1.1 + j * .1; g.box(9.4, .05, .05, { at: [0, y, -3.47], color: j % 5 ? 'c8a0e0' : 'ffb060', em: .2 }); } g.torus(1.25, .06, 6, 30, { at: [1.2, 3.9, -3.5], color: 'ffb060', em: 1 });
        for (let i = 0; i < 9; i++) { const a = 1 + i * .5, r = 9; g.cyl(.45, .45, 1, 12, { at: at(r, a, .55), color: ['f8f0ff', 'e0b0e8', 'ffc890'][i % 3], em: .12 }); g.cyl(.6, .6, .1, 12, { at: at(r, a, .05), color: '5a3a3a' }); g.cyl(.6, .6, .1, 12, { at: at(r, a, 1.1), color: '5a3a3a' }); }
      }, ppl: [[2.4, 2.4, 1, 'w'], [2.6, -2.6, 1, 'w'], [3, .5, 3], [3.6, -.9, 0]], spot: [1.2, 3.9, -3.3], verb: '把手伸過那個洞', sound: [0, 4, 8, 12],
      say: [['手穿過去，另一側的空氣比較濕。紡人點點頭，沒有說話。', '學徒的第一課不是織，而是留下這個洞。洞讓霧過得去，下面的人才有時間可用。'], ['「你可以把它補起來，」師傅說，「你有這個能力。所以我們才要先教你別補。」', '霧就是「沉」的來源。能力最大的人最先學的是不做，這是紡人握有這份權力的條件。']],
      what: '霧絲織機前的學堂。布織到一半，中間刻意留著一個圓洞。', why: ['法律規定每張網至少十一分之一是空的。把法律做成看得見、摸得到的洞，比刻在碑上難忘。', '洞開在肩膀高度，讓人能把手伸過去。知道另一側有什麼，才會在乎它。', '屋頂留大天窗，讓霧自由進出。教人留洞的房子，自己也得有洞。'], from: ['loom', 'mist'] },
    { n: 5, id: 'h-rain', name: '分水廳', wall: 'a8c0a0', roof: '3a7a5a', top: 7.4, eye: 3,
      in: (g, R) => {
        g.lathe([[2.9, 0], [3.3, .1], [3.3, .75], [2.9, .75], [2.7, .2]].reverse(), 28, { color: '7a9080' }); g.cyl(2.85, 2.85, .06, 28, { at: [0, .55, 0], color: '8ae0d0', em: .35 });
        for (let i = 0; i < 34; i++) { const a = i * 2.4, r = Math.sqrt(i / 34) * 2.5; g.box(.02, 1.2 + R() * 2.4, .02, { at: [C(a) * r, 2 + R() * 4.2, S(a) * r], color: 'd0fff0', em: .8 }); }
        for (const [r, h] of [[6.4, .45], [8.4, .95]]) for (let i = 0; i < 13; i++) { const a = .5 + i * (TAU - 1) / 12; g.box(r * .44, h, 1, { at: at(r, a, h / 2), rot: [0, a, 0], color: r > 7 ? '6a5a40' : '8a7450' }); }
        for (let i = 0; i < 5; i++) { const a = 1 + i * 1.07; g.cyl(.2, .26, 1, 8, { at: at(4.3, a, .5), color: '7a9080' }); g.lathe([[0, 0], [.34, .06], [.44, .34], [.4, .34], [0, .12]].reverse(), 14, { at: at(4.3, a, 1), color: 'ffb060', em: .25 }); g.cyl(.36, .36, .02, 12, { at: at(4.3, a, 1.12 + i * .045), color: '8ae0d0', em: .5 }); }
      }, ppl: [[6.4, 1, 2, 0, .45], [6.4, 1.5, 2, 0, .45], [6.4, 2.6, 2, 0, .45], [6.4, 3.6, 2, 0, .45], [6.4, 4.6, 2, 0, .45], [8.4, 2.1, 2, 0, .95], [8.4, 4.1, 2, 0, .95], [4.9, 2.6, 0]], spot: [...at(4.3, 1, 1.3)], verb: '往一個碗裡舀水', sound: [0, 3, 7, 10],
      say: [['你舀了一瓢。五個碗的水面高低立刻變了，全場安靜下來看著。', '五個碗代表下面的五個去處。你給一碗加水，其他碗就得等。這裡不用投票，直接讓你看到代價。'], ['沒有人說話，只有雨聲。傘人用手比了一個手勢：「再想想」。', '雨太大，講話聽不清楚，所以議事用手勢。每個意見都要慢慢比完，也就沒人能插嘴。']],
      what: '傘人決定水往哪裡流的地方。真的雨從天窗落進中央的水池。', why: ['分的就是這池水。讓決定的對象在場，議論就不會離題。', '座位圍成圓，誰也不坐在上首。後排較高，讓最晚到的人也看得到碗。', '五個碗：第 6 到第 9 階各一個，另一個給還沒出生的人。最後這碗由最年輕的人代管。'], from: ['umbrella', 'l-veto'] },
    { n: 6, id: 'h-dust', name: '字塵館', wall: 'd8c0d8', roof: '4a3088', top: 9, eye: 0, shelf: 1,
      in: (g, R) => {
        for (let k = 0; k < 5; k++) g.torus(1.4 + k * .8, .09, 4, 48, { at: [0, .03, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 1, .5], color: 'e8d8f8' }); g.cyl(.9, 1.1, .6, 14, { at: [0, .3, 0], color: '7a5a8a' }); g.lathe([[0, 0], [.7, .1], [.8, .3], [.7, .3], [0, .16]].reverse(), 18, { at: [0, .6, 0], color: 'ffb060', em: .35 });
        for (let j = 0; j < 4; j++) for (let i = 0; i < 46; i++) { const a = .42 + i / 45 * (TAU - .84); if (j === 0 && i % 2) continue; g.cyl(.17, .19, .5, 7, { at: at(10.1, a, .95 + j * .95), color: ['c0a0e0', 'f0e0ff', 'e8a060', '8a60b0', 'd8c8a0'][(i * 7 + j * 3) % 5], em: (i * 5 + j) % 11 === 0 ? .8 : .08 }); }

        for (let j = 0; j < 4; j++) for (let i = 0; i < 22; i++) { const a = .45 + (i + .5) / 22 * (TAU - .9); g.box(2.9, .08, .7, { at: at(10.1, a, .66 + j * .95), rot: [0, a, 0], color: '6a4632' }); }
        for (let i = 0; i < 5; i++) { const a = 2 + i * .55; g.cyl(.03, .03, 2.2, 5, { at: at(6.6, a, 1.1), color: 'c89058' }); g.box(.9, .06, .2, { at: at(6.6, a, .05), rot: [0, a, 0], color: 'c89058' }); }
      }, ppl: [[2.6, 2.4, 1, 'w'], [6.6, -.9, 1], [7.5, 1.9, 0], [4.6, .6, 2]], spot: [0, 1.1, 0], verb: '從盤裡撿一粒塵', sound: [0, 3, 5, 8],
      say: [['你撿到一小片紙，上面剩半個字：「等」。', '塵裡混著緣上所有東西的碎屑，偶爾有字。掃塵人不拼湊全文，只存下撿到的那一個。'], ['你撿到一根燒焦的燈芯。館員問：「要替他留著嗎？」', '沒有人知道那是誰的。他們仍會問，因為回答的人從此就認識了一個陌生人。'], ['你撿到一粒花粉。罐上標著：鐘曆 4,011 年，春。', '罐子按鐘曆排列。上面一整年的塵，在這裡不到一週就積成一罐，所以這面牆就是全世界最完整的日記。']],
      what: '收藏塵的圖書館，每個罐子裝著緣上一年份的落塵。', why: ['掃塵人不寫歷史，他們保存歷史留下的東西。塵不會說謊，也不會替誰說好話。', '地上的同心圓每天重掃一次。掃的人從外往內走，最後站在中央，得沿原路退出來，等於把工作再看一遍。', '這裡沒有天窗，因為塵會飄進來。全淵只有這間屋子不想要新的塵。'], from: ['duststep', 'flux', 'l-faith'] },
    { n: 7, id: 'h-sleep', name: '候人病室', wall: 'e8d0a0', roof: 'f0e0b0', top: 8.4, eye: 1,
      in: (g, R) => {
        for (let i = 0; i < 9; i++) { const a = .75 + i * (TAU - 1.5) / 8, e = i === 4 || i === 7, p = at(7.6, a); g.box(1.5, .5, 3, { at: [p[0], .3, p[2]], rot: [0, a, 0], color: 'b08050' }); g.box(1.4, .2, 2.9, { at: [p[0], .62, p[2]], rot: [0, a, 0], color: 'f8f0e0' }); if (!e) { g.ball(.42, { at: [p[0], .78, p[2]], scale: [1.15, .75, 2.4], rot: [0, a, 0], color: ['5a80b0', 'e8c890', '408080'][i % 3], ph: 0 }); const h = at(8.75, a, .92); g.ball(.2, { at: h, color: 'b08a74' }); } const l = at(9.7, a, 2.2); if (!e) lampBall(g, l, .2); else g.ball(.2, { at: l, color: '6a5a4a' }); seat(g, 5.3, a, e ? 'ffb060' : 'c89058', .5); }
        g.cyl(.5, .7, .3, 12, { at: [0, .15, 0], color: 'b08050' }); g.cyl(.16, .2, 3.6, 8, { at: [0, 2, 0], color: 'b08050' }); for (let i = 0; i < 26; i++) { const a = i * 2.4; g.box(.34, .2, .03, { at: at(.32, a, .8 + i * .11), rot: [0, a, 0], color: i % 5 ? 'f8f0e0' : 'ffb060', em: i % 5 ? .1 : .8 }); }
      }, ppl: [[5.3, .75, 2], [5.3, 1.875, 2], [2.4, 2.8, 1, 'w'], [6, -.3, 0]], spot: [0, 2.2, 0], verb: '翻一張候牌', sound: [0, 4, 7, 11],
      say: [['牌上寫著：「睡到有人治得好肺石。女兒會來。」背面是另一種筆跡：「治好了。我來接你。」', '候柱掛滿這樣的牌。上面的醫者把牌翻面，下面的人才會被叫醒。'], ['牌上沒有名字，只寫著：「等春天」。守眠人聳聳肩：「我們也不知道是哪一個。」', '守眠人不追問理由。他們的規矩是：可以問要等什麼，不可以問值不值得。'], ['兩張床是空的，燈也熄了。椅子卻換上新的橘布。', '熄燈表示人已醒來離開。橘布留給下一位來陪的人，不是給下一位病人。']],
      what: '長眠院裡開放探望的一間。每張床都配一把給來客的椅子。', why: ['床頭朝牆、腳朝中央，醒來第一眼看見的是椅子上的人。', '椅子和床一樣多，因為沉療的關鍵不在睡，而在有沒有人等。沒人陪的，由守眠人輪流坐。', '這裡過一天，外面是一百多天。所以室內不掛日曆，只掛候牌：等的是事，不是日子。'], from: ['dome', 'l-sleep'] },
    { n: 8, id: 'h-lamp', name: '名錄堂', wall: '7a80a8', roof: 'f0f0ff', top: 11, eye: 1.8, shelf: 1,
      in: (g, R) => {
        for (let j = 0; j < 7; j++) for (let i = 0; i < 58; i++) { const a = .36 + i / 57 * (TAU - .72), on = R(); g.ball(.1 + .04 * R(), { at: at(10.35, a, .7 + j * .62), color: on > .82 ? 'ff7050' : on > .6 ? 'ffd9a0' : 'ffb060', em: on > .12 ? 2.4 : .05, s: 5, t: 4 }); }
        for (let j = 0; j < 7; j++) for (let i = 0; i < 24; i++) { const a = .36 + (i + .5) / 24 * (TAU - .72); g.box(2.75, .05, .4, { at: at(10.4, a, .54 + j * .62), rot: [0, a, 0], color: '4a4a78' }); }
        g.box(3, .14, 1.4, { at: [0, 1.05, -2], color: '8a6a5a' }); for (const x of [-1.2, 1.2]) g.box(.2, 1, 1, { at: [x, .5, -2], color: '6a4a44' }); g.box(1, .16, .8, { at: [-.05, 1.2, -2], rot: [.12, 0, 0], color: 'fff4e0', em: .15 }); lampBall(g, [1.1, 1.4, -2.1], .2); for (let i = 0; i < 7; i++) seat(g, 5.4, -1.2 + i * .4, '5a5a88');
        for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 1 + i * .3; g.cyl(.012, .012, 2 + i % 4, 3, { at: [C(a) * r, 9 - (2 + i % 4) / 2, S(a) * r], color: '8a80a0' }); lampBall(g, [C(a) * r, 9 - (2 + i % 4), S(a) * r], .13); }
      }, ppl: [[3.3, 3.14, 1, 'w'], [5.4, -.8, 2], [5.4, .4, 2], [5, 2.1, 0]], spot: [0, 1.5, -1.8], verb: '翻開名錄', sound: [0, 2, 7, 9, 14], names: 1,
      say: [], what: '登記每一盞落燈的地方。牆上的小燈，一盞代表一個人。', why: ['緣上的人看不到燈落地，所以必須有人在這裡替他們看見。這間屋子就是那個「看見」。', '每人只記一句好話。長度相同，國王與漁夫就佔一樣大的位置。', '燈不照年代排，而照落下的方位排，因此素不相識的人成了鄰居。', '熄掉的那幾盞不換新，因為紀念也可以有盡頭。'], from: ['grave', 'l-funeral'] }
  ];
  const nice = ['煮的湯總是多一碗。', '借出去的東西從不催還。', '走路很慢，因為愛看別人家的窗。', '會把難過的事說得很短。', '一輩子修好了四百一十二只風箏。', '唱歌走音，但從不缺席。', '記得每個孩子怕什麼。', '在雨裡替陌生人撐過一次傘。', '說「我不知道」時最誠實。', '種了一棵自己看不到長大的樹。', '吵架以後，都是先開口的那個。', '每次搬家都把門擦乾淨才走。'];
  let nk = Math.floor(Math.random() * 99);

  W.builders.push(['蓋起八座廳堂', scene => {
    const mat = W.mat({ side: THREE.DoubleSide }), v = new THREE.Vector3(), m4 = new THREE.Matrix4(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (const d of D) {
      // 選址：避開房屋與河，挑最平的地
      let best = null; for (let a = W.va[d.n] + .04; a < W.va[d.n] + .5; a += .006) for (let f = .2; f < .82; f += .05) { const p = W.floorPoint(d.n, a, f); if (W.riverD(p[3], a) < W.riverW(p[3]) + 16) continue; let bad = 0; for (const s of W.solids) if (Math.hypot(s.x - p[0], s.z - p[2]) < s.r + 13.5 && Math.abs(s.y - p[1]) < 20) { bad = 1; break; } if (bad || W.things.some(t => t.id === 'loom' && Math.hypot(t.p[0] - p[0], t.p[2] - p[2]) < 34)) continue; let lo = 1e9, hi = -1e9; for (let i = 0; i < 25; i++) { const r = i ? (i % 3 + 1) * 4 : 0, h = W.H(p[0] + C(i) * r, p[2] + S(i) * r); lo = Math.min(lo, h); hi = Math.max(hi, h); } const q = (hi - lo) + Math.abs(a - W.va[d.n] - .16) * 9; if (!best || q < best.q) best = { q, p, a, f, hi, lo }; }
      if (!best) { console.error('廳堂找不到地', d.name); continue; }
      const { p, hi, lo, a, f } = best, y = hi + .75, ry = Math.atan2(-p[0], -p[2]), g = new Geo(), R = W.rng(500 + d.n), inn = new Geo();  // 門朝向淵心
      const wallG = (r, h, y0, c) => g.add(new THREE.CylinderGeometry(r, r, h, 56, 1, true, GAP, TAU - 2 * GAP), { at: [0, y0 + h / 2, 0], color: c });
      wallG(R0, H0, 0, d.wall); wallG(R0 - .4, H0, 0, W.col(d.wall) && d.wall); g.cyl(R0 + .5, R0 + 1.3, y - lo + 2, 40, { at: [0, -(y - lo + 2) / 2 - .02, 0], color: '8a7868' }); g.cyl(R0 - .1, R0 - .1, .04, 40, { at: [0, .0, 0], color: 'b09070' });
      for (const s of [-1, 1]) { g.box(.5, 4, .75, { at: at(R0 - .2, s * GAP, 2), rot: [0, s * GAP, 0], color: '8a5038' }); lampBall(g, at(R0 + .55, s * (GAP + .07), 2.7)); } g.add(new THREE.CylinderGeometry(R0 + .02, R0 + .02, H0 - 3.9, 10, 1, true, -GAP, 2 * GAP), { at: [0, 3.9 + (H0 - 3.9) / 2, 0], color: d.wall }); g.box(4.7, .4, .8, { at: [0, 4, R0 - .25], color: '8a5038' });
      const eye = Math.max(d.eye, .01), roof = [[R0 + 1.5, H0 - .5], [R0 * .72, W.lerp(H0, d.top, .5)], [eye + .6, d.top], [eye, d.top + .15]]; g.lathe(roof, 40, { color: d.roof }); g.lathe(roof.map(([r, h]) => [r, h - .22]).reverse(), 40, { color: 'a07858' }); if (d.eye) g.torus(eye, .18, 6, 24, { at: [0, d.top + .1, 0], rot: [Math.PI / 2, 0, 0], color: '8a5038' }); else lampBall(g, [0, d.top + .5, 0], .4);
      for (let i = 0; i < 12; i++) { const t = i / 12 * TAU + .26; g.tube([at(R0 - .3, t, H0 - .35), at(R0 * .72, t, W.lerp(H0, d.top, .5) - .35), at(eye + .5, t, d.top - .35)], .12, 5, { n: 6, color: '6a4632' }); if (i > 0 && i < 11) { const w = .55 + (i - .5) / 10 * (TAU - 1.1); for (const [r, k] of d.shelf ? [[R0 + .02, 0]] : [[R0 + .02, 0], [R0 - .42, 1]]) g.box(.85, 1.1, .06, { at: at(r, w, 3.95 - k * 0), rot: [0, w, 0], color: 'ffd9a0', em: 1.7 }); } }
      d.in(inn, R);
      // 台階
      const front = at(1, ry), st = Math.max(1, Math.ceil((y - W.H(p[0] + front[0] * 14, p[2] + front[2] * 14)) / .42)), F = [];
      for (let i = 0; i < st; i++) { const rr = R0 + .9 + i * .75, yy = -(i + 0) * .42; g.box(5.2, .5, 1, { at: [0, yy - .26, rr + .3], color: 'c8a888' }); W.platforms.push({ x: p[0] + front[0] * (rr - 1.2), z: p[2] + front[2] * (rr - 1.2), r: 2.1, y: y + yy }); }
      W.platforms.push({ x: p[0], z: p[2], r: R0 + .6, y }); W.walls.push({ x: p[0], z: p[2], r: R0 - .2, y, h: H0, ry });
      for (const q of [g, inn]) { const mesh = new THREE.Mesh(q.build(), mat); mesh.position.set(p[0], y, p[2]); mesh.rotation.y = ry; scene.add(mesh); mesh.updateMatrixWorld(); if (q === inn) { mesh.geometry.computeBoundingSphere(); (W.lod = W.lod || []).push({ userData: { far: 170 }, boundingSphere: mesh.geometry.boundingSphere.clone().applyMatrix4(mesh.matrixWorld), set visible(v) { mesh.visible = v; } }); } }
      // 清掉地基範圍內的草木
      scene.traverse(o => { if (!o.isInstancedMesh) return; if (o.boundingSphere && o.boundingSphere.center.distanceTo(v.set(p[0], y, p[2])) > o.boundingSphere.radius + 16) return; const A = o.instanceMatrix.array; let k = 0; for (let i = 0; i < o.count; i++) { const dx = A[i * 16 + 12] - p[0], dz = A[i * 16 + 14] - p[2], q = dx * dx + dz * dz; if (Math.abs(A[i * 16 + 13] - y) < 14 && (q < 156 || (q < 420 && (dx * front[0] + dz * front[2]) > Math.sqrt(q) * .93))) { o.setMatrixAt(i, zero.clone().setPosition(A[i * 16 + 12], -9e3, A[i * 16 + 14])); k = 1; } } if (k) o.instanceMatrix.needsUpdate = true; });
      const w3 = (l) => [p[0] + l[0] * C(ry) + l[2] * S(ry), y + l[1], p[2] - l[0] * S(ry) + l[2] * C(ry)];
      W.lamps.push([...w3([0, 4.4, 0]), 1.3, .8, .4, 60], [...w3(at(R0 + 1, 0, 3)), 1, .55, .2, 40]); W.solids.push({ x: p[0], z: p[2], r: R0 + 1, y, hall: 1 });
      const h = { n: d.n, id: d.id, name: d.name, p: [p[0], y, p[2]], ry, w3, ppl: d.ppl.map(([r, t, pose, w, up]) => { const q = w3(at(r, t, up || 0)), ce = w3([0, 0, 0]); return { p: [q[0], q[1] + (pose === 2 ? .22 : 0), q[2]], pose, face: Math.atan2(ce[0] - q[0], ce[2] - q[2]) + (w === 'w' ? 0 : 0) }; }), view: () => { const q = w3([0, 1.75, R0 + 9]); q[1] = Math.max(q[1], W.H(q[0], q[2]) + 1.8); return { p: q, yaw: ry, pitch: .02 }; }, inside: () => ({ p: w3([1.6, 1.9, 8.8]), yaw: ry + .1, pitch: -.03 }) }; W.halls.push(h);
      let k = -1; const act = () => { let line, why; if (d.names) { nk++; const nm = W.folkName(nk * 13 + 400); line = `「${nm}。${nice[nk % nice.length]}」`; why = '每盞燈只記一句，由送燈的人說，由拾燈人抄。抄的人不加評語，也不改錯字。'; } else { k = (k + 1) % d.say.length;[line, why] = d.say[k]; } d.sound.forEach((s, i) => W.audio.pluck && W.audio.pluck(261.6 * Math.pow(2, s / 12), .07 + 0 * i)); W.say(d.name, `第 ${d.n} 階`, line, why, act, null, '再一次'); document.getElementById('bye').textContent = '離開'; };
      W.things.push({ id: d.id, n: d.verb, verb: '動手', p: w3(d.spot), r: .9, far: 13, act: () => (act(), 1) }, { id: d.id, p: w3([0, 7, 0]), r: 7, far: 150 });
      W.C(d.id, 'soc', d.name + `（第 ${d.n} 階）`, { from: d.from, what: d.what, why: d.why, fact: '', rej: '' });
    }
    W.C('hall', 'craft', '八座廳堂的共同形制', { from: ['shape', 'l-lang'], what: '圓形、一扇朝向淵心的門、門邊兩盞燈，屋裡做什麼則各不相同。', why: ['圓形沒有上首，坐哪裡都一樣。', '門朝淵心，進門前你背對深淵、出門時面對它。居民說這樣每次離開都會想起別人的時間。', '外形統一，陌生人到哪一階都認得「這裡可以進去」；內裝不同，因為每一階最需要一起做的事不同。', '第 4 階沒有，因為索人整座城都是公共的；第 9 階也沒有，初人只有帳篷，三十一個人不需要廳。'], fact: '', rej: '原本想讓所有民宅都能進入，但空房間不會告訴你任何事，所以改成八間真的有人在做事的屋子。' });
  }]);
}
